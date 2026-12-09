import "server-only";
import { HttpError } from "../api/errors";
import { ROLES, type Role } from "../auth/types";
import * as refs from "../data/refs";
import type { Product } from "../data/types";
import { transaction } from "../data/tx";
import { isId, text, whole } from "../validate";

// Settings, the roles matrix and the few product details that may be edited. Super admin only.

const { byId } = refs;
const NAME = /^[a-z0-9_]{1,80}$/;

/** Settings the client removed. Refused outright rather than written back and ignored. */
const RETIRED: Record<string, string> = {
  cycle_days: "There is no savings cycle any more — a term belongs to the product.",
  min_daily_amount: "There is no agreed daily amount — savers put in what they like.",
  package_cash_out_fee: "Cashing out a basket is free. The co-op charges no fees.",
  withdrawal_notice_days: "Notice is set in hours now — use withdrawal_notice_hours (48).",
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export async function updateSettings(values: unknown, actorId: number): Promise<void> {
  if (!isObject(values) || Object.keys(values).length === 0) throw HttpError.badRequest("Nothing to save.");
  const entries = Object.entries(values).map(([key, value]) => {
    if (!NAME.test(key) || !["string", "number", "boolean"].includes(typeof value)) {
      throw HttpError.badRequest("Settings must be simple values.");
    }
    if (Object.hasOwn(RETIRED, key)) throw HttpError.badRequest(RETIRED[key]);
    return [key, typeof value === "boolean" ? (value ? "1" : "") : String(value)] as const;
  });

  await transaction(async (tx) => {
    for (const [key, value] of entries) tx.set(refs.settings().doc(key), { value });
    tx.audit(actorId, "settings.update", "settings", Object.keys(values));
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

/**
 * Switch a product on or off, reorder it, or reword its public line. Never the rate or term:
 * those are the agreement, and an account keeps the rate it opened on.
 */
export async function updateProduct(id: number, input: Readonly<Record<string, unknown>>, actorId: number) {
  const sent = (key: string) => input[key] !== undefined && input[key] !== null;
  if (["rate_pct", "rate", "terms", "term_months"].some(sent)) {
    throw HttpError.badRequest("Rates and terms are part of the agreement and cannot be changed here.");
  }
  const patch: Partial<Product> = {};
  const changed: string[] = [];
  if (sent("active")) {
    patch.active = Boolean(input.active) && input.active !== "0";
    changed.push("active");
  }
  if (sent("blurb")) {
    patch.blurb = text(input.blurb);
    changed.push("blurb");
  }
  if (sent("sort_order")) {
    patch.sortOrder = whole(input.sort_order) ?? 0;
    changed.push("sort_order");
  }
  if (changed.length === 0) throw HttpError.badRequest("Nothing to change.");

  await transaction(async (tx) => {
    if (!isId(id) || !(await tx.get(byId(refs.products, id)))) {
      throw HttpError.notFound("That product does not exist.");
    }
    tx.update(byId(refs.products, id), patch);
    tx.audit(actorId, "product.update", `product:${id}`, changed);
  });
}
