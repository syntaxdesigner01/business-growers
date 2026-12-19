import "server-only";
import { HttpError } from "../api/errors";
import { boxesRemaining, payableOnCompletion } from "../cards";
import { cycleDays, minDailyAmount } from "../config";
import * as refs from "../data/refs";
import type { Card } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { code } from "../ids";
import { isDate, now, today } from "../time";
import { isId, mustExist, text } from "../validate";

// Cards: what a saver actually holds. A card is a fixed daily amount and `cycleDays` boxes;
// filling the last box completes it, keeps the co-op's one day and opens a fresh card with
// the same amount. A saver may hold several at once, so nothing is ever opened implicitly —
// a posting has to name its card. See context.md §The card.
//
// The arithmetic is in lib/server/cards.ts. This file only moves it in and out of Firestore.

const { byId } = refs;

export async function lockCard(tx: Tx, id: number): Promise<Card> {
  const card = isId(id) ? await tx.get(byId(refs.cards, id)) : null;
  if (!card) throw HttpError.notFound("That card does not exist.");
  return card;
}

export interface OpenCard {
  customerId: number;
  dailyAmount: number;
  collectorId?: number | null;
  openedOn?: string | null;
  note?: string | null;
  /** Set when one card rolls into the next, never by the office. */
  rolledFromCardId?: number | null;
}

/** Opens a card inside a larger unit of work. The daily amount is fixed from here on. */
export async function openWithin(tx: Tx, data: OpenCard, actorId: number | null): Promise<Card> {
  const customer = isId(data.customerId) ? await tx.get(byId(refs.customers, data.customerId)) : null;
  if (!customer) throw HttpError.notFound("That saver does not exist.");
  if (customer.status !== "active") throw HttpError.badRequest("Verify that saver before opening a card for them.");

  const dailyAmount = Math.trunc(Number(data.dailyAmount));
  const minimum = await minDailyAmount();
  if (!Number.isSafeInteger(dailyAmount) || dailyAmount < minimum) {
    throw HttpError.badRequest(`The smallest daily amount is ₦${minimum.toLocaleString("en-US")}.`);
  }

  const openedOn = data.openedOn ?? today();
  if (!isDate(openedOn)) throw HttpError.badRequest("That opening date is not a date.");
  const collectorId = data.collectorId ?? customer.collectorId ?? null;
  if (collectorId !== null) await mustExist(tx, byId(refs.staff, collectorId));

  const id = await tx.next("cards");
  const stamp = now();
  const card: Card = {
    id,
    cardNo: code("K", await tx.next("card_numbers")),
    customerId: customer.id,
    dailyAmount,
    // Snapshotted, so changing the setting never reshapes a card that is already running.
    cycleDays: await cycleDays(),
    daysPaid: 0,
    withdrawnAmount: 0,
    commissionAmount: 0,
    commissionTakenAt: null,
    status: "active",
    openedOn,
    completedOn: null,
    rolledFromCardId: data.rolledFromCardId ?? null,
    rolledToCardId: null,
    collectorId,
    note: text(data.note),
    createdBy: actorId,
    closedAt: null,
    closedBy: null,
    createdAt: stamp,
    updatedAt: stamp,
    lastPaidAt: null,
  };
  tx.create(byId(refs.cards, id), card);
  tx.audit(actorId, "card.open", `card:${id}`, { card_no: card.cardNo, daily_amount: dailyAmount });
  return card;
}

export async function openCard(data: OpenCard, actorId: number) {
  return transaction(async (tx) => {
    const card = await openWithin(tx, { ...data, rolledFromCardId: null }, actorId);
    return { id: card.id, card_no: card.cardNo, daily_amount: card.dailyAmount };
  });
}

/**
 * Keeps the co-op's day. One row per card, keyed by the card id, so a second attempt fails
 * the write instead of charging a saver twice — that guarantee is the point of the key.
 */
