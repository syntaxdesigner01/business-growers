import "server-only";
import { HttpError } from "../api/errors";
import * as refs from "../data/refs";
import { normalise, stands, type Method } from "../data/types";
import { sum } from "../data/store";
import { transaction, type Tx } from "../data/tx";
import { reference } from "../ids";
import { isDate, now, today } from "../time";
import { isId, text, whole } from "../validate";

// "Hand in cash": a collector closes their round, the office confirms what arrived.

const { byId } = refs;

/** `expected` is added up from the round itself, never taken from the device. */
export async function handIn(
  collectorId: number,
  handedIn: number,
  method: Method,
  date: string | null,
  note: string | null,
) {
  const roundDate = date ?? today();
  if (!isDate(roundDate)) throw HttpError.badRequest("That round date is not a date.");
  const amount = whole(handedIn) ?? 0;

  return transaction(async (tx) => {
    // The document name is the round, so there can only ever be one hand-in for it.
    const slot = refs.remittances().doc(`${collectorId}_${roundDate}`);
    if (await tx.get(slot)) throw HttpError.conflict("You already handed in cash for this round.");
    const collector = (await tx.get(byId(refs.staff, collectorId)))!;
    if (collector.marketId === null) {
      throw HttpError.badRequest("You are not assigned to a market yet. Talk to the office.");
    }
    const round = await tx.query(
      refs.postings().where("collectorId", "==", collectorId).where("postedDay", "==", roundDate),
    );
    const expected = round.reduce((total, p) => total + (stands(p.status) ? p.amount : 0), 0);

    const id = await tx.next("remittances");
    const ref = reference("REM", roundDate);
    tx.create(slot, {
      id,
      reference: ref,
      collectorId,
      marketId: collector.marketId,
      roundDate,
      expected,
      handedIn: amount,
      method,
      status: "pending",
      counted: null,
      countedBy: null,
      countedAt: null,
      writtenOff: 0,
      writtenOffBy: null,
      writtenOffAt: null,
      confirmedBy: null,
      confirmedAt: null,
      note: text(note),
      createdAt: now(),
    });
    tx.audit(collectorId, "remittance.hand_in", `remittance:${id}`, {
      reference: ref,
      expected,
      handed_in: amount,
    });
    return { id, reference: ref, expected, handed_in: amount };
  });
}

/**
 * Locks the round for writing. A query inside a transaction reads committed state and takes no
 * lock; only getting the document by its own key does. Two admins counting the same round at
 * once is the realistic race, so every write below goes through here first.
 */
async function lockRound(tx: Tx, id: number) {
  const [found] = isId(id) ? await tx.query(refs.remittances().where("id", "==", id).limit(1)) : [];
  if (!found) throw HttpError.notFound("That remittance does not exist.");
  const slot = refs.remittances().doc(`${found.collectorId}_${found.roundDate}`);
  const row = await tx.get(slot);
  if (!row) throw HttpError.notFound("That remittance does not exist.");
  return { slot, row: normalise(row) };
}

const paybacksFor = async (tx: Tx, id: number) =>
  tx.query(refs.remittancePaybacks().where("remittanceId", "==", id));

/**
 * The office counted the cash in hand.
 *
 * `status` is the human's call and is never worked out from the figures: a round that comes up
 * short may be an honest one the collector is coming back to settle, and only a person can tell
 * the difference. The count itself stays editable — the collector may hand over something other
 * than they declared, or the first count was simply wrong — but re-opening a round already
 * approved is re-opening a settled decision, so that needs a super admin.
 */
export async function count(
  id: number,
  counted: number,
  status: "approved" | "disputed",
  actorId: number,
  note: string | null,
  canReopen: boolean,
): Promise<void> {
  if (status !== "approved" && status !== "disputed") throw HttpError.badRequest("Say whether the round is approved or disputed.");
  // Checked before whole(), which refuses a negative with a message about "the numbers" —
  // true, but it does not say which number or why.
  if (Number(counted) < 0) throw HttpError.badRequest("A count cannot be negative.");
  const amount = whole(counted);
  if (amount === null) throw HttpError.badRequest("Say how much the office counted.");
  const kept = text(note);
  await transaction(async (tx) => {
    const { slot, row } = await lockRound(tx, id);
    if (row.status === "approved" && !canReopen) {
      throw HttpError.forbidden("That round is approved. A super admin has to re-open it to change the count.");
    }
    const paidBack = sum(await paybacksFor(tx, id), (p) => p.amount);
    // A re-count that leaves the round owing less than has already come back is not a
    // correction, it is two figures that cannot both be true.
    if (paidBack > 0 && amount + paidBack > row.expected) {
      throw HttpError.conflict(
        "That count plus what has been paid back comes to more than the round expected. Check the paybacks first.",
      );
    }

    const stamp = now();
    tx.update(slot, {
      counted: amount,
      countedBy: actorId,
      countedAt: stamp,
      confirmedBy: actorId,
      confirmedAt: stamp,
      status,
      note: kept ?? row.note,
      // Re-counting a round somebody gave up on takes the giving-up back with it: the office is
      // saying the figure it wrote off was wrong. This is the one thing that un-books a past
      // day, and it is allowed for the same reason re-counting is — a deliberate, audited,
      // super-admin correction of a mistake, not something that happens on its own.
      ...(row.writtenOff > 0 ? { writtenOff: 0, writtenOffBy: null, writtenOffAt: null } : {}),
    });
    tx.audit(actorId, `remittance.${status}`, `remittance:${id}`, {
      reference: row.reference,
      expected: row.expected,
      counted: amount,
      counted_was: row.counted,
      status_was: row.status,
      difference: amount - row.expected,
      reopened: row.status === "approved",
      ...(row.writtenOff > 0 ? { write_off_undone: row.writtenOff } : {}),
    });
  });
}

