import "server-only";
import { HttpError } from "../api/errors";
import * as refs from "../data/refs";
import type { Account, Package } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { now } from "../time";
import { isId, requiredText, text, whole } from "../validate";
import { cancelAccount, closeWithin, openAccount } from "./accounts";

// Food baskets. The basket is a catalogue entry — a name, a price, a list of items. What a
// saver holds is an ordinary account whose target is the price, so money moves the same way as
// every other product. There is no finish date to miss and cashing out is free.

const { byId } = refs;

/** Put a saver on a basket, at onboarding or any time after. */
export const subscribe = (customerId: number, packageId: number, actorId: number, startedOn: string | null) =>
  openAccount({ product: "food_basket", customerId, packageId, openedOn: startedOn }, actorId);

async function lockBasket(tx: Tx, accountId: number): Promise<{ account: Account; basket: Package | null }> {
  const account = isId(accountId) ? await tx.get(byId(refs.accounts, accountId)) : null;
  if (!account) throw HttpError.notFound("That basket does not exist.");
  const product = await tx.get(byId(refs.products, account.productId));
  if (product?.code !== "food_basket") throw HttpError.badRequest("That account is not a food basket.");
  const basket = account.packageId === null ? null : await tx.get(byId(refs.packages, account.packageId));
  return { account, basket };
}

/** The saver has paid the full price and collected the items. */
export async function deliver(accountId: number, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    const { account, basket } = await lockBasket(tx, accountId);
    if (account.status === "closed") {
      throw HttpError.conflict("That basket has already been collected or cashed out.");
    }
    if (account.balance < (account.targetAmount ?? 0)) throw HttpError.conflict("That basket is not fully paid yet.");
    const stamp = now();
    tx.update(byId(refs.accounts, accountId), {
      status: "closed", closedAt: stamp, closedBy: actorId, note: "Items collected", updatedAt: stamp,
    });
    tx.audit(actorId, "basket.deliver", `account:${accountId}`, {
      account_no: account.accountNo,
      basket: basket?.name ?? null,
    });
  });
}

/** The saver takes the money instead of the items: the full balance, with nothing taken off. */
export async function cashOut(accountId: number, actorId: number) {
  return transaction(async (tx) => {
    const { account } = await lockBasket(tx, accountId);
    if (account.status !== "active" && account.status !== "matured") {
      throw HttpError.conflict("That basket has already been collected or cashed out.");
    }
    const result = await closeWithin(tx, accountId, actorId, false);
    tx.audit(actorId, "basket.cash_out", `account:${accountId}`, { payout: result.payout, fee: 0 });
    return result;
  });
}

/** Removes a basket a saver was put on by mistake — only while nothing has gone in. */
export const cancel = (accountId: number, actorId: number) => cancelAccount(accountId, actorId);

/** Items arrive as plain strings or as {item, quantity}. Blank ones are dropped. */
async function readItems(tx: Tx, items: unknown[]): Promise<Package["items"]> {
  const result: Package["items"] = [];
  for (const entry of items) {
    const object = entry !== null && typeof entry === "object" ? (entry as Record<string, unknown>) : null;
    const item = text(object ? object.item : entry, 120);
    if (item === null) continue;
    result.push({ id: 0, item, quantity: text(object?.quantity, 40) ?? "1" });
  }
  if (result.length === 0) return result;
  let next = await tx.next("package_items");
  for (const entry of result) entry.id = next++;
  // `next` is one past the last id used.
  tx.set(refs.sequence("package_items"), { last: next - 1 });
  return result;
}

function positive(value: unknown, name: string): number {
  const number = whole(value);
  if (number === null || number < 1) throw HttpError.badRequest(`\`${name}\` must be at least 1.`);
  return number;
}

export async function createPackage(input: Readonly<Record<string, unknown>>, actorId: number) {
  const { items } = input;
  if (!Array.isArray(items) || items.length === 0) throw HttpError.badRequest("List the items in the package.");
  const name = requiredText(input.name);
  const dailyAmount = positive(input.daily_amount, "daily_amount");
  const daysTotal = positive(input.days_total, "days_total");

  return transaction(async (tx) => {
    const id = await tx.next("packages");
    tx.create(byId(refs.packages, id), {
      id, name, dailyAmount, daysTotal, active: true, items: await readItems(tx, items),
    });
    tx.audit(actorId, "package.create", `package:${id}`);
    return { id };
  });
}

export async function updatePackage(id: number, input: Readonly<Record<string, unknown>>, actorId: number) {
  const patch: Partial<Package> = {};
  const given = (key: string) => input[key] !== undefined && input[key] !== null;
  if (given("name")) patch.name = requiredText(input.name);
  if (given("daily_amount")) patch.dailyAmount = positive(input.daily_amount, "daily_amount");
  if (given("days_total")) patch.daysTotal = positive(input.days_total, "days_total");
  if (given("active")) patch.active = Boolean(input.active) && input.active !== "0";

  await transaction(async (tx) => {
    if (!isId(id) || !(await tx.get(byId(refs.packages, id)))) {
      throw HttpError.notFound("That basket does not exist.");
    }
    if (Array.isArray(input.items) && input.items.length > 0) patch.items = await readItems(tx, input.items);
    if (Object.keys(patch).length > 0) tx.update(byId(refs.packages, id), patch);
    tx.audit(actorId, "package.update", `package:${id}`);
  });
}
