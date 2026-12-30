import { ok } from "@/lib/server/api/response";
import { publicRoute } from "@/lib/server/api/route";
import { currentToken, setTokenCookie } from "@/lib/server/auth/csrf";
import { getActor } from "@/lib/server/auth/session";
import { findStaff, publicStaff } from "@/lib/server/staff/staff";

/** Who is signed in, plus the CSRF token every write needs. */
export const GET = publicRoute(async ({ request }) => {
  const actor = await getActor(request);
  const staff = actor ? await findStaff(actor.id) : null;
  const csrf = currentToken(request);
  const response = ok({
    signed_in: staff !== null,
    csrf,
    staff: staff ? await publicStaff(staff) : null,
    // Present only while a super admin is viewing someone else's app, so the banner can say so.
    // The server is what makes the view read-only; this is only what tells the screen.
    viewing_as: actor?.impersonator ? { admin: actor.impersonator.name, viewed: actor.name } : null,
  });
  setTokenCookie(response, csrf);
  return response;
});
