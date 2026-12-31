import "server-only";
import { HttpError } from "../api/errors";
import { boxesRemaining, split } from "../cards";
import * as refs from "../data/refs";
import type { Card, Channel, Method, Posting } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { bigId, reference as newReference } from "../ids";
import { queueEmail } from "../mail/queue";
import { savingPosted } from "../mail/templates";
import { now } from "../time";
import { isId, mustExist, requiredText, text } from "../validate";
import { completeWithin, lockCard, rollForSpillWithin } from "./cards";

// Postings: marking boxes on a card. A posting says which card and HOW MANY DAYS; the amount
// is worked out here as days × the card's daily amount, never taken from the device. Postings
// arrive pending and fill boxes only once approved. Nothing is ever deleted.
//
// Nobody is ever behind: an unfilled box is simply a day not yet paid for.

const { byId } = refs;
const REFERENCE = /^[A-Za-z0-9-]{1,24}$/;
/** The second half of a payment that ran past the last box. Derived, so a re-send repeats it. */
const SPILL = (reference: string) => `${reference}~2`;

export interface NewPosting {
  cardId: number;
  collectorId: number;
  /** Boxes the saver is paying for. More than the card has left spills onto the next card. */
  days: number;
  method: Method;
  channel: Channel;
  /** Lagos time. The caller decides what an unreadable or future time means. */
  postedAt: string;
  note: string | null;
  /** Made on the collector's device while offline; the same one twice is the same posting. */
  reference: string | null;
}

/**
 * Boxes nothing is waiting on. Pending postings hold their boxes, so two collections taken
 * before either is approved cannot together overfill a card.
 */
async function freeBoxes(tx: Tx, card: Card): Promise<number> {
  const pending = await tx.query(
    refs.postings().where("cardId", "==", card.id).where("status", "==", "pending"),
  );
  return Math.max(0, boxesRemaining(card) - pending.reduce((sum, row) => sum + row.days, 0));
}

function entry(card: Card, days: number, reference: string, data: NewPosting): Posting {
  return {
    id: bigId(),
    reference,
    cardId: card.id,
    customerId: card.customerId,
    collectorId: data.collectorId,
    days,
    dailyAmount: card.dailyAmount,
    amount: days * card.dailyAmount,
    method: data.method,
    channel: data.channel,
    postedAt: data.postedAt,
    postedDay: data.postedAt.slice(0, 10),
    syncedAt: now(),
    status: "pending",
    approvedBy: null,
    decidedAt: null,
    note: text(data.note),
    flagNote: null,
    flaggedBy: null,
    flaggedAt: null,
  };
}

export async function post(data: NewPosting, actorId: number) {
  if (data.reference !== null && !REFERENCE.test(data.reference)) {
    throw HttpError.badRequest("That reference is not valid.");
  }
  return transaction(async (tx) => {
    if (!isId(data.cardId)) throw HttpError.badRequest("Choose which card the money is going on.");

    // Before anything else: the same reference twice is the same collection, re-sent.
    if (data.reference !== null) {
      const existing = await tx.get(refs.postings().doc(data.reference));
      if (existing) return { id: existing.id, reference: existing.reference, days: existing.days, duplicate: true };
    }

    const card = await lockCard(tx, data.cardId);
    if (card.status !== "active") throw HttpError.badRequest("That card is closed, so nothing can go on it.");

    const days = Math.trunc(Number(data.days));
    if (!Number.isSafeInteger(days) || days < 1) throw HttpError.badRequest("Say how many days this covers.");
    if (days > card.cycleDays) {
      throw HttpError.badRequest(`A saver can pay up to ${card.cycleDays} days at a time.`);
    }
    const free = await freeBoxes(tx, card);
    if (free < 1) throw HttpError.conflict("That card is full and waiting on approval.");

    await mustExist(tx, byId(refs.staff, data.collectorId));
    const reference = data.reference ?? newReference("SAV", data.postedAt);
    const { onThisCard, spill } = split(free, days);

    const postings = [entry(card, onThisCard, reference, data)];
    if (spill > 0) {
      // The card will fill up, so the one that follows it opens now and takes the rest.
      const next = await rollForSpillWithin(tx, card, actorId);
      postings.push(entry(next, spill, SPILL(reference), data));
    }
    for (const posting of postings) tx.create(refs.postings().doc(posting.reference), posting);

    if (!card.lastPaidAt || data.postedAt > card.lastPaidAt) {
      tx.update(byId(refs.cards, card.id), { lastPaidAt: data.postedAt });
    }
    const customer = await tx.get(byId(refs.customers, card.customerId));
    if (customer && (!customer.lastPostedAt || data.postedAt > customer.lastPostedAt)) {
      tx.update(byId(refs.customers, customer.id), { lastPostedAt: data.postedAt });
    }

    tx.audit(actorId, "posting.create", `posting:${postings[0].id}`, {
      reference,
      days,
      amount: days * card.dailyAmount,
      card: card.cardNo,
      spilled: spill,
    });
    return { id: postings[0].id, reference, days: onThisCard, spill, duplicate: false };
  });
}

