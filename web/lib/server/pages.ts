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

/** A login page: someone already signed in goes on through. */
export async function skipIfSignedIn(): Promise<void> {
  const actor = await currentActor();
  if (actor) redirect(homeFor(actor.role));
}
