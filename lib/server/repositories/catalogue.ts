import "server-only";
import { sum, type Store } from "../data/store";
import type { Product } from "../data/types";
import { flat, maturityDate } from "../interest";
import { today } from "../time";
import { isId } from "../validate";
import { findAccount, isOpen, listAccounts, type AccountRow } from "./accounts";

// The two catalogues: the eight products with their rates, and the food baskets.

const shapeProduct = (p: Product) => ({
  id: p.id,
  code: p.code,
  name: p.name,
  family: p.family,
  holder: p.holder,
  requires_term: p.requiresTerm,
  has_target: p.hasTarget,
  withdraw_at_will: p.withdrawAtWill,
  allow_rollover: p.allowRollover,
  blurb: p.blurb,
  active: p.active,
  terms: [...p.terms]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((t) => ({ term_months: t.termMonths, rate_pct: t.ratePct, label: t.label })),
});

export async function listProducts(store: Store, onlyActive = false) {
  return (await store.products()).filter((p) => !onlyActive || p.active).map(shapeProduct);
}

export async function findProductRow(store: Store, id: number) {
  return (await listProducts(store)).find((p) => p.id === id) ?? null;
}

/** What the public site shows: no internal flags, and nothing switched off. */
export async function publicProducts(store: Store) {
  return (await listProducts(store, true)).map(({ code, name, blurb, terms }) => ({ code, name, blurb, terms }));
}

/** "If I put in X on this product for this term, what do I collect?" */
export async function quote(store: Store, code: string, termMonths: number, amount: number) {
  const product = (await listProducts(store, true)).find((p) => p.code === code);
  const term = product?.terms.find((t) => t.term_months === termMonths) ?? product?.terms[0];
  if (!product || !term) return null;
  const interest = flat(amount, term.rate_pct);
  return {
    product: product.code,
    name: product.name,
    term_months: term.term_months,
    term_label: term.label,
    rate_pct: term.rate_pct,
    amount,
    interest,
    payout: amount + interest,
    fee: 0,
    matures_on: maturityDate(today(), term.term_months),
  };
}

// ---------- food baskets ----------

export async function listPackages(store: Store, onlyActive = false) {
  return (await store.packages())
    .filter((p) => !onlyActive || p.active)
    .sort((a, b) => a.dailyAmount - b.dailyAmount || a.id - b.id)
    .map((p) => ({
      id: p.id,
      name: p.name,
      daily: p.dailyAmount,
      days: p.daysTotal,
      target: p.dailyAmount * p.daysTotal,
      active: p.active,
      items: p.items.map(({ id, item, quantity }) => ({ id, item, quantity })),
    }));
}

/** A basket account as the baskets screen reads it: progress is money against the price. */
function shapeSubscription(a: AccountRow) {
  const target = a.target ?? 0;
  return {
    id: a.id,
    account_no: a.account_no,
    customer: a.holder,
    customer_id: a.customer_id,
    customer_code: a.holder_code,
    market: a.market,
    package: a.package,
    balance: a.balance,
    target,
    remaining: Math.max(0, target - a.balance),
    progress: a.progress ?? 0,
    started_on: a.opened_on,
    last_paid: a.last_paid,
    // 'saving' until the price is reached, then 'ready' to collect.
    status: a.status === "matured" ? "ready" : a.status === "active" ? "saving" : a.status,
    cash_out_fee: 0,
    cash_out_payout: a.balance,
  };
}

export async function subscriptions(store: Store, filters: { status?: string | null; customerId?: number | null } = {}) {
  const rows = await listAccounts(store, { product: "food_basket", ...filters });
  return rows.map(shapeSubscription);
}

export async function findSubscription(store: Store, accountId: number) {
  const account = isId(accountId) ? await findAccount(store, accountId) : null;
  return account && account.product === "food_basket" ? shapeSubscription(account) : null;
}

async function basketAccounts(store: Store) {
  const basket = (await store.products()).find((p) => p.code === "food_basket");
  return (await store.accounts()).filter((a) => a.productId === basket?.id && isOpen(a));
}

export const heldForPackages = async (store: Store) => sum(await basketAccounts(store), (a) => a.balance);

/** Baskets paid in full and waiting to be collected. */
export const readyCount = async (store: Store) =>
  (await basketAccounts(store)).filter((a) => a.status === "matured").length;
