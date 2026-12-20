import "server-only";
import { randomInt } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { HttpError } from "../api/errors";
import { audit } from "../audit";
import { randomToken, sha256 } from "../auth/hash";
import { hashSecret, verifySecret } from "../auth/password";
import { endAllSessions } from "../auth/session";
import { clearAttempts, takeAttempt } from "../auth/throttle";
import { db } from "../db";
import { pin as newPin } from "../ids";
import { emailStaff } from "../mail/queue";
import { adminResetLink, appUrl, collectorResetLink, pinConfirmed } from "../mail/templates";
import { findStaff, findStaffByEmail, staffRef, type Staff } from "../staff/staff";
import { DOORS, signInKey } from "./sign-in";

// Credential recovery. Two separate flows:
//  - Admins: self-service — an emailed link to pick a new password.
//  - Collectors: office-initiated, two-factor — the collector is emailed a new PIN and a
//    confirm link, while a one-time code is shown only to the office, to be read out by phone.
//    The PIN goes live only when both arrive together.

const EXPIRY_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

type Kind = "admin_password" | "collector_pin";

/** staff_resets/{sha256(token)} — the link token itself is never stored. */
interface Reset {
  staffId: number;
  kind: Kind;
  otpHash: string | null;
  pinHash: string | null; // the pending PIN, not live until confirmed
  attempts: number;
  expiresAt: Timestamp;
  confirmedAt: Timestamp | null;
  createdBy: number | null;
}

const resets = () => db().collection("staff_resets");
const resetRef = (token: string) => resets().doc(sha256(token));

function usable(reset: Reset | undefined, kind: Kind): Reset {
  if (!reset || reset.kind !== kind) throw HttpError.notFound("That link is invalid.");
  if (reset.confirmedAt) throw HttpError.conflict("That link has already been used.");
  if (reset.expiresAt.toMillis() < Date.now()) throw HttpError.conflict("That link has expired. Ask for a new one.");
  return reset;
}

const outstandingPinResets = (staffId: number) =>
  resets().where("staffId", "==", staffId).where("kind", "==", "collector_pin").where("confirmedAt", "==", null);

export async function forgotAdminPassword(email: string): Promise<void> {
  // The answer is the same whether or not the address matched, or was asked too often.
  if (!(await takeAttempt(`forgot:${email.trim().toLowerCase()}`, 3))) return;
  const staff = await findStaffByEmail(email);
  if (!staff || staff.role === "collector") return;

  const token = randomToken();
  await resetRef(token).create({
    staffId: staff.id,
    kind: "admin_password",
    otpHash: null,
    pinHash: null,
    attempts: 0,
    expiresAt: Timestamp.fromMillis(Date.now() + EXPIRY_MS),
    confirmedAt: null,
    createdBy: null,
  } satisfies Reset);

  await emailStaff(
    staff,
    // The link has to open the door this account actually signs in at: a super admin sent to
    // the staff page would set a new password and then be refused by it.
    (secret) => adminResetLink(staff.fullName, `${appUrl(DOORS[staff.role])}?reset=${secret(token)}`),
    staff.id,
  );
}

export async function resetAdminPassword(token: string, password: string): Promise<void> {
  if (password.length < 8) throw HttpError.badRequest("A password needs at least 8 characters.");
  const ref = resetRef(token);
  usable((await ref.get()).data() as Reset | undefined, "admin_password");
  const passwordHash = await hashSecret(password);

  const staffId = await db().runTransaction(async (transaction) => {
    // Checked again inside, so one link cannot be used twice at the same moment.
    const reset = usable((await transaction.get(ref)).data() as Reset | undefined, "admin_password");
    transaction.update(staffRef(reset.staffId), { passwordHash });
    transaction.update(ref, { confirmedAt: Timestamp.now() });
    audit(transaction, reset.staffId, "staff.reset_password", `staff:${reset.staffId}`);
    return reset.staffId;
  });

  await endAllSessions(staffId);
  const staff = await findStaff(staffId);
  if (staff) await clearAttempts(signInKey("admin", staff.email));
}

