import "server-only";
import { AggregateField } from "firebase-admin/firestore";
import { availableNow } from "../cards";
import { smsUnitCost } from "../config";
import * as refs from "../data/refs";
import { sum, type Store } from "../data/store";
import { normalise, stands, type Expense, type Loan, type Posting } from "../data/types";
import { byDay, compareEntries, entry, runningCash, totals, type Entry, type Totals } from "../finance/entries";
import { at19, endOf, previous, startOf, within, type Range } from "../finance/range";
import { flat } from "../interest";
import { addDays, addMonths, daysBetween, today } from "../time";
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
  const markets = await store.marketsById();
  const out: Entry[] = [];
  for (const raw of await store.remittances()) {
    const r = normalise(raw);
    // Cash reaches the books when the office counts it, not when the collector says they
    // brought it. A round nobody has counted is not money in the office.
    const at = r.countedAt ?? r.confirmedAt;
    if (r.counted === null || at === null || !within(range, at)) continue;
    const shell = {
      at,
      source: "remittances" as const,
      sourceId: r.id,
      reference: r.reference,
      party: markets.get(r.marketId)?.name ?? null,
      staff: staff.get(r.collectorId)?.fullName ?? null,
      staffId: r.collectorId,
      marketId: r.marketId,
      status: r.status,
    };
    out.push(entry("remittance", r.counted, shell));
    // Less was counted than the round added up to. Booked on the day it was counted, with no
    // condition on the status: a gap that only appears when a status permits it is a gap the
    // status can hide. It is a DEBT, not a loss — the collector owes it, and what comes back
    // is its own entry on the day it comes back.
    const missing = r.expected - r.counted;
    if (missing > 0) out.push(entry("shortage", missing, shell));
    // The office gave up on the rest. This is the only point a shortfall reaches profit, and it
    // moves no cash: the money left the books when the shortage above was counted.
    if (r.writtenOff > 0 && r.writtenOffAt !== null && within(range, r.writtenOffAt)) {
      out.push(entry("write_off", r.writtenOff, { ...shell, at: r.writtenOffAt }));
    }
  }
  // Money a collector brought back after a short round, each instalment on its own day.
  for (const p of await store.remittancePaybacks()) {
    const round = (await store.remittances()).find((r) => r.id === p.remittanceId);
    const at = endOf(p.paidOn);
    if (!within(range, at)) continue;
    out.push(entry("payback", p.amount, {
      at,
      source: "remittance_paybacks" as const,
      sourceId: p.id,
      reference: round?.reference ?? null,
      party: round ? (markets.get(round.marketId)?.name ?? null) : null,
      staff: round ? (staff.get(round.collectorId)?.fullName ?? null) : null,
      staffId: round?.collectorId ?? null,
      marketId: round?.marketId ?? null,
      status: "approved",
    }));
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
  // Worked out from the raw documents, NOT from the entries — and the cash book's opening
  // balance and the stream's running balance are both worked back from this one figure. Any
  // money movement added to the ledger has to be added here too, or three screens quietly
  // disagree. (A write-off is not one: it moves no cash, by design.)
  //
  // Every round that has been counted, whatever the office then called it. Status is a
  // judgement; cash in the safe is not, and a disputed round still delivered what did arrive.
  const counted = (await store.remittances()).filter((r) => r.counted !== null);
  const broughtBack = sum(await store.remittancePaybacks(), (p) => p.amount);
  const repaid = sum(await store.loans(), (l) => sum(l.repayments, (r) => r.amount));
  const paidOut = sum((await store.withdrawals()).filter((w) => w.status === "paid"), (w) => w.amount);
  const lent = sum((await store.loans()).filter((l) => l.disbursedAt !== null), (l) => l.amount);
  const costs = sum((await store.expenses()).filter(spent), (e) => e.amount);
  return sum(counted, (r) => r.counted!) + broughtBack + repaid - paidOut - lent - costs;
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
  // Once a round has been COUNTED the collector is clear of the whole of it — what they handed
  // over is the office's, and anything missing is a loss, not still in their pocket. So the
  // float is what the uncounted rounds were worth: `expected` on everything already counted
  // taken off everything ever marked.
  //
  // Deliberately not net of paybacks. Subtracting `counted + paid_back` would make this read as
  // if the collector were still holding money they are not. What a short round still owes is a
  // debt, not float, and has its own figure: owedByCollectors() above.
  const handed = sum((await store.remittances()).filter((r) => r.counted !== null), (r) => r.expected);
  // Not clamped at zero: if the office has confirmed more than the collectors ever marked,
  // something is wrong with the records and hiding it behind a 0 would be the worst answer.
  return marked.reduce((a, b) => a + b, 0) - handed;
}

