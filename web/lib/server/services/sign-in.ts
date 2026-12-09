import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { HttpError } from "../api/errors";
import { audit } from "../audit";
import { verifySecret } from "../auth/password";
import { createSession, endSession } from "../auth/session";
import { clearAttempts, takeAttempt } from "../auth/throttle";
import { db } from "../db";
import { findStaffByEmail, staffRef, type Staff } from "../staff/staff";

/** Admins and super admins use email + password; collectors use email + PIN. Savers never sign in. */
export type SignInKind = "admin" | "collector";

export const signInKey = (kind: SignInKind, email: string) => `login:${kind}:${email.trim().toLowerCase()}`;

export async function signIn(kind: SignInKind, email: string, secret: string): Promise<{ staff: Staff; token: string }> {
  const key = signInKey(kind, email);
  // Unknown addresses are counted too, so a lockout says nothing about who exists.
  if (!(await takeAttempt(key))) {
    throw new HttpError("Too many tries. Wait 15 minutes and try again, or ask the office.", 429);
  }

  const found = await findStaffByEmail(email);
  const staff = found && (found.role === "collector") === (kind === "collector") ? found : null;
  const hash = kind === "collector" ? staff?.pinHash : staff?.passwordHash;

  if (!(await verifySecret(secret, hash)) || !staff) {
    throw HttpError.unauthorized(
      kind === "collector" ? "That email and PIN do not match." : "That email and password do not match.",
    );
  }
  await clearAttempts(key);

  if (staff.status === "suspended") throw HttpError.forbidden("This account is suspended. Talk to the office.");
  if (staff.status === "pending") {
    throw HttpError.forbidden("This account has not been activated yet. Ask the office to activate it.");
  }

  const token = await createSession(staff.id);
  await db().runTransaction(async (transaction) => {
    transaction.update(staffRef(staff.id), { lastLoginAt: FieldValue.serverTimestamp() });
    audit(transaction, staff.id, "auth.login", `staff:${staff.id}`, { role: staff.role });
  });
  const fresh = await findStaffByEmail(email);
  return { staff: fresh ?? staff, token };
}

export async function signOut(token: string): Promise<void> {
  const staffId = await endSession(token);
  if (staffId === null) return;
  await db().runTransaction(async (transaction) => {
    audit(transaction, staffId, "auth.logout", `staff:${staffId}`);
  });
}
