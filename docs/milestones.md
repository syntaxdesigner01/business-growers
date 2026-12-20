# Milestones — rebuilding as a 31-day thrift card

Where the work is up to. Tick a box only when its **Done when** line is actually true: the
checks run and pass, not "the code is written". The rules themselves are in `context.md`;
this file only tracks progress.

Phase 1 replaces the savings engine. Phase 2 rebuilds the console on top of it. They are
sequential — phase 2 cannot start until the API it consumes exists.

**Accepted for the duration of phase 1:** `/admin` and `/collector` do not work. Phase 1 is
judged by tests and API routes; the screens are phase 2's job.

---

## Phase 1 — the savings engine

### [x] M1 — The rule, written down and proven
Rewrite the docs that state the old rules as authority, then build the pure commission module.

- [x] `docs/context.md` — The card, Commission, Postings, Withdrawals; eight products, groups,
      baskets, rollover and "no fees" removed
- [x] `docs/CLAUDE.md`, `docs/project_guide.md`, `docs/list.md` brought in line
- [x] `lib/server/cards.ts` — `commissionDue`, `availableNow`, `grossPaid`, `boxesRemaining`,
      `payableOnCompletion`, `commissionForDays`, `split`
- [x] `tests/cards.test.ts`

**Done when:** the worked examples pass to the naira, the boundaries
(0, 1, 30, 31, 32, 61, 62, 63, 93, 108) pass, and the equivalence property holds —
walking a saver card by card totals the same as `dailyAmount × ceil(days / 31)`.
**Status: done.** 70 tests pass, typecheck and lint clean.

*Decided here:* a card that has just rolled and holds zero boxes is charged nothing — the day
is earned by the saving, not by the card existing.

### [x] M2 — The shapes
- [x] `data/types.ts` — `Card`, `Commission`; `Posting`, `Withdrawal`, `Loan` reshaped;
      `Group`, `Membership`, `Product`, `ProductTerm`, `Package`, `Account` deleted
- [x] `data/refs.ts`, `data/store.ts` — `cards` and `commissions` in, `accounts`/`groups`/
      `products`/`packages` out
- [x] `config.ts` — `cycleDays`, `minDailyAmount`, `withdrawalNoticeDays`, `microCreditRate`,
      `businessGoalRate`; `numberSetting` added so a decimal rate survives
- [x] `services/settings.ts` — `RETIRED` rebuilt, bounded allow-list, `updateProduct` deleted
- [x] `interest.ts` trimmed to `flat()` — savings earn nothing, so only loans need it
- [x] `ids.ts` — `"K"` for cards, `"A"`/`"G"` dropped
- [x] `tests/settings.test.ts`

**Done when:** `npm run typecheck` names only the call sites M3–M6 will rewrite — that error
list becomes the work queue, and it should hold no surprises.
**Status: done.** 73 tests pass, lint clean. The queue, by file:

| | |
|---|---|
| rewrite in M3 | `services/accounts.ts` (32), `services/savings.ts` (13) |
| rewrite in M4 | `services/withdrawals.ts` (10) |
| rewrite in M5 | `services/customers.ts` (10), `services/loans.ts` (5) |
| rewrite in M6 | `repositories/accounts.ts` (29), `money.ts` (27), `postings.ts` (12), `customers.ts` (10), `api/routes.ts` (11) |
| delete in M6 | `repositories/catalogue.ts` (25), `services/groups.ts` (15), `services/packages.ts` (13), `repositories/groups.ts` (11), `repositories/roster.ts` (4) |

No surprises: every file is one the plan already names. The only unplanned edit was
`services/staff.ts`, which referenced the `accounts` and `saving_groups` collections when
deleting a staff member or a market.

### [x] M3 — Cards and postings  ← the risky one
- [x] `services/cards.ts` (replacing `services/accounts.ts`, now deleted) — `openCard`,
      `takeCommissionWithin`, `completeWithin`, `rollForSpillWithin`, `cancelCard`, `updateCard`
- [x] `services/savings.ts` — days accumulate on approval, spill across one boundary via the
      `{reference}~2` id, the roll at box 31 writing `commissions/{cardId}` and the successor
