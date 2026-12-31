import "server-only";
import { availableNow } from "../cards";
import { flat } from "../interest";
import { countBy, sum, type Store } from "../data/store";
import { normalise, type Loan, type Remittance, type RemittancePayback, type Withdrawal } from "../data/types";
import { instant, today } from "../time";
import { isId } from "../validate";
import { isOpen } from "./cards";

// Money going out (withdrawals and loans) and cash coming in from rounds (remittances).

const newestFirst = <T extends { createdAt: string; id: number }>(a: T, b: T) =>
  b.createdAt.localeCompare(a.createdAt) || b.id - a.id;

// ---------- withdrawals ----------

const isPayableNow = (w: Withdrawal) =>
  w.noticeWaivedAt !== null || w.payableFrom === null || instant(w.payableFrom) <= Date.now();

async function shapeWithdrawal(store: Store, w: Withdrawal) {
  const customer = (await store.customersById()).get(w.customerId);
  const card = (await store.cardsById()).get(w.cardId);
  const market = customer ? (await store.marketsById()).get(customer.marketId) : undefined;
  const asker = w.requestedBy === null ? undefined : (await store.staffById()).get(w.requestedBy);
  const decider = w.decidedBy === null ? undefined : (await store.staffById()).get(w.decidedBy);
  const waiver = w.noticeWaivedBy === null ? undefined : (await store.staffById()).get(w.noticeWaivedBy);
  return {
    id: w.id,
    reference: w.reference,
    customer: customer?.fullName ?? null,
    customer_id: w.customerId,
    customer_code: customer?.code ?? null,
    card_id: w.cardId,
    card_no: card?.cardNo ?? null,
    daily_amount: card?.dailyAmount ?? null,
    market: market?.name ?? null,
    kind: w.kind,
    partial: w.kind === "partial",
    amount: w.amount,
    /** The co-op's day, kept when this request was made — 0 if the card had already paid it. */
    commission: w.commissionAmount,
    days_paid: w.daysPaid,
    method: w.method,
    bank_name: w.bankName,
    bank_account_no: w.bankAccountNo,
    status: w.status,
    /** Who asked. A collector means the saver asked at the stall; the office still decides. */
    requested_by: asker?.fullName ?? null,
    requested_in_market: asker?.role === "collector",
    notice_at: w.noticeAt,
    payable_from: w.payableFrom,
    // Approving is allowed straight away; paying waits for the notice unless it was waived.
    payable_now: isPayableNow(w),
    notice_waived: w.noticeWaivedAt !== null,
    notice_waived_by: waiver?.fullName ?? null,
    decided_by: decider?.fullName ?? null,
    decided_at: w.decidedAt,
    created_at: w.createdAt,
  };
}

export async function listWithdrawals(store: Store, status: string | null = null) {
  const found = (await store.withdrawals()).filter((w) => status === null || w.status === status);
  return Promise.all([...found].sort(newestFirst).map((w) => shapeWithdrawal(store, w)));
}

export async function findWithdrawal(store: Store, id: number) {
  const found = isId(id) ? (await store.withdrawals()).find((w) => w.id === id) : undefined;
  return found ? shapeWithdrawal(store, found) : null;
}

export const withdrawalCounts = async (store: Store) =>
  countBy(await store.withdrawals(), { pending: 0, approved: 0, declined: 0, paid: 0 });

export async function paidThisMonth(store: Store) {
  const from = `${today().slice(0, 7)}-01`;
  const paid = (await store.withdrawals()).filter((w) => w.status === "paid" && (w.decidedAt ?? "") >= from);
  return sum(paid, (w) => w.amount);
}

const undecided = (w: Withdrawal) => w.status === "pending" || w.status === "approved";

/** Payouts still inside their notice period. */
export const waitingOnNotice = async (store: Store) =>
  (await store.withdrawals()).filter((w) => undecided(w) && w.payableFrom !== null && !isPayableNow(w)).length;

/** Money promised to savers but not yet handed over. */
export const owedToSavers = async (store: Store) =>
  sum((await store.withdrawals()).filter(undecided), (w) => w.amount);

// ---------- remittances ----------

/** What a round has been paid back since, by remittance id. */
export async function paybacksByRemittance(store: Store): Promise<Map<number, RemittancePayback[]>> {
  const map = new Map<number, RemittancePayback[]>();
  for (const p of await store.remittancePaybacks()) {
    map.set(p.remittanceId, [...(map.get(p.remittanceId) ?? []), p]);
  }
  return map;
}

