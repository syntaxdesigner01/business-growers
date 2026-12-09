import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { HttpError } from "../api/errors";
import { env } from "../env";
import { SESSION_COOKIE } from "./session";

export const CSRF_COOKIE = "bg_csrf";
export const CSRF_HEADER = "x-csrf-token";

// The token is `random.signature`, and the signature covers the session cookie. So a token
// stops working as soon as the session changes (sign in, sign out).
function sign(random: string, session: string): string {
  return createHmac("sha256", env().SESSION_SECRET).update(`csrf:${random}:${session}`).digest("base64url");
}

function same(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function createToken(session: string): string {
  const random = randomBytes(32).toString("base64url");
  return `${random}.${sign(random, session)}`;
}

export function isValidToken(token: string, session: string): boolean {
  const [random, signature, ...rest] = token.split(".");
  if (!random || !signature || rest.length > 0) return false;
  return same(signature, sign(random, session));
}

/** The token this browser already holds, or a new one if it holds none that still works. */
export function currentToken(request: NextRequest): string {
  const session = request.cookies.get(SESSION_COOKIE)?.value ?? "";
  const held = request.cookies.get(CSRF_COOKIE)?.value;
  return held && isValidToken(held, session) ? held : createToken(session);
}

export function setTokenCookie(response: NextResponse, token: string): void {
  response.cookies.set(CSRF_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

/** Every write must send, in a header, the same token the cookie holds. */
export function verifyCsrf(request: NextRequest, bodyToken: string | null): void {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;
  const sent = request.headers.get(CSRF_HEADER) ?? bodyToken ?? "";
  const held = request.cookies.get(CSRF_COOKIE)?.value ?? "";
  const session = request.cookies.get(SESSION_COOKIE)?.value ?? "";
  if (!sent || !held || !same(sent, held) || !isValidToken(held, session)) {
    throw HttpError.csrf();
  }
}