async function lockPosting(tx: Tx, id: number): Promise<Posting> {
  const [found] = isId(id) ? await tx.query(refs.postings().where("id", "==", id).limit(1)) : [];
  if (!found) throw HttpError.notFound("That posting does not exist.");
  return found;
}

/**
 * Fills the boxes and puts the posting on the card. Shared by approve and restore: the end state
 * is the same, but how it was reached is not, so each keeps its own verb and its own audit row.
 *
 * `days` corrects what the collector marked. The spec this came from corrects an *amount*; here
 * the amount is never typed — it is days x the card's daily amount — so correcting the figure
 * means correcting the days and letting the money follow. Anything else would leave a posting
 * whose amount and boxes disagree.
 */
async function credit(
  tx: Tx,
  posting: Posting,
  actorId: number,
  action: "posting.approve" | "posting.restore",
  days: number | null,
  note: string | null,
): Promise<void> {
  // By id, never by query: a query inside a transaction sees only what is already saved, so
  // two approvals racing on the same card could both read the same day count.
  const card = await lockCard(tx, posting.cardId);
  const amend = days !== null && days !== posting.days;
  if (amend) {
    if (!Number.isSafeInteger(days) || days < 1) throw HttpError.badRequest("Say how many days this covers.");
    if (days > card.cycleDays) {
      throw HttpError.badRequest(`A saver can pay up to ${card.cycleDays} days at a time.`);
    }
  }
  const covers = amend ? days! : posting.days;
  const amount = covers * card.dailyAmount;
  const daysPaid = card.daysPaid + covers;
  if (daysPaid > card.cycleDays) {
    throw HttpError.conflict(
      `Card ${card.cardNo} only has ${boxesRemaining(card)} days left. Decline this posting and take it again.`,
    );
  }

  // The figure changes before any money moves, never after.
  if (amend) {
    tx.audit(actorId, "posting.amend", `posting:${posting.id}`, {
      reference: posting.reference,
      was: { days: posting.days, amount: posting.amount },
      now: { days: covers, amount },
    });
  }

  tx.update(refs.postings().doc(posting.reference), {
    status: "approved",
    approvedBy: actorId,
    // It is no longer a decision against the saver, so the day it was taken back goes.
    decidedAt: null,
    days: covers,
    amount,
    ...(note === null ? {} : { note }),
  });
  // Declining or reversing moved these back past this posting; crediting it puts them forward
  // again, but never earlier than whatever has happened since.
  tx.update(byId(refs.cards, card.id), {
    daysPaid,
    updatedAt: now(),
    ...(!card.lastPaidAt || posting.postedAt > card.lastPaidAt ? { lastPaidAt: posting.postedAt } : {}),
  });
  tx.audit(actorId, action, `posting:${posting.id}`, { reference: posting.reference, days: covers });

  if (daysPaid === card.cycleDays) await completeWithin(tx, { ...card, daysPaid }, actorId);

  const customer = await tx.get(byId(refs.customers, posting.customerId));
  if (!customer) return;
  if (!customer.lastPostedAt || posting.postedAt > customer.lastPostedAt) {
    tx.update(byId(refs.customers, customer.id), { lastPostedAt: posting.postedAt });
  }
  queueEmail(tx, { audience: `customer:${customer.id}`, to: customer.email, actorId }, () =>
    savingPosted(customer.fullName, amount, card.cardNo, covers, card.cycleDays - daysPaid),
  );
}

/**
 * Approving a posting that is waiting, or one declined by mistake. A decline moved no money, so
 * there is nothing to unwind and this is the ordinary way back — see context.md SS Postings.
 * `days` optionally corrects what the collector marked, and may only be given while no money has
 * moved; an approved posting has to be reversed first.
 */
export async function approve(
  postingId: number,
  actorId: number,
  days: number | null = null,
  note: string | null = null,
): Promise<void> {
  await transaction(async (tx) => {
    const posting = await lockPosting(tx, postingId);
    if (posting.status === "approved") return;
    if (posting.status === "reversed") {
      throw HttpError.conflict("That posting was reversed, not declined. Restore it instead.");
    }
    await credit(tx, posting, actorId, "posting.approve", days, text(note));
  });
}

