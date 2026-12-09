import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { db } from "../db";
import { findStaff } from "../staff/staff";
import { randomToken, sha256 } from "./hash";
import type { Actor } from "./types";

export const SESSION_COOKIE = "bg_session";
export const IDLE_MS = 12 * 60 * 60 * 1000;
// Moving the expiry forward on every request would be a write per request.
const TOUCH_MS = 5 * 60 * 1000;

interface Session {
  staffId: number;
  createdAt: Timestamp;
  lastSeenAt: Timestamp;
  expiresAt: Timestamp;
}

// The database holds only a hash, so reading it does not hand anyone a working cookie.
const sessionRef = (token: string) => db().collection("sessions").doc(sha256(token));

export async function createSession(staffId: number): Promise<string> {
  const token = randomToken();
  const now = Date.now();
  await sessionRef(token).create({
    staffId,
    createdAt: Timestamp.fromMillis(now),
    lastSeenAt: Timestamp.fromMillis(now),
    expiresAt: Timestamp.fromMillis(now + IDLE_MS),
  } satisfies Session);
  return token;
}

export async function endSession(token: string): Promise<number | null> {
  const ref = sessionRef(token);
  const session = (await ref.get()).data() as Session | undefined;
  if (session) await ref.delete();
  return session?.staffId ?? null;
}

/** Signs a person out everywhere, after their password or PIN changes. */
export async function endAllSessions(staffId: number): Promise<void> {
  const found = await db().collection("sessions").where("staffId", "==", staffId).get();
  await Promise.all(found.docs.map((doc) => doc.ref.delete()));
}

/**
 * Who is signed in on this request. The staff record is read every time, so suspending or
 * removing someone takes effect on their next click.
 */
export const getActor = (request: NextRequest): Promise<Actor | null> =>
  actorForToken(request.cookies.get(SESSION_COOKIE)?.value);

/** The same, for a page rather than an API call: the cookie comes from the request being served. */
export async function currentActor(): Promise<Actor | null> {
  return actorForToken((await cookies()).get(SESSION_COOKIE)?.value);
}

async function actorForToken(token: string | undefined): Promise<Actor | null> {
  if (!token) return null;

  const ref = sessionRef(token);
  const session = (await ref.get()).data() as Session | undefined;
  if (!session) return null;

  const now = Date.now();
  const staff = session.expiresAt.toMillis() > now ? await findStaff(session.staffId) : null;
  if (!staff || staff.status === "suspended" || staff.status === "pending") {
    await ref.delete();
    return null;
  }

  if (now - session.lastSeenAt.toMillis() > TOUCH_MS) {
    await ref.update({
      lastSeenAt: Timestamp.fromMillis(now),
      expiresAt: Timestamp.fromMillis(now + IDLE_MS),
    });
  }
  return { id: staff.id, role: staff.role, name: staff.fullName };
}

const cookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

// No maxAge: the cookie goes when the browser closes, as before.
export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE, token, cookie);
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", { ...cookie, maxAge: 0 });
}
