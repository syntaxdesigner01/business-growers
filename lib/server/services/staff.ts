import "server-only";
import { readName, type SavedName } from "../person-name";
import type { CollectionReference, DocumentReference } from "firebase-admin/firestore";
import { HttpError } from "../api/errors";
import { assertStrongPassword, hashSecret } from "../auth/password";
import { endAllSessions } from "../auth/session";
import { clearAttempts } from "../auth/throttle";
import { ROLES, type Role } from "../auth/types";
import { normalisePhone, STATES } from "../config";
import * as refs from "../data/refs";
import type { Staff, StaffStatus } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { code } from "../ids";
import { queueEmail } from "../mail/queue";
import { staffWelcomeAdmin } from "../mail/templates";
import { now } from "../time";
import { isId, mustExist, requiredText, text, whole } from "../validate";
import { doorFor, signInKey } from "./sign-in";
import { sendPasswordSetupLink } from "./reset";

// Staff management. Super admin only — admins run the day-to-day work instead.

const { byId, unique } = refs;

async function lock(tx: Tx, id: number): Promise<Staff> {
  const staff = isId(id) ? await tx.get(byId(refs.staff, id)) : null;
  if (!staff || staff.deletedAt) throw HttpError.notFound("That staff member does not exist.");
  return staff;
}

/**
 * Phone and email are unique across all staff, but super admins are not in the Staff list.
 * Say who holds it, or the office cannot see why it is taken.
 */
async function claim(
  tx: Tx,
  ref: DocumentReference,
  ownerId: number,
  actorId: number,
  field: "phone number" | "email address",
): Promise<void> {
  const held = (await tx.get(ref))?.staffId as number | undefined;
  if (held === ownerId) return;
  if (held !== undefined) {
    if (held === actorId) {
      throw HttpError.conflict(`That ${field} is the one you sign in with. Pick a different one for this staff member.`);
    }
    if ((await tx.get(byId(refs.staff, held)))?.role === "super_admin") {
      throw HttpError.conflict(
        `That ${field} already belongs to a super admin account — those don't appear in the Staff list, but it's still taken.`,
      );
    }
    throw HttpError.conflict(`A staff member already uses that ${field}.`);
  }
  tx.set(ref, { staffId: ownerId });
}

/** A salary is whole naira and never negative. Null, blank or zero means "not on the payroll". */
function salaryOf(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = whole(value);
  if (amount === null || amount < 0) throw HttpError.badRequest("A salary cannot be negative.");
  return amount === 0 ? null : amount;
}

export interface NewStaff {
  name: SavedName;
  phone: string;
  role: Role | null;
  email: string;
  marketId: number | null;
  dailyTarget: number;
  /** What they are paid a month. Null, or left out, means not on the payroll. */
  monthlySalary: number | null;
  password: string | null;
  kyc: Record<"nin" | "state_of_origin" | "lga_of_origin" | "state_of_residence" | "home_address" | "photo_path", string | null>;
}

/**
 * Creates the record as `pending`. A collector chooses their own password at activation, via an
 * emailed link; every other role's password is set here and goes live once activated.
 */
