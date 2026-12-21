import "server-only";
import { AggregateField } from "firebase-admin/firestore";
import * as refs from "../data/refs";
import { sum, type Store } from "../data/store";
import { stands, type Expense, type Loan, type Posting } from "../data/types";
import { byDay, compareEntries, entry, runningCash, totals, type Entry, type Totals } from "../finance/entries";
import { at19, endOf, previous, startOf, within, type Range } from "../finance/range";
import { flat } from "../interest";
import { isOpen } from "./cards";

// The books, assembled. One builder per place money is recorded, each turning its rows into the
// same Entry shape, then merged and sorted once.
//
// Only collections touch Firestore: the ledger grows without end, so it is always queried.
// Everything else — withdrawals, loans with their repayments inside them, remittances, cards,
// expenses — is already loaded whole by Store on every request, so filtering those by date is
// free and happens in memory.

const name = async (store: Store, id: number | null) =>
  (id === null ? null : (await store.staffById()).get(id)?.fullName) ?? null;

// ---------- collections: the only query ----------

/**
 * Every collection taken in the range, whatever became of it since.
 *
 * Deliberately not filtered by status. The cash arrived when the collector took it — approval
 * only fills the boxes — so a posting declined later still belongs to the day it was taken.
 * Leaving it out instead would mean a period that had already been reported quietly restated
 * itself the next time anyone looked. The decline shows up as its own dated entry below.
 */
async function collections(store: Store, range: Range): Promise<Entry[]> {
  const page = await refs.postings()
    .where("postedAt", ">=", startOf(range.from))
    .where("postedAt", "<=", endOf(range.to))
    .orderBy("postedAt", "desc")
    .get();

  const rows = page.docs.map((doc) => doc.data() as Posting);
  const customers = await store.customersById();
  const staff = await store.staffById();
  return rows.map((p) => entry("collection", p.amount, {
    at: p.postedAt,
    source: "postings",
    sourceId: p.id,
    reference: p.reference,
    party: customers.get(p.customerId)?.fullName ?? null,
    staff: staff.get(p.collectorId)?.fullName ?? null,
    staffId: p.collectorId,
    marketId: customers.get(p.customerId)?.marketId ?? null,
    status: p.status,
  }));
}

/**
 * A collection declined or reversed inside the range, dated by the decision rather than by when
 * the money was taken — so the period that reported it keeps its figure, and the correction
 * lands in the period it was actually made.
 *
 * Rows written before `decidedAt` existed carry null and are left out: there is no honest date
 * to give them, and inventing one would move money between periods.
 */
async function takenBack(store: Store, range: Range): Promise<Entry[]> {
  const page = await refs.postings()
    .where("decidedAt", ">=", startOf(range.from))
    .where("decidedAt", "<=", endOf(range.to))
    .get();
  const customers = await store.customersById();
  const staff = await store.staffById();
  return page.docs.map((doc) => doc.data() as Posting)
    .filter((p) => !stands(p.status))
    .map((p) => entry("collection_back", p.amount, {
      at: p.decidedAt!,
      source: "postings",
      sourceId: p.id,
      reference: p.reference,
      party: customers.get(p.customerId)?.fullName ?? null,
      staff: p.approvedBy === null ? null : (staff.get(p.approvedBy)?.fullName ?? null),
      staffId: p.approvedBy,
      marketId: customers.get(p.customerId)?.marketId ?? null,
      status: p.status,
    }));
}

// ---------- the day the co-op keeps ----------

/**
 * Read from `cards`, not from `commissions` — that is where `commissionTakenAt` lives, and it
 * is what commissionTotal() already reads, so the two cannot disagree.
 */
