import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import * as refs from "@/lib/server/data/refs";
import { Store } from "@/lib/server/data/store";
import type { Posting } from "@/lib/server/data/types";
import { totals } from "@/lib/server/finance/entries";
import type { Range } from "@/lib/server/finance/range";
import { books, cashBook, entriesFor, officeCash, owedByCollectors, reconciliation, stream } from "@/lib/server/repositories/finance";
import { openCard } from "@/lib/server/services/cards";
import { recordExpense, voidExpense } from "@/lib/server/services/expenses";
import { count, handIn, recordPayback, writeOff } from "@/lib/server/services/remittances";
import { approve, decline, post } from "@/lib/server/services/savings";
import { addDays, now, today } from "@/lib/server/time";

// The books read against a real database. The unit tests prove the arithmetic; these prove the
// right rows reach it — that a figure on screen is not quietly missing a whole source, which is
// the failure a pure test cannot see. Needs `npm run emulator`.
vi.mock("@/lib/server/mail/mailer", () => ({ isMailConfigured: () => false, sendMail: vi.fn(async () => false) }));
vi.mock("@/lib/server/mail/defer", () => ({ defer: (task: () => Promise<void>) => void task() }));

const OFFICE = 1;
const COLLECTOR = 2;
const SAVER = 1;
const ALL: Range = { from: "2020-01-01", to: "2039-12-31", label: "everything" };

