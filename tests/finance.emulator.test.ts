import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/server/db";
import * as refs from "@/lib/server/data/refs";
import { Store } from "@/lib/server/data/store";
import type { Posting } from "@/lib/server/data/types";
import { totals } from "@/lib/server/finance/entries";
import type { Range } from "@/lib/server/finance/range";
import { books, cashBook, entriesFor, officeCash, reconciliation, stream } from "@/lib/server/repositories/finance";
import { openCard } from "@/lib/server/services/cards";
import { recordExpense, voidExpense } from "@/lib/server/services/expenses";
import { handIn, decideRemittance } from "@/lib/server/services/remittances";
import { approve, decline, post } from "@/lib/server/services/savings";
import { now, today } from "@/lib/server/time";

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
    passwordHash: null, pinHash: null, lastLoginAt: null, createdAt: stamp, deletedAt: null,
  });
  await db().collection("staff").doc(String(COLLECTOR)).set({
    id: COLLECTOR, staffCode: "BG-S-0002", fullName: "Ifunanya", phone: "08030000001",
    email: "ify@example.com", role: "collector", marketId: 1, dailyTarget: 50_000,
    monthlySalary: 35_000, status: "active", passwordHash: null, pinHash: null,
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

  it("treats a hand-in as a transfer and a short one as a loss", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 10);
    const round = await handIn(COLLECTOR, 9_000, "cash", today(), null);
    await decideRemittance(round.id, "short", OFFICE, "Counted short");

    const sums = totals(await entriesFor(new Store(), ALL));
    // The 10,000 was already counted when it was collected; handing it in adds nothing.
    expect(sums.cashIn).toBe(10_000);
    expect(sums.byKind.remittance.count).toBe(1);
    // The 1,000 that did not arrive is a loss, against both cash and profit.
    expect(sums.byKind.shortage.amount).toBe(1_000);
    expect(sums.cashOut).toBe(1_000);
    expect(sums.profit).toBe(-1_000);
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

  it("puts what a collector marked beside what they handed in", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 8);
    const round = await handIn(COLLECTOR, 7_000, "cash", today(), null);
    await decideRemittance(round.id, "short", OFFICE, null);

    const rounds = await reconciliation(new Store(), ALL);
    expect(rounds).toHaveLength(1);
    expect(rounds[0]).toMatchObject({
      collector: "Ifunanya", collected: 8_000, handedIn: 7_000, difference: -1_000, status: "short",
    });
  });

  it("shows a round nobody handed in at all", async () => {
    const card = await openCard({ customerId: SAVER, dailyAmount: 1_000 }, OFFICE);
    await payIn(card.id, 5);

    const rounds = await reconciliation(new Store(), ALL);
    expect(rounds).toHaveLength(1);
    expect(rounds[0]).toMatchObject({ collected: 5_000, handedIn: null, status: "not_handed_in" });
    expect(rounds[0].difference).toBe(-5_000);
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
