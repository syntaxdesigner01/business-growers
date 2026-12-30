# Conversion checklist — PHP/MySQL to Next.js/Firestore

What is done, what is not done, and what has not been verified, phase by phase.
We finish all the phases first, then come back and clear the "Not done / not verified" items.

Legend: ✅ done and checked · ⚠️ done but not verified · ⬜ not done

---

## Phase 0 — Git
- ✅ Repo on branch `main`, commits at intervals, no co-author line.
- ✅ Rule: no `.env`, key file or uploaded photo is ever committed (staff/customer photo folders are in `.gitignore`).

## Phase 1 — Scaffold
- ✅ Next.js 16 + React 19 + strict TypeScript, vitest, zod, eslint.
- ✅ App renamed Business Growers; `BG-` codes.
- ✅ `.env.example` and `.env.local` (git-ignored).

## Phase 2 — Custom staff login
- ✅ Email + password for every role (collectors included, as of phase after M10 of the Finance
  work — they used to sign in with a 4-character PIN), sessions, CSRF, roles and permissions,
  self-service reset flows. No Firebase Auth.
- ✅ Covered by `tests/auth.emulator.test.ts`.

## Phase 3 — Data and business rules
- ✅ Every PHP API endpoint served from one route table; Firestore repositories and services.
- ✅ Seed script from the PHP demo data; 13 composite indexes in `firestore.indexes.json`.
- ✅ Money rules tested against the emulator (`money.emulator.test.ts`).
- ✅ Message leak: secrets are stored as `[hidden]` in `messages`, the real PIN/link goes only to the person.
- ⬜ Test that walks every flow that creates a secret and asserts `GET /api/messages` never shows it (plan in `~/.claude/plans/…`; partly covered by `messages.emulator.test.ts`).
- ⬜ Comment on `listMessages` in `lib/server/repositories/dashboard.ts` saying bodies are safe only because `queueEmail` redacts them.
- ⬜ Firestore indexes and rules not published to the **real** Firebase project (needs your project and key).
- ⬜ PHP app still leaks message bodies to admins (not patched; it is being removed).

## Phase 4 — Cloudinary photos
- ✅ Photos stored as private `authenticated` assets in the `business-growers/` folder; only the public id is stored.
- ✅ Served only through `/api/photos/:kind/:id` to signed-in office staff (staff photos: super admin only); magic-byte check, 2 MB limit.
- ✅ Live round-trip test (`photos.live.test.ts`) and emulator test.

## Phase 5 — Screens (React port)
- ✅ All 8 views converted to React (`components/views/*`), CSS kept unchanged, per-page stylesheets.
- ✅ Runtime (`lib/client/dc.tsx`), `zd-api.ts` (with the IndexedDB offline queue), `zd-charts.ts`.
- ✅ Page guards, `?next=` redirect, old-path redirects (`/m/*`, `/Name.html`).
- ✅ Login screens respond (fixed: React was overwriting the screen's state).
- ✅ Public pages and both login pages at 390px and 1440px: content shows, console clean, no sideways scroll.
- ✅ Typecheck, lint, 29 unit tests, production build.
- ✅ Verified on the production build with the seeded emulator (`scripts/smoke.mjs`, `scripts/e2e.mjs`, `scripts/guards.mjs`, `scripts/sections.mjs`):
  - every public page and both logins at 390 and 1440, clean console, no sideways scroll;
  - super admin and collector sign in through the browser;
  - all 23 admin sections and sub-tabs at 390 and 1440, none scrolls sideways, console clean;
  - 3-dot Approve on a pending posting: request answered 200 and the pending count fell by one;
  - collector at 390 and 1440: collect online, collect offline (queued on the device), back online (queue clears, round total goes up), hand in cash;
  - role guards: signed-out visits go to the right login, a collector is sent away from /admin, a collector gets 403 from admin-only APIs and sees only their own round's savers;
  - the ledger chart shows a marker on hover.
- ✅ Two bugs found and fixed while testing: a literal "\\u00b7" in the collect sheet, and (on desktop) the offline notice and toasts covering the sheet's confirm button.
- ✅ `npm run test:emulator`: 5 files, 55 tests pass.
- ⬜ Still not checked: a 3-dot action on every table (only the ledger was run); phone-width (390) visual check of each admin tab beyond "fits and console clean"; hover/tap markers on every other chart; tap (touch) markers.
- ✅ Raising a withdrawal: the office's *New request* form and the collector's *Ask for a payout*
  both post to `POST /api/withdrawals`. Until this was added the endpoint existed but no screen
  ever called it, so a request could only be decided, never made. Covered by
  `tests/withdrawals.emulator.test.ts` ("a collector raising a request") and checked by hand
  against the running app.
- ⬜ A collector-raised payout request is not visible in the collector app after sending — only
  the confirmation screen and, later, *To deliver* once the office approves it. A "waiting on
  the office" list would close the loop.
- ⬜ The collector app's error banner sits under the full-screen overlays (`zd-h9d03002` is
  `position: absolute; inset: 0`), so a failure inside Collect / Hand in / Add saver is silent.
  The payout overlay says its own errors; the other three still do not.
