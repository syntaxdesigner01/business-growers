import "server-only";
import { HttpError } from "../api/errors";
import type { Actor } from "../auth/types";
import { normalisePhone } from "../config";
import * as refs from "../data/refs";
import type { Customer, KycRecord } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { code } from "../ids";
import { queueEmail } from "../mail/queue";
import { customerApproved } from "../mail/templates";
import { now } from "../time";
import { isId, mustExist, requiredText, text, whole } from "../validate";
import { openWithin, type OpenAccount } from "./accounts";

// Onboarding savers. A collector can only *request* a saver — the request sits as `pending`
// until the office verifies it.

const { byId } = refs;

async function lock(tx: Tx, id: number): Promise<Customer> {
  const customer = isId(id) ? await tx.get(byId(refs.customers, id)) : null;
  if (!customer) throw HttpError.notFound("That saver does not exist.");
  return customer;
}

/**
 * The welcome note, at the one moment a saver becomes active. Most savers have no email, so
 * it usually stays queued.
 */
async function welcome(tx: Tx, customer: Customer, opened: { productId: number; termMonths: number }[], actorId: number) {
  const named = await Promise.all(
    opened.map(async (account) => {
      const product = (await tx.get(byId(refs.products, account.productId)))!;
      const term = product.terms.find((t) => t.termMonths === account.termMonths);
      return { order: product.sortOrder, name: term ? `${product.name} · ${term.label}` : product.name };
    }),
  );
  named.sort((a, b) => a.order - b.order);
  queueEmail(tx, { audience: `customer:${customer.id}`, to: customer.email, actorId }, () =>
    customerApproved(customer.fullName, named.map((n) => n.name)),
  );
}

export interface NewCustomer {
  fullName: string;
  phone: string;
  email: string | null;
  marketId: number | null;
  stall: string | null;
  trade: string | null;
  collectorId: number | null;
  account: OpenAccount | null;
}

/** An account is optional: the office may open one in the same breath, or later. */
export async function createCustomer(data: NewCustomer, actor: Actor) {
  const byCollector = actor.role === "collector";
  const phone = normalisePhone(data.phone);
  if (phone.length < 10) throw HttpError.badRequest("Enter a full phone number.");

  return transaction(async (tx) => {
    const self = (await tx.get(byId(refs.staff, actor.id)))!;
    // A collector always requests for their own market and own round.
    const collectorId = byCollector ? actor.id : data.collectorId;
    const marketId = byCollector && self.marketId !== null ? self.marketId : (data.marketId ?? self.marketId);
    await mustExist(tx, byId(refs.markets, marketId ?? 0));
    if (collectorId !== null) await mustExist(tx, byId(refs.staff, collectorId));

    const id = await tx.next("customers");
    const stamp = now();
    const customer: Customer = {
      id,
      code: code("C", await tx.next("customer_codes")),
      fullName: requiredText(data.fullName),
      phone: requiredText(phone, 20),
      email: text(data.email, 160)?.toLowerCase() ?? null,
      marketId: marketId!,
      stall: text(data.stall, 40),
      trade: text(data.trade, 80),
      collectorId,
      // Only the office can activate a saver.
      status: byCollector ? "pending" : "active",
      requestedBy: byCollector ? actor.id : null,
      approvedBy: byCollector ? null : actor.id,
      approvedAt: byCollector ? null : stamp,
      createdAt: stamp,
      updatedAt: stamp,
      lastPostedAt: null,
    };
    tx.create(byId(refs.customers, id), customer);

    const opened = !byCollector && data.account
      ? [await openWithin(tx, { ...data.account, customerId: id, collectorId }, actor.id)]
      : [];

    tx.audit(actor.id, byCollector ? "customer.request" : "customer.create", `customer:${id}`, {
      code: customer.code,
      name: customer.fullName,
    });
    // A collector's request is welcomed when the office verifies it, not now.
    if (!byCollector) await welcome(tx, customer, opened, actor.id);

    return { id, code: customer.code, status: customer.status };
  });
}

