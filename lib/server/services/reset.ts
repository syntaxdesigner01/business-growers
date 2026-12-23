import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { HttpError } from "../api/errors";
import { audit } from "../audit";
import { randomToken, sha256 } from "../auth/hash";
import { assertStrongPassword, hashSecret } from "../auth/password";
import { endAllSessions } from "../auth/session";
import { clearAttempts, takeAttempt } from "../auth/throttle";
import { db } from "../db";
import { emailStaff } from "../mail/queue";
import { appUrl, passwordChanged, passwordResetLink, passwordSetupLink } from "../mail/templates";
import { findStaff, findStaffByEmail, staffRef, type Staff } from "../staff/staff";
import { DOORS, doorFor, signInKey } from "./sign-in";

// Credential recovery. Every role signs in with a password now, and every role resets it the
// same way: an emailed, single-use link that expires. Collectors used to need an office-read
// code over the phone for a 4-character PIN; they're a normal self-service case like everyone
// else now.

const EXPIRY_MS = 10 * 60 * 1000;
const ACTIVATION_EXPIRY_MS = 24 * 60 * 60 * 1000;

/** staff_resets/{sha256(token)} — the link token itself is never stored. */
interface Reset {
  staffId: number;
  expiresAt: Timestamp;
  confirmedAt: Timestamp | null;
}

const resets = () => db().collection("staff_resets");
const resetRef = (token: string) => resets().doc(sha256(token));

function usable(reset: Reset | undefined): Reset {
  if (!reset) throw HttpError.notFound("That link is invalid.");
  if (reset.confirmedAt) throw HttpError.conflict("That link has already been used.");
  if (reset.expiresAt.toMillis() < Date.now()) throw HttpError.conflict("That link has expired. Ask for a new one.");
  return reset;
}

async function createReset(staff: Staff, expiryMs: number): Promise<string> {
  const token = randomToken();
  await resetRef(token).create({
    staffId: staff.id,
    expiresAt: Timestamp.fromMillis(Date.now() + expiryMs),
    confirmedAt: null,
  } satisfies Reset);
  return token;
}

/** Self-service: a staff member of any role asks to reset their own password. */
export async function forgotPassword(email: string): Promise<void> {
  // The answer is the same whether or not the address matched, or was asked too often.
  if (!(await takeAttempt(`forgot:${email.trim().toLowerCase()}`, 3))) return;
  const staff = await findStaffByEmail(email);
  if (!staff) return;

  const token = await createReset(staff, EXPIRY_MS);
  await emailStaff(
    staff,
    // The link has to open the door this account actually signs in at: a super admin sent to
    // the staff page would set a new password and then be refused by it.
    (secret) => passwordResetLink(staff.fullName, `${appUrl(DOORS[staff.role])}?reset=${secret(token)}`),
    staff.id,
  );
}

/** The office activated a fresh account: the person chooses their own first password. */
export async function sendPasswordSetupLink(staff: Staff, actorId: number): Promise<void> {
  const token = await createReset(staff, ACTIVATION_EXPIRY_MS);
  await emailStaff(
    staff,
    (secret) => passwordSetupLink(staff.fullName, `${appUrl(DOORS[staff.role])}?reset=${secret(token)}`),
    actorId,
  );
}

export async function resetPassword(token: string, password: string): Promise<void> {
  assertStrongPassword(password);
  const ref = resetRef(token);
  usable((await ref.get()).data() as Reset | undefined);
  const passwordHash = await hashSecret(password);

  const staffId = await db().runTransaction(async (transaction) => {
    // Checked again inside, so one link cannot be used twice at the same moment.
    const reset = usable((await transaction.get(ref)).data() as Reset | undefined);
    transaction.update(staffRef(reset.staffId), { passwordHash });
    transaction.update(ref, { confirmedAt: Timestamp.now() });
    audit(transaction, reset.staffId, "staff.reset_password", `staff:${reset.staffId}`);
    return reset.staffId;
  });

  await endAllSessions(staffId);
  const staff = await findStaff(staffId);
  if (!staff) return;
  await clearAttempts(signInKey(doorFor(staff.role), staff.email));
  await emailStaff(staff, () => passwordChanged(staff.fullName, appUrl(DOORS[staff.role])), staffId);
}
