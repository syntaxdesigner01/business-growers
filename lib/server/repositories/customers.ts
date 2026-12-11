import "server-only";
import { postings } from "../data/refs";
import { compareText, countBy, matches, sum, type Store } from "../data/store";
import type { Customer } from "../data/types";
import { daysBetween } from "../time";
import { isId } from "../validate";
import { accountsForRound, isOpen, listAccounts } from "./accounts";

// Savers, with what they hold rolled in. There is no agreed daily amount and no cycle.

async function openByCustomer(store: Store) {
  const held = new Map<number, Awaited<ReturnType<Store["accounts"]>>>();
  for (const account of await store.accounts()) {
    if (account.customerId === null || !isOpen(account)) continue;
    held.set(account.customerId, [...(held.get(account.customerId) ?? []), account]);
  }
  return held;
}

async function shapeAll(store: Store, list: Customer[]) {
  const held = await openByCustomer(store);
  const markets = await store.marketsById();
  const staff = await store.staffById();
  const products = await store.productsById();

  return [...list]
    .sort((a, b) => compareText(a.fullName, b.fullName) || a.id - b.id)
    .map((customer) => {
      const accounts = held.get(customer.id) ?? [];
      const names = accounts
        .map((a) => products.get(a.productId)!)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((p) => p.name);
      return {
        id: customer.id,
        code: customer.code,
        name: customer.fullName,
        phone: customer.phone,
        email: customer.email,
        market: markets.get(customer.marketId)?.name ?? null,
        market_id: customer.marketId,
        stall: customer.stall,
        trade: customer.trade,
        collector: customer.collectorId === null ? null : (staff.get(customer.collectorId)?.fullName ?? null),
        collector_id: customer.collectorId,
        status: customer.status,
        balance: sum(accounts, (a) => a.balance),
        accounts: accounts.length,
        products: names.length ? names.join(", ") : null,
        // When money last moved on any open account.
        last_paid: accounts.map((a) => a.updatedAt).sort().at(-1) ?? null,
        joined: customer.createdAt,
      };
    });
}

export interface CustomerFilters {
  status?: string | null;
  collectorId?: number | null;
  marketId?: number | null;
  search?: string | null;
}

export async function listCustomers(store: Store, { status, collectorId, marketId, search }: CustomerFilters = {}) {
  let found = await store.customers();
  if (status) found = found.filter((c) => c.status === status);
  if (collectorId) found = found.filter((c) => c.collectorId === collectorId);
  if (marketId) found = found.filter((c) => c.marketId === marketId);
  if (search) found = found.filter((c) => matches(search, c.fullName, c.code, c.phone));
  return shapeAll(store, found);
}

export async function findCustomer(store: Store, id: number) {
  const customer = isId(id) ? (await store.customersById()).get(id) : undefined;
  if (!customer) return null;
  const [row] = await shapeAll(store, [customer]);
  return { ...row, accounts_held: await listAccounts(store, { customerId: id }) };
}

/** The light list behind the searchable saver pickers. */
export async function pickList(store: Store, collectorId: number | null) {
  const rows = await listCustomers(store, { status: "active", collectorId });
  return rows.map((c) => ({
    id: c.id, code: c.code, name: c.name, market: c.market, balance: c.balance, accounts: c.accounts,
  }));
}

/**
 * The savers on a collector's round. Nobody is "due" and nobody is behind, so this carries days
 * since the last payment as a prompt, not a debt.
 */
export async function roundFor(store: Store, collectorId: number, date: string) {
  const day = await postings().where("postedDay", "==", date).get();
  const paidToday = new Map<number, number>();
  for (const doc of day.docs) {
    const p = doc.data();
    if (p.status === "reversed" || p.customerId === null) continue;
    paidToday.set(p.customerId, (paidToday.get(p.customerId) ?? 0) + p.amount);
  }
  const held = await openByCustomer(store);
  const accounts = await accountsForRound(store, collectorId);

  return (await store.customers())
    .filter((c) => c.collectorId === collectorId && c.status === "active")
    .sort((a, b) => compareText(a.fullName, b.fullName) || a.id - b.id)
    .map((c) => {
      const today = paidToday.get(c.id) ?? 0;
      return {
        id: c.id,
        code: c.code,
        name: c.fullName,
        phone: c.phone,
        stall: c.stall,
        trade: c.trade,
        balance: sum(held.get(c.id) ?? [], (a) => a.balance),
        paid_today: today,
        paid: today > 0,
        last_paid: c.lastPostedAt,
        days_since: c.lastPostedAt === null ? null : daysBetween(c.lastPostedAt, date),
        accounts: accounts.get(c.id) ?? [],
      };
    });
}

export async function customerCounts(store: Store) {
  const counts = countBy(await store.customers(), { active: 0, pending: 0, paused: 0, closed: 0 });
  return { ...counts, total: sum(Object.values(counts), (n) => n) };
}
