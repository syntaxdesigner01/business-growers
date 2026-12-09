import "server-only";
import { randomInt } from "node:crypto";

// No 0/O or 1/I: easy to misread off a phone screen.
const PIN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A 4-character sign-in PIN for a collector. System-generated, never typed by an admin. */
export function pin(): string {
  return Array.from({ length: 4 }, () => PIN_ALPHABET[randomInt(PIN_ALPHABET.length)]).join("");
}