export async function createStaff(data: NewStaff, actorId: number) {
  const { role } = data;
  if (role === null) throw HttpError.badRequest("Pick a role.");
  const phone = normalisePhone(data.phone);
  const email = data.email.trim().toLowerCase();
  if (!email) throw HttpError.badRequest("Give them an email address — it's how they sign in.");
  if (role === "collector") {
    if (!data.marketId) throw HttpError.badRequest("A collector works one market. Pick the market.");
  } else if (!data.password) {
    throw HttpError.badRequest("This role needs a password.");
  }
  if (data.password) assertStrongPassword(data.password);
  const kyc = Object.fromEntries(Object.entries(data.kyc).map(([key, value]) => [key, text(value)]));
  if ((kyc.nin?.length ?? 0) > 11) throw HttpError.badRequest("A NIN is 11 digits.");
  const passwordHash = data.password ? await hashSecret(data.password) : null;

  return transaction(async (tx) => {
    if (data.marketId !== null) await mustExist(tx, byId(refs.markets, data.marketId));
    const id = await tx.next("staff");
    const staffCode = code("S", await tx.next("staff_codes"));
    await claim(tx, unique("staff-phone", requiredText(phone, 20)), id, actorId, "phone number");
    await claim(tx, unique("staff-email", requiredText(email, 160)), id, actorId, "email address");

    tx.create(byId(refs.staff, id), {
      id,
      staffCode,
      ...data.name,
      phone,
      email,
      role,
      marketId: data.marketId,
      dailyTarget: whole(data.dailyTarget) ?? 0,
      monthlySalary: salaryOf(data.monthlySalary),
      status: "pending",
      passwordHash,
      lastLoginAt: null,
      createdAt: now(),
      deletedAt: null,
    });
    tx.create(byId(refs.staffKyc, id), { staff_id: id, ...kyc });
    tx.audit(actorId, "staff.create", `staff:${id}`, { code: staffCode, role });
    return { id, code: staffCode };
  });
}

/**
 * A collector chooses their own first password, by an emailed link sent once activation is
 * confirmed; everyone else's password was already set at creation and simply goes live.
 */
export async function activateStaff(id: number, actorId: number): Promise<void> {
  const staff = await transaction(async (tx) => {
    const found = await lock(tx, id);
    if (found.status !== "pending") throw HttpError.conflict(`${found.fullName} is already active.`);
    const collector = found.role === "collector";
    if (!collector && !found.passwordHash) {
      throw HttpError.conflict("Set a password for this staff member before activating.");
    }
    tx.update(byId(refs.staff, id), { status: "active" });
    if (!collector) {
      queueEmail(tx, { audience: `staff:${id}`, to: found.email, actorId }, () =>
        staffWelcomeAdmin(found.fullName, found.email),
      );
    }
    tx.audit(actorId, "staff.activate", `staff:${id}`, { role: found.role });
    return found;
  });
  if (staff.role === "collector") await sendPasswordSetupLink({ ...staff, status: "active" }, actorId);
}

export async function updateStaff(id: number, input: Readonly<Record<string, unknown>>, actorId: number): Promise<void> {
  const patch: Partial<Staff> = {};
  const changed: string[] = [];
  const given = (key: string) => Object.hasOwn(input, key) && input[key] !== undefined && changed.push(key) > 0;

  const name = readName(input);
  if (name) { Object.assign(patch, name); changed.push("name"); }
  if (given("email")) patch.email = requiredText(input.email, 160).toLowerCase();
  if (given("phone")) patch.phone = requiredText(normalisePhone(String(input.phone ?? "")), 20);
  if (given("market_id")) patch.marketId = whole(input.market_id);
  if (given("daily_target")) patch.dailyTarget = whole(input.daily_target) ?? 0;
  // Setting this is what puts someone on the payroll; clearing it takes them off. It never
  // changes a month already paid — salary_payments keeps the figure it was paid at.
  if (given("monthly_salary")) patch.monthlySalary = salaryOf(input.monthly_salary);
  if (given("role")) {
    if (!ROLES.includes(input.role as Role)) throw HttpError.badRequest("Pick a role.");
    patch.role = input.role as Role;
  }
  if (changed.length === 0) throw HttpError.badRequest("Nothing to change.");

  await transaction(async (tx) => {
    const staff = await lock(tx, id);
    if (patch.marketId) await mustExist(tx, byId(refs.markets, patch.marketId));
    if (patch.phone && patch.phone !== staff.phone) {
      await claim(tx, unique("staff-phone", patch.phone), id, actorId, "phone number");
      tx.delete(unique("staff-phone", staff.phone));
    }
    if (patch.email && patch.email !== staff.email) {
      await claim(tx, unique("staff-email", patch.email), id, actorId, "email address");
      tx.delete(unique("staff-email", staff.email));
    }
    tx.update(byId(refs.staff, id), patch);
    tx.audit(actorId, "staff.update", `staff:${id}`, changed);
  });
}

