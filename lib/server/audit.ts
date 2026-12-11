import "server-only";
import type { Transaction } from "firebase-admin/firestore";
import { auditLog, byId } from "./data/refs";
import type { AuditEntry } from "./data/types";
import { bigId } from "./ids";
import { now } from "./time";

/** One line of the audit trail, and where it goes. */
export function auditEntry(staffId: number | null, action: string, subject: string, details: unknown = null) {
  const id = bigId();
  const entry: AuditEntry = { id, staffId, action, subject, details, createdAt: now() };
  return [byId(auditLog, id), entry] as const;
}

/**
 * Every write records one of these. Pass the transaction so the entry and the change it
 * describes are saved together or not at all.
 */
export function audit(
  transaction: Transaction,
  staffId: number | null,
  action: string,
  subject: string,
  details: Record<string, unknown> | null = null,
): void {
  transaction.create(...auditEntry(staffId, action, subject, details));
}
