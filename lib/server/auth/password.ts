import "server-only";
import bcrypt from "bcryptjs";
import { HttpError } from "../api/errors";

// Same cost PHP used. bcryptjs also reads PHP's "$2y$" hashes.
const COST = 12;

export const hashSecret = (secret: string) => bcrypt.hash(secret, COST);

/**
 * Every password everyone sets goes through this, once — collectors included, now that the
 * 4-character PIN is gone. `lib/client/zd-api.ts`'s `ZD.passwordStrength` mirrors these same
 * four rules so the browser's strength meter and this check can never disagree.
 */
export function assertStrongPassword(password: string): void {
  if (password.length < 8) throw HttpError.badRequest("A password needs at least 8 characters.");
  if (!/[a-z]/.test(password)) throw HttpError.badRequest("Add a lowercase letter.");
  if (!/[A-Z]/.test(password)) throw HttpError.badRequest("Add an uppercase letter.");
  if (!/[0-9]/.test(password)) throw HttpError.badRequest("Add a number.");
  if (!/[^A-Za-z0-9]/.test(password)) throw HttpError.badRequest("Add a special character.");
}

// Checked when there is no account, so "unknown email" takes as long as "wrong password".
let decoy: Promise<string> | undefined;

export async function verifySecret(secret: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) {
    await bcrypt.compare(secret, await (decoy ??= hashSecret("no such account")));
    return false;
  }
  return bcrypt.compare(secret, hash);
}