export async function verifyCustomer(id: number, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    const customer = await lock(tx, id);
    if (customer.status !== "pending") throw HttpError.conflict("That saver has already been verified.");
    const open = (await tx.query(refs.accounts().where("customerId", "==", id)))
      .filter((account) => account.status === "active" || account.status === "matured");
    const stamp = now();
    tx.update(byId(refs.customers, id), { status: "active", approvedBy: actorId, approvedAt: stamp, updatedAt: stamp });
    tx.audit(actorId, "customer.verify", `customer:${id}`, { code: customer.code });
    await welcome(tx, customer, open, actorId);
  });
}

/** The request stays on record, marked declined. */
export async function declineCustomer(id: number, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    const customer = await lock(tx, id);
    if (customer.status !== "pending") throw HttpError.conflict("That saver has already been verified.");
    const stamp = now();
    tx.update(byId(refs.customers, id), { status: "declined", approvedBy: actorId, approvedAt: stamp, updatedAt: stamp });
    tx.audit(actorId, "customer.decline", `customer:${id}`, { code: customer.code });
  });
}

const KYC_FIELDS = [
  "bvn", "nin", "state_of_origin", "lga_of_origin", "state_of_residence", "home_address", "photo_path",
] as const;

/** Full KYC, filled in by the office. A field left out keeps what was saved before. */
export async function saveCustomerKyc(
  id: number,
  fields: Partial<Record<(typeof KYC_FIELDS)[number], string | null>>,
  actorId: number,
): Promise<void> {
  const given: KycRecord = {};
  for (const key of KYC_FIELDS) {
    const value = text(fields[key], key === "bvn" || key === "nin" ? 11 : 255);
    if (value !== null) given[key] = value;
  }
  if (Object.keys(given).length === 0) throw HttpError.badRequest("Nothing to save.");

  await transaction(async (tx) => {
    await lock(tx, id);
    const ref = byId(refs.customerKyc, id);
    const blank = Object.fromEntries(KYC_FIELDS.map((key) => [key, null]));
    tx.set(ref, { customer_id: id, ...blank, ...(await tx.get(ref)), ...given });
    tx.audit(actorId, "customer.kyc", `customer:${id}`, Object.keys(given));
  });
}

export async function updateCustomer(id: number, input: Readonly<Record<string, unknown>>, actorId: number): Promise<void> {
  const patch: Partial<Customer> = {};
  const changed: string[] = [];
  const given = (key: string) => Object.hasOwn(input, key) && input[key] !== undefined && changed.push(key) > 0;

  if (given("full_name")) patch.fullName = requiredText(input.full_name);
  if (given("phone")) patch.phone = requiredText(normalisePhone(String(input.phone ?? "")), 20);
  if (given("email")) patch.email = text(input.email, 160);
  if (given("stall")) patch.stall = text(input.stall, 40);
  if (given("trade")) patch.trade = text(input.trade, 80);
  if (given("market_id")) patch.marketId = whole(input.market_id) ?? 0;
  if (given("collector_id")) patch.collectorId = whole(input.collector_id);
  if (changed.length === 0) throw HttpError.badRequest("Nothing to change.");

  await transaction(async (tx) => {
    await lock(tx, id);
    if (patch.marketId !== undefined) await mustExist(tx, byId(refs.markets, patch.marketId));
    if (patch.collectorId) await mustExist(tx, byId(refs.staff, patch.collectorId));
    tx.update(byId(refs.customers, id), { ...patch, updatedAt: now() });
    tx.audit(actorId, "customer.update", `customer:${id}`, changed);
  });
}

/** Savers are never deleted: a closed saver keeps their history. */
export async function setCustomerStatus(id: number, status: Customer["status"] | null, actorId: number): Promise<void> {
  if (status !== "active" && status !== "paused" && status !== "closed") {
    throw HttpError.badRequest("Unknown status.");
  }
  await transaction(async (tx) => {
    await lock(tx, id);
    tx.update(byId(refs.customers, id), { status, updatedAt: now() });
    tx.audit(actorId, "customer.status", `customer:${id}`, { status });
  });
}
