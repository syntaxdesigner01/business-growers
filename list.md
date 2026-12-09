# Conversion checklist — PHP/MySQL to Next.js/Firestore

What is done, what is not done, and what has not been verified, phase by phase.
We finish all the phases first, then come back and clear the "Not done / not verified" items.

Legend: ✅ done and checked · ⚠️ done but not verified · ⬜ not done

---

## Phase 0 — Git
- ✅ Repo on branch `main`, commits at intervals, no co-author line.
- ✅ Rule: no `.env`, key file or uploaded photo is ever committed (staff/customer photo folders are in `web/.gitignore`).

## Phase 1 — Scaffold
- ✅ Next.js 16 + React 19 + strict TypeScript, vitest, zod, eslint.
- ✅ App renamed Business Growers; `BG-` codes.
- ✅ `.env.example` and `web/.env.local` (git-ignored).

## Phase 2 — Custom staff login
- ✅ Email + password for the office, phone + PIN for collectors, sessions, CSRF, roles and permissions, reset flows. No Firebase Auth.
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
- ⬜ The old PHP-era photo copy under `web/public/assets/img/staff/` is an uploaded file that is git-ignored; delete it when no longer needed.

## Phase 5 — Screens (React port)
- ✅ All 8 views converted to React (`components/views/*`), CSS kept unchanged, per-page stylesheets.
- ✅ Runtime (`lib/client/dc.tsx`), `zd-api.ts` (with the IndexedDB offline queue), `zd-charts.ts`.
- ✅ Page guards, `?next=` redirect, old-path redirects (`/m/*`, `/Name.html`).
- ✅ Login screens respond (fixed: React was overwriting the screen's state).
- ✅ Public pages and both login pages at 390px and 1440px: content shows, console clean, no sideways scroll.
- ✅ Typecheck, lint, 29 unit tests, production build.
- ⚠️ **Not verified — needs Docker Desktop (emulator) running:**
  - ⬜ Sign in as super admin and as a collector in the browser end to end.
  - ⬜ Open every admin section and sub-tab; run one 3-dot action; figures change; console clean; no sideways scroll at 390 and 1440.
  - ⬜ Collector: record a collection, then hand in cash, at 390 and 1440.
  - ⬜ Offline: collect with the network off, go back online, the queue clears and the total goes up.
  - ⬜ Page guards by role (collector cannot open `/admin`, admin cannot open `/collector`).
  - ⬜ Side-by-side DOM/visual comparison with the PHP pages (the PHP parity containers were deleted).
  - ⬜ Charts: hover and tap markers on each chart.
- ⬜ Admin view is one 367 KB file (about 4 min to compile); split into smaller typed components later.
- ⬜ Generated views still use `// @ts-nocheck`; type them properly later.
- ⬜ `scripts/smoke.mjs` sign-in steps only pass with the emulator seeded.

## Phase 6 — Deploy, remove PHP, update docs
- ✅ PHP app removed from the tree (`app/`, `views/`, `public/`, `database/`, `docker/`, Dockerfile, root compose, cPanel deploy workflow, the one-off view converter). It is in git history before the "Remove the PHP app" commit.
- ✅ `.github/workflows/ci.yml`: typecheck, lint and unit tests on every push.
- ✅ Docs rewritten for the new stack: `CLAUDE.md`, `README.md`, `project_guide.md` (including Vercel and Firebase steps), `design_architecture.md` §1, `context.md` status, `mobile_responsiveness.md`, `web/README.md`.
- ⬜ Vercel project: import the repo, Root Directory `web`, set the environment variables (steps are in `project_guide.md`). Needs your Vercel account.
- ⬜ Domain and HTTPS.
- ⬜ Production hardening: change the seeded demo passwords and PINs, no `APP_DEBUG`, secure cookies confirmed on the live site.
- ⬜ Docs were written without a signed-in run of the app; recheck the commands and routes once Docker is up.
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
- Docker Desktop's engine did not start on this machine, so nothing that needs the Firestore emulator could be run in the last session.

---

## Order to finish (what to do next)
1. Get Docker Desktop's engine running, then `npm run emulator` and `npm run seed` (in `web/`). Unblocks everything in Phase 5 below.
2. **Phase 5 verification** — signed-in admin and collector checks, offline queue, role guards, charts (the ⬜ items under Phase 5).
3. **Phase 3 leftovers** — the message-secret test and the `listMessages` comment.
4. **Phase 6 deploy** — Firebase key, publish rules and indexes, Vercel project and variables, domain, change demo passwords.
5. **Clean-up** — type the generated views, split the admin view, delete the old staff photo.

There are no phases after 6. All seven (0 to 6) have been started; what remains is the unchecked and unfinished items listed above.
