import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import type { Card, Commission, Posting } from "@/lib/server/data/types";
import { cancelCard, openCard } from "@/lib/server/services/cards";
import { approve, decline, post, reverse } from "@/lib/server/services/savings";
import { now, today } from "@/lib/server/time";

// Cards and postings against the emulator: boxes fill on approval, a payment that runs past
// the last box spills onto the next card, and the same reference twice is the same collection.
// Needs `npm run emulator`. Drives the services directly — the API comes in M6.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const OFFICE = 1;
const COLLECTOR = 2;
const SAVER = 1;
const DAILY = 1000;

const wipe = async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
};

const card = async (id: number) => (await db().collection("cards").doc(String(id)).get()).data() as Card;
const posting = async (reference: string) =>
  (await db().collection("postings").doc(reference).get()).data() as Posting | undefined;
const commission = async (cardId: number) =>
  (await db().collection("commissions").doc(String(cardId)).get()).data() as Commission | undefined;
const commissionCount = async () => (await db().collection("commissions").get()).size;

async function people() {
  const stamp = now();
  await db().collection("staff").doc(String(OFFICE)).set({
    id: OFFICE, staffCode: "BG-S-0001", fullName: "Office", phone: "", email: "office@example.com",
    role: "super_admin", marketId: null, dailyTarget: 0, status: "active", passwordHash: null,
    lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("staff").doc(String(COLLECTOR)).set({
    id: COLLECTOR, staffCode: "BG-S-0002", fullName: "Ifunanya", phone: "08030000001",
    email: "ify@example.com", role: "collector", marketId: 1, dailyTarget: 50_000, status: "active",
    passwordHash: null, lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("customers").doc(String(SAVER)).set({
    id: SAVER, code: "BG-C-0001", fullName: "Adaeze", phone: "08030000002", email: "adaeze@example.com",
    marketId: 1, collectorId: COLLECTOR, status: "active", requestedBy: null, approvedBy: OFFICE,
    approvedAt: stamp, createdAt: stamp, updatedAt: stamp, lastPostedAt: null,
  });
}

/** A collection of `days`, marked and approved. */
async function payIn(cardId: number, days: number, reference: string | null = null) {
  const made = await post(
    { cardId, collectorId: COLLECTOR, days, method: "cash", channel: "collector", postedAt: now(), note: null, reference },
    OFFICE,
  );
  const rows = await db().collection("postings").where("cardId", "==", cardId).where("status", "==", "pending").get();
  for (const row of rows.docs) await approve((row.data() as Posting).id, OFFICE);
  return made;
}

beforeAll(async () => {
  await wipe();
  await people();
});

beforeEach(async () => {
  for (const name of ["cards", "postings", "commissions", "counters", "audit_log", "messages"]) {
    const found = await db().collection(name).get();
    await Promise.all(found.docs.map((doc) => doc.ref.delete()));
  }
});

describe("opening a card", () => {
  it("refuses a daily amount under the minimum", async () => {
    await expect(openCard({ customerId: SAVER, dailyAmount: 199 }, OFFICE)).rejects.toThrow(/smallest daily amount/);
  });

  it("opens at the minimum, numbered and empty", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: 200 }, OFFICE);
    expect(opened.card_no).toBe("BG-K-0001");
    const held = await card(opened.id);
    expect(held).toMatchObject({ daysPaid: 0, cycleDays: 31, status: "active", withdrawnAmount: 0 });
    expect(held.openedOn).toBe(today());
  });

  it("lets one saver hold several cards, each counting on its own", async () => {
    const a = await openCard({ customerId: SAVER, dailyAmount: 200 }, OFFICE);
    const b = await openCard({ customerId: SAVER, dailyAmount: 1000 }, OFFICE);
    const c = await openCard({ customerId: SAVER, dailyAmount: 5000 }, OFFICE);
    await payIn(a.id, 3);
    await payIn(b.id, 7);
    expect((await card(a.id)).daysPaid).toBe(3);
    expect((await card(b.id)).daysPaid).toBe(7);
    expect((await card(c.id)).daysPaid).toBe(0);
  });
});

describe("marking boxes", () => {
  it("works the amount out from the days, and waits for approval", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    const made = await post(
      { cardId: opened.id, collectorId: COLLECTOR, days: 5, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null },
      OFFICE,
    );
    const row = (await posting(made.reference))!;
    expect(row).toMatchObject({ days: 5, amount: 5 * DAILY, dailyAmount: DAILY, status: "pending" });
    expect((await card(opened.id)).daysPaid).toBe(0);

    await approve(row.id, OFFICE);
    expect((await card(opened.id)).daysPaid).toBe(5);
  });

  it("refuses a collection that does not say how many days", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    const send = (days: number) =>
      post({ cardId: opened.id, collectorId: COLLECTOR, days, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null }, OFFICE);
    await expect(send(0)).rejects.toThrow(/how many days/);
    await expect(send(-2)).rejects.toThrow(/how many days/);
    await expect(send(32)).rejects.toThrow(/up to 31 days/);
  });

  it("holds the boxes a pending posting is waiting on", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    const first = await post(
      { cardId: opened.id, collectorId: COLLECTOR, days: 20, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null },
      OFFICE,
    );
    expect(first.spill).toBe(0);
    // 11 boxes are free, so 20 more cannot all land on this card.
    const second = await post(
      { cardId: opened.id, collectorId: COLLECTOR, days: 20, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null },
      OFFICE,
    );
    expect(second).toMatchObject({ days: 11, spill: 9 });
  });
});

