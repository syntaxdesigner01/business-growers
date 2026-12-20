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

## ~~The collector's round target is still the collector's own figure~~ — closed in M6

`roundFor` now returns each saver's `daily_amount` — the sum of the daily amounts of the cards
they are running — and `snapshot()` adds them up for `round.target`
([services/sync.ts](../lib/server/services/sync.ts)). A collector with nobody holding a card
falls back to their own `staff.dailyTarget` rather than showing zero, so a new round still has
something to aim at.

---

## The indexes are not published to the live project

**Now:** `firestore.indexes.json` describes 14 composite indexes, including every one the
ledger and the box strip need. The `business-growers` project has never had any published —
that is what the live dashboard's "Could not load the dashboard, postings, messages" was.

**What closes it:** `npx firebase-tools deploy --only firestore:indexes`, **before** any
deploy of this code. Without them the ledger 500s on its first read.

---

## The Loan book renders a read-only field

**Now:** opening Loans → Loan book logs *"You provided a `value` prop to a form field without
an `onChange` handler. This will render a read-only field."* The control it names takes its
value but can never be changed, so whatever it is meant to collect cannot be typed in.

**Why it is here and not fixed:** it predates the card rebuild — the same warning appears on
`main`, so it is not something phase 1 or M8 introduced. Fixing it under cover of a milestone
about deleting dead sections would have hidden an unrelated change in that diff.

**What closes it:** find the control in the loan-book markup of
[Admin.tsx](../components/views/Admin.tsx), decide whether it is meant to be editable — give it
an `onChange` — or genuinely read-only — give it `defaultValue`, or render it as text.
`scripts/sections.mjs` reports it on every run until then.

---

## Still open with the client

These are in `context.md` too, repeated here so one file carries everything parked.

- **Dormancy.** A saver stops at box 12 and never comes back. Does the co-op ever close the card
  and take its day? Today it sits forever.
- **Reversal after a roll** is refused — a one-way door the office needs to know about. The
  correction is a fresh entry, not an unwind.
- **Sunday.** `repositories/dashboard.ts` treats Sunday as a non-contribution day. With
  days-paid counting that only affects chart buckets, so it is cosmetic — but confirm whether
  the co-op collects on Sundays at all.
- **Dormancy, again.** Worth deciding before launch rather than after: with no expiry, a card
  abandoned at box 12 holds the co-op's day indefinitely and never shows up anywhere.

---

## Nothing imports savers or staff from a spreadsheet

**Now:** there is no CSV import anywhere in the product — no route, no screen, no service. The
only way a saver or a staff member is created is one at a time, through *Users → Onboarding* or
*Settings → Staff management*.

**Why:** it was never specified. The end-to-end run went looking for it on the strength of the
office expecting it to exist, and found nothing to test.

**What closes it:** four decisions, none of them technical:

1. **Columns.** For savers, the onboarding form needs name, phone, market, collector and a daily
   amount; for staff, name, phone, email, role, market and a daily target. A file is only as
   useful as its narrowest required column.
2. **Duplicates.** A phone number can belong to one saver and one staff member only (`uniques`
   enforces it). Does a clashing row stop the whole file, or is it skipped and reported?
3. **Pending or active.** An imported saver could arrive verified, like one the office adds, or
   pending, like one a collector sends in. The second is safer and slower.
4. **Cards.** Does a daily amount in the file open a card on import, or does the office still
   open each one by hand? Opening cards in bulk puts money rules behind a spreadsheet.

Until those are settled, an import would be a fast way to put bad records into a financial
ledger that never hard-deletes anything.

---

## The live project has no permission matrix, no markets and no settings

**Now:** `businessgrow.com.ng` serves, signs the owner in and reads every API cleanly, but its
database holds nothing but that one super admin: 0 markets, 0 staff, 0 savers, 0 settings, and
**no `role_permissions`**.

**Why it matters:** `can()` ([auth/permissions.ts](../lib/server/auth/permissions.ts)) fails
closed — it reads `role_permissions/{role}` and treats a missing field as "no". So as the project
stands, a collector could not post a collection or request a saver, and an admin could not approve
a payout or confirm a remittance. Only the super admin can do anything. Failing closed is right;
the project has simply never been given its matrix, because `npm run seed` writes it and the seed
refuses to run outside the emulator (it carries the demo passwords).

Settings are safer: every one has a fallback in [config.ts](../lib/server/config.ts), so the rules
in force are already correct (31 boxes, ₦200 minimum, 2 days' notice, 4% and 50%). Writing them is
what makes *Settings* show the figures rather than nothing.

**What closes it:** `npm run bootstrap:config:live`, once. It writes only those two collections,
is safe to re-run, and leaves any figure the office has changed alone. Then the markets each
collector walks have to be added from *Settings → Markets setup* — they are the co-op's own data,
not something a script should invent — and a saver cannot be onboarded until one exists.
