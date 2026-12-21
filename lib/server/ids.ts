import "server-only";
import { randomInt } from "node:crypto";
import { today } from "./time";

// All customer codes, staff codes and transaction references are generated here.
// Nothing in the product lets a user type one in.

const REFERENCE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
// No 0/O or 1/I: easy to misread off a phone screen.
const PIN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const random = (alphabet: string, length: number) =>
  Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join("");

/** SAV-261026-YQEVV2SB — prefix, the date, then 8 random uppercase letters and numbers. */
export function reference(prefix: "SAV" | "WDR" | "LN" | "REM" | "EXP", date = today()): string {
  return `${prefix}-${date.slice(2, 4)}${date.slice(5, 7)}${date.slice(8, 10)}-${random(REFERENCE_ALPHABET, 8)}`;
}

/** BG-C-0142 for a saver, BG-S-0007 for staff, BG-K-0142 for a card. */
export const code = (kind: "C" | "S" | "K", number: number) => `BG-${kind}-${String(number).padStart(4, "0")}`;

/** A 4-character sign-in PIN for a collector. System-generated, never typed by an admin. */
export function pin(): string {
  return random(PIN_ALPHABET, 4);
}

let lastBigId = 0;

/**
 * An id for the busy collections (postings, messages, audit entries), where counting up
 * through one shared document would make every write wait for the others. Grows with time.
 */
export function bigId(): number {
  lastBigId = Math.max(lastBigId + 1, Date.now() * 1000 + randomInt(1000));
  return lastBigId;
}