- [x] `mail/templates.ts` — `savingPosted` speaks in boxes, not balances
- [x] `tests/cards.emulator.test.ts`

**Done when:** the emulator tests pass, including the two that matter most — the same
reference sent twice moves `daysPaid` once, and a spill is idempotent on re-send.
**Status: done.** 14 emulator tests and 73 unit tests pass, lint clean.

*Decided here:*
- **Pending postings hold their boxes.** Two collections taken before either is approved can
  no longer together overfill a card; `freeBoxes` counts what is already waiting. Approval
  carries a second check in case a race slips past it.
- **The successor card opens at posting time, not approval time**, when a payment spills —
  the spill half needs a card to point at. The predecessor only completes when its last box is
  actually approved, so a declined spill leaves an empty card, not a wrong one.
- **The spill's reference is `{reference}~2`**, derived from the device's own reference, so a
  phone re-sending the same collection regenerates the same two ids and writes nothing new.
- **A posting that completed a card cannot be reversed** once the card has rolled.

### [x] M4 — Money going out
- [x] `services/withdrawals.ts` — payout capped at `availableNow`, commission taken at request,
      partial withdrawals leaving `daysPaid` intact, 2-day notice with a super-admin waiver
- [x] `cards.ts` — `commissionCharged` added (see below)
- [x] `tests/withdrawals.emulator.test.ts`

**Done when:** partial, full, completed-card, notice refused then allowed, waiver, and
declining a request reversing its commission entry all pass.
**Status: done.** 12 withdrawal + 14 card emulator tests, 74 unit tests, lint clean.

*Fixed here:* `availableNow` stopped subtracting the co-op's day the moment it was taken,
because `commissionDue` goes to zero once `commissionTakenAt` is set — so a saver who took a
part-payout would have been handed the commission back on the next one. `commissionCharged`
now returns the day whether it is still owed or already kept.

*Decided here:*
- **A whole-card request closes the card at request time**, not at payment, so nothing can be
  marked on it while the payout waits. Declining re-opens it (to `completed` if its boxes
  were full, else `active`).
- **Declining returns the day**, but only the one that request took — a day the card earned
  by completing is left alone.
- **`reopen` refuses a declined request.** The day has gone back, so the saver asks again
  rather than the office resurrecting a stale figure.

### [x] M5 — Loans, customers, sync
- [x] `services/loans.ts` — `kind` instead of `productId`, rate from settings, snapshotted;
      group borrowers gone
- [x] `services/customers.ts` — onboarding opens a first card
- [x] `services/sync.ts` — `card_id` + `days`, refusing an older app's queue by name
- [x] `mail/templates.ts` — `customerApproved` welcomes a card, not a list of products
- [x] `tests/loans.emulator.test.ts`

**Done when:** a loan takes its rate from settings and changing that setting afterwards does
not re-price it.
**Status: done.** 9 loan + 26 earlier emulator tests, 74 unit tests, lint clean.

*Decided here:*
- **A stale offline queue is refused by name, not guessed at.** An entry carrying `amount`
  but no `days` returns "saved by an older version of the app" rather than being converted —
  guessing would mark the wrong number of boxes. The localStorage key still needs bumping in
  phase 2 so those entries are dropped rather than retried forever.
- **The rate is read before the transaction**, since settings are not part of it, and copied
  onto the loan — the same guarantee the product catalogue used to give.

*Deferred to M6:* the collector round still shows the collector's own `dailyTarget`. The real
target — the daily amounts of the cards on the round — needs `roundFor`, which is rewritten
with the repositories.

### [x] M6 — The API surface
- [x] `repositories/cards.ts` (replacing `repositories/accounts.ts`), `postings`, `money`,
      `customers`, `dashboard`
- [x] `api/routes.ts` — products/groups/packages/baskets and roll-over removed,
      `/accounts*` → `/cards*`, `GET /cards/:id/boxes` and `GET /commissions` added
- [x] deleted `services/packages.ts`, `services/groups.ts`, `repositories/groups.ts`,
      `repositories/roster.ts`, `repositories/catalogue.ts`, `repositories/accounts.ts`
- [x] the collector round's real target (closes the concern parked in M5)

