import "server-only";
import { HttpError } from "../api/errors";
import type { Input } from "../api/input";
import { addDays, daysBetween, isDate, monthEnd, monthStart, shiftMonth, today, weekday } from "../time";

// What period the books are being read for, and the one rule that keeps every figure on the
// Finance screens exact rather than paged and approximate.
//
// A quarter of this co-op's ledger is about 31,000 postings — one Firestore pass. So a range is
// read whole, sorted once and sliced, and anything longer is refused rather than quietly
// estimated. Nobody has asked for "all time in one screen"; everybody would notice a total that
// was silently short.

/** Longer than this and the answer stops being something we can promise is complete. */
export const MAX_RANGE_DAYS = 92;

export interface Range {
  /** "Y-m-d", inclusive. */
  from: string;
  to: string;
  /** How the period was chosen, so a screen can say "This month" rather than two dates. */
  label: string;
}

/**
 * Datetimes are stored as "Y-m-d H:i:s" and dates as "Y-m-d", both compared as text. A range
 * over a datetime field therefore has to widen its upper bound, or everything after midnight on
 * the last day falls outside it.
 */
export const startOf = (from: string) => `${from} 00:00:00`;
export const endOf = (to: string) => `${to} 23:59:59`;

/**
 * Every entry sorts on one key, so a 10-character date and a 19-character datetime cannot be
 * compared as they are — "2026-03-01" sorts before "2026-03-01 00:00:00", which would scatter
 * hand-ins through the stream. A bare date is taken as the end of its day, because that is when
 * a round is handed in.
 */
export const at19 = (value: string) => (value.length === 10 ? endOf(value) : value);

/** Monday of the week a date falls in. The co-op's week starts Monday; weekday() has 0 = Sunday. */
function mondayOf(date: string): string {
  const day = weekday(date);
  return addDays(date, -((day + 6) % 7));
}

const PRESETS: Record<string, (now: string) => Omit<Range, "label">> = {
  this_week: (now) => ({ from: mondayOf(now), to: now }),
  last_week: (now) => {
    const start = addDays(mondayOf(now), -7);
    return { from: start, to: addDays(start, 6) };
  },
  this_month: (now) => ({ from: monthStart(now.slice(0, 7)), to: now }),
  last_month: (now) => {
    const month = shiftMonth(now.slice(0, 7), -1);
    return { from: monthStart(month), to: monthEnd(month) };
  },
  last_3_months: (now) => ({ from: monthStart(shiftMonth(now.slice(0, 7), -2)), to: now }),
  this_year: (now) => ({ from: `${now.slice(0, 4)}-01-01`, to: now }),
  last_year: (now) => {
    const year = String(Number(now.slice(0, 4)) - 1);
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  },
};

export const PRESET_LABELS: Record<string, string> = {
  this_week: "This week",
  last_week: "Last week",
  this_month: "This month",
  last_month: "Last month",
  last_3_months: "Last 3 months",
  this_year: "This year",
  last_year: "Last year",
};

/** Every preset a screen may offer, with the dates each resolves to right now. */
export function presets(now = today()) {
  return Object.keys(PRESETS).map((key) => {
    const span = PRESETS[key](now);
    return { key, label: PRESET_LABELS[key], ...span, days: daysBetween(span.from, span.to) + 1 };
  });
}

/**
 * The range a request is asking for: a named preset, a single month, or two dates. Defaults to
 * this month, which is what the office looks at most.
 *
 * `last_year` and `this_year` resolve to more than 92 days, so they are clamped to their last
 * quarter rather than refused — a year is a reasonable thing to ask for and an unreasonable
 * thing to render in one table.
 */
export function readRange(input: Input, now = today()): Range {
  const from = input.query("from");
  const to = input.query("to");
  const month = input.query("month");
  const preset = input.query("period");

  if (from || to) {
    if (!from || !to) throw HttpError.badRequest("Give both a start and an end date.");
    return check(from, to, `${from} to ${to}`);
  }

  if (month) {
    if (!/^\d{4}-\d{2}$/.test(month)) throw HttpError.badRequest("A month looks like 2026-12.");
    return check(monthStart(month), monthEnd(month), month);
  }

  const key = preset && PRESETS[preset] ? preset : "this_month";
  const span = PRESETS[key](now);
  const label = PRESET_LABELS[key];
  // A year is longer than we serve in one pass; show its most recent quarter and say so.
  if (daysBetween(span.from, span.to) + 1 > MAX_RANGE_DAYS) {
    return { from: addDays(span.to, -(MAX_RANGE_DAYS - 1)), to: span.to, label: `${label}, last 92 days` };
  }
  return { ...span, label };
}

function check(from: string, to: string, label: string): Range {
  if (!isDate(from) || !isDate(to)) throw HttpError.badRequest("Those are not dates.");
  if (from > to) throw HttpError.badRequest("The start date is after the end date.");
  const days = daysBetween(from, to) + 1;
  if (days > MAX_RANGE_DAYS) {
    throw HttpError.badRequest(
      `That is ${days} days. The books are read ${MAX_RANGE_DAYS} days at a time — narrow the range.`,
    );
  }
  return { from, to, label };
}

/** Whether a stored date or datetime falls inside the range. Works for either length. */
export const within = (range: Range, value: string | null) =>
  value !== null && value.slice(0, 10) >= range.from && value.slice(0, 10) <= range.to;

/** The period of the same length immediately before this one, for "up from" comparisons. */
export function previous(range: Range): Range {
  const days = daysBetween(range.from, range.to) + 1;
  return { from: addDays(range.from, -days), to: addDays(range.from, -1), label: "the period before" };
}
