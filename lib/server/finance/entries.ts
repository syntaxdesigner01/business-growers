// The co-op's books as arithmetic. Pure — no Firestore, no clock — the way cards.ts holds the
// card rules, so the part that is easy to get quietly wrong is the part that is unit-tested.
//
// The one idea everything rests on: **money a saver pays in is not income**. It is a liability.
// The co-op holds it and owes thirty days of every thirty-one back. Its only income is the day
// kept on each card and the interest charged on a loan, less what it spends. Counting
// collections as revenue would overstate earnings about thirtyfold.
//
// So an entry carries four signed effects rather than one amount, and the totals below are the
// only place they are added up.

/** Every way money moves, or is reclassified, in this business. */
export type EntryKind =
  | "collection" // a saver paid in
  | "collection_back" // that collection was declined or reversed later
  | "commission" // the co-op kept its day
  | "commission_back" // a declined payout handed that day back
  | "payout" // a saver took money out
  | "loan_out" // money lent
  | "interest" // what a loan will earn, charged when it went out
  | "repayment" // money came back
  | "remittance" // a collector's cash reached the office
  | "shortage" // less was counted than the round said: the collector owes the difference
  | "payback" // the collector brought the missing money back later
  | "write_off" // the office gave up on getting it back, so now it is a loss
  | "expense"; // the co-op spent

export interface Entry {
  /** "Y-m-d H:i:s", always 19 characters — the one sort key. See at19(). */
  at: string;
  kind: EntryKind;
  /** Which collection it came out of, and its id there, so a row can be traced back. */
  source: string;
  sourceId: number;
  reference: string | null;
  /** The headline figure, always positive. The effects below carry the sign. */
  amount: number;
  /** The saver, borrower, market or payee this concerns. */
  party: string | null;
  /** Whoever in the office or the market did it. */
  staff: string | null;
  staffId: number | null;
  marketId: number | null;
  status: string;

  // ---- the five effects, signed ----
  /** Money that actually changed hands. Only this moves a running balance. */
  cash: number;
  /** What the co-op earned, less what it spent. */
  income: number;
  /** What it owes savers on their running cards. */
  heldForSavers: number;
  /** What borrowers owe it. */
  loansReceivable: number;
  /** What a collector owes it, after handing in less than their round came to. */
  owedByStaff: number;
}

/**
 * How each kind lands, as multipliers on the entry's amount. This table *is* the accounting
 * policy; the four cases worth saying out loud:
 *
 * - **A commission is not a cash receipt.** `availableNow = grossPaid − commissionCharged −
 *   withdrawnAmount` (cards.ts) — the day is never *received*, it is a reduction of what the
 *   saver can claim. The cash arrived with the collection. Counting it again would double it.
 * - **Interest raises what we are owed.** `disburse()` writes `balance = amount + interest` and
 *   repayments reduce that combined balance, so if interest only hit income, receivables would
 *   end every loan negative by exactly the interest.
 * - **A remittance is a transfer**, not income — the same money going from a collector's pocket
 *   to the office safe. It shows in the stream and moves no total.
 * - **A short round is a DEBT, not a loss.** The cash is not in the office, so cash falls — but
 *   the collector owes it, so `owedByStaff` rises by the same amount and profit is untouched.
 *   Calling it a loss the moment it is counted would write off money that is usually walked back
 *   in the next day or two, and would make every short round look like theft.
 * - **A payback pays that debt down**, booked on the day the money arrived: cash up, debt down,
 *   and again no profit either way, because nothing was ever lost. Each event stays on its own
 *   day rather than being netted off the original shortage — the cash book works each day back
 *   from `officeCash()`, so rewriting a past day would move a closing balance that has already
 *   been reconciled against the safe.
 * - **Only a write-off is a loss**, and only when a person decides it is. It carries NO cash
 *   effect: the money left the books when the shortage was counted, and taking it again here
 *   would take it twice. This is the one place a shortfall reaches profit.
 *
 *   Not to be confused with the `written_off` EXPENSE category (`services/expenses.ts`), which is
 *   an ordinary expense and does move cash. Writing a shortfall off that way would double-count
 *   it. The two must stay apart.
 */
export const EFFECTS: Record<
  EntryKind,
  Pick<Entry, "cash" | "income" | "heldForSavers" | "loansReceivable" | "owedByStaff">
> = {
  collection: { cash: 1, income: 0, heldForSavers: 1, loansReceivable: 0, owedByStaff: 0 },
  collection_back: { cash: -1, income: 0, heldForSavers: -1, loansReceivable: 0, owedByStaff: 0 },
  commission: { cash: 0, income: 1, heldForSavers: -1, loansReceivable: 0, owedByStaff: 0 },
  commission_back: { cash: 0, income: -1, heldForSavers: 1, loansReceivable: 0, owedByStaff: 0 },
  payout: { cash: -1, income: 0, heldForSavers: -1, loansReceivable: 0, owedByStaff: 0 },
  loan_out: { cash: -1, income: 0, heldForSavers: 0, loansReceivable: 1, owedByStaff: 0 },
  interest: { cash: 0, income: 1, heldForSavers: 0, loansReceivable: 1, owedByStaff: 0 },
  repayment: { cash: 1, income: 0, heldForSavers: 0, loansReceivable: -1, owedByStaff: 0 },
  remittance: { cash: 0, income: 0, heldForSavers: 0, loansReceivable: 0, owedByStaff: 0 },
  shortage: { cash: -1, income: 0, heldForSavers: 0, loansReceivable: 0, owedByStaff: 1 },
  payback: { cash: 1, income: 0, heldForSavers: 0, loansReceivable: 0, owedByStaff: -1 },
  write_off: { cash: 0, income: -1, heldForSavers: 0, loansReceivable: 0, owedByStaff: -1 },
  expense: { cash: -1, income: -1, heldForSavers: 0, loansReceivable: 0, owedByStaff: 0 },
};

