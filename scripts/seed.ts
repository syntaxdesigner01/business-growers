// Fills the local emulator with demo data: npm run seed
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { seed } from "./seed-data.ts";

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.error("Refusing to seed: FIRESTORE_EMULATOR_HOST is not set. Demo accounts must never reach a real project.");
  process.exit(1);
}
initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });
console.log(await seed(getFirestore()));

/**
 * Seeding is a full reset, so it clears the staff collection — including the super admin that
 * `npm run bootstrap:admin` made from ADMIN_EMAIL. That is your own sign-in, not demo data, and
 * losing it on every reseed is a nasty surprise. So if those settings are still here, put the
 * account straight back. (It has to be a separate process: bootstrap-admin.ts is a program that
 * runs on import, not a module with a function to call.)
 */
if (process.env.ADMIN_EMAIL && (process.env.ADMIN_PASSWORD || process.env.ADMIN_PASWORD)) {
  const script = fileURLToPath(new URL("./bootstrap-admin.ts", import.meta.url));
  const result = spawnSync(process.execPath, [script], { encoding: "utf8" });
  const line = (result.stdout ?? "").split("\n").find((l) => l.startsWith("Created") || l.startsWith("Password reset"));
  if (line) console.log(`Put your own sign-in back: ${line.replace(/\.$/, "")}.`);
  else console.warn(`Could not restore ${process.env.ADMIN_EMAIL}. Run "npm run bootstrap:admin".`
    + (result.stderr ? `\n${result.stderr.trim()}` : ""));
}
