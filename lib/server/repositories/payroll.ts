import "server-only";
import { compareText, type Store } from "../data/store";

// Who is paid what, and who has been paid for a given month. Reads only — the write side is
// services/salaries.ts.

const ROLE_ORDER = ["super_admin", "admin", "collector"];

/**
 * Everyone with a monthly figure set, with this month's payment if there is one. Unlike
 * repositories/staff.ts's listStaff(), the owner is included here — a payroll with no owner on
 * it would be an odd one, and nothing about pay is staff-management-only.
 */
export async function payrollFor(store: Store, month: string) {
  const [staff, payments, expenses, markets] = await Promise.all([
    store.staff(), store.salaryPayments(), store.expenses(), store.marketsById(),
  ]);
  const paidByStaff = new Map(payments.filter((p) => p.month === month).map((p) => [p.staffId, p]));
  const expenseById = new Map(expenses.map((e) => [e.id, e]));

  const rows = staff
    .filter((person) => person.monthlySalary !== null)
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || compareText(a.fullName, b.fullName))
    .map((person) => {
      const pay = paidByStaff.get(person.id);
      const expense = pay ? expenseById.get(pay.expenseId) : undefined;
      return {
        id: person.id,
        name: person.fullName,
        role: person.role,
        market: person.marketId === null ? null : (markets.get(person.marketId)?.name ?? null),
        monthly_salary: person.monthlySalary as number,
        paid: !!pay,
        paid_at: pay?.paidAt ?? null,
        amount_paid: pay?.amount ?? null,
        expected: pay?.expected ?? null,
        note: pay?.note ?? null,
        reference: expense?.reference ?? null,
      };
    });

  return {
    month,
    rows,
    // Anyone with staff.monthlySalary still null — the "put someone on the payroll" list.
    offPayroll: staff
      .filter((person) => person.monthlySalary === null)
      .sort((a, b) => compareText(a.fullName, b.fullName))
      .map((person) => ({ id: person.id, name: person.fullName, role: person.role })),
  };
}
