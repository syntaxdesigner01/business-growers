import "server-only";
import { HttpError } from "../api/errors";
import { withdrawalNoticeHours } from "../config";
import * as refs from "../data/refs";
import type { Method, Withdrawal, WithdrawalStatus } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { reference } from "../ids";
import { earned, isEarly } from "../interest";
import { addHours, friendly, instant, now } from "../time";
import { isId, text } from "../validate";
import { findProduct, lockAccount } from "./accounts";

// Money going out: a saver or a group asks, the office approves, then it is paid.
// There is no fee, and notice is 48 hours from the moment of asking: the request can be
// approved straight away but not paid until the time is up. Breaking a term early returns the
// principal with no interest, and no penalty.

const { byId } = refs;

export interface WithdrawalRequest {
  accountId: number;
  amount: number;
  method: Method;
  bankName: string | null;
  bankAccountNo: string | null;
  allowEarly: boolean;
}

export async function requestWithdrawal(data: WithdrawalRequest, actorId: number) {
  return transaction(async (tx) => {
    if (!isId(data.accountId)) throw HttpError.badRequest("Choose which account the money comes out of.");
    const account = await lockAccount(tx, data.accountId);
    if (account.status !== "active" && account.status !== "matured") {
      throw HttpError.badRequest("That account is already closed.");
    }
    const { amount } = data;
    if (!Number.isSafeInteger(amount) || amount < 1) throw HttpError.badRequest("Enter how much the saver wants.");
    if (amount > account.balance) throw HttpError.badRequest("That is more than the account holds.");

    const product = await findProduct(tx, account.productId);
    const early = isEarly(account);
    if (early && !product.withdrawAtWill && !data.allowEarly) {
      throw HttpError.conflict(
        `${product.name} runs to ${account.maturesOn}. Taking the money now pays the balance with no interest — confirm to go ahead.`,
      );
    }

    // Interest is paid only when the whole account is taken out. A part leaves it running.
    const full = amount === account.balance;
    const interest = full && !early ? earned(account) : 0;
    const kind: Withdrawal["kind"] = early
      ? "early"
      : full && account.maturesOn !== null
        ? "maturity"
        : product.code === "food_basket"
          ? "basket_cash_out"
          : "at_will";

    const stamp = now();
    const payableFrom = addHours(stamp, await withdrawalNoticeHours());
    const id = await tx.next("withdrawals");
    const ref = reference("WDR");
    tx.create(byId(refs.withdrawals, id), {
      id,
      reference: ref,
      accountId: account.id,
      customerId: account.customerId,
      groupId: account.groupId,
      kind,
      amount,
      interestAmount: interest,
      method: data.method,
      bankName: text(data.bankName, 80),
      bankAccountNo: text(data.bankAccountNo, 20),
      requestedBy: actorId,
      status: "pending",
      noticeAt: stamp,
      payableFrom,
      decidedBy: null,
      decidedAt: null,
      createdAt: stamp,
    });
    tx.audit(actorId, "withdrawal.request", `withdrawal:${id}`, {
      reference: ref,
      amount,
      interest,
      kind,
      payable_from: payableFrom,
    });
    return { id, reference: ref, amount, interest, payout: amount + interest, kind, payable_from: payableFrom };
  });
}

async function lock(tx: Tx, id: number): Promise<Withdrawal> {
  const withdrawal = isId(id) ? await tx.get(byId(refs.withdrawals, id)) : null;
  if (!withdrawal) throw HttpError.notFound("That withdrawal does not exist.");
  return withdrawal;
}

export async function decide(id: number, status: Extract<WithdrawalStatus, "approved" | "declined">, actorId: number) {
  await transaction(async (tx) => {
    const withdrawal = await lock(tx, id);
    if (withdrawal.status === "paid") throw HttpError.conflict("That payout was already made.");
    tx.update(byId(refs.withdrawals, id), { status, decidedBy: actorId, decidedAt: now() });
    tx.audit(actorId, `withdrawal.${status}`, `withdrawal:${id}`, { reference: withdrawal.reference });
  });
}

/** Back to pending, for a decision made in error. */
export async function reopen(id: number, actorId: number) {
  await transaction(async (tx) => {
    const withdrawal = await lock(tx, id);
    if (withdrawal.status === "paid") {
      throw HttpError.conflict("That payout was already made, so it cannot go back to pending.");
    }
    tx.update(byId(refs.withdrawals, id), { status: "pending", decidedBy: null, decidedAt: null });
    tx.audit(actorId, "withdrawal.reopen", `withdrawal:${id}`);
  });
}

/**
 * The money actually leaves. The notice period is enforced here, and this is where the
 * balance comes down — read and written in one unit, so two payouts cannot both spend it.
 */
export async function pay(id: number, actorId: number) {
  await transaction(async (tx) => {
    const withdrawal = await lock(tx, id);
    if (withdrawal.status === "paid") return;
    if (withdrawal.status !== "approved") throw HttpError.conflict("Approve the request before paying it.");
    if (withdrawal.payableFrom !== null && instant(withdrawal.payableFrom) > Date.now()) {
      throw HttpError.conflict(
        `The 48 hours' notice is not up yet. This can be paid from ${friendly(withdrawal.payableFrom)}.`,
      );
    }

    if (withdrawal.accountId !== null) {
      const account = await lockAccount(tx, withdrawal.accountId);
      if (account.balance < withdrawal.amount) {
        throw HttpError.conflict("The account no longer holds that much. Check the balance.");
      }
      tx.update(byId(refs.accounts, account.id), {
        balance: account.balance - withdrawal.amount,
        interestPaid: account.interestPaid + withdrawal.interestAmount,
        updatedAt: now(),
      });
    }

    tx.update(byId(refs.withdrawals, id), { status: "paid", decidedBy: actorId, decidedAt: now() });
    tx.audit(actorId, "withdrawal.pay", `withdrawal:${id}`, {
      reference: withdrawal.reference,
      amount: withdrawal.amount,
      interest: withdrawal.interestAmount,
    });
  });
}