export interface AgingBucket {
  key: "not_due" | "due_30" | "due_60" | "due_over";
  label: string;
  count: number;
  amount: number;
}

/**
 * Which running loans have gone past their date, bucketed by how far over. Nothing in the
 * console has ever shown this — the due date is computable today from fields that already
 * exist (`disbursedAt` + `termMonths`), it has simply never been worked out and surfaced.
 */
export async function loanAging(store: Store): Promise<AgingBucket[]> {
  const buckets: Record<AgingBucket["key"], AgingBucket> = {
    not_due: { key: "not_due", label: "Not yet due", count: 0, amount: 0 },
    due_30: { key: "due_30", label: "1–30 days over", count: 0, amount: 0 },
    due_60: { key: "due_60", label: "31–60 days over", count: 0, amount: 0 },
    due_over: { key: "due_over", label: "Over 60 days over", count: 0, amount: 0 },
  };
  const now = today();
  for (const loan of await store.loans()) {
    if (loan.status !== "active" || loan.disbursedAt === null) continue;
    const due = addMonths(loan.disbursedAt, loan.termMonths);
    const over = due < now ? daysBetween(due, now) : 0;
    const bucket = over === 0 ? buckets.not_due : over <= 30 ? buckets.due_30 : over <= 60 ? buckets.due_60 : buckets.due_over;
    bucket.count += 1;
    bucket.amount += loan.balance;
  }
  return Object.values(buckets);
}

export interface OwedByCollectors {
  count: number;
  amount: number;
  /** How long the oldest unsettled round has been owing, for "oldest N days" on the screen. */
  oldestDays: number;
}

/**
 * What the collectors owe between them right now — rounds counted short, less what has come back
 * and less anything written off.
 *
 * `Totals.owedByStaff` is the period's *movement*; this is the balance as it stands, which is
 * what the office actually chases. Same split as `heldForSavers`, which `books()` likewise
 * overwrites with the standing position.
 */
export async function owedByCollectors(store: Store): Promise<OwedByCollectors> {
  const back = new Map<number, number>();
  for (const p of await store.remittancePaybacks()) {
    back.set(p.remittanceId, (back.get(p.remittanceId) ?? 0) + p.amount);
  }
  let count = 0;
  let amount = 0;
  let oldestDays = 0;
  for (const raw of await store.remittances()) {
    const r = normalise(raw);
    if (r.counted === null) continue; // nobody has counted it, so nothing is owed yet
    const owed = r.expected - r.counted - (back.get(r.id) ?? 0) - r.writtenOff;
    if (owed <= 0) continue;
    count += 1;
    amount += owed;
    oldestDays = Math.max(oldestDays, daysBetween(r.roundDate, today()));
  }
  return { count, amount, oldestDays };
}

export interface Dormant {
  count: number;
  amount: number;
  /** How long the longest-untouched one has sat, for "longest N months" on the screen. */
  longestDays: number;
}

/**
 * Cards with money on them that nobody has come back for in 90 days. Surfacing this changes no
 * rule — the open question in context.md about what happens to a card like this is still
 * open — it only stops the figure being invisible while that is decided.
 */
export async function dormantMoney(store: Store): Promise<Dormant> {
  const cutoff = addDays(today(), -90);
  let count = 0;
  let amount = 0;
  let longestDays = 0;
  for (const card of await store.cards()) {
    if (!isOpen(card)) continue;
    const lastTouched = card.lastPaidAt ?? card.openedOn;
    if (lastTouched >= cutoff) continue; // touched inside the last 90 days
    const held = availableNow(card);
    if (held <= 0) continue; // nothing sitting on it either way
    count += 1;
    amount += held;
    longestDays = Math.max(longestDays, daysBetween(lastTouched, today()));
  }
  return { count, amount, longestDays };
}

export interface MarketProfit {
  marketId: number;
  market: string;
  earned: number;
  spent: number;
  profit: number;
}

/**
 * What was earned in each market in the period, less what it cost to run — every entry
 * already carries the market it belongs to (a collection's saver, a commission's card, an
 * expense's own tag), so this is a grouping of rows `books()` has already read, not a second
 * pass over the ledger.
 */
