import "server-only";
import { sum, type Store } from "../data/store";
import type { Expense } from "../data/types";
import type { Range } from "../finance/range";

// Reading what the co-op spent. The writes are in services/expenses.ts.

const LABELS: Record<string, string> = {
  salaries: "Salaries",
  transport: "Transport",
  rent: "Rent",
  sms: "SMS",
  stationery: "Stationery",
  equipment: "Equipment",
  bank_charges: "Bank charges",
  written_off: "Written off",
  other: "Other",
};

async function shape(store: Store, e: Expense) {
  const staff = await store.staffById();
  return {
    id: e.id,
    reference: e.reference,
    category: e.category,
    category_name: LABELS[e.category] ?? e.category,
    amount: e.amount,
    spent_at: e.spentAt,
    method: e.method,
    payee: e.payee,
    note: e.note,
    market: e.marketId === null ? null : ((await store.marketsById()).get(e.marketId)?.name ?? null),
    market_id: e.marketId,
    /** Who it was for — a collector's transport, someone's salary. Not who recorded it. */
    staff: e.staffId === null ? null : (staff.get(e.staffId)?.fullName ?? null),
    staff_id: e.staffId,
    status: e.status,
    voided: e.status === "voided",
    recorded_by: staff.get(e.createdBy)?.fullName ?? null,
    created_at: e.createdAt,
  };
}

export async function listExpenses(store: Store, range: Range, category: string | null = null) {
  const found = (await store.expenses()).filter((e) =>
    e.spentAt >= range.from && e.spentAt <= range.to
    && (category === null || e.category === category));
  const ordered = [...found].sort((a, b) => b.spentAt.localeCompare(a.spentAt) || b.id - a.id);
  const rows = await Promise.all(ordered.map((e) => shape(store, e)));

  // A voided expense keeps its place in the list and counts towards nothing.
  const standing = found.filter((e) => e.status === "recorded");
  const byCategory: Record<string, number> = {};
  for (const e of standing) byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;

  return {
    expenses: rows,
    total: sum(standing, (e) => e.amount),
    count: standing.length,
    by_category: Object.entries(byCategory)
      .map(([key, amount]) => ({ key, label: LABELS[key] ?? key, amount }))
      .sort((a, b) => b.amount - a.amount),
  };
}