/** What each kind is called on screen and in the export. */
export const KIND_LABELS: Record<EntryKind, string> = {
  collection: "Collection",
  collection_back: "Taken back",
  commission: "Day kept",
  commission_back: "Day given back",
  payout: "Payout",
  loan_out: "Loan given",
  interest: "Interest charged",
  repayment: "Repayment",
  remittance: "Hand-in",
  shortage: "Short",
  payback: "Paid back",
  write_off: "Written off",
  expense: "Expense",
};

/**
 * Builds an entry from its kind and amount, so no caller ever writes the signs by hand — that
 * is the whole point of the table above.
 */
export function entry(
  kind: EntryKind,
  amount: number,
  rest: Omit<Entry, "kind" | "amount" | "cash" | "income" | "heldForSavers" | "loansReceivable" | "owedByStaff">,
): Entry {
  const effect = EFFECTS[kind];
  const size = Math.abs(Math.round(amount));
  return {
    ...rest,
    kind,
    amount: size,
    cash: effect.cash * size,
    income: effect.income * size,
    heldForSavers: effect.heldForSavers * size,
    loansReceivable: effect.loansReceivable * size,
    owedByStaff: effect.owedByStaff * size,
  };
}

/**
 * Newest first, and a total order rather than "whatever sort gave us". Seconds are the finest
 * resolution the timestamps have, and an offline sync posts a batch all carrying the same one,
 * so ties are the normal case — breaking them consistently is what keeps a page boundary from
 * dropping or repeating a row.
 */
const RANK: Record<EntryKind, number> = {
  collection: 0, collection_back: 0.5, remittance: 1, shortage: 2, payback: 2.5, write_off: 2.6,
  commission: 3, commission_back: 4, repayment: 5, loan_out: 6, interest: 7, payout: 8, expense: 9,
};

export function compareEntries(a: Entry, b: Entry): number {
  return b.at.localeCompare(a.at)
    || RANK[a.kind] - RANK[b.kind]
    || b.sourceId - a.sourceId
    || (a.reference ?? "").localeCompare(b.reference ?? "");
}

export interface Totals {
  entries: number;
  cashIn: number;
  cashOut: number;
  net: number;
  /** Earned before anything was spent — the day kept, plus loan interest. */
  earned: number;
  spent: number;
  profit: number;
  heldForSavers: number;
  loansReceivable: number;
  /** How much more (or less) the collectors owe by the end of the period than at the start. */
  owedByStaff: number;
  byKind: Record<string, { count: number; amount: number }>;
}

export function totals(entries: Entry[]): Totals {
  const sums: Totals = {
    entries: entries.length,
    cashIn: 0, cashOut: 0, net: 0,
    earned: 0, spent: 0, profit: 0,
    heldForSavers: 0, loansReceivable: 0, owedByStaff: 0,
    byKind: {},
  };
  for (const row of entries) {
    if (row.cash > 0) sums.cashIn += row.cash;
    if (row.cash < 0) sums.cashOut -= row.cash;
    if (row.income > 0) sums.earned += row.income;
    if (row.income < 0) sums.spent -= row.income;
    sums.heldForSavers += row.heldForSavers;
    sums.loansReceivable += row.loansReceivable;
    sums.owedByStaff += row.owedByStaff;
    const kind = (sums.byKind[row.kind] ??= { count: 0, amount: 0 });
    kind.count += 1;
    kind.amount += row.amount;
  }
  sums.net = sums.cashIn - sums.cashOut;
  sums.profit = sums.earned - sums.spent;
  return sums;
}

/**
 * The cash balance after each row, newest first — so the top row reads today's position and
 * each one below it is what the balance was before the row above happened.
 *
 * `closing` is the balance as the newest entry leaves it.
 */
export function runningCash(newestFirst: Entry[], closing: number): number[] {
  const balances: number[] = [];
  let balance = closing;
  for (const row of newestFirst) {
    balances.push(balance);
    balance -= row.cash;
  }
  return balances;
}

/** One day's cash movement, for the cash book. Oldest first, each day opening where the last closed. */
export interface Day {
  day: string;
  opening: number;
  in: number;
  out: number;
  closing: number;
  entries: number;
}

export function byDay(entries: Entry[], opening: number): Day[] {
  const days = new Map<string, Day>();
  for (const row of entries) {
    const key = row.at.slice(0, 10);
    const day = days.get(key) ?? { day: key, opening: 0, in: 0, out: 0, closing: 0, entries: 0 };
    if (row.cash > 0) day.in += row.cash;
    if (row.cash < 0) day.out -= row.cash;
    day.entries += 1;
    days.set(key, day);
  }
  let balance = opening;
  return [...days.values()]
    .sort((a, b) => a.day.localeCompare(b.day))
    .map((day) => {
      day.opening = balance;
      balance = balance + day.in - day.out;
      day.closing = balance;
      return day;
    });
}