/**
 * What a round comes to, once the office has counted it.
 *
 * All three are **null until `counted` is**, and that is the whole point: a round nobody has
 * looked at reports no difference at all, so no screen can render a verdict out of arithmetic.
 */
export function derive(r: Remittance, paybacks: RemittancePayback[]) {
  const paidBack = sum(paybacks, (p) => p.amount);
  const writtenOff = r.writtenOff ?? 0;
  if (r.counted === null) {
    return { difference: null, paid_back: paidBack, written_off: writtenOff, outstanding: null, over: null };
  }
  return {
    difference: r.counted - r.expected,
    paid_back: paidBack,
    written_off: writtenOff,
    outstanding: Math.max(0, r.expected - r.counted - paidBack - writtenOff),
    /** Counted MORE than the round came to. Reported on its own rather than left to be
        inferred from a positive difference and a zero outstanding. */
    over: Math.max(0, r.counted - r.expected),
  };
}

async function shapeRemittance(store: Store, raw: Remittance, paybacks: RemittancePayback[] = []) {
  const r = normalise(raw);
  const staff = await store.staffById();
  return {
    id: r.id,
    reference: r.reference,
    collector: staff.get(r.collectorId)?.fullName ?? null,
    collector_id: r.collectorId,
    market: (await store.marketsById()).get(r.marketId)?.name ?? null,
    round_date: r.roundDate,
    expected: r.expected,
    /** What the collector declared on their own device. Superseded by the count, never deleted. */
    handed_in: r.handedIn,
    counted: r.counted,
    counted_by: r.countedBy === null ? null : (staff.get(r.countedBy)?.fullName ?? null),
    counted_at: r.countedAt,
    written_off_by: r.writtenOffBy == null ? null : (staff.get(r.writtenOffBy)?.fullName ?? null),
    written_off_at: r.writtenOffAt ?? null,
    ...derive(r, paybacks),
    method: r.method,
    status: r.status,
    confirmed_by: r.confirmedBy === null ? null : (staff.get(r.confirmedBy)?.fullName ?? null),
    confirmed_at: r.confirmedAt,
    /** When the collector handed in, which is not when the office looked at it. */
    created_at: r.createdAt ?? null,
    note: r.note,
  };
}

export async function listRemittances(
  store: Store,
  status: string | null = null,
  collectorId: number | null = null,
  date: string | null = null,
) {
  const found = (await store.remittances()).filter(
    (r) => (status === null || normalise(r).status === status)
      && (collectorId === null || r.collectorId === collectorId)
      && (date === null || r.roundDate === date),
  );
  const ordered = [...found].sort((a, b) => b.roundDate.localeCompare(a.roundDate) || b.id - a.id);
  // Loaded once for the whole page rather than per row.
  const paybacks = await paybacksByRemittance(store);
  return Promise.all(ordered.map((r) => shapeRemittance(store, r, paybacks.get(r.id) ?? [])));
}

export async function findRemittance(store: Store, match: (r: Remittance) => boolean) {
  const found = (await store.remittances()).find(match);
  if (!found) return null;
  const paybacks = (await store.remittancePaybacks())
    .filter((p) => p.remittanceId === found.id)
    .sort((a, b) => b.paidOn.localeCompare(a.paidOn) || b.id - a.id);
  const staff = await store.staffById();
  return {
    ...(await shapeRemittance(store, found, paybacks)),
    // Only on the single round: the list carries the totals it needs and nothing more.
    paybacks: paybacks.map((p) => ({
      id: p.id, amount: p.amount, paid_on: p.paidOn, method: p.method, note: p.note,
      recorded_by: staff.get(p.recordedBy)?.fullName ?? null, created_at: p.createdAt,
    })),
  };
}

export const pendingRemittances = async (store: Store) =>
  (await store.remittances()).filter((r) => normalise(r).status === "pending").length;

/**
 * Rounds nobody has counted. "Pending" means no decision is recorded; what the office actually
 * has to get to is a round with no figure against it, and for a disputed round those differ.
 */
export const uncountedRemittances = async (store: Store) =>
  (await store.remittances()).filter((r) => r.counted === null).length;

/** Who had handed in on a given day, and when. Keyed by collector, for the day screen. */
export async function submissionsOn(store: Store, date: string): Promise<Record<number, string | null>> {
  const map: Record<number, string | null> = {};
  for (const r of await store.remittances()) {
    if (r.roundDate === date) map[r.collectorId] = r.createdAt ?? null;
  }
  return map;
}

