import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { db } from "../db";
import { sha256 } from "./hash";

export const MAX_TRIES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

interface Counter {
  count: number;
  expiresAt: Timestamp;
}

export const throttleRef = (key: string) => db().collection("login_attempts").doc(sha256(key));

/**
 * Counts an attempt *before* it is checked, so many guesses sent at once cannot slip past
 * the limit. Returns false once `max` have been used; the block lasts 15 minutes.
 */
export async function takeAttempt(key: string, max = MAX_TRIES): Promise<boolean> {
  const ref = throttleRef(key);
  return db().runTransaction(async (transaction) => {
    const now = Date.now();
    const held = (await transaction.get(ref)).data() as Counter | undefined;
    const live = held && held.expiresAt.toMillis() > now ? held : undefined;
    const count = live?.count ?? 0;
    if (count >= max) return false;

    // The clock starts at the first try, and restarts when the last one is used up.
    const expiresAt = live && count + 1 < max ? live.expiresAt : Timestamp.fromMillis(now + WINDOW_MS);
    transaction.set(ref, { count: count + 1, expiresAt } satisfies Counter);
    return true;
  });
}

export async function clearAttempts(key: string): Promise<void> {
  await throttleRef(key).delete();
}
