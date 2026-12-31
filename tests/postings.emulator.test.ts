import { beforeAll, describe, expect, it, vi } from "vitest";
import { Browser } from "./browser";
import { db } from "@/lib/server/db";
import { seed } from "@/scripts/seed-data";

// The posting state machine of docs/context.md §Postings, driven through the API against the
// emulator. The point of this file is the ways BACK: a decline is not a reversal, and neither
// is a dead end. Needs `npm run emulator`.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const SAVER = 2;
const DAILY = 1000;

let office: Browser;

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await seed(db());
  office = await Browser.signIn("superadmin@businessgrowers.local", "super12345");
});

const card = async (id: number) => (await db().collection("cards").doc(String(id)).get()).data()!;
const posting = async (reference: string) =>
  (await db().collection("postings").doc(reference).get()).data()!;
const auditFor = async (id: number) =>
  (await db().collection("audit_log").where("subject", "==", `posting:${id}`).get()).docs.map((d) => d.data().action);

/** A fresh card with one pending posting on it. */
async function pending(days = 2) {
  const opened = await office.post("/cards", { customer_id: SAVER, daily_amount: DAILY });
  expect(opened.status).toBe(201);
  const posted = await office.post("/postings", { card_id: opened.data.id, days });
  expect(posted.status).toBe(201);
  return { cardId: opened.data.id as number, id: posted.data.id as number, reference: posted.data.reference as string };
}

describe("a decline is not a reversal", () => {
  it("declining moves no money, and the posting can then be approved", async () => {
    const { cardId, id, reference } = await pending(2);
    expect((await office.post(`/postings/${id}/decline`, { note: "Wrong saver" })).status).toBe(200);
    expect((await posting(reference)).status).toBe("declined");
    expect((await card(cardId)).daysPaid).toBe(0);

    // The way back. Nothing was unwound, so this is the ordinary path, not a restore.
    const back = await office.post(`/postings/${id}/approve`);
    expect(back.status).toBe(200);
    expect((await posting(reference)).status).toBe("approved");
    expect((await card(cardId)).daysPaid).toBe(2);
    expect(await auditFor(id)).toContain("posting.approve");
  });

  it("refuses to reverse a declined posting, because nothing moved", async () => {
    const { id } = await pending(2);
    expect((await office.post(`/postings/${id}/decline`)).status).toBe(200);
    const no = await office.post(`/postings/${id}/reverse`);
    expect(no.status).toBe(409);
    expect(no.error).toMatch(/no money moved/i);
  });

  it("refuses to approve a reversed posting, and names the right verb", async () => {
    const { id } = await pending(2);
    expect((await office.post(`/postings/${id}/approve`)).status).toBe(200);
    expect((await office.post(`/postings/${id}/reverse`)).status).toBe(200);
    const no = await office.post(`/postings/${id}/approve`);
    expect(no.status).toBe(409);
    expect(no.error).toMatch(/Restore it instead/i);
  });
});

describe("restoring money that was taken back", () => {
  it("puts the days back on the card, under its own verb", async () => {
    const { cardId, id, reference } = await pending(3);
    expect((await office.post(`/postings/${id}/approve`)).status).toBe(200);
    expect((await card(cardId)).daysPaid).toBe(3);

    expect((await office.post(`/postings/${id}/reverse`, { note: "Taken in error" })).status).toBe(200);
    expect((await posting(reference)).status).toBe("reversed");
    expect((await card(cardId)).daysPaid).toBe(0);

    expect((await office.post(`/postings/${id}/restore`)).status).toBe(200);
    expect((await posting(reference)).status).toBe("approved");
    expect((await card(cardId)).daysPaid).toBe(3);
    // Its own audit row, so re-crediting a saver is never mistaken for letting one through.
    expect(await auditFor(id)).toContain("posting.restore");
  });

  it("refuses to restore a posting that was declined, not reversed", async () => {
    const { id } = await pending(2);
    expect((await office.post(`/postings/${id}/decline`)).status).toBe(200);
    const no = await office.post(`/postings/${id}/restore`);
    expect(no.status).toBe(409);
    expect(no.error).toMatch(/Approve it instead/i);
  });
});

describe("correcting what the collector marked", () => {
  it("approves the corrected days, and the money follows the card's daily amount", async () => {
    const { cardId, id, reference } = await pending(2);
    expect((await office.post(`/postings/${id}/approve`, { days: 5 })).status).toBe(200);

    const row = await posting(reference);
    expect(row.days).toBe(5);
    expect(row.amount).toBe(5 * DAILY);
    expect((await card(cardId)).daysPaid).toBe(5);
    // The change is recorded with what it was, not only what it became.
    expect(await auditFor(id)).toContain("posting.amend");
    const amend = (await db().collection("audit_log").where("subject", "==", `posting:${id}`).get()).docs
      .map((d) => d.data()).find((r) => r.action === "posting.amend")!;
    expect(amend.details).toMatchObject({ was: { days: 2, amount: 2000 }, now: { days: 5, amount: 5000 } });
  });

  it("corrects a declined posting on the way back in", async () => {
    const { cardId, id, reference } = await pending(2);
    expect((await office.post(`/postings/${id}/decline`, { note: "Figure looks wrong" })).status).toBe(200);
    expect((await office.post(`/postings/${id}/approve`, { days: 4 })).status).toBe(200);
    expect((await posting(reference)).amount).toBe(4 * DAILY);
    expect((await card(cardId)).daysPaid).toBe(4);
  });

  it("will not take more days than the card has", async () => {
    const { id } = await pending(2);
    const no = await office.post(`/postings/${id}/approve`, { days: 40 });
    expect(no.status).toBe(400);
    expect(no.error).toMatch(/up to 31 days/i);
  });

  it("leaves the figure alone when no correction is given", async () => {
    const { id, reference } = await pending(2);
    expect((await office.post(`/postings/${id}/approve`)).status).toBe(200);
    expect((await posting(reference)).amount).toBe(2 * DAILY);
    expect(await auditFor(id)).not.toContain("posting.amend");
  });
});

describe("a flag is a note, not a verdict", () => {
  it("leaves status untouched and is readable back, approved or not", async () => {
    const { id, reference } = await pending(2);
    const flagged = await office.post(`/postings/${id}/flag`, { note: "Saver disputes the amount" });
    expect(flagged.status).toBe(200);
    expect(flagged.data.status).toBe("pending");
    expect(flagged.data.flag_note).toBe("Saver disputes the amount");
    expect(flagged.data.flagged_by).toBe("Admin Super");
    expect(await auditFor(id)).toContain("posting.flag");

    // Approving afterward does not clear it — flagging and deciding are different questions.
    expect((await office.post(`/postings/${id}/approve`)).status).toBe(200);
    const after = await posting(reference);
    expect(after.status).toBe("approved");
    expect(after.flagNote).toBe("Saver disputes the amount");
  });

  it("refuses an empty note", async () => {
    const { id } = await pending(2);
    const no = await office.post(`/postings/${id}/flag`, { note: "" });
    expect(no.status).toBe(400);
  });
});