/**
 * Putting back money that was deliberately taken off a card. The end state is the same as an
 * approval, but this re-credits a saver rather than letting one through, so it keeps its own
 * verb and its own audit row — nobody should do it by accident while clicking down a list.
 */
export async function restore(postingId: number, actorId: number, note: string | null = null): Promise<void> {
  await transaction(async (tx) => {
    const posting = await lockPosting(tx, postingId);
    if (posting.status === "approved") return;
    if (posting.status !== "reversed") {
      throw HttpError.conflict("That posting was not reversed, so there is nothing to put back. Approve it instead.");
    }
    await credit(tx, posting, actorId, "posting.restore", null, text(note));
  });
}

/** The newest posting still standing, ignoring the one being taken away. */
async function latestWithout(tx: Tx, field: "cardId" | "customerId", value: number, reference: string) {
  const rows = await tx.query(
    refs.postings()
      .where(field, "==", value)
      .where("status", "in", ["pending", "approved"])
      .orderBy("postedAt", "desc")
      .limit(2),
  );
  return rows.find((row) => row.reference !== reference)?.postedAt ?? null;
}

/** Takes a posting off the card, emptying its boxes again if they had been filled. */
async function takeBack(
  tx: Tx,
  posting: Posting,
  outcome: "declined" | "reversed",
  actorId: number,
  note: string | null,
): Promise<void> {
  const card = await lockCard(tx, posting.cardId);
  // Unwinding a completed card would mean giving back a day the co-op has earned and undoing
  // a card that may already hold money. The office corrects that with a fresh entry instead.
  if (posting.status === "approved" && card.status !== "active") {
    throw HttpError.conflict(
      `Card ${card.cardNo} has already finished its cycle, so this posting cannot be taken back.`,
    );
  }
  const lastPaidAt = await latestWithout(tx, "cardId", card.id, posting.reference);
  const customer = await tx.get(byId(refs.customers, posting.customerId));
  const lastPostedAt = customer ? await latestWithout(tx, "customerId", customer.id, posting.reference) : null;

  tx.update(refs.postings().doc(posting.reference), {
    status: outcome,
    decidedAt: now(),
    approvedBy: actorId,
    note: note ?? posting.note,
  });
  tx.update(byId(refs.cards, card.id), {
    lastPaidAt,
    updatedAt: now(),
    ...(posting.status === "approved" ? { daysPaid: Math.max(0, card.daysPaid - posting.days) } : {}),
  });
  if (customer) tx.update(byId(refs.customers, customer.id), { lastPostedAt });
}

export async function decline(postingId: number, actorId: number, note: string | null): Promise<void> {
  const kept = text(note);
  await transaction(async (tx) => {
    const posting = await lockPosting(tx, postingId);
    if (posting.status === "approved") {
      throw HttpError.conflict("That posting is already approved. Reverse it instead.");
    }
    await takeBack(tx, posting, "declined", actorId, kept);
    tx.audit(actorId, "posting.decline", `posting:${postingId}`, { reference: posting.reference, note: kept });
  });
}

/** Takes an approved posting back off the card. The record stays, marked reversed. */
export async function reverse(postingId: number, actorId: number, note: string | null): Promise<void> {
  const kept = text(note);
  await transaction(async (tx) => {
    const posting = await lockPosting(tx, postingId);
    if (posting.status === "reversed") return;
    // Declining and reversing are different events and must stay so: a decline turned the
    // payment down before it counted, so there is no movement to pull back.
    if (posting.status === "declined") {
      throw HttpError.conflict("That posting was declined — no money moved, so there is nothing to reverse.");
    }
    await takeBack(tx, posting, "reversed", actorId, kept);
    tx.audit(actorId, "posting.reverse", `posting:${postingId}`, { reference: posting.reference, note: kept });
  });
}

/**
 * A note for a second look, not a verdict: flagging never touches `status`, so a flagged
 * posting still waits for — or keeps — whatever approve, decline or reverse already decided.
 */
export async function flag(postingId: number, note: string, actorId: number): Promise<void> {
  const kept = requiredText(note, 500);
  await transaction(async (tx) => {
    const posting = await lockPosting(tx, postingId);
    tx.update(refs.postings().doc(posting.reference), { flagNote: kept, flaggedBy: actorId, flaggedAt: now() });
    tx.audit(actorId, "posting.flag", `posting:${postingId}`, { reference: posting.reference, note: kept });
  });
}
