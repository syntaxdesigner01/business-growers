import "server-only";
import { HttpError } from "../api/errors";
import { audit } from "../audit";
import type { Role } from "../auth/types";
import { verifySecret } from "../auth/password";
import { createSession, endSession } from "../auth/session";
import { clearAttempts, takeAttempt } from "../auth/throttle";
import { db } from "../db";
import { findStaffByEmail, staffRef, type Staff } from "../staff/staff";
import { now } from "../time";

/**
 * Three doors, not three roles. Everyone signs in with email + password now; the super admin's
 * door and the collector's door each take one role, and every other office role (admin,
 * manager, accountant, cashier, secretary) shares the staff door. The door and the role have to
 * match: an account is told where it does belong, but only once it has proved it is that
 * account — see `signIn` below.
 */
export type SignInKind = "super_admin" | "admin" | "collector";

/** Which roles are accepted at each door. */
export const ROLES_AT_DOOR: Record<SignInKind, Role[]> = {
  super_admin: ["super_admin"],
  admin: ["admin", "manager", "accountant", "cashier", "secretary"],
  collector: ["collector"],
};

/** Where each role signs in. The one place that knows, so nothing hardcodes a path twice. */
export const DOORS: Record<Role, string> = {
  super_admin: "/admin/login",
  admin: "/staff/login",
  manager: "/staff/login",
  accountant: "/staff/login",
  cashier: "/staff/login",
  secretary: "/staff/login",
  collector: "/collector/login",
};

const WHOSE_DOOR: Record<Role, string> = {
  super_admin: "the super admin sign-in",
  admin: "the staff sign-in",
  manager: "the staff sign-in",
  accountant: "the staff sign-in",
  cashier: "the staff sign-in",
  secretary: "the staff sign-in",
  collector: "the collector sign-in",
};

export const signInKey = (kind: SignInKind, email: string) => `login:${kind}:${email.trim().toLowerCase()}`;

/** Which door a role's throttle/attempt counters live under. */
export function doorFor(role: Role): SignInKind {
  if (role === "super_admin") return "super_admin";
  if (role === "collector") return "collector";
  return "admin";
}

export async function signIn(kind: SignInKind, email: string, secret: string): Promise<{ staff: Staff; token: string }> {
  const key = signInKey(kind, email);
  // Unknown addresses are counted too, so a lockout says nothing about who exists.
  if (!(await takeAttempt(key))) {
    throw new HttpError("Too many tries. Wait 15 minutes and try again, or ask the office.", 429);
  }

  const staff = await findStaffByEmail(email);
  // Every role signs in with a password now — the secret is checked against the account's own
  // hash, before the door check below, so the "wrong door" message can only ever be seen by
  // someone who already knows the password. A wrong password, or an address nobody holds, gets
  // the same answer it always did — verifySecret compares against a decoy when there is no
  // account, so the timing matches too.
  if (!(await verifySecret(secret, staff?.passwordHash)) || !staff) {
    throw HttpError.unauthorized("That email and password do not match.");
  }
  if (!ROLES_AT_DOOR[kind].includes(staff.role)) {
    await clearAttempts(key);
    throw HttpError.forbidden(`That account signs in at ${DOORS[staff.role]} — ${WHOSE_DOOR[staff.role]}.`);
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
