import "server-only";
import { AggregateField, type Query } from "firebase-admin/firestore";
import { postings } from "../data/refs";
import type { Store } from "../data/store";
import type { Posting, PostingStatus } from "../data/types";
import { isId } from "../validate";

// The ledger: every naira recorded, pending until approved. It grows without end, so it is
// always queried, never loaded whole. Indexes are in firestore.indexes.json.

/** Postings that still count. The same rule as `stands`, as a list a Firestore query can use. */
const STANDING: PostingStatus[] = ["pending", "approved"];

async function shape(store: Store, p: Posting) {
  const card = (await store.cardsById()).get(p.cardId);
  const customer = (await store.customersById()).get(p.customerId);
  const market = customer ? (await store.marketsById()).get(customer.marketId) : undefined;
  return {
    id: p.id,
    reference: p.reference,
    customer: customer?.fullName ?? null,
    customer_id: p.customerId,
    customer_code: customer?.code ?? null,
    card_id: p.cardId,
    card_no: card?.cardNo ?? null,
    collector: (await store.staffById()).get(p.collectorId)?.fullName ?? null,
    collector_id: p.collectorId,
    market: market?.name ?? null,
    days: p.days,
    daily_amount: p.dailyAmount,
    amount: p.amount,
    method: p.method,
    channel: p.channel,
    posted_at: p.postedAt,
    synced_at: p.syncedAt,
    status: p.status,
    note: p.note,
    flag_note: p.flagNote,
    flagged_by: p.flaggedBy === null ? null : (await store.staffById()).get(p.flaggedBy)?.fullName ?? null,
    flagged_at: p.flaggedAt,
  };
}

export interface PostingFilters {
  status?: string | null;
  collectorId?: number | null;
  customerId?: number | null;
  cardId?: number | null;
  date?: string | null;
  /** A range of days, both ends included. Ignored when `date` names a single one. */
  from?: string | null;
  to?: string | null;
  limit?: number | null;
}

export async function listPostings(store: Store, filters: PostingFilters = {}) {
  let query: Query<Posting> = postings();
  if (filters.status) query = query.where("status", "==", filters.status);
  if (filters.collectorId) query = query.where("collectorId", "==", filters.collectorId);
  if (filters.customerId) query = query.where("customerId", "==", filters.customerId);
  if (filters.cardId) query = query.where("cardId", "==", filters.cardId);
  if (filters.date) query = query.where("postedDay", "==", filters.date);
  // A range is an inequality, and Firestore then insists the first ordering is the same field.
  const ranged = !filters.date && (!!filters.from || !!filters.to);
  if (ranged && filters.from) query = query.where("postedDay", ">=", filters.from);
  if (ranged && filters.to) query = query.where("postedDay", "<=", filters.to);
  const limit = Math.max(1, Math.min(filters.limit ?? 200, 1000));
  const ordered = ranged ? query.orderBy("postedDay", "desc") : query;
  const found = await ordered.orderBy("postedAt", "desc").orderBy("id", "desc").limit(limit).get();
  return Promise.all(found.docs.map((doc) => shape(store, doc.data())));
}

/** The latest day before this one that has a posting on it, whatever became of the posting. */
export async function postingDayBefore(date: string): Promise<string | null> {
  const found = await postings().where("postedDay", "<", date).orderBy("postedDay", "desc").limit(1).get();
  return found.empty ? null : found.docs[0].data().postedDay;
}

export async function findPosting(store: Store, id: number) {
  if (!isId(id)) return null;
  const found = await postings().where("id", "==", id).limit(1).get();
  return found.empty ? null : shape(store, found.docs[0].data());
}

async function total(query: Query<Posting>): Promise<number> {
  const result = await query.aggregate({ total: AggregateField.sum("amount") }).get();
  return result.data().total;
}

/** Money recorded between two days, both included. */
export const totalBetween = (from: string, to: string) =>
  total(postings().where("status", "in", STANDING).where("postedDay", ">=", from).where("postedDay", "<=", to));

export const totalFor = (date: string, collectorId: number | null = null) => {
  const day = postings().where("status", "in", STANDING).where("postedDay", "==", date);
  return total(collectorId === null ? day : day.where("collectorId", "==", collectorId));
};

export async function pendingCount(): Promise<number> {
  return (await postings().where("status", "==", "pending").count().get()).data().count;
}
