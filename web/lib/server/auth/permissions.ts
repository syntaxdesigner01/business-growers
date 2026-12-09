import "server-only";
import { db } from "../db";
import type { Actor } from "./types";

/**
 * The matrix edited in Settings → Roles & permissions, stored as one document per role:
 * role_permissions/{role} = { approve_withdrawals: true, ... }
 */
export async function can(actor: Actor, permission: string): Promise<boolean> {
  if (actor.role === "super_admin") return true;
  const snapshot = await db().collection("role_permissions").doc(actor.role).get();
  return snapshot.get(permission) === true;
}
