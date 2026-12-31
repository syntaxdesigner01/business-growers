import "server-only";
import { HttpError } from "../api/errors";
import { availableNow } from "../cards";
import { withdrawalNoticeDays } from "../config";
import * as refs from "../data/refs";
import type { Card, Method, Withdrawal, WithdrawalStatus } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { reference } from "../ids";
import { addHours, friendly, instant, now } from "../time";
import { isId, text } from "../validate";
import { lockCard, takeCommissionWithin } from "./cards";

// Money going out: a saver asks, the office approves, then it is paid.
//
// A saver may take a whole card or part of one. The co-op's day is kept when the request is
// MADE, so the figure the saver is quoted is the figure they are paid; declining the request
// puts it back. Notice is two days — the office can approve at once, and a super admin may
// waive the wait. See context.md §Withdrawals.

const { byId } = refs;

export interface WithdrawalRequest {
  cardId: number;
  amount: number;
  method: Method;
  bankName: string | null;
  bankAccountNo: string | null;
}

/**
 * A collector may raise a request for a saver on their own round — the saver asks at the stall,
 * so the ask is taken where it happens. It is only ever a request: the office still approves and
 * pays, exactly as it does for one the office typed in itself. Pass the collector's id to hold
 * them to their own round; the office passes nothing.
 */
export async function requestWithdrawal(data: WithdrawalRequest, actorId: number, onlyCollectorId?: number) {
  const noticeDays = await withdrawalNoticeDays();
  return transaction(async (tx) => {
    if (!isId(data.cardId)) throw HttpError.badRequest("Choose which card the money comes off.");
    const card = await lockCard(tx, data.cardId);
    if (onlyCollectorId !== undefined) {
      const saver = await tx.get(byId(refs.customers, card.customerId));
      if (!saver || saver.collectorId !== onlyCollectorId) {
        throw HttpError.forbidden("That saver is not on your round.");
      }
    }
    if (card.status !== "active" && card.status !== "completed") {
      throw HttpError.badRequest("That card is already closed.");
    }
    const available = availableNow(card);
    if (available < 1) throw HttpError.badRequest("There is nothing on that card to take.");

    const amount = Math.trunc(Number(data.amount));
    if (!Number.isSafeInteger(amount) || amount < 1) throw HttpError.badRequest("Enter how much the saver wants.");
    if (amount > available) {
      throw HttpError.badRequest(`That card has ₦${available.toLocaleString("en-US")} on it to take.`);
    }

    const stamp = now();
    const id = await tx.next("withdrawals");
    const ref = reference("WDR");
    // The day is kept now, so the saver is quoted what they will actually be paid.
    const commission = takeCommissionWithin(tx, card, "withdrawal", actorId, id);
    const full = amount === available;

    tx.create(byId(refs.withdrawals, id), {
      id,
      reference: ref,
      cardId: card.id,
      customerId: card.customerId,
      kind: full ? "full" : "partial",
      amount,
      commissionAmount: commission,
      daysPaid: card.daysPaid,
      method: data.method,
      bankName: text(data.bankName, 80),
      bankAccountNo: text(data.bankAccountNo, 20),
      requestedBy: actorId,
      status: "pending",
      noticeAt: stamp,
      payableFrom: addHours(stamp, noticeDays * 24),
      noticeWaivedBy: null,
      noticeWaivedAt: null,
      decidedBy: null,
      decidedAt: null,
      createdAt: stamp,
    });

    // Taking the whole card winds it up now, so nothing more can be marked on it while the
    // payout waits. Declining the request puts it back.
    if (full) {
      tx.update(byId(refs.cards, card.id), { status: "closed", closedAt: stamp, closedBy: actorId, updatedAt: stamp });
    }

    tx.audit(actorId, "withdrawal.request", `withdrawal:${id}`, {
      reference: ref,
      card: card.cardNo,
      amount,
      commission,
      kind: full ? "full" : "partial",
    });
    return {
      id,
      reference: ref,
      amount,
      commission,
      kind: full ? "full" : ("partial" as const),
      payable_from: addHours(stamp, noticeDays * 24),
    };
  });
}

