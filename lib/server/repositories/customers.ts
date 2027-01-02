import "server-only";
import * as refs from "../data/refs";
import { postings } from "../data/refs";
import { compareText, countBy, matches, sum, type Store } from "../data/store";
import { stands, type Customer } from "../data/types";
import { daysBetween } from "../time";
import { isId } from "../validate";
import { availableNow } from "../cards";
import { cardsForRound, isOpen, listCards } from "./cards";

// Savers, with the cards they hold rolled in.

async function openByCustomer(store: Store) {
  const held = new Map<number, Awaited<ReturnType<Store["cards"]>>>();
  for (const card of await store.cards()) {
    if (!isOpen(card)) continue;
    held.set(card.customerId, [...(held.get(card.customerId) ?? []), card]);
  }
  return held;
}

async function shapeAll(store: Store, list: Customer[]) {
  const held = await openByCustomer(store);
  const markets = await store.marketsById();
  const staff = await store.staffById();
  // Whether a record came with KYC attached, and who took it down. One read for the page
  // rather than one per row — and the KYC FIELDS themselves stay off the bulk list, because
  // a BVN has no business travelling to a screen that only wanted a name.
  const captured = new Map<number, number | null>();
  for (const doc of (await refs.customerKyc().select("customer_id", "captured_by").get()).docs) {
    const row = doc.data() as { customer_id?: number; captured_by?: number | null };
    if (row.customer_id) captured.set(row.customer_id, row.captured_by ?? null);
  }

  return [...list]
    .sort((a, b) => compareText(a.fullName, b.fullName) || a.id - b.id)
    .map((customer) => {
      const cards = held.get(customer.id) ?? [];
      return {
        id: customer.id,
        code: customer.code,
        name: customer.fullName,
        first_name: customer.firstName ?? null,
        middle_name: customer.middleName ?? null,
        surname: customer.surname ?? null,
        nickname: customer.nickname,
        phone: customer.phone,
        email: customer.email,
        market: markets.get(customer.marketId)?.name ?? null,
        market_id: customer.marketId,
        stall: customer.stall,
        trade: customer.trade,
        collector: customer.collectorId === null ? null : (staff.get(customer.collectorId)?.fullName ?? null),
        collector_id: customer.collectorId,
        status: customer.status,
        /** What the saver could take off their cards today. */
        balance: sum(cards, availableNow),
        cards: cards.length,
        daily_amount: sum(cards.filter((card) => card.status === "active"), (card) => card.dailyAmount),
        // When a box was last marked on any card they hold.
        last_paid: cards.map((card) => card.lastPaidAt ?? "").sort().at(-1) || null,
        joined: customer.createdAt,
        has_kyc: captured.has(customer.id),
        /** Named only when a person took it down in the market; null when the office did. */
        captured_by: (() => {
          const who = captured.get(customer.id);
          return who ? (staff.get(who)?.fullName ?? null) : null;
        })(),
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
  return { ...row, cards_held: await listCards(store, { customerId: id }) };
}

/** The light list behind the searchable saver pickers. */
export async function pickList(store: Store, collectorId: number | null) {
  const rows = await listCustomers(store, { status: "active", collectorId });
  return rows.map((c) => ({
    id: c.id, code: c.code, name: c.name, market: c.market, balance: c.balance, cards: c.cards,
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
    if (!stands(p.status)) continue;
    paidToday.set(p.customerId, (paidToday.get(p.customerId) ?? 0) + p.amount);
  }
  const held = await openByCustomer(store);
  const cards = await cardsForRound(store, collectorId);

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
        balance: sum(held.get(c.id) ?? [], availableNow),
        /** What this saver hands in for one box on each card they are running. */
        daily_amount: sum(cards.get(c.id) ?? [], (card) => card.daily_amount),
        paid_today: today,
        paid: today > 0,
        last_paid: c.lastPostedAt,
        days_since: c.lastPostedAt === null ? null : daysBetween(c.lastPostedAt, date),
        cards: cards.get(c.id) ?? [],
      };
    });
}

export async function customerCounts(store: Store) {
  const counts = countBy(await store.customers(), { active: 0, pending: 0, paused: 0, closed: 0 });
  return { ...counts, total: sum(Object.values(counts), (n) => n) };
}