function groupByMarket(rows: Entry[], markets: Map<number, { name: string }>): MarketProfit[] {
  const by = new Map<number, { earned: number; spent: number }>();
  for (const row of rows) {
    if (row.marketId === null) continue;
    const slot = by.get(row.marketId) ?? { earned: 0, spent: 0 };
    if (row.income > 0) slot.earned += row.income;
    if (row.income < 0) slot.spent -= row.income;
    by.set(row.marketId, slot);
  }
  return [...by.entries()]
    .map(([marketId, { earned, spent }]) => ({
      marketId, market: markets.get(marketId)?.name ?? "—", earned, spent, profit: earned - spent,
    }))
    .sort((a, b) => b.profit - a.profit);
}

/**
 * What SMS would cost if it were ever sent. No provider is wired — `queueMessage` writes a
 * row and stops there — so this is deliberately never folded into `spent` or `profit`:
 * booking it as a real expense would record money that never left the co-op. The day a provider
 * exists, this number becomes an ordinary expense and the estimate goes away.
 */
async function smsEstimate(range: Range) {
  const [unitCost, result] = await Promise.all([
    smsUnitCost(),
    refs.messages()
      .where("channel", "==", "sms")
      .where("createdAt", ">=", startOf(range.from))
      .where("createdAt", "<=", endOf(range.to))
      .aggregate({ units: AggregateField.sum("units") })
      .get(),
  ]);
  const units = result.data().units ?? 0;
  return { units, unitCost, estimate: units * unitCost };
}

export interface Books extends Totals {
  range: Range;
  /** The same figures for the period just before, so a screen can say "up from". */
  before: Pick<Totals, "earned" | "spent" | "profit" | "cashIn" | "cashOut" | "net">;
  officeCash: number;
  collectorFloat: number;
  heldForSavers: number;
  loansOutstanding: number;
  /** The standing balance, not the period's movement — see owedByCollectors(). */
  owedByCollectors: OwedByCollectors;
  loanAging: AgingBucket[];
  dormant: Dormant;
  byMarket: MarketProfit[];
  sms: { units: number; unitCost: number; estimate: number };
}

export async function books(store: Store, range: Range): Promise<Books> {
  const [rows, earlier, markets, sms] = await Promise.all([
    entriesFor(store, range),
    entriesFor(store, previous(range)),
    store.marketsById(),
    smsEstimate(range),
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
    owedByCollectors: await owedByCollectors(store),
    loanAging: await loanAging(store),
    dormant: await dormantMoney(store),
    byMarket: groupByMarket(rows, markets),
    sms,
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
  /** What the office counted. Null until someone did — which is not the same as zero. */
  counted: number | null;
  paidBack: number;
  writtenOff: number;
  /** Null until counted, so no screen can read a verdict out of arithmetic. */
  difference: number | null;
  outstanding: number | null;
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
    .map(normalise)
    .filter((r) => r.roundDate >= range.from && r.roundDate <= range.to)
    .map((r) => [`${r.collectorId}_${r.roundDate}`, r]));
  const back = new Map<number, number>();
  for (const p of await store.remittancePaybacks()) {
    back.set(p.remittanceId, (back.get(p.remittanceId) ?? 0) + p.amount);
  }

  const keys = new Set([...marked.keys(), ...handed.keys()]);
  return [...keys].map((key) => {
    const [id, day] = key.split("_");
    const collectorId = Number(id);
    const round = handed.get(key);
    const collected = marked.get(key) ?? 0;
    const counted = round ? round.counted : null;
    const paidBack = round ? (back.get(round.id) ?? 0) : 0;
    return {
      collector: staff.get(collectorId)?.fullName ?? null,
      collectorId,
      market: markets.get(round?.marketId ?? staff.get(collectorId)?.marketId ?? 0)?.name ?? null,
      day,
      collected,
      counted,
      paidBack,
      writtenOff: round?.writtenOff ?? 0,
      // Null, not a full-size shortfall worked out from a missing figure: `(handedIn ?? 0) -
      // collected` used to read a round nobody had touched as if every naira were missing.
      difference: counted === null || !round ? null : counted - round.expected,
      outstanding: counted === null || !round
        ? null
        : Math.max(0, round.expected - counted - paidBack - round.writtenOff),
      status: round ? round.status : "not_handed_in",
    };
  }).sort((a, b) => b.day.localeCompare(a.day) || (a.collector ?? "").localeCompare(b.collector ?? ""));
}