export async function setStaffStatus(id: number, status: StaffStatus | null, actorId: number): Promise<void> {
  if (status === null || status === "pending") throw HttpError.badRequest("Unknown status.");
  if (id === actorId && status !== "active") throw HttpError.badRequest("You cannot suspend your own account.");
  await transaction(async (tx) => {
    const staff = await lock(tx, id);
    if (staff.status === "pending") {
      throw HttpError.conflict('This account is still pending — use "Activate account" first.');
    }
    tx.update(byId(refs.staff, id), { status });
    tx.audit(actorId, "staff.status", `staff:${id}`, { status });
  });
}

/**
 * Hands a collector's round to somebody else.
 *
 * Moves ONLY the pointers that say who collects for a saver now — `customers.collectorId` and
 * `cards.collectorId`. Deliberately untouched: postings, remittances, commissions, loan
 * repayments, and every `requestedBy` / `approvedBy` / `createdBy`. The schema already draws
 * that line for us: those columns are not nullable because they are history, and history does
 * not change hands. The roster moves, the record does not.
 *
 * A null destination releases the round instead — the "decide later" path, so an urgent removal
 * is never held up by an org-chart decision.
 */
export async function reassignRound(fromId: number, toId: number | null, actorId: number) {
  return transaction(async (tx) => {
    const from = await lock(tx, fromId);
    let to: Staff | null = null;
    if (toId !== null) {
      if (toId === fromId) throw HttpError.badRequest("That is the same person.");
      to = await lock(tx, toId);
      if (to.role !== "collector") throw HttpError.badRequest("A round can only go to another collector.");
      if (to.status !== "active") throw HttpError.badRequest(`${to.fullName} is not active, so the round cannot go to them.`);
    }

    const savers = await tx.query(refs.customers().where("collectorId", "==", fromId));
    const cards = await tx.query(refs.cards().where("collectorId", "==", fromId));
    const stamp = now();
    for (const saver of savers) tx.update(byId(refs.customers, saver.id), { collectorId: toId, updatedAt: stamp });
    for (const card of cards) tx.update(byId(refs.cards, card.id), { collectorId: toId, updatedAt: stamp });

    tx.audit(actorId, "staff.reassign_round", `staff:${fromId}`, {
      from: from.fullName,
      to: to?.fullName ?? null,
      savers: savers.length,
      cards: cards.length,
    });
    return { savers: savers.length, cards: cards.length, to: to?.fullName ?? null };
  });
}

/**
 * Someone has left. Their account goes out of the system; their history stays exactly where it
 * is, under their name.
 *
 * A hard delete can never be the answer here — `postings.collectorId` and
 * `remittances.collectorId` are not nullable, because "posted by X" has to keep resolving. So
 * this sets `deletedAt`, which every live query already filters on and which nothing in the
 * codebase had ever actually set: the off-switch was wired up with no button on it.
 *
 * The round moves in the same transaction, so it can never move without the removal landing
 * with it.
 */
export async function offboard(staffId: number, toId: number | null, actorId: number) {
  if (staffId === actorId) throw HttpError.badRequest("You cannot remove your own account.");
  const moved = await reassignRound(staffId, toId, actorId);
  await transaction(async (tx) => {
    const staff = await lock(tx, staffId);
    tx.update(byId(refs.staff, staffId), {
      deletedAt: now(),
      status: "suspended",
      // So the credentials cannot be used even if the row were ever brought back.
      passwordHash: null,
    });
    tx.audit(actorId, "staff.offboard", `staff:${staffId}`, {
      code: staff.staffCode,
      name: staff.fullName,
      round_to: moved.to,
      savers: moved.savers,
      cards: moved.cards,
    });
  });
  await endAllSessions(staffId);
  return moved;
}

/**
 * A real delete, freeing the phone and email. Refused once the account has any activity on
 * record: financial history is never lost, so `offboard` is the way out for anyone who has
 * actually worked. This stays for the one case it is right: a record created by mistake and
 * never used.
 */
