import "server-only";
import bcrypt from "bcryptjs";

// Same cost PHP used. bcryptjs also reads PHP's "$2y$" hashes.
const COST = 12;

export const hashSecret = (secret: string) => bcrypt.hash(secret, COST);

// Checked when there is no account, so "unknown email" takes as long as "wrong password".
let decoy: Promise<string> | undefined;

export async function verifySecret(secret: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) {
    await bcrypt.compare(secret, await (decoy ??= hashSecret("no such account")));
    return false;
  }
  return bcrypt.compare(secret, hash);
}
