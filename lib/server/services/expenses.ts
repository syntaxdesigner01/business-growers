import "server-only";
import { HttpError } from "../api/errors";
import * as refs from "../data/refs";
import type { ExpenseCategory, Method } from "../data/types";
import { transaction, type Tx } from "../data/tx";
import { reference } from "../ids";
import { isDate, now, today } from "../time";
import { isId, text, whole } from "../validate";

// What the co-op spends. Until these existed the overview carried the line "No profit figure:
// nothing here records an expense" — income with nothing taken off it is income renamed.
//
// Like every other financial record here, an expense is never hard-deleted. A mistake is voided,
// which leaves the row and its reference on the books and takes its amount out of every total.

const { byId } = refs;

export const CATEGORIES: ExpenseCategory[] = [
  "salaries", "transport", "rent", "sms", "stationery",
  "equipment", "bank_charges", "written_off", "other",
];

export interface NewExpense {
  category: string | null;
  amount: number;
  spentAt: string | null;
  method: Method;
  payee: string | null;
  note: string | null;
  /** Both optional, and both are what make a market's or a collector's own cost visible. */
  marketId: number | null;
  staffId: number | null;
}

/**
 * Writes one expense inside a larger unit of work. Paying a payroll uses this directly, once per
 * person, so each lands on the right market rather than becoming one lump nobody can attribute.
 */
export async function recordWithin(tx: Tx, data: NewExpense, actorId: number) {
  const category = (data.category ?? "other") as ExpenseCategory;
  if (!CATEGORIES.includes(category)) throw HttpError.badRequest("Pick a category for the expense.");

  const amount = whole(data.amount);
  if (amount === null || amount < 1) throw HttpError.badRequest("Enter how much was spent.");

  const spentAt = data.spentAt ?? today();
  if (!isDate(spentAt)) throw HttpError.badRequest("That date is not a date.");
  if (spentAt > today()) throw HttpError.badRequest("An expense cannot be dated in the future.");

  if (data.marketId !== null) await mustExist(tx, byId(refs.markets, data.marketId), "market");
  if (data.staffId !== null) await mustExist(tx, byId(refs.staff, data.staffId), "staff member");

  const id = await tx.next("expenses");
  const ref = reference("EXP", spentAt);
  tx.create(byId(refs.expenses, id), {
    id,
    reference: ref,
    category,
    amount,
    spentAt,
    method: data.method,
    payee: text(data.payee, 120),
    note: text(data.note, 300),
    marketId: data.marketId,
    staffId: data.staffId,
    status: "recorded",
    voidedAt: null,
    voidedBy: null,
    createdBy: actorId,
    createdAt: now(),
  });
  return { id, reference: ref, amount, category };
}

async function mustExist(tx: Tx, ref: ReturnType<typeof byId>, what: string) {
  if (!(await tx.get(ref))) throw HttpError.badRequest(`That ${what} does not exist.`);
}

export async function recordExpense(data: NewExpense, actorId: number) {
  return transaction(async (tx) => {
    const made = await recordWithin(tx, data, actorId);
    tx.audit(actorId, "expense.record", `expense:${made.id}`, {
      reference: made.reference, amount: made.amount, category: made.category,
    });
    return made;
  });
}

/**
 * Takes an expense out of the books without removing it. The row keeps its reference and its
 * place in the stream, marked voided, and stops counting towards anything.
 */
export async function voidExpense(id: number, actorId: number, reason: string | null) {
  const why = text(reason, 300);
  await transaction(async (tx) => {
    if (!isId(id)) throw HttpError.notFound("That expense does not exist.");
    const found = await tx.get(byId(refs.expenses, id));
    if (!found) throw HttpError.notFound("That expense does not exist.");
    if (found.status === "voided") return;

    tx.update(byId(refs.expenses, id), {
      status: "voided",
      voidedAt: now(),
      voidedBy: actorId,
      note: why ?? found.note,
    });
    tx.audit(actorId, "expense.void", `expense:${id}`, {
      reference: found.reference, amount: found.amount, reason: why,
    });
  });
}
