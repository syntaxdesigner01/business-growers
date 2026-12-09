import "server-only";
import { AggregateField, type Query } from "firebase-admin/firestore";
import { postings } from "../data/refs";
import type { Store } from "../data/store";
import type { Posting } from "../data/types";
import { isId } from "../validate";

// The ledger: every naira recorded, pending until approved. It grows without end, so it is
// always queried, never loaded whole. Indexes are in firestore.indexes.json.

/** Postings that still count: everything not reversed. */
const STANDING = ["pending", "approved"];

async function shape(store: Store, p: Posting) {
  const account = (await store.accountsById()).get(p.accountId)!;
  const product = (await store.productsById()).get(p.productId)!;
  const customer = p.customerId === null ? undefined : (await store.customersById()).get(p.customerId);
  const group = p.groupId === null ? undefined : (await store.groupsById()).get(p.groupId);
  const market = customer ? (await store.marketsById()).get(customer.marketId) : undefined;
  const basket = account.packageId === null ? undefined : (await store.packagesById()).get(account.packageId);
  return {
    id: p.id,
    reference: p.reference,
    // A corporate posting has a group where the saver's name would be.
    customer: customer?.fullName ?? group?.name ?? null,
    customer_id: p.customerId,
    customer_code: customer?.code ?? group?.code ?? null,
    group_id: p.groupId,
    account_id: p.accountId,
    account_no: account.accountNo,
    product: product.code,
    product_name: product.name,
    collector: (await store.staffById()).get(p.collectorId)?.fullName ?? null,
    collector_id: p.collectorId,
    market: market?.name ?? null,
    amount: p.amount,
    method: p.method,
    channel: p.channel,
    posted_at: p.postedAt,
    synced_at: p.syncedAt,
    status: p.status,
    note: p.note,
    package: basket?.name ?? null,
    is_package: product.code === "food_basket",
  };
}

export interface PostingFilters {
  status?: string | null;
  collectorId?: number | null;
  customerId?: number | null;
  accountId?: number | null;
  product?: string | null;
  date?: string | null;
  limit?: number | null;
}

export async function listPostings(store: Store, filters: PostingFilters = {}) {
  let query: Query<Posting> = postings();
  if (filters.status) query = query.where("status", "==", filters.status);
  if (filters.collectorId) query = query.where("collectorId", "==", filters.collectorId);
  if (filters.customerId) query = query.where("customerId", "==", filters.customerId);
  if (filters.accountId) query = query.where("accountId", "==", filters.accountId);
  if (filters.date) query = query.where("postedDay", "==", filters.date);
  if (filters.product) {
    const product = (await store.products()).find((p) => p.code === filters.product);
    if (!product) return [];
    query = query.where("productId", "==", product.id);
  }
  const limit = Math.max(1, Math.min(filters.limit ?? 200, 1000));
  const found = await query.orderBy("postedAt", "desc").orderBy("id", "desc").limit(limit).get();
  return Promise.all(found.docs.map((doc) => shape(store, doc.data())));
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
