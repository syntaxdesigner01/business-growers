// Connects this app to the real Firebase project. Local development and tests keep using
// the emulator (.env.local); the real credentials live apart, in .env.firebase.local.
//
//   npm run firebase:connect -- "C:\path\to\the-downloaded-key.json"
//   npm run firebase:check      can the server reach the database?
//   npm run firebase:rules      publish firestore.rules (refuse all browser access)
//
// Nothing here ever prints the private key.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getSecurityRules } from "firebase-admin/security-rules";

const PROJECT = "business-growers";
const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const ENV_FILE = path("../.env.firebase.local");

function stop(message) {
  console.error(message);
  process.exit(1);
}

function connect(keyPath) {
  if (!keyPath) stop('Give the path to the key file: npm run firebase:connect -- "C:\\path\\key.json"');
  let key;
  try {
    key = JSON.parse(readFileSync(keyPath, "utf8"));
  } catch {
    stop("That file could not be read as JSON. Use the key file exactly as Firebase downloaded it.");
  }
  if (key.type !== "service_account" || !key.client_email || !key.private_key) {
    stop("That is not a service account key. Get one from Project settings → Service accounts.");
  }
  if (key.project_id !== PROJECT) {
    stop(`That key is for project "${key.project_id}", not "${PROJECT}".`);
  }
  const lines = [
    "# Real Firebase credentials. Never commit or share this file.",
    `FIREBASE_PROJECT_ID=${key.project_id}`,
    `FIREBASE_CLIENT_EMAIL=${key.client_email}`,
    // One line with literal \n, the same form Vercel's settings page takes.
    `FIREBASE_PRIVATE_KEY='${key.private_key.replace(/\r?\n/g, "\\n")}'`,
  ];
  writeFileSync(ENV_FILE, lines.join("\n") + "\n", { mode: 0o600 });
  console.log(`Saved to web/.env.firebase.local for project ${PROJECT}.`);
  console.log("Now delete the downloaded key file, then run: npm run firebase:check");
}

function app() {
  let env;
  try {
    env = parseEnv(readFileSync(ENV_FILE, "utf8"));
  } catch {
    stop("No .env.firebase.local yet. Run firebase:connect first.");
  }
  // The real project must never be confused with the emulator.
  delete process.env.FIRESTORE_EMULATOR_HOST;
  return initializeApp({
    projectId: env.FIREBASE_PROJECT_ID,
    credential: cert({
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    }),
  });
}

async function check() {
  await getFirestore(app()).collection("settings").limit(1).get();
  console.log(`Connected: the server can read Firestore in ${PROJECT}.`);
}

async function rules() {
  const source = readFileSync(path("../firestore.rules"), "utf8");
  await getSecurityRules(app()).releaseFirestoreRulesetFromSource(source);
  console.log(`Published firestore.rules to ${PROJECT}.`);
}

const [command, argument] = process.argv.slice(2);
const commands = { connect: () => connect(argument), check, rules };
if (!commands[command]) stop("Use: connect <key.json> | check | rules");

try {
  await commands[command]();
} catch (error) {
  stop(`Firebase said no: ${error.message}`);
}
