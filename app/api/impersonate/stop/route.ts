import { createToken, setTokenCookie } from "@/lib/server/auth/csrf";
import { SESSION_COOKIE, setSessionCookie } from "@/lib/server/auth/session";
import { ok } from "@/lib/server/api/response";
import { staffRoute } from "@/lib/server/api/route";
import { stopImpersonation } from "@/lib/server/services/impersonate";

// The one write allowed while viewing — see guardImpersonation in lib/server/api/route.ts.
// Any signed-in role, because by this point the session IS the person being viewed.
export const POST = staffRoute({}, async ({ request, actor }) => {
  const current = request.cookies.get(SESSION_COOKIE)?.value;
  const { token, admin } = await stopImpersonation(actor, current);
  const csrf = createToken(token);
  const response = ok({ admin, csrf, redirect: "/admin" });
  setSessionCookie(response, token);
  setTokenCookie(response, csrf);
  return response;
});
