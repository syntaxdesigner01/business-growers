# Feature specifications — cash reconciliation, posting review, onboarding, impersonation and offboarding

**What this file is.** A portable specification of nine features built for Zion's Delight, written
so that an AI assistant working on a *different* application can rebuild them without this codebase
in front of it. Each one gives the problem it solves, the data model, the API surface, the screen
behaviour, the exact wording, and the traps that cost time the first time round.

**How to use it.** Hand this file to the assistant and name the features you want. Everything here
is stack-agnostic in principle — the reference implementation is PHP 8.3 + MySQL 8.4 with a thin
JSON API and a dependency-free front end, but nothing depends on that. Where a detail *is*
implementation-specific it is marked **(reference)** and can be ignored.

**The domain, in one paragraph**, so the examples read: a savings co-operative. Field agents
(*collectors*) walk a market, take cash from *savers*, and record each payment as a *posting*. At
the end of the day the collector hands the cash to the office — a *remittance*. The office approves
postings, counts the cash, opens accounts, and verifies new savers the collectors send in. Money is
a whole-number integer (naira). Substitute your own nouns throughout; the shapes hold.

---

## The one idea underneath all of it

Every feature here is a correction of the same two mistakes, and if you only take one thing from
this file, take these:

> **1. The system must not decide anything a person is accountable for.**
> If two numbers the system already holds happen to agree, that is not a decision. Showing
> "Reconciled" because *expected* equalled *declared* means nobody counted the money and the screen
> said they did. A status that a human is answerable for is set by a human, explicitly, or it stays
> unset and says so.
>
> **2. No decision may be a one-way door.**
> Flag something and you must be able to unflag it. Decline a payment and you must be able to
> approve it later when the collector brings the rest. Remove a staff member and their history must
> survive. Every state in a workflow needs a documented way back, or an explicit, audited reason
> why there isn't one.

Nearly every bug fixed below is one of those two failing. When you build these features, test for
them deliberately: *can I reach this state and then leave it again?* and *who decided this?*

---

# Feature 1 — The office counts the cash

### The problem

A collector hands in cash and types what they handed in on their own device. The system already
knows what their postings add up to. The old screen compared those two numbers and printed
**Reconciled** when they matched — but nobody in the office had counted anything. The figure being
trusted came from the person being checked.

Worse, once a round was decided it was frozen: a disputed round offered one menu item, "Already
settled", so when the collector came back the next week with the missing money there was nowhere to
record it.

### Data model

Add to the remittance/handover record:

| Column | Type | Meaning |
|---|---|---|
| `counted` | integer, **nullable** | What the office actually counted. **Null until a human types it.** |
| `counted_by` | FK → staff, nullable | Who counted |
| `counted_at` | datetime, nullable | When |

