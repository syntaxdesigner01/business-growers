import "server-only";
import { FieldValue, type Transaction } from "firebase-admin/firestore";
import { db } from "./db";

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
  transaction.create(db().collection("audit_log").doc(), {
    staffId,
    action,
    subject,
    details,
    createdAt: FieldValue.serverTimestamp(),
  });
}
