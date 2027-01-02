// Which days have anything on them, walking back from a date. No database here: the caller says
// how to find the postings, so the walk itself can be tested on its own.

/**
 * The last `count` days before `before` with a posting or a round on them, newest first. Quiet
 * days are stepped over, so a week's closure does not read as the end of the record. `more`
 * says whether there is anything older still.
 */
export async function activeDays(
  before: string,
  count: number,
  roundDays: readonly string[],
  postingDayBefore: (date: string) => Promise<string | null>,
): Promise<{ days: string[]; more: boolean }> {
  const rounds = [...new Set(roundDays)].sort().reverse();
  const days: string[] = [];
  let cursor = before;
  // One past the count, only to learn whether there is another page.
  while (days.length <= count) {
    const posted = await postingDayBefore(cursor);
    const round = rounds.find((day) => day < cursor) ?? null;
    const next = posted !== null && (round === null || posted > round) ? posted : round;
    if (next === null) return { days, more: false };
    days.push(next);
    cursor = next;
  }
  return { days: days.slice(0, count), more: true };
}
