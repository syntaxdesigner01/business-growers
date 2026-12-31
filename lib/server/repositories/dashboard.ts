import "server-only";
import { AggregateField } from "firebase-admin/firestore";
import * as refs from "../data/refs";
import type { Store } from "../data/store";
import { addDays, dayLabel, monthLabel, shiftMonth, today, weekday } from "../time";
import { cardCounts, commissionTotal, heldTotal, listCards } from "./cards";
import { customerCounts } from "./customers";
import { lending, loanCounts, loansOutstanding, owedToSavers, paidThisMonth, pendingRemittances, withdrawalCounts } from "./money";
import { listPostings, pendingCount, totalBetween, totalFor } from "./postings";
import { collectorPerformance } from "./staff";

// The numbers and series behind the dashboard and each section's Overview cards.

export type Range = "days" | "month" | "year";

/** The last 13 days, the current month by day, or the last 12 months. */
async function series(range: Range) {
  const now = today();
  if (range === "year") {
    const months = Array.from({ length: 12 }, (_, i) => shiftMonth(now, i - 11));
    const points = await Promise.all(
      months.map(async (month) => ({
        label: monthLabel(month),
        amount: await totalBetween(`${month}-01`, `${month}-31`),
        key: month,
      })),
    );
    return { unit: "month", points };
  }
  const from = range === "days" ? addDays(now, -12) : `${now.slice(0, 7)}-01`;
  const days: string[] = [];
  for (let day = from; day <= now; day = addDays(day, 1)) {
    if (weekday(day) !== 0) days.push(day); // Sunday is not a contribution day in the markets
  }
  const points = await Promise.all(
    days.map(async (day) => ({ label: dayLabel(day), amount: await totalFor(day), key: day })),
  );
  return { unit: "day", points };
}

export async function summary(store: Store, range: Range) {
  const date = today();
  const chart = await series(range);
  return {
    range,
    series: chart,
    totals: {
      collected: chart.points.reduce((total, point) => total + point.amount, 0),
      collected_today: await totalFor(date),
      paid_out: await paidThisMonth(store),
      held: await heldTotal(store),
      /** What the co-op has earned this month: one day for each card that finished or was taken. */
      commission_month: (await commissionTotal(store, date.slice(0, 7))).amount,
      loans_out: await loansOutstanding(store),
    },
    /**
     * The books. The co-op's own money is the day it keeps on each card — that is the whole of
     * its income from savings, and `commissions` records every one. Everything else here is
     * either money it is holding for savers (not income) or money it has lent and expects back.
     *
     * There is no "profit" figure, and that is deliberate: nothing in the system records an
     * expense — no salaries, rent or bad debt — so a profit line would just be income wearing a
     * different name, and would be believed.
     */
    books: {
      kept_month: await commissionTotal(store, date.slice(0, 7)),
      kept_all: await commissionTotal(store),
      collected_month: await totalBetween(`${date.slice(0, 7)}-01`, date),
      paid_out_month: await paidThisMonth(store),
      held_for_savers: await heldTotal(store),
      owed_to_savers: await owedToSavers(store),
      waiting_to_collect: (await listCards(store, { status: "completed" })).length,
      lending: await lending(store),
    },
    counts: {
      customers: await customerCounts(store),
      pending_postings: await pendingCount(),
      pending_withdrawals: (await withdrawalCounts(store)).pending,
      pending_remittances: await pendingRemittances(store),
      cards: await cardCounts(store),
      /** Cards one box from their last — the office's "finishing soon" list. */
      cards_completing: (await listCards(store, { completingIn: 1, status: "active" })).length,
      loans: await loanCounts(store),
    },
    collectors: await collectorPerformance(store, date),
    recent: await listPostings(store, { limit: 8 }),
  };
}

/** Sidebar badges: what is waiting for someone. */
export async function badges(store: Store) {
  return {
    onboarding: (await store.customers()).filter((c) => c.status === "pending").length,
    ledger: await pendingCount(),
    withdrawals: (await withdrawalCounts(store)).pending,
    remittance: await pendingRemittances(store),
    loans: (await loanCounts(store)).pending ?? 0,
  };
}

/**
 * "Has anything moved?", as cheaply as it can be asked.
 *
 * The console refreshes itself every minute, and a full reload is ten endpoints that between
 * them read `customers`, `cards`, `staff`, `withdrawals`, `loans` and `remittances` whole,
 * several times over — far too much to repeat on a timer against a console left open all day.
 * So the timer asks this instead, and only reloads when the answer changes.
 *
 * **Count aggregates and one newest-timestamp only.** Firestore bills a `count()` as a handful
 * of reads whatever the collection holds, where a `get()` is billed per document. Nothing here
 * may become a full read without the timer's cost being rethought.
 */
export async function pulse() {
  const newest = await refs.postings().orderBy("postedAt", "desc").limit(1).get();
  const count = async (query: ReturnType<typeof refs.postings>) => (await query.count().get()).data().count;
  const [pending, withdrawals, remittances, savers] = await Promise.all([
    pendingCount(),
    count(refs.withdrawals().where("status", "==", "pending") as never),
    count(refs.remittances().where("status", "==", "pending") as never),
    count(refs.customers().where("status", "==", "pending") as never),
  ]);
  return {
    // The one value that moves whenever a collector posts, which is the case this exists for.
    latest: newest.empty ? null : newest.docs[0].data().postedAt,
    pending,
    withdrawals,
    remittances,
    savers,
  };
}

// Any admin can read these bodies. That is safe only because queueEmail() (mail/queue.ts) stores
// every PIN and reset link as "[hidden]". Never write a message with a raw secret in its body;
// tests/messages.emulator.test.ts fails if one gets through.
export async function listMessages(store: Store, channel: string | null, limit: number) {
  const base = refs.messages();
  const found = await (channel === null ? base : base.where("channel", "==", channel))
    .orderBy("createdAt", "desc")
    .limit(Math.max(1, Math.min(limit, 500)))
    .get();
  const staff = await store.staffById();
  return found.docs.map((doc) => {
    const m = doc.data();
    return {
      id: m.id,
      channel: m.channel,
      audience: m.audience,
      body: m.body,
      status: m.status,
      units: m.units,
      sent_by: m.sentBy === null ? null : (staff.get(m.sentBy)?.fullName ?? null),
      created_at: m.createdAt,
    };
  });
}

export async function messageStats() {
  const statuses = ["queued", "sent", "delivered", "failed"];
  const counts = await Promise.all(
    statuses.map(async (status) => (await refs.messages().where("status", "==", status).count().get()).data().count),
  );
  const month = await refs.messages()
    .where("createdAt", ">=", `${today().slice(0, 7)}-01`)
    .aggregate({ units: AggregateField.sum("units") })
    .get();
  return {
    counts: Object.fromEntries(statuses.map((status, i) => [status, counts[i]])),
    units_this_month: month.data().units,
  };
}

export async function listAudit(store: Store, limit: number) {
  const found = await refs.auditLog().orderBy("id", "desc").limit(Math.max(1, Math.min(limit, 500))).get();
  const staff = await store.staffById();
  return found.docs.map((doc) => {
    const entry = doc.data();
    return {
      id: entry.id,
      staff: entry.staffId === null ? null : (staff.get(entry.staffId)?.fullName ?? null),
      action: entry.action,
      subject: entry.subject,
      details: entry.details,
      created_at: entry.createdAt,
    };
  });
}