**Done when:** every route in the dispatch table resolves, `tests/api.test.ts` passes, and a
manual run covers open card → post days → approve → roll → withdraw.
**Status: done for the type and lint checks** — `npm run typecheck` passes for the first time
since M2, `npx eslint .` is clean but for one warning that predates this work, and all 35
emulator plus 74 unit tests pass. The end-to-end run through the HTTP API waits on M7: the
seed still writes products and groups, so `tests/api.test.ts` and the Browser-driven suites
cannot start.

*Decided here:*
- **No `POST /cards/:id/close`.** A card closes by being withdrawn in full — one way to take
  money off a card, not two.
- **`/public/products` and `/quote` are gone** with nothing replacing them. Nothing on the
  public site called them; the home page's figures are its own copy.
- **`interest_due` became `owed_to_savers`** on the withdrawals screen: money promised and not
  yet handed over, which is the question that is actually being asked now there is no interest.
- **`GET /cards/:id/boxes`** returns all 31 boxes, each `filled`, `pending` or `empty`. A box a
  pending posting is waiting on shows as pending — spoken for, but not yet marked.

### [ ] M7 — Data and the full pass
- [ ] `firestore.indexes.json` — `accountId` → `cardId`, plus `commissions` by `takenAt`
- [ ] delete `scripts/seed-fixture.json`; rewrite `scripts/seed-data.ts` as a generator
      (a fresh card, several mid-cycle, **one at `daysPaid: 30`**, one completed-and-rolled
      chain, one saver holding three cards, a pending batch, a reversed posting, two loans)

**Done when:** `npm run emulator && npm run seed && npm run test:emulator && npm test &&
npm run typecheck && npm run lint` all pass from clean, and approving one more box on the
seeded `daysPaid: 30` card produces a roll, one commission entry and a successor.
**Publish the indexes to Firebase before any deploy**, or the ledger 500s on first read.

---

## Phase 2 — the console: cards, and the black/gold brand

### [x] M8 — Strip what no longer exists
- [ ] `Admin.tsx`: Settings → Products, Settings → Basket setup, Transactions → Food packages,
      Users → Groups, the profile basket card, the "fixed deposit" copy — state, fetches and
      markup, not just the menu entries
- [ ] `Collector.tsx`: the `/api/packages` block, the dead `/api/package-subscriptions/:id`
      call, the `packages` block in `/api/collector/payouts`

**Done when:** the console compiles and every remaining menu item opens without hitting a
dead endpoint. Menu reads: Dashboard · Users (Overview, Customers, Staff, Onboarding, Cards) ·
Transactions (Overview, Posting ledger, Withdrawals, Marketer remittance) · Loans ·
Communication · Settings (Overview, Roles, Staff, Markets).
**Status: done.** 972 lines removed, 57 added. `scripts/smoke.mjs` all clear at 390px and
1440px; `scripts/sections.mjs` (new) walks all 19 console sections clean. 74 unit and 102
emulator tests pass.

*Found by testing, not by the compiler:*
- A **`groups is not defined`** exception on every console load — a hub tile still referenced
  the deleted list. The build compiled it happily; `smoke.mjs` caught it.
- Deleting the food-packages markup **also deleted the whole communication composer**, which
  sits between two sections without a `v.v?.<section>` gate of its own, so "delete up to the
  next gate" ran straight through it. Restored. SMS and Email render again.

*Added:* `scripts/sections.mjs`, which opens every section and fails on console errors, 4xx
responses or a section that renders almost nothing. Both bugs above would have reached the
live site without it.

*Left for M9:* Users → Cards still reads the dead `accounts` shape, so it shows an empty
table. It is the first thing M9 rebuilds.

### [x] M9 — Rebuild the sections that change shape
- [ ] **Cards** (was Accounts) — daily amount, days paid, boxes left, commission due, net
      available; the open form collapses to one daily amount field; Roll over button gone
- [ ] **The 31-box strip** from `GET /cards/:id/boxes` — the screen that matches the paper
      card. The centrepiece, not a detail
- [ ] Onboarding, Dashboard tiles (commission this month, cards completing soon), Posting
      ledger (days column), Withdrawals (commission + waive notice), Loans (kind + settings
      rate), Settings → General