export function takeCommissionWithin(
  tx: Tx,
  card: Card,
  reason: "cycle_complete" | "withdrawal",
  actorId: number | null,
  withdrawalId: number | null = null,
): number {
  if (card.commissionTakenAt !== null || card.daysPaid < 1) return 0;
  const takenAt = now();
  tx.create(refs.commissions().doc(String(card.id)), {
    cardId: card.id,
    customerId: card.customerId,
    collectorId: card.collectorId,
    dailyAmount: card.dailyAmount,
    daysPaid: card.daysPaid,
    amount: card.dailyAmount,
    reason,
    withdrawalId,
    takenAt,
    takenBy: actorId,
  });
  tx.update(byId(refs.cards, card.id), { commissionAmount: card.dailyAmount, commissionTakenAt: takenAt });
  tx.audit(actorId, "card.commission", `card:${card.id}`, { amount: card.dailyAmount, reason });
  return card.dailyAmount;
}

/**
 * The last box is filled. Keep the day, leave the rest payable on the card, and open the next
 * one so the saver carries on without doing anything. If a payment already spilled forward the
 * successor exists, so this only finishes the card it is given.
 */
export async function completeWithin(tx: Tx, card: Card, actorId: number | null): Promise<Card | null> {
  const stamp = now();
  const commission = takeCommissionWithin(tx, card, "cycle_complete", actorId);
  const next = card.rolledToCardId !== null
    ? null
    : await openWithin(
        tx,
        {
          customerId: card.customerId,
          dailyAmount: card.dailyAmount,
          collectorId: card.collectorId,
          rolledFromCardId: card.id,
        },
        actorId,
      );
  tx.update(byId(refs.cards, card.id), {
    status: "completed",
    completedOn: today(),
    updatedAt: stamp,
    ...(next ? { rolledToCardId: next.id } : {}),
  });
  tx.audit(actorId, "card.complete", `card:${card.id}`, {
    card_no: card.cardNo,
    payable: payableOnCompletion(card),
    commission,
    rolled_to: next?.cardNo ?? null,
  });
  return next;
}

/** Opens the card that follows this one, for a payment that runs past the last box. */
export async function rollForSpillWithin(tx: Tx, card: Card, actorId: number | null): Promise<Card> {
  if (card.rolledToCardId !== null) return lockCard(tx, card.rolledToCardId);
  const next = await openWithin(
    tx,
    {
      customerId: card.customerId,
      dailyAmount: card.dailyAmount,
      collectorId: card.collectorId,
      rolledFromCardId: card.id,
    },
    actorId,
  );
  tx.update(byId(refs.cards, card.id), { rolledToCardId: next.id, updatedAt: now() });
  return next;
}

/** Removes a card opened by mistake — only while nothing has ever been paid into it. */
export async function cancelCard(cardId: number, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    const card = await lockCard(tx, cardId);
    if (card.status !== "active") throw HttpError.conflict("That card is already closed.");
    if (card.daysPaid > 0) throw HttpError.conflict("That card has money on it — close it instead of removing it.");
    if ((await tx.query(refs.postings().where("cardId", "==", cardId).limit(1))).length > 0) {
      throw HttpError.conflict("That card already has postings against it, so it cannot be removed.");
    }
    const stamp = now();
    tx.update(byId(refs.cards, cardId), { status: "cancelled", closedAt: stamp, closedBy: actorId, updatedAt: stamp });
    tx.audit(actorId, "card.cancel", `card:${cardId}`, { card_no: card.cardNo });
  });
}

/** Only the loose details. The daily amount is the agreement and cannot be edited. */
export async function updateCard(
  cardId: number,
  patch: Partial<Pick<Card, "collectorId" | "note">>,
  actorId: number,
): Promise<void> {
  const names: Record<string, string> = { collectorId: "collector_id", note: "note" };
  await transaction(async (tx) => {
    await lockCard(tx, cardId);
    if (Object.keys(patch).length === 0) return;
    if (patch.collectorId) await mustExist(tx, byId(refs.staff, patch.collectorId));
    tx.update(byId(refs.cards, cardId), { ...patch, updatedAt: now() });
    tx.audit(actorId, "card.update", `card:${cardId}`, Object.keys(patch).map((key) => names[key]));
  });
}

/** What is left to fill on a card, for callers that only have its id. */
export async function boxesLeft(tx: Tx, cardId: number): Promise<number> {
  return boxesRemaining(await lockCard(tx, cardId));
}