// ---------- loans ----------

const LOAN_NAMES: Record<string, string> = { micro_credit: "Micro credit", business_goal: "Business goal" };

async function shapeLoan(store: Store, loan: Loan) {
  const customer = (await store.customersById()).get(loan.customerId);
  const market = customer ? (await store.marketsById()).get(customer.marketId) : undefined;
  const staff = await store.staffById();
  // What the borrower is holding in savings, as a sense of them — never set against the loan.
  const savings = (await store.cards()).filter((card) => isOpen(card) && card.customerId === loan.customerId);
  return {
    id: loan.id,
    reference: loan.reference,
    kind: loan.kind,
    kind_name: LOAN_NAMES[loan.kind] ?? loan.kind,
    customer: customer?.fullName ?? null,
    customer_id: loan.customerId,
    customer_code: customer?.code ?? null,
    phone: customer?.phone ?? null,
    market: market?.name ?? null,
    amount: loan.amount,
    interest_rate: loan.interestRate,
    term_months: loan.termMonths,
    purpose: loan.purpose,
    item: loan.itemDescription,
    item_cost: loan.itemCost,
    status: loan.status,
    balance: loan.balance,
    savings_balance: sum(savings, availableNow),
    created_by: staff.get(loan.createdBy)?.fullName ?? null,
    decided_by: loan.decidedBy === null ? null : (staff.get(loan.decidedBy)?.fullName ?? null),
    decided_at: loan.decidedAt,
    disbursed_at: loan.disbursedAt,
    created_at: loan.createdAt,
  };
}

/** The loan book. The KYC is left out: it is only sent with a single application. */
export async function listLoans(store: Store, status: string | null = null) {
  const found = (await store.loans()).filter((l) => status === null || l.status === status);
  return Promise.all([...found].sort(newestFirst).map((l) => shapeLoan(store, l)));
}

export async function findLoan(store: Store, id: number) {
  const loan = isId(id) ? (await store.loans()).find((l) => l.id === id) : undefined;
  if (!loan) return null;
  return {
    ...(await shapeLoan(store, loan)),
    kyc: loan.kyc,
    repayments: [...loan.repayments]
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt) || b.id - a.id)
      .map((r) => ({ id: r.id, amount: r.amount, paid_at: r.paidAt })),
  };
}

export async function loanCounts(store: Store): Promise<Record<string, number>> {
  return countBy(await store.loans(), {});
}

export const loansOutstanding = async (store: Store) =>
  sum((await store.loans()).filter((l) => l.status === "active"), (l) => l.balance);

/** A loan that money actually went out on. A draft or a declined application is not lending. */
const LENT = ["active", "repaid", "defaulted"];

/**
 * The lending side of the books. `charged` is the interest written onto a loan when it was
 * disbursed — what the co-op stands to earn on it. `repaid` is what has actually come back,
 * principal and interest together: the repayment ledger does not split them, so neither does
 * this. Anything that reads as earnings must come from `commissions`, which is unambiguous.
 */
export async function lending(store: Store) {
  const loans = (await store.loans()).filter((l) => LENT.includes(l.status));
  const repaid = loans.filter((l) => l.status === "repaid");
  return {
    lent: sum(loans, (l) => l.amount),
    lent_count: loans.length,
    charged: sum(loans, (l) => flat(l.amount, l.interestRate)),
    repaid_back: sum(loans, (l) => sum(l.repayments, (r) => r.amount)),
    repaid_count: repaid.length,
    active_count: loans.filter((l) => l.status === "active").length,
    defaulted_count: loans.filter((l) => l.status === "defaulted").length,
    outstanding: sum(loans.filter((l) => l.status === "active"), (l) => l.balance),
  };
}

/** Which of the 7 KYC parts are complete, for the progress panel. */
export function kycProgress(kyc: Loan["kyc"]) {
  const filled = (...keys: string[]) => keys.every((key) => (kyc?.[key] ?? null) !== null && kyc![key] !== "");
  const steps = {
    applicant: true,
    personal: filled("date_of_birth", "gender", "home_address", "state_of_residence"),
    identity: filled("id_type", "id_number"),
    business: filled("business_name", "business_address", "monthly_income"),
    guarantor: filled("guarantor_name", "guarantor_phone", "guarantor_address"),
    request: true,
    consent: Boolean(kyc?.consent_given),
  };
  const done = Object.values(steps).filter(Boolean).length;
  const count = Object.keys(steps).length;
  return { steps, done, total: count, percent: Math.round((done / count) * 100) };
}
