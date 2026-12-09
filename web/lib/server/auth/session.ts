import "server-only";
import type { NextRequest } from "next/server";
import type { Actor } from "./types";

export const SESSION_COOKIE = "bg_session";

/**
 * Who is signed in on this request. Sign-in is built in Phase 2; until then nobody is,
 * so every protected route refuses.
 */
// The parameter is part of the contract Phase 2 fills in.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function getActor(_request: NextRequest): Promise<Actor | null> {
  return null;
}
