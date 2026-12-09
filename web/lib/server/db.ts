import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { env } from "./env";

/** The one Firestore connection. Only server code may import this. */
export function db(): Firestore {
  if (getApps().length === 0) {
    const config = env();
    initializeApp(
      config.FIRESTORE_EMULATOR_HOST
        ? { projectId: config.FIREBASE_PROJECT_ID }
        : {
            projectId: config.FIREBASE_PROJECT_ID,
            credential: cert({
              projectId: config.FIREBASE_PROJECT_ID,
              clientEmail: config.FIREBASE_CLIENT_EMAIL,
              // Hosting dashboards store the key on one line with literal \n.
              privateKey: config.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
            }),
          },
    );
  }
  return getFirestore();
}

export async function databaseStatus(): Promise<{ ok: boolean }> {
  try {
    const read = db().collection("settings").limit(1).get();
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timed out")), 10000).unref());
    await Promise.race([read, timeout]);
    return { ok: true };
  } catch (error) {
    // The detail goes to the log, never to the caller.
    console.error("[bg-db]", error instanceof Error ? error.message : error);
    return { ok: false };
  }
}
