import "server-only";
import type { DocumentReference } from "firebase-admin/firestore";
import { HttpError } from "./api/errors";
import type { Tx } from "./data/tx";

// What the SQL column types and foreign keys used to enforce.

/** Optional text no longer than the old column. Blank becomes null. */
export function text(value: unknown, max = 255): string | null {
  if (value === null || value === undefined) return null;
  if (!["string", "number", "boolean"].includes(typeof value)) {
    throw HttpError.badRequest("That could not be saved. Check the details and try again.");
  }
  const trimmed = String(value).trim();
  if (trimmed.length > max) throw HttpError.badRequest("That could not be saved. One of the entries is too long.");
  return trimmed || null;
}

export function requiredText(value: unknown, max = 120): string {
  const result = text(value, max);
  if (result === null) throw HttpError.badRequest("Something required was left blank.");
  return result;
}

/** An optional whole number that is not negative. Blank becomes null. */
export function whole(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > Number.MAX_SAFE_INTEGER) {
    throw HttpError.badRequest("That could not be saved. Check the numbers and try again.");
  }
  return Math.trunc(number);
}

export const isId = (id: unknown): id is number => Number.isSafeInteger(id) && (id as number) > 0;

/** A record that something else points at must exist. */
export async function mustExist<T>(tx: Tx, ref: DocumentReference<T>): Promise<T> {
  const found = await tx.get(ref);
  if (found === null) {
    throw HttpError.badRequest("Something you chose is no longer there. Refresh the page and try again.");
  }
  return found;
}
