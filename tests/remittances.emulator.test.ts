import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import type { Remittance, RemittancePayback } from "@/lib/server/data/types";
import { Store } from "@/lib/server/data/store";
import { findRemittance } from "@/lib/server/repositories/money";
import { count, handIn, recordPayback, writeOff } from "@/lib/server/services/remittances";
import { openCard } from "@/lib/server/services/cards";
import { approve, post } from "@/lib/server/services/savings";
import { now, today } from "@/lib/server/time";

// The office counting the cash, and money that comes back afterwards. The point of this file is
// that nothing here is decided by arithmetic and nothing is a one-way door. Needs the emulator.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const OFFICE = 1;
const SUPER = true;
const ADMIN = false;
const COLLECTOR = 2;
const SAVER = 1;

const round = async (collectorId = COLLECTOR, day = today()) =>
  (await db().collection("remittances").doc(`${collectorId}_${day}`).get()).data() as Remittance;
const paybacks = async () =>
  (await db().collection("remittance_paybacks").get()).docs.map((d) => d.data() as RemittancePayback);
const shaped = async (id: number) => (await findRemittance(new Store(), (r) => r.id === id))!;
const actions = async (id: number) =>
  (await db().collection("audit_log").where("subject", "==", `remittance:${id}`).get())
    .docs.map((d) => d.data().action);

async function people() {
  const stamp = now();
  await db().collection("markets").doc("1").set({ id: 1, name: "Balogun Market", state: "Lagos", lga: "Lagos Island", createdAt: stamp });
  await db().collection("staff").doc(String(OFFICE)).set({
    id: OFFICE, staffCode: "BG-S-0001", fullName: "Office", phone: "", email: "office@example.com",
    role: "super_admin", marketId: null, dailyTarget: 0, status: "active", passwordHash: null,
    lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("staff").doc(String(COLLECTOR)).set({
    id: COLLECTOR, staffCode: "BG-S-0002", fullName: "Ifunanya", phone: "0803", email: "ify@example.com",
    role: "collector", marketId: 1, dailyTarget: 50_000, status: "active", passwordHash: null,
    lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("customers").doc(String(SAVER)).set({
    id: SAVER, code: "BG-C-0001", fullName: "Adaeze", phone: "0803", email: "adaeze@example.com",
    marketId: 1, collectorId: COLLECTOR, status: "active", requestedBy: null, approvedBy: OFFICE,
    approvedAt: stamp, createdAt: stamp, updatedAt: stamp, lastPostedAt: null,
  });
}

/** A round worth `days` x ₦1,000, marked and approved, then handed in as `declared`. */
async function aRound(days: number, declared: number) {
  const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
  const made = await post(
    { cardId: card.id, collectorId: COLLECTOR, days, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null },
    OFFICE,
  );
  await approve(made.id, OFFICE);
  return handIn(COLLECTOR, declared, "cash", today(), null);
}

beforeAll(async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
  await people();
});

beforeEach(async () => {
  for (const name of ["cards", "postings", "commissions", "remittances", "remittance_paybacks", "counters", "audit_log", "messages"]) {
    const found = await db().collection(name).get();
    await Promise.all(found.docs.map((doc) => doc.ref.delete()));
  }
});

describe("a round nobody has counted", () => {
  it("reports no difference and no outstanding at all", async () => {
    const r = await aRound(5, 5_000);
    const row = await shaped(r.id);
    expect(row.status).toBe("pending");
    expect(row.counted).toBe(null);
    // Not zero. Zero would mean someone counted and found nothing.
    expect(row.difference).toBe(null);
    expect(row.outstanding).toBe(null);
  });

  it("refuses a payback, because there is no shortfall on record yet", async () => {
    const r = await aRound(5, 5_000);
    await expect(recordPayback(r.id, 500, "cash", today(), null, OFFICE))
      .rejects.toThrow(/Count the cash in hand first/);
  });
});

describe("the office counts", () => {
  it("records the figure, who counted it and the verdict they chose", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, "Two notes missing", ADMIN);

    const row = await shaped(r.id);
    expect(row).toMatchObject({ counted: 3_000, difference: -2_000, outstanding: 2_000, status: "disputed" });
    // The collector's own claim is not overwritten by the count that supersedes it.
    expect(row.handed_in).toBe(5_000);
    expect((await round()).countedBy).toBe(OFFICE);
    expect(await actions(r.id)).toContain("remittance.disputed");
  });

  it("does not decide the verdict from the figures — a short count may still be approved", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "approved", OFFICE, "He is bringing the rest, I am satisfied", ADMIN);
    expect((await shaped(r.id)).status).toBe("approved");
  });

  it("stays editable while the round is pending or disputed", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    await count(r.id, 4_000, "disputed", OFFICE, "Recounted", ADMIN);
    expect((await shaped(r.id)).counted).toBe(4_000);
  });

  it("refuses a negative count", async () => {
    const r = await aRound(5, 5_000);
    await expect(count(r.id, -1, "approved", OFFICE, null, ADMIN)).rejects.toThrow(/cannot be negative/);
  });

  it("audits what the figure was before, not only what it became", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    await count(r.id, 4_000, "disputed", OFFICE, null, ADMIN);
    const rows = (await db().collection("audit_log").where("subject", "==", `remittance:${r.id}`).get())
      .docs.map((d) => d.data()).filter((a) => a.action === "remittance.disputed");
    expect(rows.some((a) => a.details.counted_was === 3_000 && a.details.counted === 4_000)).toBe(true);
  });
});

