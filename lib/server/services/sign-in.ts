import "server-only";
import { HttpError } from "../api/errors";
import { audit } from "../audit";
import { verifySecret } from "../auth/password";
import { createSession, endSession } from "../auth/session";
import { clearAttempts, takeAttempt } from "../auth/throttle";
import { db } from "../db";
import { findStaffByEmail, staffRef, type Staff } from "../staff/staff";
import { now } from "../time";

/**
 * One door per role. Super admins and admins use email + password, collectors email + PIN, and
 * savers never sign in at all. The door and the role have to match: an account is told where it
 * does belong, but only once it has proved it is that account — see `signIn` below.
 */
export type SignInKind = "super_admin" | "admin" | "collector";

/** Where each role signs in. The one place that knows, so nothing hardcodes a path twice. */
export const DOORS: Record<SignInKind, string> = {
  super_admin: "/admin/login",
  admin: "/staff/login",
  collector: "/collector/login",
};

const WHOSE_DOOR: Record<SignInKind, string> = {
  super_admin: "the super admin sign-in",
  admin: "the staff sign-in",
  collector: "the collector sign-in",
};

export const signInKey = (kind: SignInKind, email: string) => `login:${kind}:${email.trim().toLowerCase()}`;

export async function signIn(kind: SignInKind, email: string, secret: string): Promise<{ staff: Staff; token: string }> {
  const key = signInKey(kind, email);
  // Unknown addresses are counted too, so a lockout says nothing about who exists.
  if (!(await takeAttempt(key))) {
    throw new HttpError("Too many tries. Wait 15 minutes and try again, or ask the office.", 429);
  }

  const staff = await findStaffByEmail(email);
  // The secret is checked against what THIS DOOR asks for, not what the account happens to hold.
  // An office door asks for a password; a collector has none, so their PIN cannot be offered to
  // one — a four-character PIN must never be accepted anywhere a password is expected.
  const hash = kind === "collector" ? staff?.pinHash : staff?.passwordHash;

  // The secret is checked FIRST, against the account's own hash, so that the "wrong door"
  // message below can only ever be seen by someone who already knows the password. A wrong
  // password, or an address nobody holds, gets the same answer it always did — verifySecret
  // compares against a decoy when there is no account, so the timing matches too.
  if (!(await verifySecret(secret, hash)) || !staff) {
    throw HttpError.unauthorized(
      kind === "collector" ? "That email and PIN do not match." : "That email and password do not match.",
    );
  }
  if (staff.role !== kind) {
    await clearAttempts(key);
    throw HttpError.forbidden(
      `That account signs in at ${DOORS[staff.role as SignInKind]} — ${WHOSE_DOOR[staff.role as SignInKind]}.`,
    );
  }
  await clearAttempts(key);

  if (staff.status === "suspended") throw HttpError.forbidden("This account is suspended. Talk to the office.");
  if (staff.status === "pending") {
    throw HttpError.forbidden("This account has not been activated yet. Ask the office to activate it.");
  }

  const token = await createSession(staff.id);
  await db().runTransaction(async (transaction) => {
    transaction.update(staffRef(staff.id), { lastLoginAt: now() });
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
