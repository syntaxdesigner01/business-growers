import "server-only";
import { HttpError } from "../api/errors";
import { minOpeningAmount, withdrawalNoticeHours } from "../config";
import * as refs from "../data/refs";
import type { Account, Customer, Product, ProductTerm } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { code, reference } from "../ids";
import { earned, isEarly, maturityDate } from "../interest";
import { addHours, isDate, now, today } from "../time";
import { isId, mustExist, text, whole } from "../validate";

// Accounts: what a saver or a group actually holds. A saver may hold several at once, so
// nothing is ever opened implicitly: a posting has to name its account.
//
// Duration and interest belong to the product. There is no cycle, no agreed daily amount and
// no fee of any kind: a payout is the balance plus whatever interest the product earned.

const { byId } = refs;

export async function lockAccount(tx: Tx, id: number): Promise<Account> {
  const account = isId(id) ? await tx.get(byId(refs.accounts, id)) : null;
  if (!account) throw HttpError.notFound("That account does not exist.");
  return account;
}

/** Looks a product up by code or id. */
export async function findProduct(tx: Tx, key: string | number): Promise<Product> {
  const product = typeof key === "number" || /^\d+$/.test(key)
    ? await tx.get(byId(refs.products, Number(key)))
    : (await tx.query(refs.products().where("code", "==", key).limit(1)))[0];
  if (!product) throw HttpError.notFound("That product does not exist.");
  return product;
}

const sortedTerms = (product: Product) => [...product.terms].sort((a, b) => a.sortOrder - b.sortOrder);

/**
 * The (product, term) that fixes the rate. Products whose rate does not depend on the term
 * carry a single `termMonths: 0` entry, and that is the fallback.
 */
function termFor(product: Product, months: number): ProductTerm {
  const exact = product.terms.find((term) => term.termMonths === months);
  if (exact) return exact;
  if (product.requiresTerm && months > 0) {
    throw HttpError.badRequest(`${product.name} does not run for ${months} months.`);
  }
  if (product.requiresTerm) {
    throw HttpError.badRequest(`Choose how long: ${sortedTerms(product).map((term) => term.label).join(", ")}.`);
  }
  const fallback = sortedTerms(product)[0];
  if (!fallback) throw HttpError.badRequest("That product has no terms set up.");
  return fallback;
}

async function checkHolder(tx: Tx, product: Product, customerId: number | null, groupId: number | null) {
  if ((customerId === null) === (groupId === null)) {
    throw HttpError.badRequest("An account belongs to one saver or one group, not both.");
  }
  if (groupId !== null && product.holder === "individual") {
    throw HttpError.badRequest(`${product.name} is for one saver, not a group.`);
  }
  if (customerId !== null && product.holder === "group") {
    throw HttpError.badRequest(`${product.name} is held by a group, not one saver.`);
  }
  if (customerId !== null) {
    const customer: Customer | null = isId(customerId) ? await tx.get(byId(refs.customers, customerId)) : null;
    if (!customer) throw HttpError.notFound("That saver does not exist.");
    if (customer.status !== "active") {
      throw HttpError.badRequest("Verify that saver before opening an account for them.");
    }
  } else {
    const group = isId(groupId) ? await tx.get(byId(refs.groups, groupId)) : null;
    if (!group) throw HttpError.notFound("That group does not exist.");
    if (group.status !== "active") {
      throw HttpError.badRequest("Verify that group before opening an account for it.");
    }
  }
}

export interface OpenAccount {
  product: string | number;
  customerId?: number | null;
  groupId?: number | null;
  termMonths?: number | null;
  targetAmount?: number | null;
  principal?: number | null;
  packageId?: number | null;
  collectorId?: number | null;
  openedOn?: string | null;
  note?: string | null;
}

