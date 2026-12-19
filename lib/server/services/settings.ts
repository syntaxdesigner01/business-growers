import "server-only";
import { HttpError } from "../api/errors";
import { ROLES, type Role } from "../auth/types";
import * as refs from "../data/refs";
import { transaction } from "../data/tx";

// Settings and the roles matrix. Super admin only.

const NAME = /^[a-z0-9_]{1,80}$/;

/**
 * The numbers that move money, and what each may be. Anything not listed here is free text —
 * an office address, a placeholder — but these are checked, because a typo in one of them
 * quietly changes what every saver is charged.
 */
const BOUNDED: Record<string, { min: number; max: number; whole?: boolean; note: string }> = {
  cycle_days: { min: 2, max: 366, whole: true, note: "A card needs at least 2 boxes." },
  min_daily_amount: { min: 1, max: 1_000_000, whole: true, note: "A daily amount must be at least \u20a61." },
  commission_days_per_cycle: { min: 1, max: 1, whole: true, note: "The co-op keeps exactly one day a card." },
  withdrawal_notice_days: { min: 0, max: 30, whole: true, note: "Notice runs from 0 to 30 days." },
  micro_credit_rate: { min: 0, max: 1000, note: "A rate runs from 0 to 1000 percent." },
  business_goal_rate: { min: 0, max: 1000, note: "A rate runs from 0 to 1000 percent." },
  sms_unit_cost: { min: 0, max: 10_000, note: "A unit cost cannot be negative." },
};

/** Settings that no longer exist, refused outright rather than written back and ignored. */
const RETIRED: Record<string, string> = {
  withdrawal_notice_hours: "Notice is counted in days now \u2014 use withdrawal_notice_days (2).",
  min_opening_amount: "A card opens on its daily amount \u2014 use min_daily_amount.",
  package_cash_out_fee: "There are no food baskets any more.",
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/** Keeps a money-affecting setting inside what the business actually allows. */
function checkBounds(key: string, value: string): void {
  const rule = BOUNDED[key];
  if (!rule) return;
  const number = Number(value);
  if (!Number.isFinite(number) || (rule.whole && !Number.isInteger(number))) {
    throw HttpError.badRequest(`${key} must be a number. ${rule.note}`);
  }
  if (number < rule.min || number > rule.max) throw HttpError.badRequest(rule.note);
}

/** What will actually be written, or the reason it will not be. Pure, so it can be tested alone. */
export function checkSettings(values: unknown): (readonly [string, string])[] {
  if (!isObject(values) || Object.keys(values).length === 0) throw HttpError.badRequest("Nothing to save.");
  return Object.entries(values).map(([key, value]) => {
    if (!NAME.test(key) || !["string", "number", "boolean"].includes(typeof value)) {
      throw HttpError.badRequest("Settings must be simple values.");
    }
    if (Object.hasOwn(RETIRED, key)) throw HttpError.badRequest(RETIRED[key]);
    const stored = typeof value === "boolean" ? (value ? "1" : "") : String(value);
    checkBounds(key, stored);
    return [key, stored] as const;
  });
}

export async function updateSettings(values: unknown, actorId: number): Promise<void> {
  const entries = checkSettings(values);

  await transaction(async (tx) => {
    for (const [key, value] of entries) tx.set(refs.settings().doc(key), { value });
    tx.audit(actorId, "settings.update", "settings", entries.map(([key]) => key));
  });
}

/** The on/off grid on Settings → Roles & permissions. */
export async function updatePermissions(changes: unknown, actorId: number): Promise<void> {
  if (!isObject(changes) || Object.keys(changes).length === 0) throw HttpError.badRequest("Nothing to save.");
  const roles = Object.entries(changes).map(([role, permissions]) => {
    if (!ROLES.includes(role as Role) || !isObject(permissions)) {
      throw HttpError.badRequest("Unknown role in the permission list.");
    }
    const entries = Object.entries(permissions).map(([name, allowed]) => {
      if (!NAME.test(name)) throw HttpError.badRequest("Unknown permission.");
      return [name, Boolean(allowed) && allowed !== "0"] as const;
    });
    return [role, Object.fromEntries(entries)] as const;
  });

  await transaction(async (tx) => {
    const current = await Promise.all(roles.map(([role]) => tx.get(refs.rolePermissions().doc(role))));
    roles.forEach(([role, permissions], i) => {
      tx.set(refs.rolePermissions().doc(role), { ...current[i], ...permissions });
    });
    tx.audit(actorId, "permissions.update", "role_permissions", Object.keys(changes));
  });
}
