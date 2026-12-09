import { ok } from "@/lib/server/api/response";
import { publicRoute } from "@/lib/server/api/route";
import { currentToken, setTokenCookie } from "@/lib/server/auth/csrf";
import { getActor } from "@/lib/server/auth/session";

/** Who is signed in, plus the CSRF token every write needs. */
export const GET = publicRoute(async ({ request }) => {
  const actor = await getActor(request);
  const csrf = currentToken(request);
  const response = ok({ signed_in: actor !== null, csrf, staff: actor });
  setTokenCookie(response, csrf);
  return response;
});