/** Opens an account inside a larger unit of work. The rate and term are copied onto it here. */
export async function openWithin(tx: Tx, data: OpenAccount, actorId: number): Promise<Account> {
  const product = await findProduct(tx, data.product);
  const customerId = data.customerId ?? null;
  const groupId = data.groupId ?? null;
  await checkHolder(tx, product, customerId, groupId);
  const term = termFor(product, data.termMonths ?? 0);

  let target = whole(data.targetAmount);
  const packageId = data.packageId ?? null;

  // A food basket's target is its price, set in the basket catalogue — never typed here.
  if (product.code === "food_basket") {
    if (packageId === null) throw HttpError.badRequest("Choose which basket the saver is saving towards.");
    const basket = isId(packageId) ? await tx.get(byId(refs.packages, packageId)) : null;
    if (!basket) throw HttpError.notFound("That basket does not exist.");
    if (!basket.active) throw HttpError.badRequest("That basket is not running at the moment.");
    target = basket.dailyAmount * basket.daysTotal;

    const held = await tx.query(
      refs.accounts().where("customerId", "==", customerId).where("packageId", "==", packageId),
    );
    if (held.some((account) => ["active", "matured", "pending"].includes(account.status))) {
      throw HttpError.conflict("That saver is already saving towards this basket.");
    }
  } else {
    if (product.hasTarget && (target === null || target < 1)) {
      throw HttpError.badRequest("Set the amount the saver is aiming for.");
    }
    if (packageId !== null) await mustExist(tx, byId(refs.packages, packageId));
  }
  if (!product.hasTarget) target = null;

  const principal = Math.max(0, Math.trunc(data.principal ?? 0));
  const minimum = await minOpeningAmount();
  if (minimum > 0 && principal > 0 && principal < minimum) {
    throw HttpError.badRequest(`The smallest opening amount is ₦${minimum.toLocaleString("en-US")}.`);
  }

  const openedOn = data.openedOn ?? today();
  if (!isDate(openedOn)) throw HttpError.badRequest("That opening date is not a date.");
  const collectorId = data.collectorId ?? null;
  if (collectorId !== null) await mustExist(tx, byId(refs.staff, collectorId));

  const id = await tx.next("accounts");
  const stamp = now();
  const account: Account = {
    id,
    accountNo: code("A", await tx.next("account_numbers")),
    productId: product.id,
    customerId,
    groupId,
    packageId,
    termMonths: term.termMonths,
    ratePct: term.ratePct,
    targetAmount: target,
    principal,
    balance: 0,
    interestPaid: 0,
    openedOn,
    maturesOn: maturityDate(openedOn, term.termMonths),
    status: "active",
    rolledFromAccountId: null,
    collectorId,
    note: text(data.note),
    createdBy: actorId,
    closedAt: null,
    closedBy: null,
    createdAt: stamp,
    updatedAt: stamp,
    lastPaidAt: null,
  };
  tx.create(byId(refs.accounts, id), account);
  tx.audit(actorId, "account.open", `account:${id}`, {
    account_no: account.accountNo,
    product: product.code,
    term: term.termMonths,
    rate: term.ratePct,
  });
  return account;
}

export async function openAccount(data: OpenAccount, actorId: number) {
  return transaction(async (tx) => {
    const account = await openWithin(tx, data, actorId);
    const product = await tx.get(byId(refs.products, account.productId));
    return { id: account.id, account_no: account.accountNo, product: product!.code };
  });
}

/**
 * Closes an account and raises the payout: balance plus interest, nothing deducted. Breaking
 * an agreed term early returns the principal with no interest, and that is the only consequence.
 */
export async function closeWithin(tx: Tx, accountId: number, actorId: number, allowEarly: boolean) {
  const account = await lockAccount(tx, accountId);
  if (account.status !== "active" && account.status !== "matured") {
    throw HttpError.conflict("That account is already closed.");
  }
  const product = await findProduct(tx, account.productId);
  const early = isEarly(account);
  if (early && !product.withdrawAtWill && !allowEarly) {
    throw HttpError.conflict(
      `That account runs to ${account.maturesOn}. Closing it early pays the balance with no interest — confirm to go ahead.`,
    );
  }

  const interest = earned(account);
  const stamp = now();
  // Payable straight away only when the account really reached its end — the term served, or
  // the target or basket price met. Anything sooner waits out the notice period.
  const reachedEnd = account.maturesOn !== null
    ? !early
    : account.targetAmount !== null && account.balance >= account.targetAmount;
  const payableFrom = reachedEnd ? stamp : addHours(stamp, await withdrawalNoticeHours());
  const kind = product.code === "food_basket" ? "basket_cash_out" : early ? "early" : "maturity";

  // interestPaid is credited when the money actually leaves, not here where it is only promised.
  tx.update(byId(refs.accounts, accountId), { status: "closed", closedAt: stamp, closedBy: actorId, updatedAt: stamp });

  const id = await tx.next("withdrawals");
  const ref = reference("WDR");
  tx.create(byId(refs.withdrawals, id), {
    id,
    reference: ref,
    accountId,
    customerId: account.customerId,
    groupId: account.groupId,
    kind,
    amount: account.balance,
    interestAmount: interest,
    method: "cash",
    bankName: null,
    bankAccountNo: null,
    requestedBy: actorId,
    status: "pending",
    noticeAt: stamp,
    payableFrom,
    decidedBy: null,
    decidedAt: null,
    createdAt: stamp,
  });
  tx.audit(actorId, "account.close", `account:${accountId}`, {
    account_no: account.accountNo,
    balance: account.balance,
    interest,
    early,
    withdrawal: ref,
  });

  return {
    withdrawal_id: id,
    reference: ref,
    amount: account.balance,
    interest,
    payout: account.balance + interest,
    early,
    payable_from: payableFrom,
  };
}

