// Interest, the co-op's way.
//
// Every rate in the catalogue is FLAT for the whole term, never per annum: a one-year fixed
// deposit at 15% pays 15% of the sum. The rate is copied onto the account when it opens, so a
// later change to the catalogue never re-prices a running agreement.
//
// Nothing accrues. Interest is worked out once, at payout, and what was actually credited is
// recorded on the withdrawal. Pure arithmetic, no database.
import { addMonths, today } from "./time";

export interface EarningAccount {
  ratePct: number;
  principal: number;
  balance: number;
  maturesOn: string | null;
}

/** The flat rate applied to a base amount, rounded half-up to whole naira. */
export function flat(base: number, ratePct: number): number {
  if (base <= 0 || ratePct <= 0) return 0;
  // Worked in thousandths of a percent, so 0.5 never drifts to 0.4999999.
  return Math.round((base * Math.round(ratePct * 1000)) / 100_000);
}

/** A term account that has not yet run its course. */
export function isEarly(account: Pick<EarningAccount, "maturesOn">, asOf = today()): boolean {
  return account.maturesOn !== null && asOf < account.maturesOn;
}

/**
 * What an account earns if it is paid out now. Breaking an agreed term returns the principal
 * with no interest and no penalty; a product with no agreed period earns whenever it pays out.
 */
export function earned(account: EarningAccount, asOf = today()): number {
  if (isEarly(account, asOf)) return 0;
  // A fixed deposit earns on the lump sum it was opened with; everything else on what went in.
  return flat(account.principal > 0 ? account.principal : account.balance, account.ratePct);
}

/** openedOn + termMonths, or null for a product with no agreed period. */
export function maturityDate(openedOn: string, termMonths: number): string | null {
  return termMonths > 0 ? addMonths(openedOn, termMonths) : null;
}
