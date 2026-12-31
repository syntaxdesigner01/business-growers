import "server-only";
import { redirect } from "next/navigation";
import { currentActor } from "./auth/session";
import type { Role } from "./auth/types";

// The sign-in guards that app/routes.php put in front of each page.

const homeFor = (role: Role) => (role === "collector" ? "/collector" : "/admin");

/** A staff page: signed out goes to its login page, the wrong role goes to its own console. */
export async function requireRole(roles: readonly Role[], login: string, here: string): Promise<void> {
  const actor = await currentActor();
  if (!actor) redirect(`${login}?next=${encodeURIComponent(here)}`);
  if (!roles.includes(actor.role)) redirect(homeFor(actor.role));
}

/**
 * A login page. **A door you asked for, you get** — including while signed in, because the only
 * way to sign in as somebody else is to reach their door.
 *
 * This used to redirect anyone signed in to their own console, whichever door they had asked
 * for, which made switching accounts impossible without finding the sign-out button first. The
 * screens say who is already signed in instead, and signing in replaces that session the way it
 * always has (`api/sign-in.ts` ends the previous one).
 */
export async function skipIfSignedIn(): Promise<void> {
  // Deliberately nothing. Kept as the place that decision is written down, and so the three
  // login pages keep one shared guard to change if it is ever revisited.
}