async function collector(staffId: number): Promise<Staff> {
  const staff = await findStaff(staffId);
  if (!staff || staff.role !== "collector") throw HttpError.notFound("That collector does not exist.");
  return staff;
}

async function emailPinLink(staff: Staff, pin: string, token: string, actorId: number): Promise<void> {
  await emailStaff(
    staff,
    (secret) =>
      collectorResetLink(staff.fullName, secret(pin), `${appUrl("/collector/login")}?reset=${secret(token)}`),
    actorId,
  );
}

/** Returns the one-time code. It is shown to the office once and stored only as a hash. */
export async function sendCollectorCode(staffId: number, actorId: number) {
  const staff = await collector(staffId);
  const pin = newPin();
  const otp = String(randomInt(100000, 1000000));
  const token = randomToken();
  const [otpHash, pinHash] = await Promise.all([hashSecret(otp), hashSecret(pin)]);

  await db().runTransaction(async (transaction) => {
    // Only the newest code is ever valid.
    const earlier = await transaction.get(outstandingPinResets(staffId));
    earlier.docs.forEach((doc) => transaction.delete(doc.ref));
    transaction.create(resetRef(token), {
      staffId,
      kind: "collector_pin",
      otpHash,
      pinHash,
      attempts: 0,
      expiresAt: Timestamp.fromMillis(Date.now() + EXPIRY_MS),
      confirmedAt: null,
      createdBy: actorId,
    } satisfies Reset);
    audit(transaction, actorId, "staff.send_code", `staff:${staffId}`);
  });

  await emailPinLink(staff, pin, token, actorId);
  return { otp, expires_in_seconds: EXPIRY_MS / 1000 };
}

/** A fresh PIN and link by email; the one-time code and its countdown stay as they were. */
export async function resendCollectorCode(staffId: number, actorId: number): Promise<void> {
  const staff = await collector(staffId);
  const pin = newPin();
  const token = randomToken();
  const pinHash = await hashSecret(pin);

  await db().runTransaction(async (transaction) => {
    const outstanding = await transaction.get(outstandingPinResets(staffId));
    const live = outstanding.docs.find((doc) => (doc.data() as Reset).expiresAt.toMillis() >= Date.now());
    if (!live) {
      throw HttpError.conflict('There is no active code to resend. Click "Send code" to start a new one.');
    }
    // The old link stops working the moment this one is saved.
    transaction.delete(live.ref);
    transaction.create(resetRef(token), { ...(live.data() as Reset), pinHash });
    audit(transaction, actorId, "staff.resend_code", `staff:${staffId}`);
  });

  await emailPinLink(staff, pin, token, actorId);
}

export async function confirmCollectorReset(token: string, otp: string, pin: string): Promise<void> {
  const ref = resetRef(token);
  // The attempt is counted before it is checked, so parallel guesses cannot beat the limit.
  const reset = await db().runTransaction(async (transaction) => {
    const held = usable((await transaction.get(ref)).data() as Reset | undefined, "collector_pin");
    if (held.attempts >= MAX_ATTEMPTS) {
      throw HttpError.conflict("Too many attempts. Ask the office to send a new code.");
    }
    transaction.update(ref, { attempts: held.attempts + 1 });
    return held;
  });

  const [otpOk, pinOk] = await Promise.all([verifySecret(otp, reset.otpHash), verifySecret(pin, reset.pinHash)]);
  if (!otpOk || !pinOk) {
    throw HttpError.badRequest("That code and PIN do not match. Check them and try again.");
  }

  await db().runTransaction(async (transaction) => {
    const held = usable((await transaction.get(ref)).data() as Reset | undefined, "collector_pin");
    transaction.update(staffRef(held.staffId), { pinHash: held.pinHash });
    transaction.update(ref, { confirmedAt: Timestamp.now() });
    audit(transaction, held.staffId, "staff.confirm_reset", `staff:${held.staffId}`);
  });

  await endAllSessions(reset.staffId);
  const staff = await findStaff(reset.staffId);
  if (!staff) return;
  await clearAttempts(signInKey("collector", staff.email));
  await emailStaff(staff, (secret) => pinConfirmed(staff.fullName, secret(pin)), staff.id);
}
