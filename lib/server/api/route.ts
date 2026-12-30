import "server-only";
import type { NextRequest } from "next/server";
import { verifyCsrf } from "../auth/csrf";
import { can } from "../auth/permissions";
import { getActor } from "../auth/session";
import type { Actor, Role } from "../auth/types";
import { env } from "../env";
import { HttpError } from "./errors";
import { Input } from "./input";
import { fail, ok } from "./response";

interface Context<A> {
  request: NextRequest;
  input: Input;
  params: Record<string, string>;
  actor: A;
}

/** Anything returned that is not a Response is sent as { ok: true, data }. */
type Handler<A> = (context: Context<A>) => unknown;

type Segment = { params: Promise<Record<string, string | string[] | undefined>> };

function wrap(authorise: (request: NextRequest) => Promise<unknown>, handler: Handler<never>) {
  return async (request: NextRequest, segment?: Segment): Promise<Response> => {
    try {
      const input = await Input.from(request);
      verifyCsrf(request, input.string("_token"));
      const actor = await authorise(request);
      guardImpersonation(request, actor);

      const params: Record<string, string> = {};
      for (const [key, value] of Object.entries((await segment?.params) ?? {})) {
        if (typeof value === "string") params[key] = value;
      }

      const result = await handler({ request, input, params, actor: actor as never });
      return result instanceof Response ? result : ok(result);
    } catch (error) {
      if (error instanceof HttpError) return fail(error.message, error.status, error.extra);
      console.error("[bg-api]", error);
      return fail("Something went wrong. Please try again.", 500, debugInfo(error));
    }
  };
}

/** Leaving the view is itself a write, so it is the one thing allowed through. */
const LEAVE = "/api/impersonate/stop";

/**
 * Viewing someone else's app is read-only, and this is the only place that is enforced.
 *
 * It sits beside the CSRF check because every write in the app goes through here — the route
 * table and the standalone route files alike — so a handler written next year cannot forget it.
 * Hiding the buttons is worth doing as well, so nothing invites a click that would fail, but
 * hidden buttons are not what makes this true.
 */
function guardImpersonation(request: NextRequest, actor: unknown): void {
  if (request.method === "GET" || request.method === "HEAD") return;
  const viewing = (actor as Actor | null)?.impersonator;
  if (!viewing) return;
  if (new URL(request.url).pathname === LEAVE) return;
  throw HttpError.forbidden(
    `You are viewing as ${(actor as Actor).name}. Leave the view to make changes.`,
  );
}

/**
 * APP_DEBUG=1 sends the real error back to the caller, which the browser console prints.
 * It works in production too, because a live site is sometimes the only place a fault appears —
 * so it is a deliberate switch to turn off again, not a setting to leave on.
 */
function debugInfo(error: unknown): Record<string, unknown> {
  try {
    if (env().APP_DEBUG !== "1") return {};
  } catch {
    return {};
  }
  return { debug: error instanceof Error ? error.message : String(error) };
}

/** A route anyone may call. Writes still need the CSRF token. */
export function publicRoute(handler: Handler<null>) {
  return wrap(async () => null, handler as Handler<never>);
}

/**
 * A route for signed-in staff. `roles` and `permission` narrow it further.
 *
 *   export const POST = staffRoute({ roles: ["admin", "super_admin"] }, async ({ input, actor }) => ...);
 */
export function staffRoute(
  rules: { roles?: readonly Role[]; permission?: string },
  handler: Handler<Actor>,
) {
  return wrap(async (request) => {
    const actor = await getActor(request);
    if (!actor) throw HttpError.unauthorized();
    if (rules.roles && !rules.roles.includes(actor.role)) throw HttpError.forbidden();
    if (rules.permission && !(await can(actor, rules.permission))) {
      throw HttpError.forbidden("Your role cannot do that.");
    }
    return actor;
  }, handler as Handler<never>);
}
