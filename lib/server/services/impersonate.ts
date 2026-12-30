import "server-only";
import { HttpError } from "../api/errors";
import { createSession, endSession } from "../auth/session";
import type { Actor } from "../auth/types";
import { auditEntry } from "../audit";
import { db } from "../db";
import { findStaff } from "../staff/staff";

/**
 * Viewing a collector's own app, read-only, so the office can see what they are looking at.
 *
 * The session is the only moving part: the viewed collector's id goes into the normal key and
 * the real admin's into a second one. Everything else is untouched — every guard, every
 * repository scope, every "own round" filter already behaves correctly for that collector,
 * because the system genuinely believes it is them. There is no second code path to drift out
 * of step with the first, which is the whole reason to do it this way rather than building a
 * "view as" mode into each screen.
 *
 * The read-only half lives in lib/server/api/route.ts, beside the CSRF check: one rule in the
 * one place every write passes through.
 */
export async function startImpersonation(actor: Actor, targetId: number, previousToken: string | undefined) {
  // Seeing a collector's screen means seeing every saver on their round.
  if (actor.role !== "super_admin") throw HttpError.forbidden("Only a super admin can view someone else's app.");
  // Nesting would make the way back ambiguous, and the way back has to stay unambiguous.
  if (actor.impersonator) throw HttpError.conflict("You are already viewing someone else's app. Leave that one first.");

  const target = await findStaff(targetId);
  if (!target) throw HttpError.notFound("That staff member does not exist.");
  if (target.id === actor.id) throw HttpError.badRequest("That is your own account.");
  if (target.role !== "collector") throw HttpError.badRequest("Only a collector's app can be viewed this way.");
  // Said plainly, because actorForToken signs a suspended account straight back out and the
  // admin would otherwise land on a login screen with no explanation at all.
  if (target.status === "suspended") {
    throw HttpError.conflict(`${target.fullName}'s account is suspended, so there is no app to view.`);
  }
  if (target.deletedAt !== null) {
    throw HttpError.conflict(`${target.fullName} has been removed, so there is no app to view.`);
  }

  if (previousToken) await endSession(previousToken);
  const token = await createSession(target.id, actor.id);
  await record(actor.id, "impersonate.start", target.id, { viewer: actor.name, viewed: target.fullName });
  return { token, viewed: { id: target.id, name: target.fullName } };
}

/** Back to the admin's own account. Leaving is itself a write, so the router lets it through. */
export async function stopImpersonation(actor: Actor, token: string | undefined) {
  const real = actor.impersonator;
  if (!real) throw HttpError.badRequest("You are not viewing anyone else's app.");
  if (token) await endSession(token);
  const back = await createSession(real.id);
  await record(real.id, "impersonate.stop", actor.id, { viewer: real.name, viewed: actor.name });
  return { token: back, admin: { id: real.id, name: real.name } };
}

/** Both ends name both people, so the trail says who was acting as whom. */
async function record(staffId: number, action: string, subjectId: number, details: unknown) {
  const [ref, entry] = auditEntry(staffId, action, `staff:${subjectId}`, details);
  await db().doc(ref.path).set(entry);
}
