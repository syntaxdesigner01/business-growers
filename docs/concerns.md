# Concerns — things parked, to deal with later

Decisions and gaps that are deliberate for now but should not be forgotten. Each one says what
it is, why it is like that, and what would close it. Milestone progress is in `milestones.md`;
the rules themselves are in `context.md`.

---

## The collector's photograph still waits for network

**Now:** the add-a-saver wizard says the photograph is taken at the office, or in the market once
there is signal. Nothing on the device queues an image.

**Why:** a photograph is multiple megabytes and would have to live in IndexedDB alongside a
queue meant for rows of a few hundred bytes, on a cheap phone, for however long the market has
no signal. The step says so plainly instead of failing quietly later.

**What closes it:** a separate upload that runs only when online, reusing `/api/photos`, with
its own small queue holding a handle rather than the bytes.

---

## Writing a shortfall off is undone only by re-counting the round

**Now:** `writeOff()` turns what a collector still owes into a loss. Money cannot then be recorded
against that round — `recordPayback` refuses and names the way round, which is for a super admin
to re-count it. Re-counting clears the write-off and the audit row says `write_off_undone`.

**Why:** a payback accepted after a write-off would have to un-book a `write_off` entry on a day
that has already closed, and the cash book works each day back from `officeCash()`. Re-counting
already carries that cost deliberately — it is super-admin only, explicitly audited, and exists
precisely to correct a mistake — so there is one way back rather than two, and it is the one a
person has to choose on purpose.

**What would close it:** if collectors routinely pay back after a write-off, the honest answer is
a separate "recovered" entry kind booked as income on the day it arrives, leaving the original
loss where it stands. Not built, because nothing yet suggests it happens.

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

---

## `APP_DEBUG` is still switched on in production

**Now:** `APP_DEBUG=1` is set in the Vercel project for businessgrow.com.ng, on purpose. It makes
a failed API call return the real error message to the browser instead of "Something went wrong."

**Why:** the generic message hid the actual fault when the deployment was first being debugged
(Vercel's `FIREBASE_PROJECT_ID` still pointed at the emulator's project), so it was switched on
to find it, and kept on while the remaining setup work was done.

**What closes it:** remove `APP_DEBUG` from Vercel and redeploy **before the site goes live**.
While it is on, an internal error message is visible to anyone who can trigger a 500, and
`lib/server/api/route.ts` no longer refuses to honour it in production, so nothing else will
stop it.

---

## SMS cannot honestly be costed yet

**Now:** `settings.sms_unit_cost` exists and every message records its `units`, so the spend is
arithmetic. But no provider is wired and **nothing is actually sent** — `queueMessage` writes a
row and stops there.

**Why it matters:** booking those units as an expense would record money that never left the
co-op, in the one place that is supposed to be exact. The Finance overview therefore shows it as
*"SMS, if it were sent: ₦X"* — clearly an estimate, counting towards nothing.

**What closes it:** choosing an SMS provider. On the day sending is real, the estimate becomes an
ordinary expense in the `sms` category and the label goes away. Same for email.

---

## Clicking a section both moves you and opens it

**Now:** clicking a parent in the sidebar navigates to that section *and* expands its sub-pages.
The mockup the client approved showed a chevron that opened a section without moving you.

**Why:** it is what the phone drawer already did before M3, and it is one click fewer to reach a
screen. Expanding without navigating means a section can sit open while you are somewhere else,
which is more state to keep true.

**What closes it:** a word from the client. If they want the mockup's behaviour, the section
button splits into two targets — the label navigates, the chevron toggles — and `navSubs` grows
an open/closed flag of its own instead of deriving it from which section you are in.

---

## The `commissions` collection is written and never read

**Now:** `services/cards.ts` creates `commissions/{cardId}` and `services/withdrawals.ts`
deletes it, but no read path anywhere uses it. Everything that reports the day kept —
`commissionTotal()`, and now the Finance ledger — reads `cards.commissionTakenAt` instead.
There is even a composite index on it that nothing queries.

**Why it is like that:** the card is the source of truth, because a declined payout rewrites the
card and deletes the commission row. Reading the collection would disagree with the card.

**What closes it:** decide what the collection is *for*. It is a useful audit artefact — one
immutable row per charge — but only if it stops being deleted, at which point a voided row would
need a status instead. Until then it is a write nobody reads, and the index can go.

---

## ~~The audit log cannot be read by date~~ — closed by the History tab

`GET /api/history` reads it by `createdAt`, newest first, and pages back to the first entry. Ordering
by a single field uses the index Firestore keeps by itself, so there is nothing to publish. What
follows is how it stood before.

**Now:** `audit_log` has no index on `createdAt`, and its ids come from `bigId()`, which is
time-ordered only by construction and not guaranteed. `listAudit()` therefore orders by `id` and
clamps to the newest 500.

**Why it matters:** "who approved this, and when" is answerable for a single record, but "show me
everything anyone did last March" is not. The Finance stream deliberately does not use the audit
log for this reason, among others.

**What closes it:** an index on `createdAt desc` and a range query, if anyone ever needs an audit
report for a period. Nobody has asked yet.

---

## The four new staff roles are a guess, not a spec

**Now:** `manager`, `accountant`, `cashier` and `secretary` exist in `ROLES`
(`lib/server/auth/types.ts`), each with a `role_permissions` doc. Accountant was given the same
Finance read/record access an admin already has (`FINANCE` in `lib/server/api/routes.ts`);
manager was given the same `role_permissions` doc as admin (approve postings and withdrawals,
confirm remittances, onboard savers — not settings or staff management); cashier and secretary
were given an empty matrix — sign in, see nothing extra.

**Why it is like that:** these came from a recorded call with the owner that was cut off
mid-sentence — the owner lists the roles, starts describing a "CO" (reads as Credit or
Collection Officer) and a manager-versus-accountant distinction, then says *"let me draft a
document with all of these things listed out... instead of this impromptu interview"* and the
recording ends. "Marketers" in the same call reads as the owner's own word for the existing
`collector` role, not a fifth one — it was not added.

**What closes it:** the owner's own written breakdown of who should be able to edit what. When
it arrives, expect the `role_permissions` docs above — and possibly the role list itself — to
change; nothing downstream (sign-in, the Settings role picker, the Finance route guard) assumes
these four are final.
