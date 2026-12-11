import "server-only";
import type {
  DocumentData, DocumentReference, Query, Transaction, UpdateData, WithFieldValue,
} from "firebase-admin/firestore";
import { auditEntry } from "../audit";
import { db } from "../db";
import { sequence } from "./refs";

/**
 * One unit of work: everything a service reads and writes, saved together or not at all.
 *
 * Firestore requires every read before the first write, which would force the business rules
 * into an unnatural order. So writes are held back and sent at the end, and `get` returns the
 * document as it will be, including changes made earlier in the same unit. A `query` is the
 * exception: it only sees what is already saved.
 *
 * Firestore may run the whole thing again if someone else changed what was read, so anything
 * that leaves the database (email) goes through `afterCommit`.
 */
export class Tx {
  private readonly writes: (() => void)[] = [];
  private readonly seen = new Map<string, object | null>();
  readonly hooks: (() => void | Promise<void>)[] = [];

  constructor(private readonly transaction: Transaction) {}

  async get<T>(ref: DocumentReference<T>): Promise<T | null> {
    if (!this.seen.has(ref.path)) {
      const snapshot = await this.transaction.get(ref);
      this.seen.set(ref.path, (snapshot.data() as object | undefined) ?? null);
    }
    const data = this.seen.get(ref.path) as T | null;
    return data === null ? null : ({ ...data } as T);
  }

  async query<T>(query: Query<T>): Promise<T[]> {
    return (await this.transaction.get(query)).docs.map((doc) => doc.data() as T);
  }

  create<T>(ref: DocumentReference<T>, data: T): void {
    this.seen.set(ref.path, data as object);
    this.writes.push(() => this.transaction.create(ref, data as WithFieldValue<T>));
  }

  set<T>(ref: DocumentReference<T>, data: T): void {
    this.seen.set(ref.path, data as object);
    this.writes.push(() => this.transaction.set(ref, data as WithFieldValue<T>));
  }

  /** Changes some fields of a document that exists. */
  update<T>(ref: DocumentReference<T>, patch: Partial<T>): void {
    const known = this.seen.get(ref.path);
    if (known) this.seen.set(ref.path, { ...known, ...patch });
    this.writes.push(() => this.transaction.update(ref as DocumentReference, patch as UpdateData<DocumentData>));
  }

  delete(ref: DocumentReference<unknown>): void {
    this.seen.set(ref.path, null);
    this.writes.push(() => this.transaction.delete(ref));
  }

  /**
   * The next number in a sequence. Two people asking at once are served one after the other,
   * which also settles any "is it already there?" check made in the same unit of work.
   */
  async next(name: string): Promise<number> {
    const ref = sequence(name);
    const number = ((await this.get(ref))?.last ?? 0) + 1;
    this.set(ref, { last: number });
    return number;
  }

  /** Every write records one of these, saved with the change it describes. */
  audit(staffId: number | null, action: string, subject: string, details: unknown = null): void {
    this.create(...auditEntry(staffId, action, subject, details));
  }

  afterCommit(hook: () => void | Promise<void>): void {
    this.hooks.push(hook);
  }

  flush(): void {
    this.writes.forEach((write) => write());
  }
}

export async function transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
  let hooks: Tx["hooks"] = [];
  const result = await db().runTransaction(
    async (firestore) => {
      const tx = new Tx(firestore);
      const value = await work(tx);
      tx.flush();
      hooks = tx.hooks; // only the attempt that commits keeps its follow-ups
      return value;
    },
    { maxAttempts: 10 },
  );
  for (const hook of hooks) {
    // The write already succeeded, so a failure here is logged, never reported as the write failing.
    try {
      await hook();
    } catch (error) {
      console.error("[bg-db] after-commit task failed:", error);
    }
  }
  return result;
}