async function commissions(store: Store, range: Range): Promise<Entry[]> {
  const customers = await store.customersById();
  const staff = await store.staffById();
  return (await store.cards())
    .filter((card) => within(range, card.commissionTakenAt))
    .map((card) => entry("commission", card.commissionAmount, {
      at: card.commissionTakenAt!,
      source: "cards",
      sourceId: card.id,
      reference: card.cardNo,
      party: customers.get(card.customerId)?.fullName ?? null,
      staff: null,
      staffId: null,
      marketId: customers.get(card.customerId)?.marketId ?? null,
      status: card.status,
    }))
    .concat((await store.withdrawals())
      // Declining a payout gives the day back; the card is rewritten, so this is the only trace.
      .filter((w) => w.status === "declined" && w.commissionAmount > 0 && within(range, w.decidedAt))
      .map((w) => entry("commission_back", w.commissionAmount, {
        at: w.decidedAt!,
        source: "withdrawals",
        sourceId: w.id,
        reference: w.reference,
        party: customers.get(w.customerId)?.fullName ?? null,
        staff: w.decidedBy === null ? null : (staff.get(w.decidedBy)?.fullName ?? null),
        staffId: w.decidedBy,
        marketId: customers.get(w.customerId)?.marketId ?? null,
        status: w.status,
      })));
}

// ---------- money out ----------

async function payouts(store: Store, range: Range): Promise<Entry[]> {
  const customers = await store.customersById();
  const staff = await store.staffById();
  // There is no `paidAt`; paying sets `decidedAt` again, so that is the date of the payment.
  return (await store.withdrawals())
    .filter((w) => w.status === "paid" && within(range, w.decidedAt))
    .map((w) => entry("payout", w.amount, {
      at: w.decidedAt!,
      source: "withdrawals",
      sourceId: w.id,
      reference: w.reference,
      party: customers.get(w.customerId)?.fullName ?? null,
      staff: w.decidedBy === null ? null : (staff.get(w.decidedBy)?.fullName ?? null),
      staffId: w.decidedBy,
      marketId: customers.get(w.customerId)?.marketId ?? null,
      status: w.status,
    }));
}

async function lending(store: Store, range: Range): Promise<Entry[]> {
  const customers = await store.customersById();
  const staff = await store.staffById();
  const loans = await store.loans();
  const out: Entry[] = [];

  for (const loan of loans) {
    const shell = {
      source: "loans" as const,
      sourceId: loan.id,
      reference: loan.reference,
      party: customers.get(loan.customerId)?.fullName ?? null,
      marketId: customers.get(loan.customerId)?.marketId ?? null,
      status: loan.status,
    };
    if (loan.disbursedAt !== null && within(range, loan.disbursedAt)) {
      const who = await name(store, loan.decidedBy ?? loan.createdBy);
      out.push(entry("loan_out", loan.amount, {
        ...shell, at: loan.disbursedAt, staff: who, staffId: loan.decidedBy ?? loan.createdBy,
      }));
      // What the loan will earn, charged the day it went out — the same moment disburse()
      // writes balance = amount + interest.
      const interest = flat(loan.amount, loan.interestRate);
      if (interest > 0) {
        out.push(entry("interest", interest, {
          ...shell, at: loan.disbursedAt, staff: who, staffId: loan.decidedBy ?? loan.createdBy,
        }));
      }
    }
    for (const paid of loan.repayments) {
      if (!within(range, paid.paidAt)) continue;
      out.push(entry("repayment", paid.amount, {
        ...shell,
        at: paid.paidAt,
        sourceId: paid.id,
        staff: paid.collectorId === null ? "Office" : (staff.get(paid.collectorId)?.fullName ?? "Office"),
        staffId: paid.collectorId,
      }));
    }
  }
  return out;
}

// ---------- cash reaching the office ----------

async function handIns(store: Store, range: Range): Promise<Entry[]> {
  const staff = await store.staffById();
  const out: Entry[] = [];
  for (const r of await store.remittances()) {
    // A pending hand-in has not reached the office yet; `confirmedAt` is when it did.
    if (r.confirmedAt === null || !within(range, r.confirmedAt)) continue;
    const shell = {
      at: r.confirmedAt,
      source: "remittances" as const,
      sourceId: r.id,
      reference: r.reference,
      party: (await store.marketsById()).get(r.marketId)?.name ?? null,
      staff: staff.get(r.collectorId)?.fullName ?? null,
      staffId: r.collectorId,
      marketId: r.marketId,
      status: r.status,
    };
    out.push(entry("remittance", r.handedIn, shell));
    // Less came in than the round added up to. Without this the difference leaves no trace.
    const missing = r.expected - r.handedIn;
    if (missing > 0 && r.status !== "confirmed") out.push(entry("shortage", missing, shell));
  }
  return out;
}