export const closeAccount = (id: number, actorId: number, allowEarly = false) =>
  transaction((tx) => closeWithin(tx, id, actorId, allowEarly));

/**
 * Carries an account into a fresh term instead of paying it out, interest and all, with no
 * fee. The new account takes today's rate for its term, because it is a new agreement.
 */
export async function rollOver(accountId: number, actorId: number, termMonths: number | null) {
  return transaction(async (tx) => {
    const account = await lockAccount(tx, accountId);
    if (account.status !== "active" && account.status !== "matured") {
      throw HttpError.conflict("That account is already closed.");
    }
    const product = await findProduct(tx, account.productId);
    if (!product.allowRollover) throw HttpError.badRequest(`${product.name} cannot be rolled over.`);
    if (isEarly(account)) throw HttpError.conflict(`That account has not reached ${account.maturesOn} yet.`);

    const term = termFor(product, termMonths ?? account.termMonths);
    const interest = earned(account);
    const carried = account.balance + interest;
    const openedOn = today();
    const stamp = now();

    tx.update(byId(refs.accounts, accountId), {
      status: "rolled_over",
      closedAt: stamp,
      closedBy: actorId,
      interestPaid: account.interestPaid + interest,
      updatedAt: stamp,
    });

    const id = await tx.next("accounts");
    const accountNo = code("A", await tx.next("account_numbers"));
    tx.create(byId(refs.accounts, id), {
      ...account,
      id,
      accountNo,
      termMonths: term.termMonths,
      ratePct: term.ratePct,
      principal: account.principal > 0 ? carried : 0,
      balance: carried,
      interestPaid: 0,
      openedOn,
      maturesOn: maturityDate(openedOn, term.termMonths),
      status: "active",
      rolledFromAccountId: accountId,
      note: null,
      createdBy: actorId,
      closedAt: null,
      closedBy: null,
      createdAt: stamp,
      updatedAt: stamp,
      lastPaidAt: null,
    });
    tx.audit(actorId, "account.roll_over", `account:${accountId}`, {
      new_account: accountNo,
      carried,
      interest,
      fee: 0,
    });
    return { account_id: id, account_no: accountNo, carried, interest };
  });
}

/** Removes an account opened by mistake — only while nothing has ever gone into it. */
export async function cancelAccount(accountId: number, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    const account = await lockAccount(tx, accountId);
    if (account.balance > 0) {
      throw HttpError.conflict("There is money in that account — close it instead of removing it.");
    }
    if ((await tx.query(refs.postings().where("accountId", "==", accountId).limit(1))).length > 0) {
      throw HttpError.conflict("That account already has postings against it, so it cannot be removed.");
    }
    if (account.status !== "active" && account.status !== "pending") {
      throw HttpError.conflict("That account is already closed.");
    }
    const stamp = now();
    tx.update(byId(refs.accounts, accountId), {
      status: "cancelled", closedAt: stamp, closedBy: actorId, updatedAt: stamp,
    });
    tx.audit(actorId, "account.cancel", `account:${accountId}`, { account_no: account.accountNo });
  });
}

/** Only the loose details. Product, term and rate are the agreement and cannot be edited. */
export async function updateAccount(
  accountId: number,
  patch: Partial<Pick<Account, "targetAmount" | "collectorId" | "note">>,
  actorId: number,
): Promise<void> {
  const names: Record<string, string> = { targetAmount: "target_amount", collectorId: "collector_id", note: "note" };
  await transaction(async (tx) => {
    await lockAccount(tx, accountId);
    if (Object.keys(patch).length === 0) return;
    if (patch.collectorId) await mustExist(tx, byId(refs.staff, patch.collectorId));
    tx.update(byId(refs.accounts, accountId), { ...patch, updatedAt: now() });
    tx.audit(actorId, "account.update", `account:${accountId}`, Object.keys(patch).map((key) => names[key]));
  });
}

/**
 * The balance changed. A target or basket account matures the moment it reaches what it is
 * aiming for, and drops back if a reversal takes it under again.
 */
export function withBalance(account: Account, balance: number): Partial<Account> {
  const patch: Partial<Account> = { balance, updatedAt: now() };
  if (account.targetAmount !== null && (account.status === "active" || account.status === "matured")) {
    patch.status = balance >= account.targetAmount ? "matured" : "active";
  }
  return patch;
}
