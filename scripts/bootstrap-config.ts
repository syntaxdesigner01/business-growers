// Gives a real Firebase project the baseline it cannot work without:
//
//   npm run bootstrap:config            (the local emulator)
//   npm run bootstrap:config -- --force (a real Firebase project)
//
// Two collections, and nothing else. No demo savers, no demo staff, no passwords — that is
// `npm run seed`, which refuses to run anywhere but the emulator.
//
//   role_permissions/{role}  the matrix behind Settings → Roles & permissions. `can()` in
//                            lib/server/auth/permissions.ts fails closed: with this collection
//                            empty, a collector cannot post a collection and an admin cannot
//                            approve a payout. Only a super admin can do anything at all.
//   settings/{key}           the figures the office reads and edits. Every one of them has a
//                            fallback in lib/server/config.ts, so the rules are right either
//                            way; writing them is what makes the Settings screen show the
//                            numbers in force rather than nothing.
//
// Run it again safely: it only fills in what is missing, so a figure the office has changed is
// left alone. Pass --reset-permissions to put the matrix back to these defaults.
//
// Nothing here imports lib/server/*: those files start with `import "server-only"`, which throws
// outside the app.
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/** What each role may do. Mirrors scripts/seed-data.ts, which seeds the same matrix. */
const PERMISSIONS: Record<string, Record<string, boolean>> = {
  super_admin: {
    approve_loans: true, approve_postings: true, approve_withdrawals: true, confirm_remittance: true,
    edit_settings: true, manage_staff: true, open_cards: true, send_messages: true, verify_savers: true,
  },
  admin: {
    // Lending is the owner's decision; the office runs everything else day to day.
    approve_loans: false, approve_postings: true, approve_withdrawals: true, confirm_remittance: true,
    edit_settings: false, manage_staff: false, open_cards: true, send_messages: true, verify_savers: true,
  },
  collector: { hand_in_cash: true, open_cards: false, post_collections: true, request_new_saver: true, request_withdrawals: true },
};

/** The defaults in lib/server/config.ts, written down so the office can see and change them. */
const SETTINGS: Record<string, string> = {
  company_name: "Business Growers Thrift & Credit Co-op",
  currency: "NGN",
  cycle_days: "31",
  min_daily_amount: "200",
  commission_days_per_cycle: "1",
  withdrawal_notice_days: "2",
  weekly_rate: "6",
  monthly_rate: "8",
  sms_unit_cost: "4",
  // Placeholders on purpose: the real ones are the co-op's to fill in.
  office_address: "[Office address]",
  office_email: "[email address]",
  office_phone: "[Phone number]",
};

function fail(message: string): never {
  console.error(`Cannot write the baseline: ${message}`);
  process.exit(1);
}

/** The same care as scripts/bootstrap-admin.ts: --force means the real project, always. */
function connect(): Firestore {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) fail("FIREBASE_PROJECT_ID is missing.");
  const live = process.argv.includes("--force");
  const emulator = live ? undefined : process.env.FIRESTORE_EMULATOR_HOST;
  if (emulator) {
    console.log(`Writing to the emulator at ${emulator} (project ${projectId}).`);
    initializeApp({ projectId });
    return getFirestore();
  }
  if (!live) {
    fail(`this would write to the real project "${projectId}". Re-run with --force if that is what you want.`);
  }
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    // firebase-admin reads this variable itself, so unsetting it is what actually redirects us.
    delete process.env.FIRESTORE_EMULATOR_HOST;
    console.log("Ignoring FIRESTORE_EMULATOR_HOST: --force means the real project.");
  }
  for (const key of ["FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"] as const) {
    if (!process.env[key]) fail(`${key} is required without the emulator.`);
  }
  console.log(`Writing to the real project "${projectId}".`);
  initializeApp({
    projectId,
    credential: cert({
      projectId,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      // Hosting dashboards store the key on one line with literal \n.
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
  return getFirestore();
}

const db = connect();
const resetPermissions = process.argv.includes("--reset-permissions");
const wrote: string[] = [];
const kept: string[] = [];

for (const [role, allowed] of Object.entries(PERMISSIONS)) {
  const ref = db.collection("role_permissions").doc(role);
  if (!resetPermissions && (await ref.get()).exists) {
    kept.push(`role_permissions/${role}`);
    continue;
  }
  await ref.set(allowed);
  wrote.push(`role_permissions/${role}`);
}

for (const [key, value] of Object.entries(SETTINGS)) {
  const ref = db.collection("settings").doc(key);
  if ((await ref.get()).exists) {
    kept.push(`settings/${key}`);
    continue;
  }
  await ref.set({ value });
  wrote.push(`settings/${key}`);
}

console.log(`Wrote ${wrote.length} document(s)${kept.length ? `, left ${kept.length} already set alone` : ""}.`);
if (wrote.length) console.log(`  ${wrote.join("\n  ")}`);
console.log(
  "\nStill the co-op's own to add, from the console: the markets each collector walks"
  + " (Settings → Markets setup), then staff, then savers and their cards.",
);