const wipe = async () => {
  const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${process.env.FIREBASE_PROJECT_ID}`;
  await fetch(`${base}/databases/(default)/documents`, { method: "DELETE" });
};

async function people() {
  const stamp = now();
  await db().collection("markets").doc("1").set({ id: 1, name: "Balogun Market", lga: "Lagos Island", state: "Lagos" });
  await db().collection("staff").doc(String(OFFICE)).set({
    id: OFFICE, staffCode: "BG-S-0001", fullName: "Office", phone: "", email: "office@example.com",
    role: "super_admin", marketId: null, dailyTarget: 0, monthlySalary: null, status: "active",
    passwordHash: null, lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("staff").doc(String(COLLECTOR)).set({
    id: COLLECTOR, staffCode: "BG-S-0002", fullName: "Ifunanya", phone: "08030000001",
    email: "ify@example.com", role: "collector", marketId: 1, dailyTarget: 50_000,
    monthlySalary: 35_000, status: "active", passwordHash: null,
    lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("customers").doc(String(SAVER)).set({
    id: SAVER, code: "BG-C-0001", fullName: "Adaeze", phone: "08030000002", email: null,
    marketId: 1, collectorId: COLLECTOR, status: "active", requestedBy: null, approvedBy: OFFICE,
    approvedAt: stamp, createdAt: stamp, updatedAt: stamp, lastPostedAt: null,
  });
}

/** A collection of `days`, marked and approved, on `cardId`. */
async function payIn(cardId: number, days: number) {
  const made = await post(
    { cardId, collectorId: COLLECTOR, days, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null },
    OFFICE,
  );
  const rows = await db().collection("postings").where("cardId", "==", cardId).where("status", "==", "pending").get();
  for (const row of rows.docs) await approve((row.data() as Posting).id, OFFICE);
  return made;
}

const spend = (amount: number, day = today()) => recordExpense(
  { category: "other", amount, spentAt: day, method: "cash", payee: "Test", note: null, marketId: null, staffId: null },
  OFFICE,
);

describe("assembling the books", () => {
  beforeEach(async () => {
    await wipe();
    await people();
  });

  it("reads an empty database as zeroes rather than falling over", async () => {
    const sums = totals(await entriesFor(new Store(), ALL));
    expect(sums.entries).toBe(0);
    expect(sums.profit).toBe(0);
    expect(await officeCash(new Store())).toBe(0);
  });

  it("counts a collection as cash in and as money owed to the saver, not as income", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 5);

    const sums = totals(await entriesFor(new Store(), ALL));
    expect(sums.cashIn).toBe(5_000);
    expect(sums.earned).toBe(0); // nothing is earned until a card completes
    expect(sums.heldForSavers).toBe(5_000);
  });

  it("earns exactly one day when a card fills, and moves no cash doing it", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 31);

    const sums = totals(await entriesFor(new Store(), ALL));
    expect(sums.cashIn).toBe(31_000);
    expect(sums.earned).toBe(1_000);
    // 31,000 came in, 1,000 of it became the co-op's: 30,000 is still the saver's.
    expect(sums.heldForSavers).toBe(30_000);
    expect(sums.byKind.commission.count).toBe(1);
  });

  it("keeps a declined collection in the period it was taken, and the decline in its own", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    const made = await post(
      { cardId: card.id, collectorId: COLLECTOR, days: 3, method: "cash", channel: "collector", postedAt: now(), note: null, reference: null },
      OFFICE,
    );
    await decline(made.id, OFFICE, "Never paid");

    const rows = await entriesFor(new Store(), ALL);
    const sums = totals(rows);
    // Both halves are on the record, and they net to nothing.
    expect(sums.byKind.collection.count).toBe(1);
    expect(sums.byKind.collection_back.count).toBe(1);
    expect(sums.cashIn).toBe(3_000);
    expect(sums.cashOut).toBe(3_000);
    expect(sums.net).toBe(0);
    expect(sums.heldForSavers).toBe(0);
  });

  it("treats a hand-in as a transfer and a short count as a debt", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 10);
    const round = await handIn(COLLECTOR, 9_000, "cash", today(), null);
    await count(round.id, 9_000, "disputed", OFFICE, "Counted short", false);

    const sums = totals(await entriesFor(new Store(), ALL));
    // The 10,000 was already counted when it was collected; handing it in adds nothing.
    expect(sums.cashIn).toBe(10_000);
    expect(sums.byKind.remittance.count).toBe(1);
    // The 1,000 that did not arrive is out of the safe, but the collector owes it — so it is
    // money owed, not money lost, and profit is untouched until somebody says otherwise.
    expect(sums.byKind.shortage.amount).toBe(1_000);
    expect(sums.cashOut).toBe(1_000);
    expect(sums.owedByStaff).toBe(1_000);
    expect(sums.profit).toBe(0);
  });

  it("only takes the loss when the office writes the shortfall off", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 10);
    const round = await handIn(COLLECTOR, 9_000, "cash", today(), null);
    await count(round.id, 9_000, "disputed", OFFICE, null, false);

    const owing = totals(await entriesFor(new Store(), ALL));
    expect(owing.profit).toBe(0);
    const before = await officeCash(new Store());

    await writeOff(round.id, OFFICE, "Three weeks, nothing back");
    const after = totals(await entriesFor(new Store(), ALL));
    expect(after.byKind.write_off.amount).toBe(1_000);
    expect(after.profit).toBe(-1_000);
    expect(after.owedByStaff).toBe(0);
    // The cash left when the round was counted. Writing it off must not take it again.
    expect(await officeCash(new Store())).toBe(before);
  });

  it("books nothing at all for a round nobody has counted", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 10);
    await handIn(COLLECTOR, 9_000, "cash", today(), null);

    // The collector says they brought 9,000. Until someone counts it, it is not in the office
    // and the books must not pretend either that it arrived or that 1,000 went missing.
    const entries = await entriesFor(new Store(), ALL);
    expect(entries.some((e) => e.kind === "remittance" || e.kind === "shortage")).toBe(false);
    expect(totals(entries).profit).toBe(0);
  });

  it("books money brought back later on the day it came back", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 10);
    const round = await handIn(COLLECTOR, 9_000, "cash", today(), null);
    await count(round.id, 9_000, "disputed", OFFICE, null, false);
    await recordPayback(round.id, 600, "cash", today(), null, OFFICE);

    const sums = totals(await entriesFor(new Store(), ALL));
    // The original shortage stays exactly as it was booked — a past day's figure never moves.
    expect(sums.byKind.shortage.amount).toBe(1_000);
    expect(sums.byKind.payback.amount).toBe(600);
    // Neither one is profit or loss; what changes is how much is still owed.
    expect(sums.profit).toBe(0);
    expect(sums.owedByStaff).toBe(400);
  });

  it("reports what the collectors owe as it stands, not as the period moved it", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 10);
    const round = await handIn(COLLECTOR, 9_000, "cash", today(), null);
    await count(round.id, 9_000, "disputed", OFFICE, null, false);
    await recordPayback(round.id, 600, "cash", today(), null, OFFICE);

    expect(await owedByCollectors(new Store())).toMatchObject({ count: 1, amount: 400 });
    await recordPayback(round.id, 400, "cash", today(), null, OFFICE);
    expect(await owedByCollectors(new Store())).toMatchObject({ count: 0, amount: 0 });
  });

  it("picks an expense up, and drops it again when it is voided", async () => {
    const made = await spend(60_000);
    const withIt = totals(await entriesFor(new Store(), ALL));
    expect(withIt.spent).toBe(60_000);
    expect(withIt.profit).toBe(-60_000);

    await voidExpense(made.id, OFFICE, "Recorded twice");
    expect(totals(await entriesFor(new Store(), ALL)).spent).toBe(0);
    // Voided, never deleted: the row and its reference stay on the books.
    const row = await refs.expenses().doc(String(made.id)).get();
    expect(row.data()?.status).toBe("voided");
    expect(row.data()?.reference).toBe(made.reference);
  });

  it("leaves out anything dated outside the range", async () => {
    await spend(5_000, "2026-02-15");
    await spend(7_000, "2026-06-15");
    const february: Range = { from: "2026-02-01", to: "2026-02-28", label: "Feb" };
    expect(totals(await entriesFor(new Store(), february)).spent).toBe(5_000);
    expect(totals(await entriesFor(new Store(), ALL)).spent).toBe(12_000);
  });

  it("refuses to date an expense in the future", async () => {
    await expect(spend(1_000, "2039-01-01")).rejects.toThrow(/future/i);
  });

  it("takes every expense off the office cash", async () => {
    const before = await officeCash(new Store());
    await spend(4_500);
    expect(await officeCash(new Store())).toBe(before - 4_500);
  });

  it("ends the stream's running balance at the office cash", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 4);
    await spend(2_000);

    const page = await stream(new Store(), ALL, 1, 100);
    expect(page.entries.length).toBeGreaterThan(0);
    // Newest first, so the top row is where the money stands now.
    expect(page.entries[0].balance).toBe(await officeCash(new Store()));
  });

  it("pages without dropping or repeating a row", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 3);
    await spend(1_000);
    await spend(2_000);

    const all = await entriesFor(new Store(), ALL);
    const seen: string[] = [];
    for (let page = 1; page <= Math.ceil(all.length / 2); page += 1) {
      const got = await stream(new Store(), ALL, page, 2);
      for (const row of got.entries) seen.push(`${row.source}:${row.sourceId}:${row.kind}`);
    }
    expect(seen.length).toBe(all.length);
    expect(new Set(seen).size).toBe(all.length);
  });

  it("closes the cash book where the office cash says it should", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 500 }, OFFICE);
    await payIn(card.id, 6);
    await spend(1_500);

    const book = await cashBook(new Store(), ALL);
    expect(book.days.length).toBeGreaterThan(0);
    expect(book.days[0].closing).toBe(await officeCash(new Store()));
  });

  it("puts what a collector marked beside what the office counted", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 8);
    const round = await handIn(COLLECTOR, 7_000, "cash", today(), null);
    await count(round.id, 7_000, "disputed", OFFICE, null, false);

    const rounds = await reconciliation(new Store(), ALL);
    expect(rounds).toHaveLength(1);
    expect(rounds[0]).toMatchObject({
      collector: "Ifunanya", collected: 8_000, counted: 7_000, difference: -1_000,
      outstanding: 1_000, paidBack: 0, status: "disputed",
    });
  });

  it("reports no difference at all on a round nobody has counted", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 8);
    await handIn(COLLECTOR, 7_000, "cash", today(), null);

    const rounds = await reconciliation(new Store(), ALL);
    // Not -1,000, and not zero: nobody has looked at it, so there is no figure to report.
    expect(rounds[0]).toMatchObject({ counted: null, difference: null, outstanding: null, status: "pending" });
  });

  it("shows a round nobody handed in at all", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 5);

    const rounds = await reconciliation(new Store(), ALL);
    expect(rounds).toHaveLength(1);
    expect(rounds[0]).toMatchObject({ collected: 5_000, counted: null, status: "not_handed_in" });
    // It used to read as a full 5,000 shortfall, worked out from a figure that was never there.
    expect(rounds[0].difference).toBe(null);
  });

  it("compares the period against the one before it", async () => {
    const got = await books(new Store(), { from: "2026-02-01", to: "2026-02-28", label: "Feb" });
    expect(got.range.from).toBe("2026-02-01");
    expect(typeof got.before.profit).toBe("number");
    expect(typeof got.officeCash).toBe("number");
    expect(typeof got.collectorFloat).toBe("number");
  });
});

describe("the whole of a card, through the books", () => {
  beforeAll(async () => {
    await wipe();
    await people();
  });

  it("leaves the co-op one day and nothing unexplained", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 31);
    await spend(400);

    const sums = totals(await entriesFor(new Store(), ALL));
    expect(sums.cashIn).toBe(31_000);
    expect(sums.cashOut).toBe(400);
    expect(sums.earned).toBe(1_000);
    expect(sums.spent).toBe(400);
    expect(sums.profit).toBe(600);
    expect(sums.heldForSavers).toBe(30_000);

    // The float holds all of it: the collector has handed nothing in.
    const got = await books(new Store(), ALL);
    expect(got.collectorFloat).toBe(31_000);
    expect(got.officeCash).toBe(-400); // spent before any cash reached the office
  });
});

describe("loan aging, dormant money, and per-market profit", () => {
  beforeEach(async () => {
    await wipe();
    await db().collection("markets").doc("1").set({ id: 1, name: "Balogun Market", lga: "Lagos Island", state: "Lagos" });
    await db().collection("markets").doc("2").set({ id: 2, name: "Oyingbo Market", lga: "Lagos Mainland", state: "Lagos" });
    await people();
  });

  /** Writes a loan doc directly, so its disbursement date can be set to an arbitrary point in
   * the past without waiting for real time to pass. */
  async function loan(id: number, customerId: number, termMonths: number, disbursedDaysAgo: number, balance: number) {
    const disbursedAt = addDays(today(), -disbursedDaysAgo);
    await db().collection("loans").doc(String(id)).set({
      id, reference: `LN-TEST-${id}`, kind: "micro_credit", customerId, amount: balance, interestRate: 4,
      termMonths, purpose: null, itemDescription: null, itemCost: null, status: "active", balance,
      createdBy: OFFICE, decidedBy: OFFICE, decidedAt: disbursedAt, disbursedAt, createdAt: disbursedAt,
      kyc: null, repayments: [],
    });
  }

  it("buckets a loan by how far it has gone past its due date", async () => {
    // A 1-month loan disbursed 100 days ago is 70 days (roughly) past a due date 30 days in —
    // comfortably into "over 60", without pinning the test to an exact day count.
    await loan(1, SAVER, 1, 10, 50_000); // due in ~20 days: not due yet
    await loan(2, SAVER, 1, 40, 40_000); // ~10 days over
    await loan(3, SAVER, 1, 75, 30_000); // ~45 days over
    await loan(4, SAVER, 1, 120, 20_000); // ~90 days over

    const buckets = (await books(new Store(), ALL)).loanAging;
    const by = Object.fromEntries(buckets.map((b) => [b.key, b]));
    expect(by.not_due.count).toBe(1);
    expect(by.not_due.amount).toBe(50_000);
    expect(by.due_30.count).toBe(1);
    expect(by.due_60.count).toBe(1);
    expect(by.due_over.count).toBe(1);
    expect(by.due_over.amount).toBe(20_000);
  });

  it("leaves out anything that is not an active, disbursed loan", async () => {
    await loan(1, SAVER, 1, 400, 10_000);
    await db().collection("loans").doc("1").update({ status: "repaid" });
    const buckets = (await books(new Store(), ALL)).loanAging;
    expect(buckets.every((b) => b.count === 0)).toBe(true);
  });

  it("finds a card nobody has touched in 90 days, and leaves a fresh one alone", async () => {
    const stale = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(stale.id, 5); // ₦5,000 paid in, less the one day it would be charged on a
    // withdrawal right now — the same rule availableNow applies everywhere else.
    await db().collection("cards").doc(String(stale.id)).update({
      lastPaidAt: addDays(today(), -120), openedOn: addDays(today(), -150),
    });

    const fresh = await openCard({ customerId: SAVER, dailyAmount: 500 }, OFFICE);
    await payIn(fresh.id, 2); // touched today, not dormant

    const dormant = (await books(new Store(), ALL)).dormant;
    expect(dormant.count).toBe(1);
    expect(dormant.amount).toBe(4_000);
    expect(dormant.longestDays).toBeGreaterThanOrEqual(120);
  });

  it("does not count an untouched card that never had anything paid onto it", async () => {
    const empty = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await db().collection("cards").doc(String(empty.id)).update({ openedOn: addDays(today(), -200) });
    const dormant = (await books(new Store(), ALL)).dormant;
    expect(dormant.count).toBe(0);
  });

  it("attributes a commission and an expense to the right market, and nets them", async () => {
    // Market 1's saver completes a card: ₦1,000 earned, attributed to market 1.
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 31);
    // An expense tagged to market 1 directly.
    await spend(300);
    await db().collection("expenses").get().then(async (snap) => {
      for (const doc of snap.docs) await doc.ref.update({ marketId: 1 });
    });

    const byMarket = (await books(new Store(), ALL)).byMarket;
    const market1 = byMarket.find((m) => m.marketId === 1);
    expect(market1).toBeDefined();
    expect(market1!.earned).toBe(1_000);
    expect(market1!.spent).toBe(300);
    expect(market1!.profit).toBe(700);
  });

  it("shows SMS cost as an estimate, separate from what was actually spent", async () => {
    await db().collection("settings").doc("sms_unit_cost").set({ value: "4" });
    await db().collection("messages").doc("1").set({
      id: 1, channel: "sms", audience: "all_savers", body: "Test", sentBy: OFFICE,
      status: "queued", units: 100, createdAt: now(),
    });
    await spend(1_000); // a real expense, which must not be touched by the SMS estimate

    const got = await books(new Store(), ALL);
    expect(got.sms).toEqual({ units: 100, unitCost: 4, estimate: 400 });
    // The estimate is never folded into what was actually spent or into profit.
    expect(got.spent).toBe(1_000);
  });
});
