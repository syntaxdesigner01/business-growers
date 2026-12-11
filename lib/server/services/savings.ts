import "server-only";
import { HttpError } from "../api/errors";
import * as refs from "../data/refs";
import type { Account, Channel, Method, Posting } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { bigId, reference as newReference } from "../ids";
import { queueEmail } from "../mail/queue";
import { savingPosted } from "../mail/templates";
import { now } from "../time";
import { isId, mustExist, text } from "../validate";
import { lockAccount, withBalance } from "./accounts";

// Postings: recording money coming in, and approving or reversing it. A posting always names
// its account, arrives pending, and moves the balance only once approved. Nothing is ever
// deleted. There is no "days covered" and nobody is ever behind.

const { byId } = refs;
const REFERENCE = /^[A-Za-z0-9-]{1,24}$/;

export interface NewPosting {
  accountId: number;
  collectorId: number;
  amount: number;
  method: Method;
  channel: Channel;
  /** Lagos time. The caller decides what an unreadable or future time means. */
  postedAt: string;
  note: string | null;
  /** Made on the collector's device while offline; the same one twice is the same posting. */
  reference: string | null;
  /** Only meaningful on a group's account: which member handed the money in. */
  customerId: number | null;
}

/**
 * Who handed the money in. On an individual account it is the holder. On a group's account a
 * member may be named, but only one on the roster now.
 */
async function payer(tx: Tx, account: Account, named: number | null): Promise<number | null> {
  if (account.customerId !== null) return account.customerId;
  if (named === null || named < 1) return null;
  const member = (await tx.get(byId(refs.groups, account.groupId!)))?.members[String(named)];
  if (!member || member.leftOn !== null) throw HttpError.badRequest("That person is not on this group's roster.");
  return named;
}

export async function post(data: NewPosting, actorId: number) {
  if (data.reference !== null && !REFERENCE.test(data.reference)) {
    throw HttpError.badRequest("That reference is not valid.");
  }
  return transaction(async (tx) => {
    if (!isId(data.accountId)) throw HttpError.badRequest("Choose which account the money is going into.");
    const account = await lockAccount(tx, data.accountId);
    if (account.status !== "active" && account.status !== "matured") {
      throw HttpError.badRequest("That account is closed, so nothing can be paid into it.");
    }
    if (!Number.isSafeInteger(data.amount) || data.amount < 1) {
      throw HttpError.badRequest("Enter the amount collected.");
    }

    if (data.reference !== null) {
      const existing = await tx.get(refs.postings().doc(data.reference));
      if (existing) return { id: existing.id, reference: existing.reference, duplicate: true };
    }
    const reference = data.reference ?? newReference("SAV", data.postedAt);

    const customerId = await payer(tx, account, data.customerId);
    await mustExist(tx, byId(refs.staff, data.collectorId));
    const customer = customerId === null ? null : await tx.get(byId(refs.customers, customerId));
    const holder = account.customerId !== null
      ? customer?.fullName
      : (await tx.get(byId(refs.groups, account.groupId!)))?.name;

    const id = bigId();
    tx.create(refs.postings().doc(reference), {
      id,
      reference,
      accountId: account.id,
      productId: account.productId,
      customerId,
      groupId: account.groupId,
      collectorId: data.collectorId,
      amount: data.amount,
      method: data.method,
      channel: data.channel,
      postedAt: data.postedAt,
      postedDay: data.postedAt.slice(0, 10),
      syncedAt: now(),
      status: "pending",
      approvedBy: null,
      note: text(data.note),
    });

    if (!account.lastPaidAt || data.postedAt > account.lastPaidAt) {
      tx.update(byId(refs.accounts, account.id), { lastPaidAt: data.postedAt });
    }
    if (customer && (!customer.lastPostedAt || data.postedAt > customer.lastPostedAt)) {
      tx.update(byId(refs.customers, customer.id), { lastPostedAt: data.postedAt });
    }
    tx.audit(actorId, "posting.create", `posting:${id}`, {
      reference,
      amount: data.amount,
      account: account.accountNo,
      holder: holder ?? "",
    });
    return { id, reference, duplicate: false };
  });
}

async function lockPosting(tx: Tx, id: number): Promise<Posting> {
  const [found] = isId(id) ? await tx.query(refs.postings().where("id", "==", id).limit(1)) : [];
  if (!found) throw HttpError.notFound("That posting does not exist.");
  return found;
}

export async function approve(postingId: number, actorId: number): Promise<void> {
  await transaction(async (tx) => {
    const posting = await lockPosting(tx, postingId);
    if (posting.status === "approved") return;
    if (posting.status === "reversed") {
      throw HttpError.conflict("That posting was reversed. Post a new collection instead.");
    }
    const account = await lockAccount(tx, posting.accountId);
    const balance = account.balance + posting.amount;

    tx.update(refs.postings().doc(posting.reference), { status: "approved", approvedBy: actorId });
    tx.update(byId(refs.accounts, account.id), withBalance(account, balance));
    tx.audit(actorId, "posting.approve", `posting:${postingId}`, { reference: posting.reference });

    // A "we got your savings" note to the payer named on the posting, if anyone was.
    if (posting.customerId === null) return;
    const customer = await tx.get(byId(refs.customers, posting.customerId));
    if (!customer) return;
    const product = (await tx.get(byId(refs.products, account.productId)))!;
    queueEmail(tx, { audience: `customer:${customer.id}`, to: customer.email, actorId }, () =>
      savingPosted(customer.fullName, posting.amount, product.name, balance),
    );
  });
}

/** The newest posting still standing, ignoring the one being taken away. */
async function latestWithout(tx: Tx, field: "accountId" | "customerId", value: number, reference: string) {
  const rows = await tx.query(
    refs.postings()
      .where(field, "==", value)
      .where("status", "in", ["pending", "approved"])
      .orderBy("postedAt", "desc")
      .limit(2),
  );
  return rows.find((row) => row.reference !== reference)?.postedAt ?? null;
}

/** Marks a posting reversed, taking the money back off if it had been added. */
async function takeBack(tx: Tx, posting: Posting, actorId: number, note: string | null): Promise<void> {
  const account = await lockAccount(tx, posting.accountId);
  const lastPaidAt = await latestWithout(tx, "accountId", account.id, posting.reference);
  const customer = posting.customerId === null ? null : await tx.get(byId(refs.customers, posting.customerId));
  const lastPostedAt = customer
    ? await latestWithout(tx, "customerId", customer.id, posting.reference)
    : null;

  tx.update(refs.postings().doc(posting.reference), {
    status: "reversed",
    approvedBy: actorId,
    note: note ?? posting.note,
  });
  tx.update(byId(refs.accounts, account.id), {
    lastPaidAt,
    ...(posting.status === "approved" ? withBalance(account, Math.max(0, account.balance - posting.amount)) : {}),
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
    await takeBack(tx, posting, actorId, kept);
    tx.audit(actorId, "posting.decline", `posting:${postingId}`, { reference: posting.reference, note: kept });
  });
}

/** Takes an approved posting back off the account. The record stays, marked reversed. */
export async function reverse(postingId: number, actorId: number, note: string | null): Promise<void> {
  const kept = text(note);
  await transaction(async (tx) => {
    const posting = await lockPosting(tx, postingId);
    if (posting.status === "reversed") return;
    await takeBack(tx, posting, actorId, kept);
    tx.audit(actorId, "posting.reverse", `posting:${postingId}`, { reference: posting.reference, note: kept });
  });
}
