// Turns the ADMIN_* settings into an active super admin you can sign in with:
//   npm run bootstrap:admin            (the local emulator)
//   npm run bootstrap:admin -- --force (a real Firebase project)
//
// Run it again to reset that account's password — the way back in if it is ever lost.
//
// Nothing here imports lib/server/*: those files start with `import "server-only"`, which throws
// outside the app. The handful of things they would have given us are small enough to restate.
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore, type DocumentReference, type Firestore, type Transaction } from "firebase-admin/firestore";
import bcrypt from "bcryptjs";

const COST = 12; // lib/server/auth/password.ts
const LAGOS_OFFSET_MS = 60 * 60 * 1000; // lib/server/time.ts
const now = () => new Date(Date.now() + LAGOS_OFFSET_MS).toISOString().slice(0, 19).replace("T", " ");
const staffCode = (number: number) => `BG-S-${String(number).padStart(4, "0")}`; // ids.ts code("S", n)
const uniqueKey = (kind: string, value: string) => `${kind}:${encodeURIComponent(value.trim().toLowerCase())}`;

function fail(message: string): never {
  console.error(`Cannot create the super admin: ${message}`);
  process.exit(1);
}

/** Named settings only — a message from here never contains a password. */
function read() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const name = (process.env.ADMIN_NAME ?? "").trim();
  const phone = (process.env.ADMIN_PHONE ?? "").trim();
  let password = process.env.ADMIN_PASSWORD ?? "";
  if (!password && process.env.ADMIN_PASWORD) {
    console.warn("Using ADMIN_PASWORD. The setting is spelled ADMIN_PASSWORD — please rename it.");
    password = process.env.ADMIN_PASWORD;
  }
  if (!email) fail("ADMIN_EMAIL is missing.");
  if (!email.includes("@")) fail("ADMIN_EMAIL is not an email address.");
  if (!name) fail("ADMIN_NAME is missing.");
  if (!password) fail("ADMIN_PASSWORD is missing.");
  if (password.length < 8) fail("ADMIN_PASSWORD needs at least 8 characters.");
  return { email, name, phone, password };
}

/**
 * The emulator is free to write to. A real project needs --force, and --force means the real
 * project even when .env.local still points at the emulator — otherwise the flag would say
 * "the live database" and quietly do the opposite. scripts/firebase.mjs takes the same care.
 */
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

// Firestore wants every read before the first write, so each of these reads now and hands back
// the reference to write later. lib/server/data/tx.ts solves the same problem for the app.

/** counters/{name}: the last number handed out. */
async function peekCounter(db: Firestore, tx: Transaction, name: string) {
  const ref = db.collection("counters").doc(name);
  return { ref, number: ((await tx.get(ref)).data()?.last ?? 0) + 1 };
}

/** uniques/{kind:value}: held by one staff member at a time. */
async function peekClaim(db: Firestore, tx: Transaction, key: string) {
  const ref = db.collection("uniques").doc(key);
  return { ref, held: (await tx.get(ref)).data()?.staffId as number | undefined };
}

/** Takes the claim, unless someone else holds it — it is never taken off them. */
function take(tx: Transaction, claim: { ref: DocumentReference; held?: number }, staffId: number, field: string) {
  if (claim.held === staffId) return;
  if (claim.held !== undefined) fail(`that ${field} already belongs to staff ${claim.held}.`);
  tx.set(claim.ref, { staffId });
}

const admin = read();
const db = connect();
const passwordHash = await bcrypt.hash(admin.password, COST);

const result = await db.runTransaction(async (tx) => {
  // --- reads ---
  const existing = (await tx.get(db.collection("staff").where("email", "==", admin.email).limit(1))).docs[0];
  const staffCounter = existing ? null : await peekCounter(db, tx, "staff");
  const codeCounter = existing ? null : await peekCounter(db, tx, "staff_codes");
  const id = existing ? (existing.data().id as number) : staffCounter!.number;
  const code = existing ? (existing.data().staffCode as string) : staffCode(codeCounter!.number);
  const emailClaim = await peekClaim(db, tx, uniqueKey("staff-email", admin.email));
  // An empty phone would leave a junk uniques/staff-phone: that blocks the first real staff member.
  const phoneClaim = admin.phone ? await peekClaim(db, tx, uniqueKey("staff-phone", admin.phone)) : null;

  // --- writes ---
  if (staffCounter) tx.set(staffCounter.ref, { last: staffCounter.number });
  if (codeCounter) tx.set(codeCounter.ref, { last: codeCounter.number });
  take(tx, emailClaim, id, "email address");
  if (phoneClaim) take(tx, phoneClaim, id, "phone number");

  const ref = db.collection("staff").doc(String(id));
  if (existing) {
    tx.update(ref, {
      fullName: admin.name,
      role: "super_admin",
      status: "active",
      passwordHash,
      deletedAt: null,
      ...(admin.phone ? { phone: admin.phone } : {}),
    });
  } else {
    tx.create(ref, {
      id,
      staffCode: code,
      fullName: admin.name,
      phone: admin.phone,
      email: admin.email,
      role: "super_admin",
      marketId: null,
      dailyTarget: 0,
      monthlySalary: null, // not on the payroll until someone sets one

      status: "active", // sign-in turns away pending and suspended accounts
      passwordHash,
      pinHash: null,
      lastLoginAt: null,
      createdAt: now(),
      deletedAt: null,
    });
    tx.create(db.collection("staff_kyc").doc(String(id)), {
      staff_id: id,
      nin: null,
      state_of_origin: null,
      lga_of_origin: null,
      state_of_residence: null,
      home_address: null,
      photo_path: null,
    });
  }

  const auditId = Date.now() * 1000; // ids.ts bigId, without the in-process counter
  tx.create(db.collection("audit_log").doc(String(auditId)), {
    id: auditId,
    staffId: null,
    action: "staff.bootstrap",
    subject: `staff:${id}`,
    details: { reset: Boolean(existing) },
    createdAt: now(),
  });

  return { id, code, reset: Boolean(existing) };
});

if (result.reset) {
  // The password changed, so anyone still signed in on that account is signed out.
  const sessions = await db.collection("sessions").where("staffId", "==", result.id).get();
  await Promise.all(sessions.docs.map((doc) => doc.ref.delete()));
  if (sessions.size) console.log(`Signed out ${sessions.size} open session(s).`);
}

console.log(`${result.reset ? "Password reset for" : "Created"} super admin ${result.code} (${admin.email}).`);
console.log("Sign in at /admin/login — the super admin door.");
