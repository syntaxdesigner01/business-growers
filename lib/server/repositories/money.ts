import "server-only";
import { countBy, sum, type Store } from "../data/store";
import type { Loan, Remittance, Withdrawal } from "../data/types";
import { instant, today } from "../time";
import { isId } from "../validate";
import { isOpen } from "./accounts";

// Money going out (withdrawals and loans) and cash coming in from rounds (remittances).

const newestFirst = <T extends { createdAt: string; id: number }>(a: T, b: T) =>
  b.createdAt.localeCompare(a.createdAt) || b.id - a.id;

// ---------- withdrawals ----------

const isPayableNow = (w: Withdrawal) => w.payableFrom === null || instant(w.payableFrom) <= Date.now();

async function shapeWithdrawal(store: Store, w: Withdrawal) {
  const customer = w.customerId === null ? undefined : (await store.customersById()).get(w.customerId);
  const group = w.groupId === null ? undefined : (await store.groupsById()).get(w.groupId);
  const account = w.accountId === null ? undefined : (await store.accountsById()).get(w.accountId);
  const product = account ? (await store.productsById()).get(account.productId) : undefined;
  const market = customer ? (await store.marketsById()).get(customer.marketId) : undefined;
  const decider = w.decidedBy === null ? undefined : (await store.staffById()).get(w.decidedBy);
  return {
    id: w.id,
    reference: w.reference,
    // A group payout has the group's name where the saver's would be.
    customer: customer?.fullName ?? group?.name ?? null,
    customer_id: w.customerId,
    customer_code: customer?.code ?? group?.code ?? null,
    group_id: w.groupId,
    account_id: w.accountId,
    account_no: account?.accountNo ?? null,
    product: product?.code ?? null,
    product_name: product?.name ?? null,
    term_label: product?.terms.find((t) => t.termMonths === account!.termMonths)?.label ?? null,
    market: market?.name ?? null,
    kind: w.kind,
    amount: w.amount,
    interest: w.interestAmount,
    // Nothing is deducted — the payout is the two added together.
    payout: w.amount + w.interestAmount,
    method: w.method,
    bank_name: w.bankName,
    account_no_bank: account?.accountNo ?? null,
    status: w.status,
    early: w.kind === "early",
    notice_at: w.noticeAt,
    payable_from: w.payableFrom,
    // Approving is allowed straight away; paying waits for the notice period.
    payable_now: isPayableNow(w),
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
  return sum(paid, (w) => w.amount + w.interestAmount);
}

const undecided = (w: Withdrawal) => w.status === "pending" || w.status === "approved";

/** Payouts still inside their notice period. */
export const waitingOnNotice = async (store: Store) =>
  (await store.withdrawals()).filter((w) => undecided(w) && w.payableFrom !== null && !isPayableNow(w)).length;

/** Interest promised but not yet paid. */
export const interestDue = async (store: Store) =>
  sum((await store.withdrawals()).filter(undecided), (w) => w.interestAmount);

// ---------- remittances ----------

async function shapeRemittance(store: Store, r: Remittance) {
  const staff = await store.staffById();
  return {
    id: r.id,
    reference: r.reference,
    collector: staff.get(r.collectorId)?.fullName ?? null,
    collector_id: r.collectorId,
    market: (await store.marketsById()).get(r.marketId)?.name ?? null,
    round_date: r.roundDate,
    expected: r.expected,
    handed_in: r.handedIn,
    difference: r.handedIn - r.expected,
    method: r.method,
    status: r.status,
    confirmed_by: r.confirmedBy === null ? null : (staff.get(r.confirmedBy)?.fullName ?? null),
    confirmed_at: r.confirmedAt,
    note: r.note,
  };
}

export async function listRemittances(store: Store, status: string | null = null, collectorId: number | null = null) {
  const found = (await store.remittances()).filter(
    (r) => (status === null || r.status === status) && (collectorId === null || r.collectorId === collectorId),
  );
  const ordered = [...found].sort((a, b) => b.roundDate.localeCompare(a.roundDate) || b.id - a.id);
  return Promise.all(ordered.map((r) => shapeRemittance(store, r)));
}

export async function findRemittance(store: Store, match: (r: Remittance) => boolean) {
  const found = (await store.remittances()).find(match);
  return found ? shapeRemittance(store, found) : null;
}

export const pendingRemittances = async (store: Store) =>
  (await store.remittances()).filter((r) => r.status === "pending").length;

// ---------- loans ----------

async function shapeLoan(store: Store, loan: Loan) {
  const customer = loan.customerId === null ? undefined : (await store.customersById()).get(loan.customerId);
  const group = loan.groupId === null ? undefined : (await store.groupsById()).get(loan.groupId);
  const product = (await store.productsById()).get(loan.productId)!;
  const market = customer ? (await store.marketsById()).get(customer.marketId) : undefined;
  const staff = await store.staffById();
  const savings = (await store.accounts()).filter(
    (a) => isOpen(a) && (loan.groupId !== null ? a.groupId === loan.groupId : a.customerId === loan.customerId),
  );
  return {
    id: loan.id,
    reference: loan.reference,
    product: product.code,
    product_name: product.name,
    borrower_kind: loan.groupId !== null ? "group" : "individual",
    customer: customer?.fullName ?? group?.name ?? null,
    customer_id: loan.customerId,
    customer_code: customer?.code ?? group?.code ?? null,
    group_id: loan.groupId,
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
    savings_balance: sum(savings, (a) => a.balance),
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
