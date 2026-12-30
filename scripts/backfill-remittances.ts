// Brings existing rounds up to the shape the office's count needs:
//
//   npm run backfill:remittances                   (dry run against the local emulator)
//   npm run backfill:remittances -- --write        (actually write)
//   npm run backfill:remittances -- --write --force (a real Firebase project)
//
// It rewrites financial records, so it does nothing at all unless you pass --write. Take a
// dump first on a real project.
//
// What it does, per `remittances` document, writing only what is missing or stale:
//
//   status    `confirmed` -> `approved`, `short` -> `disputed`. A shortfall is a number, not
//             a status, so `short` has nowhere to live any more.
//   counted   absent -> `handedIn` where the round was already decided (under the old rules
//             that figure WAS the decision), or null where it is still pending. Null means
//             nobody has counted, which is not the same as counting zero.
//   countedBy/countedAt  from confirmedBy/confirmedAt where there is now a count.
//   createdAt absent -> confirmedAt, else the round date at 17:00. That is a guess, and the
//             script says so rather than pretending otherwise.
//
// Idempotent: every rule is "only if absent or legacy", so running it twice changes nothing.
//
// Nothing here imports lib/server/*: those files start with `import "server-only"`, which
// throws outside the app.
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const STATUS_NOW: Record<string, string> = { confirmed: "approved", short: "disputed" };

function fail(message: string): never {
  console.error(`Cannot back-fill: ${message}`);
  process.exit(1);
}

/** The same care as scripts/bootstrap-config.ts: --force means the real project, always. */
function connect(): Firestore {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) fail("FIREBASE_PROJECT_ID is missing.");
  const live = process.argv.includes("--force");
  const emulator = live ? undefined : process.env.FIRESTORE_EMULATOR_HOST;
  if (emulator) {
    console.log(`Reading the emulator at ${emulator} (project ${projectId}).`);
    initializeApp({ projectId });
    return getFirestore();
  }
  if (!live) {
    fail(`this would touch the real project "${projectId}". Re-run with --force if that is what you want.`);
  }
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    delete process.env.FIRESTORE_EMULATOR_HOST;
    console.log("Ignoring FIRESTORE_EMULATOR_HOST: --force means the real project.");
  }
  for (const key of ["FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"] as const) {
    if (!process.env[key]) fail(`${key} is required without the emulator.`);
  }
  console.log(`Reading the real project "${projectId}".`);
  initializeApp({
    projectId,
    credential: cert({
      projectId,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
  return getFirestore();
}

const db = connect();
const write = process.argv.includes("--write");
if (!write) console.log("Dry run. Nothing will be written — pass --write when the plan below looks right.\n");

const rounds = await db.collection("remittances").get();
let changed = 0;
let guessed = 0;

for (const doc of rounds.docs) {
  const r = doc.data();
  const patch: Record<string, unknown> = {};

  const folded = STATUS_NOW[r.status as string];
  if (folded) patch.status = folded;

  if (r.counted === undefined) {
    const decided = (r.status as string) !== "pending";
    patch.counted = decided ? (r.handedIn ?? 0) : null;
    patch.countedBy = decided ? (r.confirmedBy ?? null) : null;
    patch.countedAt = decided ? (r.confirmedAt ?? null) : null;
  }

  if (r.createdAt === undefined) {
    patch.createdAt = (r.confirmedAt as string) ?? `${r.roundDate} 17:00:00`;
    if (!r.confirmedAt) guessed += 1;
  }

  if (Object.keys(patch).length === 0) continue;
  changed += 1;
  console.log(`  ${doc.id}  ${Object.entries(patch).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join("  ")}`);
  if (write) await doc.ref.update(patch);
}

console.log(`\n${rounds.size} round(s) read, ${changed} ${write ? "updated" : "would change"}, ${rounds.size - changed} already current.`);
if (guessed > 0) {
  console.log(`${guessed} of them had no hand-in time on record at all; createdAt was set to 17:00 on the round date. That is an approximation, not a measurement.`);
}
if (!write && changed > 0) console.log("Re-run with --write to apply.");