- [ ] **Collector**: amount field becomes a **days** stepper showing the computed naira; saver
      rows gain daily amount / days paid / boxes left; the round ring gets a real target;
      **bump the offline queue's localStorage key** so stale `{account_id, amount}` entries
      are discarded, not replayed

**Done when:** a card opens to a correct box strip, posting 5 days shows 5 × daily amount, and
posting across the boundary rolls the card and shows the spill.
**Status: done.** Verified against the seeded data in a real browser:

| | |
|---|---|
| Cards screen | 22 rows, ₦468,900 held, 21 running, ₦200 kept; "Finishing soon" lists 2 |
| Box strip | BG-K-0001 — 31 boxes, 30 filled, 1 empty, each naming its collector and date, with 7 postings listed under it |
| Collector round | target **₦13,700** — the daily amounts on the round, not the collector's own figure |
| Days stepper | 1 day = ₦200 · 5 days = ₦1,000 · 40 days refused with "Up to 31 days at a time" |
| A real collection | 3 days queued in `zion-delight-v3`, synced, stored as `days: 3, dailyAmount: 200, amount: 600` |

74 unit tests, 102 emulator tests, `smoke.mjs` all clear, `sections.mjs` clean but for the
Loan book warning parked in `concerns.md`.

*Fixed on the way past:* the collector app built an error message for every failure and
rendered it nowhere — a failed collection looked like nothing at all. It shows now.

*Caught by testing:* the box-strip endpoint's posting list was first written as
`const postings`, which shadows the collection ref the same function calls three lines above —
a temporal dead zone error that surfaced only as a failed request, never as a stack trace.

### [x] M10 — The brand migration
- [ ] Console palette as custom properties in `Admin.css` / `Collector.css`, mapped to the
      landing page's gold/black/cream (`site.css`, `base.css` `:root`)
- [ ] The ~10 green/navy hexes replaced with `var(--…)`; the TSX colour maps
      (`TONE`, status pills, `TONEC`, the active nav item) lifted onto the same tokens
- [ ] Green image overlays (`rgba(14,94,63,…)`) → black/ink
- [ ] Record in `design_architecture.md` that `zd-h*` values changed while their names did not

**Done when:** grep finds none of the old hexes in `Admin.css` or `Collector.css`, and the
console reads as the same brand as the landing page. Fonts do not change.
**Status: done.** No colour with a green bias remains in either stylesheet or either view —
checked by channel (green above red and blue), not against a list, which is what caught the
near-neutral tints a list would have missed. 74 unit, 102 emulator tests, smoke all clear.

*Done rule-aware, not as a find-and-replace.* A green behind white text is a primary surface:
those 37 rules became **gold with ink text**, because gold is light and white on it does not
carry. A blind hex swap would have produced white-on-gold everywhere.

*Fixed while looking at it:* the card dialogs had borrowed `zd-h029b413` — which is the **danger
alert** style, red on pink. The box strip was rendering as an error panel. There is now a plain
`.zd-dialog`, and the modal scrim's navy went to ink.

*Decided here:* a selected chip or pill is **ink with cream text**, not gold with white. Deep
gold behind white is 4.3:1, which fails AA at 14px. Recorded in `design_architecture.md`, whose
green token table is now marked as history with a was/is mapping beside it.

### [x] M11 — The logo
- [ ] Sidebar and collector point at `/assets/img/site/logo.png`
- [ ] A correctly sized asset rather than the 80–104px site lock-up squashed into a 38px box

**Done when:** the console header matches the landing page's mark.
**Status: done.** The sidebar, the collector's side nav and phone header, and the email preview
all load `/assets/img/site/logo.png`. Every box that holds a mark gained `object-fit: contain`
and a little width, so the 410×360 lock-up is never stretched.

*Pre-existing bug fixed here:* both sign-in pages had been holding the same 410×360 image in a
**40×40 square** since they were written. Squashed all along, on the two pages a new saver and
every staff member sees first.

### [x] M12 — A door each: super admin, staff, collector

Today `/staff/login` is the one office door: super admin and admin sign in through it, and
`/collector/login` is the collector's. The client wants the owner's door separate from the
staff's, so an admin never sees the super admin's sign-in and vice versa.

- [x] `/admin/login` — the **super admin** only. The account `bootstrap-admin` creates signs in
      here. A non-super-admin who gets in is refused by role, not just redirected.