describe("the same collection, sent twice", () => {
  it("marks the boxes once", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    const send = () =>
      post({ cardId: opened.id, collectorId: COLLECTOR, days: 4, method: "cash", channel: "collector", postedAt: now(), note: null, reference: "SAV-OFFLINE-1" }, OFFICE);

    const first = await send();
    expect(first.duplicate).toBe(false);
    const again = await send();
    expect(again).toMatchObject({ duplicate: true, id: first.id });

    expect((await db().collection("postings").get()).size).toBe(1);
    await approve(first.id, OFFICE);
    await send(); // the phone re-sends after the office already approved it
    expect((await card(opened.id)).daysPaid).toBe(4);
    expect((await db().collection("postings").get()).size).toBe(1);
  });
});

describe("filling the last box", () => {
  it("keeps one day, leaves thirty payable and opens the next card", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    await payIn(opened.id, 30);
    expect(await commissionCount()).toBe(0);

    await payIn(opened.id, 1);
    const done = await card(opened.id);
    expect(done).toMatchObject({ status: "completed", daysPaid: 31, commissionAmount: DAILY });
    expect(done.completedOn).toBe(today());

    const kept = (await commission(opened.id))!;
    expect(kept).toMatchObject({ amount: DAILY, reason: "cycle_complete", daysPaid: 31, withdrawalId: null });
    expect(await commissionCount()).toBe(1);

    const next = await card(done.rolledToCardId!);
    expect(next).toMatchObject({ daysPaid: 0, dailyAmount: DAILY, status: "active", rolledFromCardId: opened.id });
    expect(next.cardNo).not.toBe(done.cardNo);
  });
});

describe("paying past the last box", () => {
  it("spills the rest onto the card that follows", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    await payIn(opened.id, 29);

    const made = await post(
      { cardId: opened.id, collectorId: COLLECTOR, days: 5, method: "cash", channel: "collector", postedAt: now(), note: null, reference: "SAV-SPILL-1" },
      OFFICE,
    );
    expect(made).toMatchObject({ days: 2, spill: 3 });

    const first = (await posting("SAV-SPILL-1"))!;
    const second = (await posting("SAV-SPILL-1~2"))!;
    expect(first.amount + second.amount).toBe(5 * DAILY);
    expect(second.cardId).not.toBe(opened.id);

    await approve(first.id, OFFICE);
    await approve(second.id, OFFICE);

    const done = await card(opened.id);
    expect(done).toMatchObject({ status: "completed", daysPaid: 31 });
    const next = await card(second.cardId);
    expect(next).toMatchObject({ daysPaid: 3, rolledFromCardId: opened.id, status: "active" });
    expect(await commissionCount()).toBe(1); // only the card that actually finished
  });

  it("is still one collection when the phone re-sends it", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    await payIn(opened.id, 29);
    const send = () =>
      post({ cardId: opened.id, collectorId: COLLECTOR, days: 5, method: "cash", channel: "collector", postedAt: now(), note: null, reference: "SAV-SPILL-2" }, OFFICE);

    await send();
    const again = await send();
    expect(again.duplicate).toBe(true);
    expect((await db().collection("postings").where("reference", ">=", "SAV-SPILL-2").get()).size).toBe(2);
    // One spill, so exactly one card was opened to take it.
    expect((await db().collection("cards").get()).size).toBe(2);
  });
});

describe("taking a posting back", () => {
  it("empties the boxes again", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    const made = await payIn(opened.id, 6);
    expect((await card(opened.id)).daysPaid).toBe(6);
    await reverse(made.id, OFFICE, "Counted twice");
    expect((await card(opened.id)).daysPaid).toBe(0);
    expect((await posting(made.reference))!.status).toBe("reversed");
  });

  it("declines a pending one without ever filling a box", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    const made = await post(
      { cardId: opened.id, collectorId: COLLECTOR, days: 2, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null },
      OFFICE,
    );
    await decline(made.id, OFFICE, "Not received");
    expect((await card(opened.id)).daysPaid).toBe(0);
    // Declined, not reversed: the money never came, and the ledger must not call it a reversal.
    expect((await posting(made.reference))!.status).toBe("declined");
    // And it is not a dead end. Nothing was unwound, so approving it later is the ordinary
    // path back — the collector brought the money, or the decline was a mistake.
    await approve(made.id, OFFICE);
    expect((await posting(made.reference))!.status).toBe("approved");
    expect((await card(opened.id)).daysPaid).toBe(2);
  });

  it("refuses to unwind a card that has already finished", async () => {
    const opened = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    await payIn(opened.id, 30);
    const last = await payIn(opened.id, 1);
    await expect(reverse(last.id, OFFICE, null)).rejects.toThrow(/already finished its cycle/);
    expect(await commissionCount()).toBe(1);
  });
});

describe("cancelling", () => {
  it("removes a card opened by mistake, but not one with money on it", async () => {
    const spare = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    await cancelCard(spare.id, OFFICE);
    expect((await card(spare.id)).status).toBe("cancelled");

    const used = await openCard({ customerId: SAVER, dailyAmount: DAILY }, OFFICE);
    await payIn(used.id, 1);
    await expect(cancelCard(used.id, OFFICE)).rejects.toThrow(/money on it/);
  });
});