// ---------- what the co-op spends ----------

const spent = (e: Expense) => e.status === "recorded";

async function spending(store: Store, range: Range): Promise<Entry[]> {
  const staff = await store.staffById();
  return (await store.expenses())
    .filter((e) => spent(e) && within(range, e.spentAt))
    .map((e) => entry("expense", e.amount, {
      // Expenses carry a day, not a time; the end of the day keeps them with the other entries.
      at: endOf(e.spentAt),
      source: "expenses",
      sourceId: e.id,
      reference: e.reference,
      party: e.payee ?? e.category,
      staff: staff.get(e.createdBy)?.fullName ?? null,
      staffId: e.staffId,
      marketId: e.marketId,
      status: e.category,
    }));
}

// ---------- the whole range, as one sorted list ----------

export async function entriesFor(store: Store, range: Range): Promise<Entry[]> {
  const parts = await Promise.all([
    collections(store, range),
    takenBack(store, range),
    commissions(store, range),
    payouts(store, range),
    lending(store, range),
    handIns(store, range),
    spending(store, range),
  ]);
  return parts.flat()
    .map((row) => ({ ...row, at: at19(row.at) }))
    .sort(compareEntries);
}

/**
 * Office cash as it stands: what has been handed in and repaid, less what has gone out. Not the
 * same as "all the money" — a collector's float is still in their pocket and is counted
 * separately, because this figure has to reconcile to the safe and the bank.
 */
export async function officeCash(store: Store): Promise<number> {
  // Any round the office has decided on — a short one still delivered what did arrive, and
  // counting only "confirmed" would leave that money out of the safe it is sitting in.
  const confirmed = (await store.remittances()).filter((r) => r.status !== "pending");
  const repaid = sum(await store.loans(), (l) => sum(l.repayments, (r) => r.amount));
  const paidOut = sum((await store.withdrawals()).filter((w) => w.status === "paid"), (w) => w.amount);
  const lent = sum((await store.loans()).filter((l) => l.disbursedAt !== null), (l) => l.amount);
  const costs = sum((await store.expenses()).filter(spent), (e) => e.amount);
  return sum(confirmed, (r) => r.handedIn) + repaid - paidOut - lent - costs;
}

/**
 * What the collectors are between them still holding: everything they have marked that still
 * stands, less everything the office has confirmed receiving. Reconciles to counting the cash
 * in their pockets, which is the only reason to keep it apart from office cash.
 *
 * A sum over the whole ledger, so it is an aggregate rather than a read of every document.
 */
export async function collectorFloat(store: Store): Promise<number> {
  const marked = await Promise.all(["pending", "approved"].map((status) =>
    refs.postings().where("status", "==", status)
      .aggregate({ total: AggregateField.sum("amount") }).get()
      .then((snap) => snap.data().total ?? 0)));
  // Once a round is decided the collector is clear of the whole of it — what they handed over
  // is the office's, and anything missing is a loss, not still in their pocket. So the float is
  // what the undecided rounds were worth, which is `expected` on everything already settled
  // taken off everything ever marked.
  const handed = sum((await store.remittances()).filter((r) => r.status !== "pending"), (r) => r.expected);
  // Not clamped at zero: if the office has confirmed more than the collectors ever marked,
  // something is wrong with the records and hiding it behind a 0 would be the worst answer.
  return marked.reduce((a, b) => a + b, 0) - handed;
}

export interface Books extends Totals {
  range: Range;
  /** The same figures for the period just before, so a screen can say "up from". */
  before: Pick<Totals, "earned" | "spent" | "profit" | "cashIn" | "cashOut" | "net">;
  officeCash: number;
  collectorFloat: number;
  heldForSavers: number;
  loansOutstanding: number;
}