/**
 * The office gives up on what a round still owes.
 *
 * This is the only point a shortfall reaches profit. Up to here it has been a debt — the cash
 * left the books when the round was counted, but the collector owed it and the co-op had lost
 * nothing. Writing it off is a person deciding that is no longer true, so it carries their name
 * and is **super admin only**: it is strictly graver than approving a round, and re-counting an
 * approved round already takes one.
 *
 * It is not reversible except by re-opening the round and counting it again — see concerns.md.
 */
export async function writeOff(id: number, actorId: number, note: string | null): Promise<void> {
  const kept = text(note);
  await transaction(async (tx) => {
    const { slot, row } = await lockRound(tx, id);
    if (row.counted === null) {
      throw HttpError.conflict("Count the cash in hand first — there is no shortfall on record yet.");
    }
    if (row.writtenOff > 0) throw HttpError.conflict("That shortfall was already written off.");
    const paidBack = sum(await paybacksFor(tx, id), (p) => p.amount);
    const outstanding = Math.max(0, row.expected - row.counted - paidBack);
    if (outstanding === 0) throw HttpError.conflict("There is nothing outstanding on that round.");

    tx.update(slot, {
      writtenOff: outstanding,
      writtenOffBy: actorId,
      writtenOffAt: now(),
      // Nothing is owed any more, one way or the other, so the round is settled.
      status: "approved",
      note: kept ?? row.note,
    });
    tx.audit(actorId, "remittance.write_off", `remittance:${id}`, {
      reference: row.reference,
      expected: row.expected,
      counted: row.counted,
      paid_back: paidBack,
      written_off: outstanding,
    });
  });
}

/**
 * An instalment of what a short round still owes. Nothing is ever updated or deleted here — a
 * correction is another row — so the gap and how it was closed both stay on the record.
 */
export async function recordPayback(
  id: number,
  amount: number,
  method: Method,
  paidOn: string | null,
  note: string | null,
  actorId: number,
): Promise<void> {
  const money = whole(amount);
  if (money === null || money < 1) throw HttpError.badRequest("Say how much the collector paid back.");
  const day = paidOn && isDate(paidOn) ? paidOn : today();
  const kept = text(note);
  await transaction(async (tx) => {
    const { slot, row } = await lockRound(tx, id);
    if (row.counted === null) {
      throw HttpError.conflict("Count the cash in hand first — there is no shortfall on record yet.");
    }
    // Money cannot come back against a round the office has already given up on: the write-off
    // is booked on the day it happened, and un-booking a past day is the one thing this design
    // exists to avoid. The way round is to re-open the round and count it again.
    if (row.writtenOff > 0) {
      throw HttpError.conflict(
        "That shortfall was written off. A super admin has to re-count the round before money can go against it.",
      );
    }
    const paidBack = sum(await paybacksFor(tx, id), (p) => p.amount);
    const outstanding = Math.max(0, row.expected - row.counted - paidBack);
    if (outstanding === 0) throw HttpError.conflict("There is nothing outstanding on that round.");
    if (money > outstanding) throw HttpError.conflict("That is more than the round still owes.");

    const pbId = await tx.next("remittance_paybacks");
    tx.create(byId(refs.remittancePaybacks, pbId), {
      id: pbId,
      remittanceId: id,
      amount: money,
      paidOn: day,
      method,
      note: kept,
      recordedBy: actorId,
      createdAt: now(),
    });
    tx.audit(actorId, "remittance.payback", `remittance:${id}`, {
      reference: row.reference,
      amount: money,
      paid_on: day,
      outstanding_was: outstanding,
    });

    // The one thing the system may settle on its own: by now the arithmetic is complete and
    // there is no judgement left in it.
    if (money === outstanding) {
      tx.update(slot, { status: "approved" });
      tx.audit(actorId, "remittance.reconciled", `remittance:${id}`, {
        reference: row.reference,
        expected: row.expected,
        counted: row.counted,
        paid_back: paidBack + money,
      });
    }
  });
}
