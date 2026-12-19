// Interest, the co-op's way.
//
// Savings earn none: a saver's return is getting 30 days of every 31 back, and that sum lives
// in cards.ts. This is only the loan side. A loan rate is FLAT for the whole term, never per
// annum: micro credit at 4% costs 4% of the sum, once. The rate in force is copied onto the
// loan when it is created, so changing the setting never re-prices a running loan.
//
// Nothing accrues. Pure arithmetic, no database.

/** The flat rate applied to a base amount, rounded half-up to whole naira. */
export function flat(base: number, ratePct: number): number {
  if (base <= 0 || ratePct <= 0) return 0;
  // Worked in thousandths of a percent, so 0.5 never drifts to 0.4999999.
  return Math.round((base * Math.round(ratePct * 1000)) / 100_000);
}
