# Concerns — things parked, to deal with later

Decisions and gaps that are deliberate for now but should not be forgotten. Each one says what
it is, why it is like that, and what would close it. Milestone progress is in `milestones.md`;
the rules themselves are in `context.md`.

---

## A stale offline queue is refused, not guessed at

**Now:** a collector's phone that still holds `{account_id, amount}` entries from the old build
gets "This was saved by an older version of the app. Update it and collect again." from
`POST /sync` — [services/sync.ts](../lib/server/services/sync.ts).

**Why:** a queued entry now says which card and **how many days**. Converting an old amount
into days means dividing by a daily amount the entry never carried, and a wrong answer marks
the wrong number of boxes on a real saver's card. Refusing is recoverable; a wrong box is not.

**What closes it:** phase 2 (M9) bumps the collector app's localStorage key, so those entries
are dropped on the next load rather than retried forever. Until then a phone in that state
will keep reporting the same failures.

**Open question for the office:** if any collector was mid-round when the rebuild landed, those
collections exist only on their phone. Someone has to re-enter them by hand.

---

## The collector's round target is still the collector's own figure

**Now:** `snapshot()` reports `round.target` as `staff.dailyTarget`
([services/sync.ts](../lib/server/services/sync.ts)) — the same figure as before the rebuild.

**Why:** the real target is the sum of the daily amounts of the cards on that round, which comes
from `roundFor` in [repositories/customers.ts](../lib/server/repositories/customers.ts). That file
is rewritten in M6, and moving the figure with its data source is safer than computing it twice.

**What closes it:** M6. When `roundFor` returns each saver's card and daily amount, the target
becomes the sum of them, and the collector's own number goes back to being what it always was —
a target for the person, not for the round.

---

## Still open with the client

These are in `context.md` too, repeated here so one file carries everything parked.

- **Dormancy.** A saver stops at box 12 and never comes back. Does the co-op ever close the card
  and take its day? Today it sits forever.
- **Reversal after a roll** is refused — a one-way door the office needs to know about. The
  correction is a fresh entry, not an unwind.
- **Sunday.** `repositories/dashboard.ts` treats Sunday as a non-contribution day. With
  days-paid counting that only affects chart buckets, but it should be confirmed.