export async function deleteStaff(id: number, actorId: number): Promise<void> {
  if (id === actorId) throw HttpError.badRequest("You cannot delete your own account.");
  await transaction(async (tx) => {
    const staff = await lock(tx, id);
    const links = [
      [refs.customers, ["collectorId", "requestedBy", "approvedBy"]],
      [refs.postings, ["collectorId", "approvedBy"]],
      [refs.cards, ["createdBy", "closedBy", "collectorId"]],
      [refs.withdrawals, ["requestedBy", "decidedBy"]],
      [refs.loans, ["createdBy", "decidedBy"]],
      [refs.remittances, ["collectorId", "confirmedBy"]],
      [refs.messages, ["sentBy"]],
    ] as const;
    const found = await Promise.all(
      links.flatMap(([collection, fields]) =>
        fields.map((field) => tx.query<unknown>((collection() as CollectionReference).where(field, "==", id).limit(1))),
      ),
    );
    const repaid = (await tx.query(refs.loans())).some((loan) => loan.repayments.some((r) => r.collectorId === id));
    if (repaid || found.some((rows) => rows.length > 0)) {
      throw HttpError.conflict(
        `${staff.fullName} has savers, postings or other activity on record, so the account cannot be wiped. Remove them instead — their history stays under their name.`,
      );
    }
    tx.delete(byId(refs.staff, id));
    tx.delete(byId(refs.staffKyc, id));
    tx.delete(unique("staff-phone", staff.phone));
    tx.delete(unique("staff-email", staff.email));
    tx.audit(actorId, "staff.delete", `staff:${id}`, { code: staff.staffCode });
  });
  await endAllSessions(id);
}

/** The office sets a new password for a staff member of any role. Every session of theirs ends. */
export async function resetCredential(id: number, secret: string | null, actorId: number): Promise<void> {
  const current = isId(id) ? (await byId(refs.staff, id).get()).data() : undefined;
  if (!current || current.deletedAt) throw HttpError.notFound("That staff member does not exist.");
  if (!secret) throw HttpError.badRequest("Give them a password.");
  assertStrongPassword(secret);
  const passwordHash = await hashSecret(secret);

  await transaction(async (tx) => {
    await lock(tx, id);
    tx.update(byId(refs.staff, id), { passwordHash });
    tx.audit(actorId, "staff.reset_password", `staff:${id}`);
  });
  await endAllSessions(id);
  await clearAttempts(signInKey(doorFor(current.role), current.email));
}

/** A market is just where collectors and savers are grouped. */
export async function createMarket(input: { name: string; lga: string; state: string }, actorId: number) {
  const name = input.name.trim();
  const lga = input.lga.trim();
  const state = input.state.trim();
  if (!name) throw HttpError.badRequest("Give the market a name.");
  if (!STATES.includes(state)) throw HttpError.badRequest("Pick a state.");
  if (!lga) throw HttpError.badRequest("Pick a local government.");

  return transaction(async (tx) => {
    const key = unique("market-name", requiredText(name));
    if (await tx.get(key)) throw HttpError.conflict("A market with that name already exists.");
    const id = await tx.next("markets");
    tx.create(key, { marketId: id });
    tx.create(byId(refs.markets, id), { id, name, lga: requiredText(lga), state });
    tx.audit(actorId, "market.create", `market:${id}`, { name, lga, state });
    return { id, name };
  });
}

export async function deleteMarket(id: number, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    const market = isId(id) ? await tx.get(byId(refs.markets, id)) : null;
    if (!market) throw HttpError.notFound("That market does not exist.");
    const staffCount = (await tx.query(refs.staff().where("marketId", "==", id))).length;
    const customerCount = (await tx.query(refs.customers().where("marketId", "==", id))).length;
    if (staffCount > 0 || customerCount > 0) {
      throw HttpError.conflict(
        `${market.name} still has ${staffCount} staff and ${customerCount} savers on it. Move them to another market first.`,
      );
    }
    tx.delete(byId(refs.markets, id));
    tx.delete(unique("market-name", market.name));
    tx.audit(actorId, "market.delete", `market:${id}`, { name: market.name });
  });
}
