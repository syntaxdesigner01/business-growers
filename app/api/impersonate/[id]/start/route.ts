import { createToken, setTokenCookie } from "@/lib/server/auth/csrf";
import { SESSION_COOKIE, setSessionCookie } from "@/lib/server/auth/session";
import { ok } from "@/lib/server/api/response";
import { staffRoute } from "@/lib/server/api/route";
import { startImpersonation } from "@/lib/server/services/impersonate";

// A route file rather than a table entry, because it sets cookies on the way out — the same
// reason sign-in and sign-out live outside the dispatch table.
export const POST = staffRoute({ roles: ["super_admin"] }, async ({ request, params, actor }) => {
  const previous = request.cookies.get(SESSION_COOKIE)?.value;
  const { token, viewed } = await startImpersonation(actor, Number(params.id), previous);
  const csrf = createToken(token);
  const response = ok({ viewed, csrf, redirect: "/collector" });
  setSessionCookie(response, token);
  setTokenCookie(response, csrf);
  return response;
});
