// Vercel runs in UTC. Everything people read is Africa/Lagos, which is UTC+1 all year.
// Business dates are stored as Lagos text — "2026-12-09 14:05:00" and "2026-12-09" — so they
// sort correctly, group by day without conversion, and read the same as the PHP app's.
const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function lagosDateTime(date: Date): string {
  return new Date(date.getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 19).replace("T", " ");
}

export const now = () => lagosDateTime(new Date());
export const today = () => now().slice(0, 10);

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date written "Y-m-d". */
export function isDate(value: string): boolean {
  return DATE.test(value) && utc(value).toISOString().slice(0, 10) === value;
}

/** Calendar arithmetic runs on UTC so no local clock can shift a day. */
function utc(date: string): Date {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

const text = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(date: string, days: number): string {
  const result = utc(date);
  result.setUTCDate(result.getUTCDate() + days);
  return text(result);
}

/** Overflows the way PHP's "+1 month" does: 31 January + 1 month is 3 March. */
export function addMonths(date: string, months: number): string {
  const result = utc(date);
  result.setUTCMonth(result.getUTCMonth() + months);
  return text(result);
}

/** "2026-12", moved by whole months — no overflow, for chart buckets. */
export function shiftMonth(month: string, by: number): string {
  return addMonths(`${month.slice(0, 7)}-01`, by).slice(0, 7);
}

export const daysBetween = (from: string, to: string) =>
  Math.round(Math.abs(utc(to).getTime() - utc(from).getTime()) / 86_400_000);

/** 0 is Sunday. */
export const weekday = (date: string) => utc(date).getUTCDay();

export function addHours(dateTime: string, hours: number): string {
  return lagosDateTime(new Date(instant(dateTime) + hours * 3_600_000));
}

/** The moment a stored Lagos time means, in milliseconds. */
export function instant(dateTime: string): number {
  return Date.parse(`${dateTime.replace(" ", "T")}Z`) - LAGOS_OFFSET_MS;
}

/** "9 Dec" */
export const dayLabel = (date: string) => `${utc(date).getUTCDate()} ${MONTHS[utc(date).getUTCMonth()]}`;

/** "Dec 2026" */
export const monthLabel = (month: string) => `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;

/**
 * The bounds of a "2026-12" month, as dates. Callers have been inlining these for a while
 * (`${today().slice(0, 7)}-01` in three repositories), and the end is deliberately "-31": these
 * are string comparisons, so a bound past the real last day costs nothing and is always right.
 */
export const monthStart = (month: string) => `${month}-01`;
export const monthEnd = (month: string) => `${month}-31`;

/** "9 Dec 2026, 2:05pm" */
export function friendly(dateTime: string): string {
  const hour = Number(dateTime.slice(11, 13));
  const minute = dateTime.slice(14, 16);
  return `${dayLabel(dateTime)} ${dateTime.slice(0, 4)}, ${hour % 12 || 12}:${minute}${hour < 12 ? "am" : "pm"}`;
}

/**
 * Reads a date or date-time a caller sent, as Lagos text. A time with a zone is converted;
 * one without a zone is already Lagos. Returns null for anything unreadable.
 */
export function parseWhen(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^\s*(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(:\d{2})?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?\s*$/.exec(value);
  if (!match || !isDate(match[1])) return null;

  const [, date, time = "00:00", seconds = ":00", zone] = match;
  const offset = zone === "Z" ? "Z" : zone?.replace(/^([+-]\d{2}):?(\d{2})$/, "$1:$2");
  const parsed = offset ? Date.parse(`${date}T${time}${seconds}${offset}`) : instant(`${date} ${time}${seconds}`);
  return Number.isNaN(parsed) ? null : lagosDateTime(new Date(parsed));
}
