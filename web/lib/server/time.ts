// Vercel runs in UTC. Everything people read is Africa/Lagos, which is UTC+1 all year.
const LAGOS_OFFSET_MS = 60 * 60 * 1000;

/** "2026-12-09 14:05:00" in Lagos, the shape the screens already read. */
export function lagosDateTime(date: Date): string {
  return new Date(date.getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 19).replace("T", " ");
}