Keep the existing `expected` (sum of that collector's postings for the day, computed server-side)
and `handed_in` (what the collector declared on the device). **Do not delete `handed_in`** — it is
the collector's own claim and belongs on the record even once the count supersedes it.

Narrow the status to exactly three values:

```
status ENUM('pending', 'approved', 'disputed') NOT NULL DEFAULT 'pending'
```

If you are migrating from something like `('pending','confirmed','short','disputed')`:
**`short` is not a status.** A shortfall is a number. Fold `short` into `disputed` and `confirmed`
into `approved`. In MySQL the enum must be **widened → relabelled → narrowed**, in that order,
with the `UPDATE`s between the two `ALTER`s, or the old labels have nowhere to go:

```sql
ALTER TABLE remittances
  MODIFY status ENUM('pending','confirmed','short','disputed','approved') NOT NULL DEFAULT 'pending';
UPDATE remittances SET status = 'approved' WHERE status = 'confirmed';
UPDATE remittances SET status = 'disputed' WHERE status = 'short';
ALTER TABLE remittances
  MODIFY status ENUM('pending','approved','disputed') NOT NULL DEFAULT 'pending';
```

Backfill rounds settled under the old rules: `counted = handed_in` where `status <> 'pending'` —
under those rules that figure *was* the decision.

New table for money that comes back later:

```sql
CREATE TABLE remittance_paybacks (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  remittance_id INT UNSIGNED NOT NULL,
  amount        BIGINT UNSIGNED NOT NULL,
  paid_on       DATE NOT NULL,
  method        ENUM('cash','transfer') NOT NULL DEFAULT 'cash',
  note          VARCHAR(255) NULL,
  recorded_by   INT UNSIGNED NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_pb_rem (remittance_id),
  CONSTRAINT fk_pb_rem   FOREIGN KEY (remittance_id) REFERENCES remittances(id),
  CONSTRAINT fk_pb_staff FOREIGN KEY (recorded_by)   REFERENCES staff(id)
);
```

One row per instalment. Nothing is ever updated or deleted — a correction is another row.

### Derived values (compute in the repository, not the screen)

```
difference  = counted === null ? null : counted - expected
paid_back   = SUM(remittance_paybacks.amount) for this remittance
outstanding = counted === null ? null : max(0, expected - counted - paid_back)
```

**`difference` and `outstanding` must be null when `counted` is null.** This is the whole fix. A
round nobody has looked at reports no difference at all, so no screen can accidentally render a
verdict from arithmetic.

### Service layer

**`count(id, counted, status, actorId, note, canReopen)`**

- `status` is `approved` or `disputed`, **passed in by the admin**. A count short of `expected`
  does *not* set a status on its own — a short round may be an honest one the collector is coming
  back to settle, and only a person can tell the difference.
- `counted < 0` is rejected.
- Allowed while `pending` **or** `disputed` — the count is editable, because the collector may hand
  over a different figure than they declared, or the first count was simply wrong.
- Re-counting a round already `approved` re-opens a settled decision, so it requires elevated
  permission (`canReopen`; super admin in the reference). Otherwise: *"That round is approved. A
  super admin has to re-open it to change the count."*
- Guard against an incoherent re-count: if paybacks exist and `counted + paid_back > expected`,
  refuse — *"That count plus what has been paid back comes to more than the round expected. Check
  the paybacks first."*
- Writes `counted`, `counted_by`, `counted_at`, `status`, `note`. Audit `remittance.<status>` with
  `expected`, `counted`, `counted_was`, `status_was`, `difference`, `reopened`.

**`recordPayback(id, amount, method, paidOn, note, actorId)`**

- Refuses when `counted` is null — *"Count the cash in hand first — there is no shortfall on record
  yet."*
- Refuses when nothing is outstanding, and refuses an amount larger than the outstanding.
- Inserts the row, audits `remittance.payback`.
- Recomputes the outstanding. **When it reaches zero, set `status = 'approved'` and audit
  `remittance.reconciled`.** This is the one thing the system is allowed to decide for itself,
  because by then the arithmetic is complete and there is no judgement left in it.
- All of it inside one transaction with `SELECT … FOR UPDATE` on the remittance.

### API

```
GET  /api/remittances            list
GET  /api/remittances/day?date=  one day: collectors, submissions, rounds   ← see Feature 4
POST /api/remittances            collector hands in
POST /api/remittances/{id}/count    { counted, status, note }
POST /api/remittances/{id}/payback  { amount, method, paid_on, note }
```

Both write endpoints are admin-guarded and return the reshaped remittance so the screen can reload
from the response.

### Screen

**Table columns: Collector · Collected · Cash in hand · Outstanding · How · Check.**

Resist adding more. An earlier version also showed *Declared* and *Difference* and it was six money
columns to answer one question. The declared figure is the collector's own number, superseded the
moment the count is typed; the difference is just Collected minus Cash in hand. Both stay in the
database and the audit trail — they just don't earn a column. An uncounted row prints `—` in Cash
in hand and Outstanding, in a muted colour.

**Status pill reads the stored status and nothing else:**

| Status | Label | Tone |
|---|---|---|
| `pending` | Pending | amber / warning |
| `approved` | Approved | green / positive |
| `disputed` | Disputed | red / critical |
| *(no round yet)* | Awaiting hand-in | neutral grey |

There is no fallback branch. If you find yourself writing `diff < 0 ? 'Short' : 'Reconciled'`, you
have rebuilt the bug.

**Row menu, driven by real state:**

- not counted → **Count cash in hand**
- counted, not approved → **Edit cash in hand**
- counted, approved, user may re-open → **Re-open and re-count**
- counted, approved, user may not → *"Approved — a super admin can re-open it"* (inert)
- anything outstanding → **Record payback** as well

**Count modal.** Three read-only facts across the top — collector/market, *expected from postings*,
*declared on the phone*. Then:

- **The amount box starts empty** on a first count, with the expected figure as the placeholder and
  beside it for comparison. Do not pre-fill it with the expected amount: one careless click would
  then approve a round nobody counted, which is the exact bug this feature exists to kill. A
  *re-count* does start from the figure on record, because that is what is being corrected.
- A live difference line under the box: *"₦200 short of the ₦500 expected."* / *"It matches the
  ₦500 the round expected."* / *"₦50 more than the ₦500 expected."*
- Optional note.
- **Two separate submit buttons — "Approve round" and "Flag as disputed"** — so the verdict is
  always a deliberate choice and never a subtraction. Both disabled until an amount is typed.

**Payback modal.** Shows collector and outstanding. Amount (capped at outstanding), date (defaults
today), cash/transfer, note. The footer says what happens next:

- *"Enter what the collector paid back."*
- *"That is more than the ₦200 outstanding."*
- *"₦80 will still be outstanding."*
- *"This clears the balance — the day is reconciled and the round is approved."*

**Summary tiles: Collected · Cash counted · Still outstanding · Waiting on you (n collectors).**

### Worked example to test against

Expected ₦500. Collector declares ₦500, walks in with ₦300.

1. Hand-in → **Pending**, Cash in hand `—`, Outstanding `—`.
2. Office counts ₦300, chooses *Flag as disputed* → **Disputed**, difference −₦200, outstanding ₦200.
3. Payback ₦120 → outstanding ₦80, still **Disputed**.
4. Payback ₦80 → outstanding ₦0, flips to **Approved**, audited as `remittance.reconciled`.

Both paybacks and the original gap remain on the record throughout.

---

# Feature 2 — A declined decision is not a reversed one

### The problem

`decline()` and `reverse()` both wrote the same status. The screen relabelled it for display, but
underneath the system could no longer tell which had happened — so it refused both, and a payment
declined by mistake could never be approved. The row menu dead-ended at "Close".

This is the most transferable bug in this file. **Two different events written to one status value
destroys information you will need later.** Declining means *rejected before it counted* — no money
moved. Reversing means *it counted and was then pulled back* — the balance moved twice.

### Data model

```sql
ALTER TABLE postings
  MODIFY status ENUM('pending','approved','declined','reversed') NOT NULL DEFAULT 'pending';
```

Leave existing `reversed` rows alone. They cannot be told apart after the fact, and `reversed` is
the safer reading because money may have moved. Only new declines get the new value.

**Then audit every query that filtered the old value.** Anywhere that said
`status <> 'reversed'` to mean "money that counts" must become
`status NOT IN ('reversed','declined')`. Miss one and a declined payment silently inflates a total.
In the reference that was nine places across five files — customer totals, collector performance,
daily and monthly totals, account `last_paid`, the sync round total, and two view-side filters.
Grep for the old literal; do not trust your memory of where it appears.

### State machine

| From | Action | Effect |
|---|---|---|
| `pending` | **Approve** | credit the account |
| `pending` | **Decline** | mark declined, **no balance movement** |
| `approved` | **Reverse** | debit the account back, mark reversed |
| `declined` | **Approve** | credit the account — nothing to unwind, so this is the ordinary path |
| `reversed` | **Restore** | re-credit the account; **its own verb, its own audit row** |

`approve()` accepts `pending` and `declined` and refuses `reversed`:
*"That posting was reversed, not declined. Restore it instead."*
`reverse()` refuses `declined`:
*"That posting was declined — no money moved, so there is nothing to reverse."*

Keep `restore()` separate from `approve()` even though the end state is identical. It re-credits
money that was deliberately taken off an account; that deserves a distinct verb and a distinct
audit action (`posting.restore`) so nobody does it by accident while clicking through a list.

### Correcting the amount

The common reason for flagging a payment is that the figure is wrong: the collector wrote ₦2,000
for a saver who handed over ₦5,000. So approval optionally carries a corrected amount:

**`approve(postingId, actorId, amount = null, note = null)`**

- When `amount` differs from the stored one, update it **before** crediting, audit `posting.amend`
  with `was` and `now`, then credit the corrected figure.
- Reject `amount <= 0`.
- Only reachable while no money has moved (`pending` or `declined`). An approved posting must be
  reversed first — never silently re-point a balance that has already moved.

On screen this is a second menu item, **"Correct the amount and approve"**, opening a small modal
with the saver, the amount on record, an editable amount, and a note. Keep plain **Approve** as the
one-click path so bulk approval stays fast.

### Screen

Pills read **Pending / Approved / Declined / Reversed** — four distinct words, no collapsing. The
status filter tabs gain the fourth entry. Row menus:

- pending → Approve · Correct the amount and approve · Decline
- approved → Reverse
- declined → **Approve posting** ← the fix
- reversed → **Restore — puts the money back**

**Wording matters here.** The action that turns a payment down should read **Decline**, matching
**Approve** beside it. An earlier version said "Flag for review", which sounds reversible-by-design
and is a different promise from what the button does.

---

# Feature 3 — The day ledger opens to show who the money came from

### The problem

The ledger showed one row per collector per day with a total and an "Approve day" action. When a
total looked wrong there was nowhere to go: the office had to leave for a different screen and
filter by hand.

### Behaviour

Keep the per-collector summary rows and the bulk approve. Make the collector cell a **toggle** that
expands the row to the individual payments underneath — one line per saver showing initials, name,
reference, method, amount, status pill, and **per-row actions matching the state machine above**
(Approve/Decline, Reverse, Approve, Restore). So a single saver's payment can be corrected without
touching the rest of the day.

Implementation notes that save time:

- Expansion is **one id in component state** (`openCollectorId`), not a flag per row.
- Render the detail as a sibling `<tr>` with a `colspan` cell, so a responsive table that collapses
  to cards below a breakpoint keeps working on it unchanged.
- Changing the day closes any open row.
- A declined or reversed payment **still appears** in the breakdown — it just doesn't count toward
  the day's total. The office needs to see it; the arithmetic must not.
- Include collectors with no activity, showing "No activity", so the absence is visible rather than
  ambiguous.

---

# Feature 4 — Date-scoped views that actually change with the date

Two separate bugs here, both worth knowing in general.

### Bug A — the date input was decorative

The remittance Day input had a literal date in the markup and no change handler at all. It looked
like a control and was a label. **Check that every filter control on a screen is actually bound**
before assuming a filtering bug lies deeper.

### Bug B — the lifecycle hook took no arguments

The rendering engine called `componentDidUpdate()` **with no arguments** (reference: a ~300-line
in-house renderer). Every guard written in the React idiom —

```js
if (prevState.date !== this.state.date) refetch();
```

— was comparing against `undefined` and had **never fired**. One date picker had been dead since
the day it was written, and so had a dashboard range refetch. Nobody noticed because the page
*looked* right.

The fix is to keep the previous value on the instance rather than trusting a parameter:

```js
componentDidMount() {
  this._lastDate = this.state.date;   // seed, so the first update doesn't refetch
  this.load();
}

componentDidUpdate() {
  if (this._lastDate !== this.state.date) {
    this._lastDate = this.state.date;
    this.loadDay();
  }
}
```

**Generalise this:** when you adopt a lifecycle hook from another framework's shape, verify what
your renderer actually passes. A guard that silently never runs is worse than no guard.

### The day endpoint

Do not compute a day's figures client-side from a list the client happens to hold. The reference
API returns postings **capped at 200, newest first**, so totalling last Tuesday in the browser
would quietly under-report it — and under-report, not error, which is the dangerous kind of wrong.

```
GET /api/remittances/day?date=YYYY-MM-DD
→ { date, collectors: [...performance for that date],
    submissions: { collectorId: submittedAt },
    remittances: [...rounds for that date] }
```

Reuse the queries you already have (`collectorPerformance(date)`, `submittedMap(date)`) rather than
writing new ones. **Read the date from the query string on a GET** — in the reference, `string()`
read the JSON body and silently returned the default, so every date produced identical results
until that was spotted.

Refresh the day payload after every write action, not just on mount.

---

# Feature 5 — An approval queue whose button is wired up

### The problem

New savers sent in by collectors appeared in a "Waiting for verification" panel with a **Verify**
button that **called nothing**:

```js
verify: () => this.setState({ queue: { ...state.queue, [name]: true } })
```

It set local state, painted the word "Verified", and stopped. Reload and the record was pending
again. Every request anyone had ever sent in was sitting in that queue untouched, and the API,
status and endpoint behind it had worked the whole time.

**The lesson is a review habit, not a code change:** when a screen is built before its API, the
placeholder handlers can survive into production looking exactly like finished work. Grep the view
layer for handlers that only `setState` on something that ought to persist, and test every success
path by **reloading the page**, not by watching the UI change.

### Behaviour

Clicking a queued request opens a **Finish onboarding** modal showing who sent it in and from
where. The details the collector captured arrive pre-filled; the office adds anything missing and
approves. A line states what is still blank and that it is not blocking:

> *"Still blank: email. You can verify without them and add them later."*

Underneath, an optional **first account** picker, so the record and its first product are opened in
the same breath. Then **Verify** or **Decline request**.

Server-side, verification does all of it in **one transaction**:

```
verify(id, actorId, details = [], account = null)
```

- allow-list the editable fields; drop nulls and empty strings so a partial edit never blanks
  something already saved
- set status active, stamp approver and time
- open the account if one was chosen
- audit, then send any welcome notification *after* the transaction commits

so nobody ends up active with details missing or an account half-opened.

**Exclude credit-type products from a "first account" picker** if your domain has them — a loan is
money going out and lives in a different table from money coming in.

---

# Feature 6 — The field agent captures the full record, the office just approves

### The problem

The build assumed the office would fill in the full KYC while reviewing, so the collector's form
took three fields — name, phone, stall. The office then re-typed everything the collector had
already been told while standing in front of the person. The client wanted it inverted.

### Data model

The KYC table already existed with every column nullable. Two additions:

```sql
ALTER TABLE customer_kyc
  ADD COLUMN captured_by INT UNSIGNED NULL,   -- who took it down
  ADD COLUMN captured_at DATETIME NULL,
  ADD CONSTRAINT fk_custkyc_captured FOREIGN KEY (captured_by) REFERENCES staff(id);

ALTER TABLE customers
  ADD COLUMN request_ref VARCHAR(24) NULL UNIQUE AFTER requested_by;
```

`captured_by` lets the office see at a glance whether a record came from the field or from itself.
`request_ref` is the idempotency key — see below.

**Every KYC field stays optional.** A trader with no BVN to hand must still be sendable, and the
office is shown exactly what is missing. A required field here means a saver who cannot be onboarded.

### The wizard (phone)

Four short steps in one full-screen dialog, with a step counter in the header:

1. **Who** — full name, phone, stall/shop, what they sell
2. **Identity** — BVN, NIN *(both optional, both validated as 11 digits if present)*; a line saying
   the photograph is taken when there is signal
3. **Where** — state of origin, LGA of origin *(list driven by the chosen state)*, state of
   residence, home address
4. **Check and send** — read-back of every field, each blank one printed as "Not given"

Steps are an array plus an index (`['who','id','where','check']`), with Back and a single forward
button whose label changes (`Continue` → `Send to the office` / `Save on this phone`).

**Changing the state of origin must clear the LGA under it**, which no longer belongs to it.

### Blocked-button copy — do this properly

A disabled button whose label never changes reads as *broken*, not as *unfinished*. Name the
specific problem:

| State | Button |
|---|---|
| nothing typed | Add their name and phone |
| name only | Add their phone number |
| phone too short | That phone number is too short |
| valid | Continue |

…plus an inline hint under the offending field: *"That is 8 digits. A phone number needs at least
10."* **Quote the number the validator actually uses.** The first draft said "11 digits" while the
rule accepted 10, which is a small lie that costs trust.

### Offline — the part most likely to be got wrong

The market is exactly where there is no signal, so this must queue.

- The device queue in the reference was a single IndexedDB store for payments, with the sync
  endpoint hardcoded to one payload key. Extend it to a **second store** keyed on `request_ref`,
  rather than overloading the first.
- **Generate `request_ref` on the device before sending.** This is what makes a re-send safe: the
  create path looks the reference up first and, if present, returns the record already created with
  `duplicate: true` rather than making a second one. Same guarantee a payment reference already
  gives.
- The sync endpoint accepts both kinds in one call and returns `accepted` / `duplicates` / `failed`
  **per kind**. Accepted and duplicate references leave the queue; a row the server rejected stays
  put so the agent can see what went wrong instead of losing it.
- **Per-row failures must not block the batch.** Catch per row: a domain exception carries a message
  meant for a person; anything else is logged server-side and reported as a neutral
  *"This one could not be saved. The office will check it."*
- **`collector_id` and market always come from the session, never the payload.** A device must not
  be able to file a record onto somebody else's round.
- The **photograph waits for network** and stays its own multipart call. Say so in the step rather
  than failing quietly. Queuing multi-megabyte images on a cheap phone is not worth it.
- The confirmation screen tells the truth about which happened: *"Sent to the office"* vs
  *"Saved on this phone — goes to the office by itself once you have signal."*

### Office side

- The list query gains a `has_kyc` flag and the capturer's name via a `LEFT JOIN`. **Do not put the
  KYC fields themselves on the bulk list** — load them on demand when a record is opened.
- The queue line reads *"Sent in by Ifunanya · full KYC attached"* or *"· name and phone only"*.
- Opening a request shows what the field agent captured, **read-only**, above the editable fields,
  with a byline: *"Taken down by Ifunanya in the market"* / *"Filled in at the office"*.
- Where everything came through, approving is one click.

### Validate on the server, not just the form

- BVN/NIN: `^\d{11}$` when present.
- States: must be in the server's own canonical list. Reuse the one that already exists rather than
  inventing a second — two lists of Nigerian states will diverge.
- Normalise the phone through the same helper the rest of the app uses.

### A security bug this feature surfaced — check for its shape in your app

The detail endpoint returned the full KYC behind a bare "is signed in" check:

```php
public function show($id) {
    $this->actor();                               // any signed-in role
    $customer['kyc'] = SELECT * FROM customer_kyc WHERE customer_id = :id;
}
```

The *list* endpoint carefully scoped collectors to their own round. The *detail* endpoint did not —
so any signed-in field agent could read any person's BVN, NIN and photograph by walking ids. Not a
public breach; a real internal one.

> **Generalise:** whenever a list endpoint applies a scope, check that the matching detail endpoint
> applies the same one. The two are written months apart and the scope is easy to forget on the one
> that takes an id — the id *feels* like authorisation, and it is not.

---

# Feature 7 — View as a field agent, read-only

### The problem

An agent phones the office with a problem and the office cannot see what they are looking at.

### How it works

The session is the only moving part:

- the viewed agent's id goes into the normal session key
- **the real admin's id goes into a second key**, e.g. `impersonator_id`

Everything else is untouched. Every guard, every repository scope, every "own round" filter already
behaves correctly for that agent, because the system genuinely believes it is them. **There is no
second code path to drift out of step with the first** — which is the entire reason to do it this
way rather than building a "view as" mode into each screen.

### Read-only is one rule in one place

Put it at the single point every write already passes through — the router, beside the CSRF check:

```php
private function guardImpersonation(Request $request): void
{
    if ($request->method === 'GET' || !Auth::isImpersonating()) return;
    if (in_array($request->path, ['/api/impersonate/stop'], true)) return;
    throw HttpException::forbidden(
        'You are viewing as ' . $viewedName . '. Leave the view to make changes.'
    );
}
```

One rule, so a controller written next year cannot forget it. The *stop* route is the single
exception, because leaving is itself a write.

**Do not rely on hiding buttons for safety.** Hide them as well — so nothing invites a click that
would fail — but the server rule is what makes it true.

### Rules

- **Elevated role only** (super admin in the reference). Viewing an agent's screen means seeing
  every customer on their round.
- Target must be the intended role, and **nesting is refused** — the way back has to stay
  unambiguous.
- A suspended account cannot be opened: say so plainly, because the session layer will sign a
  suspended user straight back out and the admin would otherwise land on a login screen with no
  explanation.
- Audit both `impersonate.start` and `impersonate.stop`, naming **both people**.

### On screen

A sticky banner across the top: *"Viewing as **Ifunanya Q. Ezieke** · read only"* with a **Leave**
button. Write affordances hidden while it is showing.

Two implementation details that cost time:

- **If `user()` caches the row for the request**, that cache must be dropped when the session
  changes identity mid-request, or you get the previous person back. Move it from function statics
  to class statics with an explicit reset.
- **Position the banner `fixed`, not as a flex child** of the app shell, if that shell becomes a row
  at a breakpoint — otherwise it lands beside the sidebar instead of above everything. Give the
  shell the matching top inset with `body:has(.banner) .shell { … }` so nothing in the markup is
  state-driven.

---

# Feature 8 — Removing someone who has left, keeping their history

### The problem

Delete refused anyone with a single payment on record — *"Suspend the account instead"* — so an
account belonging to someone who no longer worked there stayed live forever.

### Why a hard delete can never be the answer

Look at the foreign keys and the answer falls out:

| Column | Nullable? | Meaning |
|---|---|---|
| `postings.collector_id` | **NOT NULL** | history — "posted by X" must keep resolving |
| `remittances.collector_id` | **NOT NULL** | history |
| `ledger_submissions.collector_id` | **NOT NULL** | history |
| `customers.collector_id` | nullable | *current* pointer — who collects for them now |
| `saving_groups.collector_id` | nullable | current pointer |
| `accounts.collector_id` | nullable | current pointer |

The schema was already drawing the line: **the roster moves, the record does not.** The nullable
columns are the ones meant to change hands.

In the reference, `deleted_at` already existed and **every query in the app already filtered on
it** — sign-in, the staff list, the performance query, messaging, password resets — and **nothing
anywhere ever set it.** The off-switch was wired up with no button on it. Check your own schema for
the same: you may be one `UPDATE` away from the feature.

### Two operations

**`reassignRound(fromId, toId|null, actorId)`** — one transaction. Moves **only** the three current
pointers. Explicitly untouched: payments, handovers, day submissions, repayments, and every
`requested_by` / `approved_by` / `created_by`. A **null** destination releases the round instead —
the "decide later" path. Validates the destination is the right role and active. Audits
`staff.reassign_round` with the counts moved.

**`offboard(staffId, toId|null, actorId)`** — calls the above, then:

- `deleted_at = now()`, `status = 'suspended'`
- **nulls the password and PIN hashes** so credentials cannot be used even if the row were ever
  restored
- audits `staff.offboard` naming where the round went

Wrap both halves in one transaction (nested transaction helpers where the outermost owns the
commit) so the round can never move without the removal landing with it.

Keep the hard-delete path for the one case it is right: a record with **nothing referencing it at
all**, created by mistake and never used.

### The trap: "history survives" is not free

Setting `deleted_at` would, with the queries as they stood, have **erased the person from past
days** — the opposite of the point. Two queries filtered the flag without asking *which date* was
being looked at:

- the per-day performance query, which feeds the reconciliation screen
- the staff list, from which the day ledger built its rows

So last Tuesday would quietly lose a collector's row *and their totals with it*.

**Fix by asking about the date, not the flag:** keep someone on a given day when
`deleted_at IS NULL` **OR** they have activity on that date.

```sql
WHERE s.role = 'collector'
  AND (s.deleted_at IS NULL
       OR EXISTS (SELECT 1 FROM postings p
                   WHERE p.collector_id = s.id AND DATE(p.posted_at) = :d)
       OR EXISTS (SELECT 1 FROM remittances r
                   WHERE r.collector_id = s.id AND r.round_date = :d)
       OR EXISTS (SELECT 1 FROM ledger_submissions l
                   WHERE l.collector_id = s.id AND l.posting_date = :d))
```

They then disappear from today and from every picker, and stay exactly where they are in the
record, marked **"(removed)"**. The payments list was already safe because it joined staff with no
`deleted_at` filter at all — worth a comment saying that is deliberate, since it looks like an
oversight beside the others.

> **Generalise:** after introducing a soft-delete flag, search every query that filters it and ask
> of each one *"is this a question about now, or about a date?"* Historical views need the second
> answer and will otherwise rewrite the past silently.

### Screen

**Remove** on the staff record opens a confirm that states the position plainly:

> *"Ifunanya holds 14 savers and 17 accounts, with 312 postings on record. Removing them takes the
> account out of the system — they cannot sign in and will not appear anywhere you pick a
> collector."*

Then one question — **who takes their savers?** — as a chip row: **Decide later**, then each active
collector. A line explains each choice:

- picked: *"Their savers and accounts move across as soon as you confirm."*
- later: *"Leave this on 'Decide later' and their savers show as having no collector, ready to
  assign from Users → Customers."*

And, because it is the thing people actually worry about:

> *"Their postings, remittances and day totals stay exactly as they are, under their name."*

**Either answer completes the removal; neither blocks it.** An urgent removal must never be held up
by an org-chart decision.

Released records surface as **"No collector"** with their own filter tab (shown only when the count
is non-zero), so "later" has somewhere to happen. Offer **Move savers to another collector** as a
standalone action too — useful when someone merely changes market.

---

# Feature 9 — The full staff record on one dialog

Small but repeatedly useful. **Edit** on a staff record opens a centred dialog with:

- **On file** — id, role, market, phone, email, joined, status, last signed in, as a
  `repeat(auto-fit, minmax(150px, 1fr))` grid
- **Identity & KYC** — the KYC fields and photograph, **fetched on demand** because the bulk list
  does not carry them; with explicit *loading*, *none on file*, and *error* states
- **Edit** — the editable fields
- footer — **View their app** (Feature 7) alongside Cancel / Save

Two details: give grid items `min-width: 0` and the values `overflow-wrap: anywhere`, or a long
email runs into the next column. And seed some KYC rows in your demo data, or the section always
reads empty and looks broken.

---

# Cross-cutting conventions

Applied to every feature above. Worth adopting wholesale.

**Audit every write.** One row per decision: actor, action (`noun.verb`), subject (`posting:123`),
and a detail object carrying *what it changed from* — `counted_was`, `status_was`, `from`, `was`/`now`.
A log that records the new value only cannot answer the question people actually ask.

**Idempotency keys are generated by the client.** Any offline-capable write carries a reference the
device made before sending. The server looks it up first and returns the existing record rather than
creating a second. This is what makes "just re-send the queue" a safe instruction.

**Never hard-delete financial records.** Status changes, reversals, soft deletes, compensating rows.
A correction is a new row, never an overwrite.

**Nullable means "nobody has said yet".** Do not default a decision field to a value that reads as a
decision. `counted = NULL` is the difference between "not counted" and "counted zero", and the
screen must render them differently.

**Thin controllers.** Guard the role, validate shape, call one service method. The service owns the
rule, runs in a transaction, writes the audit row.

**Money is an integer.** Format only at the edge.

**Error messages are written for the person reading them**, naming the next action: *"Count the cash
in hand first — there is no shortfall on record yet."* not *"Invalid state."*

**Migrations:** one numbered file per change, mirrored into the fresh-install schema in the same
commit, with a note in the migrations README. Enum narrowing is widen → relabel → narrow. Plain
`ALTER TABLE ADD COLUMN` is not idempotent in MySQL — say so and tell people to take a dump first.

### Deployment gotcha worth copying

If your pipeline deploys application code but **excludes the database directory**, migrations never
reach the server. Code arriving before its columns means every affected screen 500s. Either ship a
guarded migrate route, or document the SQL to run by hand **before** the merge that deploys. In the
reference this is exactly what happened: five finished features sat unmerged, the symptom reported
was *"it works locally but not on live"*, and the cause was simply that the branch had never reached
`main` — with a trap waiting behind it, because merging without the SQL would have broken the two
screens that were working.

---

# Build order

Each is independently shippable; none blocks another.

1. **Feature 2** (declined vs reversed) — smallest, and it unblocks the review workflow immediately.
2. **Feature 4** (date-scoped views) — fix the lifecycle guard first; other features depend on days
   being real.
3. **Feature 1** (cash count and paybacks) — the largest data-model change.
4. **Feature 3** (ledger expansion) — pure UI on top of Feature 2.
5. **Feature 5** (approval queue) — check first whether your button is even wired up.
6. **Feature 7** (impersonation) — one session key, one router rule, one banner.
7. **Feature 8** (offboarding) — do the date-scoped query fix in the same change, or removal
   rewrites the past.
8. **Feature 6** (field-captured KYC) — largest, and the only one touching the offline queue.
9. **Feature 9** (staff record dialog) — cosmetic, do it whenever.

# How to verify each one

Do not accept "the UI changed" as proof. For every feature:

- **Reload the page after every success.** This alone catches a handler that only sets local state.
- **Drive it in a real browser** at your narrowest and widest widths; assert the document does not
  scroll sideways (`document.documentElement.scrollWidth <= window.innerWidth + 1`) and the console
  is clean.
- **Check the database, not the screen** — the row, the status, the balance, and the audit rows.
- **Check what did *not* change**: after offboarding, payment and handover counts must be identical.
- **Replay offline submissions twice** and confirm exactly one record exists.
- **Try the refusals**: the lesser role, the nested case, the already-settled case, the write during
  impersonation. A guard nobody has tested is a guess.
