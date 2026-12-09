import "server-only";
import { HttpError } from "../api/errors";
import { Store } from "../data/store";
import { roundFor } from "../repositories/customers";
import { totalFor } from "../repositories/postings";
import { now, parseWhen } from "../time";
import { post } from "./savings";

// Offline sync for the collector app. The device makes each posting's reference, so sending the
// same batch twice is safe: one already on the server is reported as a duplicate.

/** A device clock ahead of the server would post into the future, so that is clamped to now. */
export function takenAt(value: unknown): string {
  const current = now();
  const parsed = parseWhen(value);
  return parsed === null || parsed > current ? current : parsed;
}

export async function syncPostings(queued: Record<string, unknown>[], collectorId: number) {
  const accepted: { reference: string; id: number }[] = [];
  const duplicates: string[] = [];
  const failed: { reference: string | null; error: string }[] = [];

  for (const item of queued) {
    const reference = typeof item.reference === "string" && item.reference !== "" ? item.reference : null;
    try {
      const result = await post(
        {
          accountId: Math.trunc(Number(item.account_id) || 0),
          collectorId,
          amount: Math.trunc(Number(item.amount) || 0),
          method: item.method === "transfer" ? "transfer" : "cash",
          channel: "collector",
          postedAt: takenAt(item.posted_at),
          note: typeof item.note === "string" ? item.note : null,
          reference,
          customerId: null,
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
    // No saver has a daily amount to add up, so the target is the collector's own.
    round: {
      target: collector.dailyTarget,
      collected: await totalFor(date, collectorId),
      savers: savers.length,
      savers_paid: savers.filter((saver) => saver.paid).length,
    },
    savers,
  };
}
