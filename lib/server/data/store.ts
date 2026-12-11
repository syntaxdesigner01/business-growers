import "server-only";
import type { CollectionReference } from "firebase-admin/firestore";
import * as refs from "./refs";

/**
 * Reads for one request. Each collection is fetched at most once, and the repositories join,
 * filter and sort in memory — the work SQL used to do. That suits a co-operative's size; the
 * ledger, messages and audit log grow without end, so those are always queried instead.
 */
export class Store {
  private readonly loaded = new Map<string, Promise<unknown[]>>();
  private readonly indexed = new Map<string, Promise<Map<number, unknown>>>();

  private all<T>(of: () => CollectionReference<T>): Promise<T[]> {
    const ref = of();
    let rows = this.loaded.get(ref.path);
    if (!rows) {
      rows = ref.get().then((found) => found.docs.map((doc) => doc.data()));
      this.loaded.set(ref.path, rows);
    }
    return rows as Promise<T[]>;
  }

  private map<T extends { id: number }>(of: () => CollectionReference<T>): Promise<Map<number, T>> {
    const path = of().path;
    let rows = this.indexed.get(path);
    if (!rows) {
      rows = this.all(of).then((list) => new Map(list.map((row) => [row.id, row])));
      this.indexed.set(path, rows);
    }
    return rows as Promise<Map<number, T>>;
  }

  markets = () => this.all(refs.markets);
  marketsById = () => this.map(refs.markets);
  staff = async () => (await this.all(refs.staff)).filter((person) => !person.deletedAt);
  /** Includes removed staff, so old records still show who acted. */
  staffById = () => this.map(refs.staff);
  customers = () => this.all(refs.customers);
  customersById = () => this.map(refs.customers);
  groups = () => this.all(refs.groups);
  groupsById = () => this.map(refs.groups);
  products = async () => [...(await this.all(refs.products))].sort((a, b) => a.sortOrder - b.sortOrder);
  productsById = () => this.map(refs.products);
  packages = () => this.all(refs.packages);
  packagesById = () => this.map(refs.packages);
  accounts = () => this.all(refs.accounts);
  accountsById = () => this.map(refs.accounts);
  withdrawals = () => this.all(refs.withdrawals);
  loans = () => this.all(refs.loans);
  remittances = () => this.all(refs.remittances);
}

/** Names are ordered the way MySQL ordered them: without regard to case or accents. */
export const compareText = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base" });

export const matches = (search: string, ...values: (string | null | undefined)[]) => {
  const needle = search.toLowerCase();
  return values.some((value) => value?.toLowerCase().includes(needle));
};

export const sum = <T>(rows: T[], of: (row: T) => number) => rows.reduce((total, row) => total + of(row), 0);

export function countBy<T extends string>(rows: { status: T }[], zero: Record<string, number>): Record<string, number> {
  const counts = { ...zero };
  for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
  return counts;
}