- ✅ Date controls are bound to real refetches: the remittance Day (which also now reads a
  server-totalled day, `GET /api/remittances/day`), the ledger From/To (a server-side range on
  `GET /api/postings`), the Post-a-collection Date, and the schedule-a-message time. All four were
  `defaultValue="2026-10-29"` with no handler — controls that were really labels.
- ✅ `componentDidUpdate` no longer trusts the `prevState` React passes; see design_architecture.md.
  Every Finance read in the console was refetching on each render.
- ⬜ Scheduling a message still refuses ("needs the SMS provider to be set up first"). The time
  control is bound and the preview honest, but nothing sends later yet.
- ✅ The "Needs verification" queue's Verify button calls the API. It used to flip a local flag
  keyed by the saver's NAME, paint the word "Verified" and stop — reload and the request was
  pending again, and the same fake flag fed the hub-card count. Every request anyone had ever
  sent in was sitting there untouched while the endpoint behind it had worked the whole time.
- ✅ All nine features of `feature.md` are in: posting state machine, date-scoped views, the
  office's cash count and paybacks, the day ledger's breakdown, the onboarding queue,
  impersonation, offboarding, the field-captured record, and the staff dialog. Each has its
  own emulator test file where the rule is non-trivial.
- ⬜ `window.prompt` is gone from the staff drawer, but the reset still sets a password the
  office types rather than sending the person a link. A self-service reset flow exists for
  sign-in; reusing it here would be better.
- ⬜ Side-by-side visual comparison with the PHP pages (they are only in git history now).
- ⬜ Admin view is one 367 KB file (about 4 min to compile); split into smaller typed components later.
- ⬜ Generated views still use `// @ts-nocheck`; type them properly later.

## Phase 6 — Deploy, remove PHP, update docs
- ✅ PHP app removed from the tree (`app/`, `views/`, `public/`, `database/`, `docker/`, Dockerfile, root compose, cPanel deploy workflow, the one-off view converter). It is in git history before the "Remove the PHP app" commit.
- ✅ `.github/workflows/ci.yml`: typecheck, lint and unit tests on every push.
- ✅ Docs rewritten for the new stack: `CLAUDE.md`, `README.md`, `project_guide.md` (including Vercel and Firebase steps), `design_architecture.md` §1, `context.md` status, `mobile_responsiveness.md`, `README.md`.
- ⬜ Vercel project: import the repo, Root Directory left empty (the app is the repo root), set the environment variables (steps are in `project_guide.md`). Needs your Vercel account.
- ⬜ Domain and HTTPS.
- ⬜ Production hardening: change the seeded demo passwords and PINs, no `APP_DEBUG`, secure cookies confirmed on the live site.
- ✅ Docs commands rechecked: emulator, seed, build, start, smoke, flows and guards all ran. Not rerun: `npm run dev` for a full session, `firebase:*` and Vercel steps (need your accounts).
- ⬜ A leftover uploaded staff photo sits in the old `public/assets/img/staff/` folder at the repo root (git-ignored, never committed); delete it when you are happy nothing needs it.
- ⬜ Parity with the PHP app can now only be compared by checking out an earlier commit.

---

## Waiting on you
- ⬜ Firestore database and service-account key (`npm run firebase:connect -- "<path>"`, then `firebase:check`, `firebase:rules`).
- ⬜ Logo, domain, SMTP details, Vercel Pro.
- ⬜ Real office address, phone and email (pages show placeholders on purpose).
- ⬜ SMS provider and email sender (messages are queued, nothing is sent yet; the contact form does not submit).

## Still open with the client (from `context.md`)
- Business goal: does the co-op buy the item, or reimburse the member?
- Group loans: whose KYC counts if the chair changes mid-term.
- SMS unit cost, and whether it is deducted automatically.
- Minimum amount to open an account on each product.

## Environment note
- Docker Desktop and the Firestore emulator now run here. Docker is only for the emulator; Vercel needs no image.

---

## Order to finish (what to do next)
1. ~~Docker + Phase 5 verification~~ done; only the small ⬜ items under Phase 5 remain.
3. **Phase 3 leftovers** — the message-secret test and the `listMessages` comment.
4. **Phase 6 deploy** — Firebase key, publish rules and indexes, Vercel project and variables, domain, change demo passwords.
5. **Clean-up** — type the generated views, split the admin view, delete the old staff photo.

There are no phases after 6. All seven (0 to 6) have been started; what remains is the unchecked and unfinished items listed above.

## Brand change: black, gold and white
- Done: hero, public pages (Home, About, Contact, Privacy) and the two sign-in pages.
- Open: Admin and Collector (and their charts and status pills), email templates, the About/Contact/Privacy nav bars (still the old white bar), a real-size logo file for the footer.
- Settled: the client confirmed the **31-day card** is the business. `context.md`, `CLAUDE.md` and `project_guide.md` now describe it, and the server is being rebuilt to match (see the phase 1 milestones). Products, saving groups and food baskets are being removed.
- Open: the About page, the hero line and the services copy still describe the old eight-product model and need bringing in line.
