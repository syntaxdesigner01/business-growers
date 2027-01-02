import "server-only";
import { requiredName } from "../person-name";
import { HttpError } from "../api/errors";
import { Store } from "../data/store";
import { roundFor } from "../repositories/customers";
import { totalFor } from "../repositories/postings";
import { now, parseWhen } from "../time";
import type { Actor } from "../auth/types";
import { createCustomer } from "./customers";
import { post } from "./savings";

// Offline sync for the collector app. The device makes each posting's reference, so sending the
// same batch twice is safe: one already on the server is reported as a duplicate.
//
// A queued entry says which card and how many days. An older build's queue said an amount
// instead; those are refused by name rather than guessed at, because guessing would mark the
// wrong number of boxes.

/** A device clock ahead of the server would post into the future, so that is clamped to now. */
export function takenAt(value: unknown): string {
  const current = now();
  const parsed = parseWhen(value);
  return parsed === null || parsed > current ? current : parsed;
}

/**
 * Savers a collector took down in the market, sent when there is signal.
 *
 * `collectorId` and the market come from the session, never the payload: a device must not be
 * able to file a record onto somebody else's round. One bad entry never blocks the rest, and a
 * row the server rejected stays in the device's queue so the collector can see why.
 */
export async function syncSavers(queued: Record<string, unknown>[], actor: Actor) {
  const accepted: { request_ref: string; id: number; code: string }[] = [];
  const duplicates: string[] = [];
  const failed: { request_ref: string | null; error: string }[] = [];

  for (const item of queued) {
    const ref = typeof item.request_ref === "string" && item.request_ref !== "" ? item.request_ref : null;
    try {
      if (!ref) throw HttpError.badRequest("This one was saved without a reference, so it cannot be sent safely.");
      const result = await createCustomer({
        name: requiredName(item),
        nickname: typeof item.nickname === "string" ? item.nickname : null,
        phone: String(item.phone ?? ""),
        email: typeof item.email === "string" ? item.email : null,
        // From the session, not the device.
        marketId: null,
        stall: typeof item.stall === "string" ? item.stall : null,
        trade: typeof item.trade === "string" ? item.trade : null,
        collectorId: null,
        card: null,
        requestRef: ref,
        kyc: (item.kyc ?? null) as Parameters<typeof createCustomer>[0]["kyc"],
      }, actor);
      if (result.duplicate) duplicates.push(ref);
      else accepted.push({ request_ref: ref, id: result.id, code: result.code });
    } catch (error) {
      // A domain error carries a message meant for a person; anything else is logged here and
      // reported neutrally, because a stack trace helps nobody standing in a market.
      if (error instanceof HttpError) failed.push({ request_ref: ref, error: error.message });
      else {
        console.error("[bg-sync]", error);
        failed.push({ request_ref: ref, error: "This one could not be saved. The office will check it." });
      }
    }
  }
  return { accepted, duplicates, failed };
}

export async function syncPostings(queued: Record<string, unknown>[], collectorId: number) {
  const accepted: { reference: string; id: number }[] = [];
  const duplicates: string[] = [];
  const failed: { reference: string | null; error: string }[] = [];

  for (const item of queued) {
    const reference = typeof item.reference === "string" && item.reference !== "" ? item.reference : null;
    try {
      if (item.days === undefined && item.amount !== undefined) {
        throw HttpError.badRequest("This was saved by an older version of the app. Update it and collect again.");
      }
      const result = await post(
        {
          cardId: Math.trunc(Number(item.card_id) || 0),
          collectorId,
          days: Math.trunc(Number(item.days) || 0),
          method: item.method === "transfer" ? "transfer" : "cash",
          channel: "collector",
          postedAt: takenAt(item.posted_at),
          note: typeof item.note === "string" ? item.note : null,
          reference,
        },
        collectorId,
      );
      if (result.duplicate) duplicates.push(result.reference);
      else accepted.push({ reference: result.reference, id: result.id });
    } catch (error) {
      // One bad entry must not block the rest of the queue.
      if (error instanceof HttpError) {
        failed.push({ reference, error: error.message });
      } else {
        console.error("[bg-sync]", error);
        failed.push({ reference, error: "This one could not be saved. The office will check it." });
      }
    }
  }
  return { accepted, duplicates, failed };
}

/** What the device needs to work offline for the rest of the day. */
export async function snapshot(store: Store, collectorId: number, date: string) {
  const collector = (await store.staffById()).get(collectorId)!;
  const market = collector.marketId === null ? undefined : (await store.marketsById()).get(collector.marketId);
  const savers = await roundFor(store, collectorId, date);
  return {
    date,
    collector: {
      id: collector.id,
      name: collector.fullName,
      code: collector.staffCode,
      phone: collector.phone,
      target: collector.dailyTarget,
      market: market?.name ?? null,
    },
    // Every card has a daily amount, so a round has a real target: what the savers on it hand
    // in if each fills one box today. A collector with nobody holding a card falls back to
    // their own figure rather than showing zero.
    round: {
      target: savers.reduce((total, saver) => total + saver.daily_amount, 0) || collector.dailyTarget,
      collected: await totalFor(date, collectorId),
      savers: savers.length,
      savers_paid: savers.filter((saver) => saver.paid).length,
    },
    savers,
  };
}
