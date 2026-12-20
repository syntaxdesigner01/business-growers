import { ok } from "@/lib/server/api/response";
import { publicRoute } from "@/lib/server/api/route";
import { clearSessionCookie, getActor, SESSION_COOKIE } from "@/lib/server/auth/session";
import { DOORS, signOut } from "@/lib/server/services/sign-in";

export const POST = publicRoute(async ({ request }) => {
  // Send them back to their own door, not whichever one used to be hardcoded here — a collector
  // signing out landed on the staff sign-in, and a super admin would now land on one that
  // refuses them.
  const actor = await getActor(request);
  const door = actor ? DOORS[actor.role] : "/staff/login";

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) await signOut(token);
  const response = ok({ redirect: door });
  clearSessionCookie(response);
  return response;
});
