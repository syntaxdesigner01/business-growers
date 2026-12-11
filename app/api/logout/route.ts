import { ok } from "@/lib/server/api/response";
import { publicRoute } from "@/lib/server/api/route";
import { clearSessionCookie, SESSION_COOKIE } from "@/lib/server/auth/session";
import { signOut } from "@/lib/server/services/sign-in";

export const POST = publicRoute(async ({ request }) => {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) await signOut(token);
  const response = ok({ redirect: "/staff/login" });
  clearSessionCookie(response);
  return response;
});