describe("re-opening a settled round", () => {
  it("is refused for an admin, and says who can", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 5_000, "approved", OFFICE, null, ADMIN);
    await expect(count(r.id, 4_000, "disputed", OFFICE, null, ADMIN))
      .rejects.toThrow(/A super admin has to re-open it/);
  });

  it("is allowed for a super admin, and says so in the audit trail", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 5_000, "approved", OFFICE, null, ADMIN);
    await count(r.id, 4_000, "disputed", OFFICE, "Miscounted", SUPER);

    expect((await shaped(r.id))).toMatchObject({ counted: 4_000, status: "disputed" });
    const rows = (await db().collection("audit_log").where("subject", "==", `remittance:${r.id}`).get())
      .docs.map((d) => d.data());
    expect(rows.some((a) => a.details?.reopened === true && a.details?.status_was === "approved")).toBe(true);
  });
});

describe("money that comes back later", () => {
  it("takes it in instalments and closes the round when the gap is gone", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);

    await recordPayback(r.id, 1_200, "cash", today(), "First instalment", OFFICE);
    expect(await shaped(r.id)).toMatchObject({ paid_back: 1_200, outstanding: 800, status: "disputed" });

    await recordPayback(r.id, 800, "cash", today(), "The rest", OFFICE);
    const done = await shaped(r.id);
    expect(done).toMatchObject({ paid_back: 2_000, outstanding: 0, status: "approved" });
    // The gap and both instalments all stay on the record.
    expect(done.difference).toBe(-2_000);
    expect((await paybacks())).toHaveLength(2);
    expect(await actions(r.id)).toContain("remittance.reconciled");
  });

  it("refuses more than the round still owes", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    await expect(recordPayback(r.id, 2_001, "cash", today(), null, OFFICE))
      .rejects.toThrow(/more than the round still owes/);
  });

  it("refuses a payback when nothing is outstanding", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 5_000, "approved", OFFICE, null, ADMIN);
    await expect(recordPayback(r.id, 100, "cash", today(), null, OFFICE))
      .rejects.toThrow(/nothing outstanding/);
  });

  it("refuses a re-count that cannot be true alongside what came back", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    await recordPayback(r.id, 2_000, "cash", today(), null, OFFICE);
    // The round is settled now, so re-counting needs a super admin — and 4,000 counted plus
    // 2,000 returned is 6,000 against a round that only ever expected 5,000.
    await expect(count(r.id, 4_000, "disputed", OFFICE, null, SUPER))
      .rejects.toThrow(/comes to more than the round expected/);
  });
});

