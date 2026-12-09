import "server-only";
import { createToken, setTokenCookie } from "../auth/csrf";
import { endSession, SESSION_COOKIE, setSessionCookie } from "../auth/session";
import { signIn, type SignInKind } from "../services/sign-in";
import { publicStaff } from "../staff/staff";
import { ok } from "./response";
import { publicRoute } from "./route";

export function signInRoute(kind: SignInKind) {
  return publicRoute(async ({ request, input }) => {
    const email = input.required("email");
    const secret = input.required(kind === "collector" ? "pin" : "password");
    const { staff, token } = await signIn(kind, email, secret);

    // Whatever session this browser had before is finished.
    const previous = request.cookies.get(SESSION_COOKIE)?.value;
    if (previous) await endSession(previous);

    const csrf = createToken(token);
    const response = ok({ staff: await publicStaff(staff), csrf, redirect: kind === "collector" ? "/collector" : "/admin" });
    setSessionCookie(response, token);
    setTokenCookie(response, csrf);
    return response;
  });
}
