import "server-only";
import { postings } from "../data/refs";
import { countBy, matches, sum, type Store } from "../data/store";
import type { Account } from "../data/types";
import { earned, flat, isEarly } from "../interest";
import { addDays, today } from "../time";
import { isId } from "../validate";
import { groupMembers } from "./roster";

// What savers and groups actually hold. Every row carries its product, term, rate and what it
// would pay out today, so a screen never works interest out for itself.

export const isOpen = (account: Account) => account.status === "active" || account.status === "matured";

export interface AccountFilters {
  product?: string | null;
  status?: string | null;
  holder?: string | null;
  customerId?: number | null;
  groupId?: number | null;
  collectorId?: number | null;
  maturingIn?: number | null;
  search?: string | null;
}

async function shape(store: Store, account: Account) {
  const product = (await store.productsById()).get(account.productId)!;
  const customer = account.customerId === null ? undefined : (await store.customersById()).get(account.customerId);
  const group = account.groupId === null ? undefined : (await store.groupsById()).get(account.groupId);
  const market = customer ? (await store.marketsById()).get(customer.marketId) : undefined;
  const collector = account.collectorId === null ? undefined : (await store.staffById()).get(account.collectorId);
  const basket = account.packageId === null ? undefined : (await store.packagesById()).get(account.packageId);

  const { balance, targetAmount: target } = account;
  const interest = earned(account);
  // `interest_due` is 0 before maturity, but a list of what falls due soon needs the figure
  // the saver is working towards.
  const atMaturity = flat(account.principal > 0 ? account.principal : balance, account.ratePct);

  return {
    id: account.id,
    account_no: account.accountNo,
    product: product.code,
    product_name: product.name,
    family: product.family,
    holder_kind: account.groupId !== null ? "group" : "individual",
    holder: (account.groupId !== null ? group?.name : customer?.fullName) ?? null,
    holder_code: (account.groupId !== null ? group?.code : customer?.code) ?? null,
    customer_id: account.customerId,
    group_id: account.groupId,
    market: market?.name ?? null,
    collector: collector?.fullName ?? null,
    collector_id: account.collectorId,
    package: basket?.name ?? null,
    term_months: account.termMonths,
    rate_pct: account.ratePct,
    term_label: product.terms.find((term) => term.termMonths === account.termMonths)?.label ?? null,
    target,
    principal: account.principal,
    balance,
    interest_due: interest,
    interest_at_maturity: atMaturity,
    payout: balance + interest,
    payout_at_maturity: balance + atMaturity,
    interest_paid: account.interestPaid,
    progress: target !== null && target > 0 ? Math.min(100, Math.round((balance / target) * 100)) : null,
    opened_on: account.openedOn,
    matures_on: account.maturesOn,
    early: isEarly(account),
    can_withdraw_at_will: product.withdrawAtWill,
    can_roll_over: product.allowRollover,
    status: account.status,
    last_paid: account.lastPaidAt,
    note: account.note,
  };
}

export type AccountRow = Awaited<ReturnType<typeof shape>>;

export async function listAccounts(store: Store, filters: AccountFilters = {}): Promise<AccountRow[]> {
  let found = await store.accounts();
  const { status, holder, customerId, groupId, collectorId, maturingIn, product, search } = filters;
  if (status) found = found.filter((a) => a.status === status);
  if (customerId) found = found.filter((a) => a.customerId === customerId);
  if (groupId) found = found.filter((a) => a.groupId === groupId);
  if (collectorId) found = found.filter((a) => a.collectorId === collectorId);
  if (holder === "group") found = found.filter((a) => a.groupId !== null);
  if (holder === "individual") found = found.filter((a) => a.customerId !== null);
  if (maturingIn) {
    const from = today();
    const until = addDays(from, maturingIn);
    found = found.filter(
      (a) => a.status === "active" && a.maturesOn !== null && a.maturesOn >= from && a.maturesOn <= until,
    );
  }
  // Soonest to mature first, then those with no end date, newest first.
  const ordered = [...found].sort(
    (a, b) =>
      Number(a.maturesOn === null) - Number(b.maturesOn === null) ||
      (a.maturesOn ?? "").localeCompare(b.maturesOn ?? "") ||
      b.id - a.id,
  );
  let rows = await Promise.all(ordered.map((account) => shape(store, account)));
  if (product) rows = rows.filter((row) => row.product === product);
  if (search) {
    rows = rows.filter((row) => matches(search, row.account_no, row.holder, row.customer_id ? row.holder_code : null));
  }
  return rows;
}

/** One account with its latest postings, and the roster when a group holds it. */
export async function findAccount(store: Store, id: number) {
  const account = isId(id) ? (await store.accountsById()).get(id) : undefined;
  if (!account) return null;
  const latest = await postings().where("accountId", "==", id).orderBy("postedAt", "desc").orderBy("id", "desc").limit(50).get();
  const staff = await store.staffById();
  return {
    ...(await shape(store, account)),
    postings: latest.docs.map((doc) => {
      const p = doc.data();
      return {
        id: p.id,
        reference: p.reference,
        amount: p.amount,
        method: p.method,
        channel: p.channel,
        posted_at: p.postedAt,
        status: p.status,
        collector: staff.get(p.collectorId)?.fullName ?? null,
      };
    }),
    ...(account.groupId === null ? {} : { members: await groupMembers(store, account.groupId) }),
  };
}

/** The accounts a collector can post into, by saver, so the app can ask "which account?". */
export async function accountsForRound(store: Store, collectorId: number) {
  const customers = await store.customersById();
  const products = await store.productsById();
  const open = (await store.accounts())
    .filter((account) => {
      const customer = account.customerId === null ? undefined : customers.get(account.customerId);
      return isOpen(account) && customer?.collectorId === collectorId && customer.status === "active";
    })
    .sort((a, b) => products.get(a.productId)!.sortOrder - products.get(b.productId)!.sortOrder || a.id - b.id);

  const byCustomer = new Map<number, unknown[]>();
  for (const account of open) {
    const product = products.get(account.productId)!;
    const list = byCustomer.get(account.customerId!) ?? [];
    list.push({
      id: account.id,
      account_no: account.accountNo,
      product: product.code,
      label: product.name,
      term: product.terms.find((term) => term.termMonths === account.termMonths)?.label ?? null,
      balance: account.balance,
      target: account.targetAmount,
      matures_on: account.maturesOn,
    });
    byCustomer.set(account.customerId!, list);
  }
  return byCustomer;
}

export async function accountCounts(store: Store) {
  const counts = countBy(await store.accounts(), {
    active: 0, matured: 0, closed: 0, rolled_over: 0, cancelled: 0, pending: 0,
  });
  return { ...counts, total: sum(Object.values(counts), (n) => n) };
}

/** Open accounts per product code, for the filter chips. */
export async function countsByProduct(store: Store) {
  const open = (await store.accounts()).filter(isOpen);
  return Object.fromEntries(
    (await store.products()).map((product) => [product.code, open.filter((a) => a.productId === product.id).length]),
  );
}

/** What the co-op holds. */
export const heldTotal = async (store: Store) => sum((await store.accounts()).filter(isOpen), (a) => a.balance);