export async function books(store: Store, range: Range): Promise<Books> {
  const [rows, earlier] = await Promise.all([
    entriesFor(store, range),
    entriesFor(store, previous(range)),
  ]);
  const sums = totals(rows);
  const was = totals(earlier);
  const cards = await store.cards();
  const loans = await store.loans();
  return {
    ...sums,
    range,
    before: { earned: was.earned, spent: was.spent, profit: was.profit, cashIn: was.cashIn, cashOut: was.cashOut, net: was.net },
    officeCash: await officeCash(store),
    collectorFloat: await collectorFloat(store),
    // The standing position, not the period's movement: what savers hold on running cards.
    heldForSavers: sum(cards.filter(isOpen), (c) => c.dailyAmount * c.daysPaid - c.commissionAmount - c.withdrawnAmount),
    loansOutstanding: sum(loans.filter((l: Loan) => l.status === "active"), (l) => l.balance),
  };
}

/** One page of the stream, with the running cash balance already worked out for each row. */
export async function stream(store: Store, range: Range, page: number, perPage: number) {
  const rows = await entriesFor(store, range);
  const closing = await officeCash(store);
  const balances = runningCash(rows, closing);
  const size = Math.max(1, Math.min(perPage, 500));
  const start = Math.max(0, (page - 1) * size);
  return {
    range,
    total: rows.length,
    page,
    pages: Math.max(1, Math.ceil(rows.length / size)),
    totals: totals(rows),
    entries: rows.slice(start, start + size).map((row, i) => ({ ...row, balance: balances[start + i] })),
  };
}

/** The cash book: one row a day, each opening where the last one closed. */
export async function cashBook(store: Store, range: Range) {
  const rows = await entriesFor(store, range);
  const closing = await officeCash(store);
  const moved = rows.reduce((a, r) => a + r.cash, 0);
  // Work the opening balance back from where the period ends, so the last row ties to today.
  return { range, days: byDay([...rows].reverse(), closing - moved).reverse(), closing };
}

export interface Round {
  collector: string | null;
  collectorId: number;
  market: string | null;
  day: string;
  collected: number;
  handedIn: number | null;
  difference: number;
  status: string;
}

/**
 * What each collector marked on a round against what they handed in. Both halves already exist;
 * nothing in the console has ever put them side by side, which is the only way a shortfall shows
 * up on the day rather than at month end.
 */
export async function reconciliation(store: Store, range: Range): Promise<Round[]> {
  const pages = await Promise.all(["pending", "approved"].map((status) =>
    refs.postings()
      .where("status", "==", status)
      .where("postedDay", ">=", range.from)
      .where("postedDay", "<=", range.to)
      .get()));
  const marked = new Map<string, number>();
  for (const page of pages) {
    for (const doc of page.docs) {
      const p = doc.data() as Posting;
      const key = `${p.collectorId}_${p.postedDay}`;
      marked.set(key, (marked.get(key) ?? 0) + p.amount);
    }
  }

  const staff = await store.staffById();
  const markets = await store.marketsById();
  const handed = new Map((await store.remittances())
    .filter((r) => r.roundDate >= range.from && r.roundDate <= range.to)
    .map((r) => [`${r.collectorId}_${r.roundDate}`, r]));

  const keys = new Set([...marked.keys(), ...handed.keys()]);
  return [...keys].map((key) => {
    const [id, day] = key.split("_");
    const collectorId = Number(id);
    const round = handed.get(key);
    const collected = marked.get(key) ?? 0;
    const handedIn = round ? round.handedIn : null;
    return {
      collector: staff.get(collectorId)?.fullName ?? null,
      collectorId,
      market: markets.get(round?.marketId ?? staff.get(collectorId)?.marketId ?? 0)?.name ?? null,
      day,
      collected,
      handedIn,
      difference: (handedIn ?? 0) - collected,
      status: round ? round.status : "not_handed_in",
    };
  }).sort((a, b) => b.day.localeCompare(a.day) || (a.collector ?? "").localeCompare(b.collector ?? ""));
}
