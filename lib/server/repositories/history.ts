import "server-only";
import { FieldPath } from "firebase-admin/firestore";
import { db } from "../db";
import * as refs from "../data/refs";
import type { Store } from "../data/store";
import type { AuditEntry, Posting } from "../data/types";
import { collectPage, describe, kindOf, writeCursor, type Cursor, type HistoryKind, type HistoryNames } from "../history";
import { addDays } from "../time";

// Everything anyone did, read from the audit log in time order. See lib/server/history.ts for
// the wording and the paging; this file only fetches.

export interface HistoryFilters {
  after: Cursor | null;
  /** Start from this day and go back. */
  day: string | null;
  kind: HistoryKind | null;
  staffId: number | null;
  search: string | null;
}

type Read = Cursor & { entry: AuditEntry };

/** Ordering by one field needs no index of our own; the document id settles equal times. */
async function read(after: Cursor | null, day: string | null, limit: number): Promise<Read[]> {
  let query = refs.auditLog().orderBy("createdAt", "desc").orderBy(FieldPath.documentId(), "desc");
  if (after) query = query.startAfter(after.at, after.id);
  else if (day) query = query.where("createdAt", "<", addDays(day, 1));
  const found = await query.limit(limit).get();
  return found.docs.map((doc) => ({ at: doc.data().createdAt, id: doc.id, entry: doc.data() }));
}

const referenceOf = (entry: AuditEntry): string | null => {
  const details = entry.details as { reference?: unknown } | null;
  return typeof details?.reference === "string" && details.reference ? details.reference : null;
};

/** The payments this batch talks about. Postings grow without end, so only these are read. */
async function postingsIn(batch: Read[]): Promise<Map<string, Posting>> {
  const keys = new Set<string>();
  for (const { entry } of batch) {
    const key = entry.action.startsWith("posting.") ? referenceOf(entry) : null;
    if (key) keys.add(key);
  }
  if (keys.size === 0) return new Map();
  const docs = await db().getAll(...[...keys].map((key) => refs.postings().doc(key)));
  return new Map(docs.flatMap((doc) => (doc.exists ? [[doc.id, doc.data() as Posting] as const] : [])));
}

async function namer(store: Store, batch: Read[]) {
  const [savers, cards, staff, withdrawals, loans, remittances, expenses, postings] = await Promise.all([
    store.customersById(), store.cardsById(), store.staffById(), store.withdrawals(), store.loans(),
    store.remittances(), store.expenses(), postingsIn(batch),
  ]);
  const index = <T extends { id: number }>(rows: T[]) => new Map(rows.map((row) => [row.id, row]));
  const payouts = index(withdrawals), lent = index(loans), rounds = index(remittances), spent = index(expenses);
  const byNumber = new Map([...cards.values()].map((card) => [card.cardNo, card]));
  const saver = (id: number | undefined) => (id === undefined ? null : (savers.get(id)?.fullName ?? null));
  const person = (id: number | undefined) => (id === undefined ? null : (staff.get(id)?.fullName ?? null));

  const names = (entry: AuditEntry): HistoryNames => {
    const [kind, rawId] = entry.subject.split(":");
    const id = Number(rawId);
    switch (kind) {
      case "posting": {
        const posting = postings.get(referenceOf(entry) ?? "");
        const card = byNumber.get(String((entry.details as { card?: unknown } | null)?.card ?? ""));
        return { saver: saver(posting?.customerId ?? card?.customerId), amount: posting?.amount };
      }
      case "card": {
        const card = cards.get(id);
        return { saver: saver(card?.customerId), dailyAmount: card?.dailyAmount, rolled: !!card?.rolledFromCardId };
      }
      case "customer": return { saver: saver(id) };
      case "withdrawal": return { saver: saver(payouts.get(id)?.customerId), amount: payouts.get(id)?.amount };
      case "loan": return { saver: saver(lent.get(id)?.customerId), amount: lent.get(id)?.amount };
      case "remittance": return { person: person(rounds.get(id)?.collectorId) };
      case "expense": return { payee: spent.get(id)?.payee, amount: spent.get(id)?.amount };
      case "staff": return { person: person(id) };
      default: return {};
    }
  };
  return { names, who: (id: number | null) => (id === null ? "The system" : (person(id) ?? "Someone who has left")) };
}

export async function listHistory(store: Store, filters: HistoryFilters) {
  const needle = filters.search?.trim().toLowerCase() ?? "";
  const found = await collectPage(
    filters.after,
    (after, limit) => read(after, filters.day, limit),
    async (batch: Read[]) => {
      const { names, who } = await namer(store, batch);
      return batch.map(({ id, at, entry }) => {
        const kind = kindOf(entry.action);
        if (filters.kind !== null && kind !== filters.kind) return null;
        if (filters.staffId !== null && entry.staffId !== filters.staffId) return null;
        const said = describe(entry, names(entry));
        const row = { id, at, kind, what: said.what, note: said.note, who: who(entry.staffId), amount: said.amount };
        const text = [row.what, row.who, row.note, referenceOf(entry)].join(" ").toLowerCase();
        return needle && !text.includes(needle) ? null : row;
      });
    },
  );
  return { entries: found.rows, next: found.next ? writeCursor(found.next) : null, split: found.split };
}

/** Everyone who could have done something, for the "Done by" list. Includes those who have left. */
export async function historyPeople(store: Store) {
  return [...(await store.staffById()).values()]
    .map((person) => ({ id: person.id, name: person.fullName }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