async function lock(tx: Tx, id: number): Promise<Withdrawal> {
  const withdrawal = isId(id) ? await tx.get(byId(refs.withdrawals, id)) : null;
  if (!withdrawal) throw HttpError.notFound("That withdrawal does not exist.");
  return withdrawal;
}

/** Puts back a day kept for a request that is not going ahead. A card's own day is left alone. */
async function returnCommission(tx: Tx, withdrawal: Withdrawal, card: Card): Promise<void> {
  if (withdrawal.commissionAmount < 1) return;
  const kept = await tx.get(refs.commissions().doc(String(card.id)));
  if (!kept || kept.withdrawalId !== withdrawal.id) return;
  tx.delete(refs.commissions().doc(String(card.id)));
  tx.update(byId(refs.cards, card.id), { commissionAmount: 0, commissionTakenAt: null });
}

export async function decide(
  id: number,
  status: Extract<WithdrawalStatus, "approved" | "declined">,
  actorId: number,
  waiveNotice = false,
) {
  await transaction(async (tx) => {
    const withdrawal = await lock(tx, id);
    if (withdrawal.status === "paid") throw HttpError.conflict("That payout was already made.");
    const stamp = now();

    if (status === "declined") {
      const card = await lockCard(tx, withdrawal.cardId);
      await returnCommission(tx, withdrawal, card);
      // A whole-card request wound the card up; declining it opens the card again.
      if (withdrawal.kind === "full" && card.status === "closed") {
        tx.update(byId(refs.cards, card.id), {
          status: card.daysPaid >= card.cycleDays ? "completed" : "active",
          closedAt: null,
          closedBy: null,
          updatedAt: stamp,
        });
      }
    }

    tx.update(byId(refs.withdrawals, id), {
      status,
      decidedBy: actorId,
      decidedAt: stamp,
      ...(waiveNotice && status === "approved" ? { noticeWaivedBy: actorId, noticeWaivedAt: stamp } : {}),
    });
    tx.audit(actorId, `withdrawal.${status}`, `withdrawal:${id}`, {
      reference: withdrawal.reference,
      ...(waiveNotice && status === "approved" ? { notice_waived: true } : {}),
    });
  });
}

/** Back to pending, for a decision made in error. */
export async function reopen(id: number, actorId: number) {
  await transaction(async (tx) => {
    const withdrawal = await lock(tx, id);
    if (withdrawal.status === "paid") {
      throw HttpError.conflict("That payout was already made, so it cannot go back to pending.");
    }
    if (withdrawal.status === "declined") {
      throw HttpError.conflict("That request was declined. The saver has to ask again.");
    }
    tx.update(byId(refs.withdrawals, id), { status: "pending", decidedBy: null, decidedAt: null });
    tx.audit(actorId, "withdrawal.reopen", `withdrawal:${id}`);
  });
}

/**
 * The money actually leaves. The notice is enforced here, and this is where the card's total
 * comes down — read and written in one unit, so two payouts cannot both spend it.
 */
export async function pay(id: number, actorId: number) {
  await transaction(async (tx) => {
    const withdrawal = await lock(tx, id);
    if (withdrawal.status === "paid") return;
    if (withdrawal.status !== "approved") throw HttpError.conflict("Approve the request before paying it.");
    if (
      withdrawal.noticeWaivedAt === null &&
      withdrawal.payableFrom !== null &&
      instant(withdrawal.payableFrom) > Date.now()
    ) {
      throw HttpError.conflict(
        `The notice is not up yet. This can be paid from ${friendly(withdrawal.payableFrom)}.`,
      );
    }

    const card = await lockCard(tx, withdrawal.cardId);
    // A part-payout leaves the boxes alone: what is left is still what was paid in, less the
    // co-op's day, less whatever has already gone out.
    if (availableNow(card) < withdrawal.amount) {
      throw HttpError.conflict("That card no longer holds that much. Check it again.");
    }

    tx.update(byId(refs.cards, card.id), {
      withdrawnAmount: card.withdrawnAmount + withdrawal.amount,
      updatedAt: now(),
    });
    tx.update(byId(refs.withdrawals, id), { status: "paid", decidedBy: actorId, decidedAt: now() });
    tx.audit(actorId, "withdrawal.pay", `withdrawal:${id}`, {
      reference: withdrawal.reference,
      card: card.cardNo,
      amount: withdrawal.amount,
    });
  });
}