describe("giving up on what is still owed", () => {
  it("writes off the rest, settles the round and records who decided it", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    await recordPayback(r.id, 500, "cash", today(), null, OFFICE);

    await writeOff(r.id, OFFICE, "Three weeks, nothing back");
    const done = await shaped(r.id);
    expect(done).toMatchObject({ written_off: 1_500, outstanding: 0, status: "approved" });
    // What was counted and what came back both stay exactly as they were.
    expect(done).toMatchObject({ counted: 3_000, paid_back: 500, difference: -2_000 });
    expect((await round()).writtenOffBy).toBe(OFFICE);
    expect(await actions(r.id)).toContain("remittance.write_off");
  });

  it("refuses before anybody has counted", async () => {
    const r = await aRound(5, 5_000);
    await expect(writeOff(r.id, OFFICE, null)).rejects.toThrow(/Count the cash in hand first/);
  });

  it("refuses when there is nothing outstanding", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 5_000, "approved", OFFICE, null, ADMIN);
    await expect(writeOff(r.id, OFFICE, null)).rejects.toThrow(/nothing outstanding/);
  });

  it("refuses to write the same shortfall off twice", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    await writeOff(r.id, OFFICE, null);
    await expect(writeOff(r.id, OFFICE, null)).rejects.toThrow(/already written off/);
  });

  it("refuses money afterwards, and names the way round", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    await writeOff(r.id, OFFICE, null);
    // Taking it would mean un-booking a loss on a day that has already closed.
    await expect(recordPayback(r.id, 500, "cash", today(), null, OFFICE))
      .rejects.toThrow(/re-count the round/);
  });

  it("lets a super admin re-count it, which is that way round, and undoes the write-off", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    await writeOff(r.id, OFFICE, null);
    // Re-counting is the documented way back in, and it clears what was given up on.
    await count(r.id, 3_500, "disputed", OFFICE, "He brought some after all", SUPER);
    // The giving-up goes with it: the office is saying the figure it wrote off was wrong.
    expect(await shaped(r.id)).toMatchObject({ counted: 3_500, written_off: 0, outstanding: 1_500 });
    const rows = (await db().collection("audit_log").where("subject", "==", `remittance:${r.id}`).get())
      .docs.map((d) => d.data());
    expect(rows.some((a) => a.details?.write_off_undone === 2_000)).toBe(true);
    // And money can go against it again.
    await recordPayback(r.id, 500, "cash", today(), null, OFFICE);
    expect(await shaped(r.id)).toMatchObject({ outstanding: 1_000 });
  });
});

describe("counting more than the round expected", () => {
  it("reports the surplus on its own, rather than leaving it to be inferred", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 5_200, "approved", OFFICE, "Extra note in the bag", ADMIN);
    expect(await shaped(r.id)).toMatchObject({ over: 200, difference: 200, outstanding: 0 });
  });

  it("reports no surplus on a round that came up short", async () => {
    const r = await aRound(5, 5_000);
    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    expect(await shaped(r.id)).toMatchObject({ over: 0, outstanding: 2_000 });
  });
});

describe("the worked example from the specification", () => {
  it("runs expected 5,000 / declared 5,000 / counted 3,000 through to reconciled", async () => {
    const r = await aRound(5, 5_000);
    expect(await shaped(r.id)).toMatchObject({ status: "pending", counted: null, outstanding: null });

    await count(r.id, 3_000, "disputed", OFFICE, null, ADMIN);
    expect(await shaped(r.id)).toMatchObject({ status: "disputed", difference: -2_000, outstanding: 2_000 });

    await recordPayback(r.id, 1_200, "cash", today(), null, OFFICE);
    expect(await shaped(r.id)).toMatchObject({ status: "disputed", outstanding: 800 });

    await recordPayback(r.id, 800, "cash", today(), null, OFFICE);
    expect(await shaped(r.id)).toMatchObject({ status: "approved", outstanding: 0 });
  });
});