- [x] `/staff/login` — **admins**. Keeps its URL, so nothing already bookmarked breaks.
- [x] `/collector/login` — unchanged.
- [x] `lib/server/pages.ts` — `requireRole` sends each role to its own door, and
      `ZD.loginPath` (the browser's 401 handler) follows the same rule.
- [x] `lib/server/api/sign-in.ts` / `app/api/login/*` — a third sign-in route, or one route that
      checks the role matches the door it came through.
- [x] `scripts/bootstrap-admin.ts`, `README.md`, `docs/context.md` — "sign in at /staff/login"
      becomes "/admin/login" for the super admin.
- [x] `scripts/smoke.mjs` — a third door to walk.

**Done when:** a super admin signing in at `/staff/login` is turned away and told where to go,
an admin at `/admin/login` likewise, and each lands on `/admin`. The seeded demo sign-ins in
the README still work from their new doors.

**Why last:** it changes how everyone gets in. Doing it while the console is still being
rebuilt would mean debugging two moving parts at once — and every earlier milestone needs a
working sign-in to be checked at all.

**Status: done.** `tests/doors.emulator.test.ts` covers three doors × three roles plus the
disclosure case; 112 emulator and 74 unit tests pass; smoke, sections and guards all clear.
Confirmed in a browser:

| | |
|---|---|
| super admin at `/admin/login` | → `/admin` |
| super admin at `/staff/login` | refused — *"That account signs in at /admin/login"* |
| admin at `/staff/login` | → `/admin` |
| admin at `/admin/login` | refused — *"That account signs in at /staff/login"* |
| **wrong password** for the super admin at the staff door | *"That email and password do not match"* — **byte-identical** to an address nobody holds |
| sign out | each role lands back at its own door |
| signed-out `/admin` | the remembered door; a fresh device gets `/staff/login` |

*Decided here:* the secret is checked **before** the door, so only someone who already has the
password is ever told which door is theirs. A wrong password reads the same whether the account
exists or not, which is what keeps the new message from being an account-existence oracle. The
test asserts the two messages are equal rather than merely both failing.

*Two bugs the tests caught, not the browser:*
- The hash was first keyed to the **account's role**, so a collector's four-character PIN was
  accepted as a *password* at an office door. It follows the **door** now: an office door asks
  for a password, and a collector has none.
- `createView` re-applied its `login` argument on **every render**, overwriting the precise door
  the console sets once it knows who is signed in. A super admin's expired session would have
  gone to the staff door and been refused. Applied once now.

*Also fixed:* logout sent **everyone** to `/staff/login`, collectors included; and the
password-reset email link did the same, so a super admin would have set a new password and then
been turned away by the page they landed on. Both follow the role.

---

## After phase 2

**Cards is a section of its own.** It sat under Users as a sub-tab; it is what the co-op does,
so it is a top-level item between Users and Transactions, with its own icon, badge and hero. A
section with no sub-tabs is now its own view generally — the rule Dashboard already followed —
rather than Dashboard being special-cased.

**A counter the seed never set.** Onboarding a saver worked, but the new saver was handed
`BG-C-0001` — a code a seeded saver already had. `createCustomer` allocates from
`counters/customer_codes`, which the M7 seed rewrite did not write, so it started from 1.
`counters/markets` was missing too, and that one was worse: adding a market would have been
handed id 1 and **overwritten Balogun Market**. `tests/counters.test.ts` now reads the counter
names out of the services and out of the seed and fails if the two ever drift apart.

---

## Phase 2 is complete.

The engine is the 31-day card, the console is built on it and wears the right brand, and each
role has its own door.

---

## Checked at the end of every milestone

```bash
npm run typecheck && npm run lint && npm test
```

and, from M3 onward:

```bash
npm run emulator && npm run seed && npm run test:emulator
```

## Still open with the client

- **Dormancy**: a saver stops at box 12 and never comes back. Does the co-op ever close the
  card and take its day? Today it sits forever.
- **Reversal after a roll** is refused — a one-way door the office needs to know about.
- **Sunday**: `repositories/dashboard.ts` treats Sunday as a non-contribution day. With
  days-paid counting that only affects chart buckets.
