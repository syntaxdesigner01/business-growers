// Fills the local emulator with demo data: npm run seed
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { seed } from "./seed-data.ts";

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.error("Refusing to seed: FIRESTORE_EMULATOR_HOST is not set. Demo accounts must never reach a real project.");
  process.exit(1);
}
initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });
console.log(await seed(getFirestore()));
