// The savings card, as arithmetic. No database, no settings, no clock — everything here is a
// function of the card in front of it, so the rule the co-op runs on can be read and tested
// in one place. What a card *is* lives in context.md §The card.
//
// The whole rule: one day's amount for every 31-day card that has at least one box filled.

/** What the sums need. The stored Card has more; this is the part that matters here. */
export interface Countable {
  dailyAmount: number;
  daysPaid: number;
  cycleDays: number;
  withdrawnAmount: number;
  commissionAmount: number;
  commissionTakenAt: string | null;
}

/** Boxes still to fill on this card. */
export const boxesRemaining = (card: Countable) => Math.max(0, card.cycleDays - card.daysPaid);

/** Everything the saver has put into this card. */
export const grossPaid = (card: Countable) => card.daysPaid * card.dailyAmount;

/**
 * The one day the co-op keeps, if it has not been kept yet. A card that has just rolled and
 * holds nothing is charged nothing — the day is earned by the saving, not by the card existing.
 */
export const commissionDue = (card: Countable) =>
  card.commissionTakenAt !== null || card.daysPaid < 1 ? 0 : card.dailyAmount;

/**
 * The day the co-op has or will have, either way. Once kept it is the co-op's money, so it
 * stays out of the saver's total — `commissionDue` alone would hand it back the moment it
 * was taken.
 */
export const commissionCharged = (card: Countable) =>
  card.commissionTakenAt !== null ? card.commissionAmount : commissionDue(card);

/** What the saver can take out right now: what they paid in, less the day, less what they took. */
export const availableNow = (card: Countable) =>
  Math.max(0, grossPaid(card) - commissionCharged(card) - card.withdrawnAmount);

/** What a completed card leaves for the saver: 30 of the 31 days. */
export const payableOnCompletion = (card: Countable) => (card.cycleDays - 1) * card.dailyAmount;

/**
 * The same rule stated over a whole run of saving, for quotes and reports: one day for each
 * card a saver has started. Kept alongside the per-card sums because the office asks the
 * question both ways, and because the two agreeing is what proves the rule is implemented.
 */
export function commissionForDays(dailyAmount: number, daysPaid: number, cycleDays = 31): number {
  if (daysPaid <= 0) return 0;
  return dailyAmount * Math.ceil(daysPaid / cycleDays);
}

/**
 * How a payment of `days` falls across the boundary, given the boxes actually free: what fills
 * this card, and what spills into the one that follows. A collector marks the days the saver is
 * paying for and the card sorts itself out — see context.md §The card.
 */
export function split(free: number, days: number): { onThisCard: number; spill: number } {
  const onThisCard = Math.max(0, Math.min(days, free));
  return { onThisCard, spill: days - onThisCard };
}
