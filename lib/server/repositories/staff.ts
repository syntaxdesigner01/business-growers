import "server-only";
import { postings } from "../data/refs";
import { compareText, type Store } from "../data/store";
import { stands, type Staff } from "../data/types";
import { isId } from "../validate";

const ROLE_ORDER = ["super_admin", "admin", "collector"];

async function shape(store: Store, person: Staff, savers: number) {
  const market = person.marketId === null ? undefined : (await store.marketsById()).get(person.marketId);
  return {
    id: person.id,
    code: person.staffCode,
    name: person.fullName,
    first_name: person.firstName ?? null,
    middle_name: person.middleName ?? null,
    surname: person.surname ?? null,
    phone: person.phone,
    email: person.email,
    role: person.role,
    market: market?.name ?? null,
    market_id: person.marketId,
    target: person.dailyTarget,
    status: person.status,
    savers,
    last_login: person.lastLoginAt,
    since: person.createdAt,
  };
}

async function activeSavers(store: Store): Promise<Map<number, number>> {
  const counts = new Map<number, number>();
  for (const customer of await store.customers()) {
    if (customer.status === "active" && customer.collectorId !== null) {
      counts.set(customer.collectorId, (counts.get(customer.collectorId) ?? 0) + 1);
    }
  }
  return counts;
}

/** The office's day-to-day list: admins and collectors. Super admins are left out on purpose. */
export async function listStaff(store: Store, role: string | null = null) {
  const savers = await activeSavers(store);
  const people = (await store.staff())
    .filter((person) => person.role !== "super_admin" && (role === null || person.role === role))
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || compareText(a.fullName, b.fullName));
  return Promise.all(people.map((person) => shape(store, person, savers.get(person.id) ?? 0)));
}

export async function findStaffRow(store: Store, id: number) {
  const person = isId(id) ? (await store.staffById()).get(id) : undefined;
  return person && !person.deletedAt ? shape(store, person, 0) : null;
}

/** Each collector's day: their target against what was actually posted. */
export async function collectorPerformance(store: Store, date: string) {
  const day = await postings().where("postedDay", "==", date).get();
  const collected = new Map<number, number>();
  const paid = new Map<number, Set<number>>();
  for (const doc of day.docs) {
    const posting = doc.data();
    if (!stands(posting.status)) continue;
    collected.set(posting.collectorId, (collected.get(posting.collectorId) ?? 0) + posting.amount);
    if (posting.customerId !== null) {
      paid.set(posting.collectorId, (paid.get(posting.collectorId) ?? new Set()).add(posting.customerId));
    }
  }
  const savers = await activeSavers(store);
  const markets = await store.marketsById();
  // Who counts as being on THIS day, which is a different question from who is on the roster
  // now. Someone who has left must stay exactly where they are in the record: filtering on
  // `deletedAt` alone would quietly take last Tuesday's row away, and their totals with it —
  // the opposite of the point of a soft delete. See context.md §Removing someone.
  const workedToday = new Set<number>(collected.keys());
  for (const r of await store.remittances()) if (r.roundDate === date) workedToday.add(r.collectorId);

  return [...(await store.staffById()).values()]
    .filter((person) => person.role === "collector")
    .filter((person) => person.deletedAt === null || workedToday.has(person.id))
    .sort((a, b) => compareText(a.fullName, b.fullName) || a.id - b.id)
    .map((person) => ({
      id: person.id,
      name: person.fullName,
      market: (person.marketId === null ? undefined : markets.get(person.marketId))?.name ?? null,
      status: person.status,
      /** They have left, but they were here on this day. */
      removed: person.deletedAt !== null,
      target: person.dailyTarget,
      collected: collected.get(person.id) ?? 0,
      savers: savers.get(person.id) ?? 0,
      savers_paid: paid.get(person.id)?.size ?? 0,
    }))
    .sort((a, b) => b.collected - a.collected || a.id - b.id);
}

export async function listMarkets(store: Store) {
  return [...(await store.markets())]
    .sort((a, b) => compareText(a.name, b.name))
    .map(({ id, name, lga, state }) => ({ id, name, lga, state }));
}
