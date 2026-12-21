import "server-only";
import { HttpError } from "../api/errors";
import * as refs from "../data/refs";
import { transaction, type Tx } from "../data/tx";
import { now, today } from "../time";
import { isId, text } from "../validate";
import { recordWithin } from "./expenses";

// Paying someone is not its own kind of money event — it writes an ordinary expense in the
// "salaries" category, with that person as its staffId, which is why a collector's pay already
// counts against their market's profit with no special case needed for it.
//
// salary_payments/{staffId}_{month} is the guard: the document id itself is the "has this person
// already been paid this month" check, so two requests racing each other cannot both succeed.

const { byId } = refs;

/**
 * Pays one person for one month, inside a larger unit of work so paying several people can
 * share one transaction. `override` is null for the ordinary case — the figure on the staff
 * record — and a different number only when the office is paying something else: a part month,
 * a bonus, a deduction. A note is required whenever the two differ, so the difference is
 * explained on the record rather than quietly absorbed into "what was paid".
 */
async function payWithin(
  tx: Tx,
  staffId: number,
  month: string,
  override: number | null,
  note: string | null,
  actorId: number,
) {
  if (!isId(staffId)) throw HttpError.notFound("That staff member does not exist.");
  const staff = await tx.get(byId(refs.staff, staffId));
  if (!staff || staff.deletedAt) throw HttpError.notFound("That staff member does not exist.");
  if (staff.monthlySalary === null) {
    throw HttpError.badRequest(`${staff.fullName} is not on the payroll.`);
  }

  const slot = refs.salaryPayments().doc(refs.salaryKey(staffId, month));
  if (await tx.get(slot)) {
    throw HttpError.conflict(`${staff.fullName} has already been paid for ${month}.`);
  }

  const expected = staff.monthlySalary;
  const amount = override === null ? expected : override;
  if (!Number.isSafeInteger(amount) || amount < 1) throw HttpError.badRequest("Enter how much to pay.");
  const reason = text(note, 300);
  if (amount !== expected && !reason) {
    throw HttpError.badRequest("Say why this is different from the usual salary, so it is not a mystery later.");
  }

  const expense = await recordWithin(tx, {
    category: "salaries",
    amount,
    spentAt: today(),
    method: "transfer",
    payee: staff.fullName,
    note: amount === expected ? null : reason,
    marketId: staff.marketId,
    staffId: staff.id,
  }, actorId);

  tx.create(slot, {
    staffId: staff.id,
    month,
    expected,
    amount,
    note: amount === expected ? null : reason,
    expenseId: expense.id,
    paidAt: now(),
    paidBy: actorId,
  });

  tx.audit(actorId, "salary.pay", `staff:${staff.id}`, { month, amount, expected, reference: expense.reference });

  return { staffId: staff.id, name: staff.fullName, amount, expected, reference: expense.reference };
}

export async function paySalary(staffId: number, month: string, amount: number | null, note: string | null, actorId: number) {
  return transaction((tx) => payWithin(tx, staffId, month, amount, note, actorId));
}

/**
 * Pays everyone on the payroll who has not already been paid for the month, each at their own
 * monthly figure — no overrides here, since nobody is choosing a figure for a dozen people at
 * once. One transaction: `Tx` defers every write until every read in the loop has happened, so
 * reading person two does not have to wait for person one's writes to land.
 */
export async function payAllDue(month: string, actorId: number) {
  return transaction(async (tx) => {
    const staff = (await tx.query(refs.staff())).filter((person) => !person.deletedAt && person.monthlySalary !== null);
    const already = new Set((await tx.query(refs.salaryPayments().where("month", "==", month))).map((p) => p.staffId));
    const due = staff.filter((person) => !already.has(person.id));
    const paid = [];
    for (const person of due) paid.push(await payWithin(tx, person.id, month, null, null, actorId));
    return { paid };
  });
}
