# Project guide

How to run, change, check and deploy this project. Read `context.md` for the business and `design_architecture.md` for the UI system. Open work is in `list.md`.

## Stack

- **Next.js 16** (App Router, Turbopack), **React 19**, strict **TypeScript**.
- **Firestore** through `firebase-admin`, server side only — the browser never talks to Firebase. Rules refuse all browser access.
- **Cloudinary** for saver and staff photos (private, served through the API).
- **Custom sign-in** (no Firebase Auth): every role by email + password (8+ characters, upper and
  lower case, a number and a symbol — `assertStrongPassword` in `lib/server/auth/password.ts`);
  sessions, CSRF, role permissions.
- **Vercel** for hosting. **Docker** only for the local Firestore emulator.
- vitest, eslint, zod, nodemailer (mail is queued until SMTP is set), playwright-core for the browser smoke check.

## Folder layout

```
business-growers/
├── app/                      routes: pages, /api/[...path], /health, login/logout/session
├── components/
│   ├── views/*.tsx           the 8 screens (generated from the old design files, now edited by hand)
│   ├── site/                 the black, gold and white marketing pieces shared by Home, About, Contact and Privacy
│   ├── screens.tsx           client-only wrappers for the signed-in screens and sign-in forms
│   └── PageStyles.tsx        links a view's stylesheet
├── lib/
│   ├── client/               dc.tsx (runtime), zd-api.ts (window.ZD + offline queue), zd-charts.ts, geo.ts
│   └── server/               api/ (routes), services/ (business rules), repositories/ (reads), data/
│                             (store, tx), auth/, mail/, photos/, ids, interest, audit, env, pages.ts (guards)
├── public/assets/            css/ (app.css, base.css, site.css, pages/<View>.css) and img/
├── scripts/                  seed.ts + seed-data.ts + seed-fixture.json, firebase.mjs, smoke.mjs
├── tests/                    unit tests, and *.emulator.test.ts that need the emulator
├── emulator/ + docker-compose.yml   Firestore emulator
├── firestore.rules, firestore.indexes.json, firebase.json
├── .env.example
├── docs/                     every Markdown note except the README
│   ├── context.md, design_architecture.md, project_guide.md, mobile_responsiveness.md
│   ├── list.md               done / not done / not verified
│   └── CLAUDE.md, AGENTS.md  instructions for Claude Code and other coding agents
├── README.md
└── .github/workflows/ci.yml  typecheck, lint and unit tests on push
```

## Run it

```bash
npm install
cp .env.example .env.local        # set SESSION_SECRET (32+ random characters)
npm run emulator                  # needs Docker Desktop
npm run seed
npm run dev                       # http://localhost:3000
```

`npm run seed` **resets** the emulator: it clears the collections the app owns, then writes the
demo data. That includes the staff collection, so the super admin `npm run bootstrap:admin`
made from your `ADMIN_EMAIL` goes with it — the seed puts that account straight back
afterwards whenever those settings are still in `.env.local`. Sign-ins are in `README.md`.

**Reading the emails the app sends, without a real mail provider.** `npm run emulator` also
starts [Mailpit](https://mailpit.axllent.org) — a fake SMTP server that keeps everything on this
machine. Uncomment the four `MAIL_*` lines under "Local development: a fake mail server" in
`.env.local` (copied from `.env.example`), restart `npm run dev`, and every password reset,
collector welcome and saver notice lands at http://localhost:8025 instead of a real inbox. Swap
to a real provider later (Zoho, Google Workspace, your own SMTP) by changing only those `MAIL_*`
values — the app code never knows the difference.

## Routes

| URL | Screen |
|---|---|
| `/` `/about` `/contact` `/privacy` | Public pages (rendered on the server) |
| `/admin/login` | Super admin sign-in |
| `/staff/login` | Admin sign-in |
| `/collector/login` | Collector sign-in |
| `/admin` | Admin & super admin console |
| `/collector` | Collector app (phone and desktop, one view) |
| `/health` | JSON: app and database status |
| `/api/...` | The JSON API, `{ ok: true, data }` or `{ ok: false, error }` |

Signed-out visits to `/admin` or `/collector` redirect to the right login with `?next=`; a signed-in user is sent away from a login page. The old PHP-era paths (`/m/*`, `/Name.html`, `/Name.dc.html`) redirect permanently (`next.config.ts`).

## Common tasks

**Change a screen.** Edit `components/views/<Name>.tsx`. Put logic in `renderVals()`; the template only reads. Styles go in `public/assets/css/pages/<Name>.css`.

**Add an API endpoint.** Add it to `lib/server/api/routes.ts`: check the role, validate with zod, call a service. The service owns the rule, runs in a transaction (`data/tx.ts`) and writes an audit row.

**Add a page.** Create `app/<route>/page.tsx` (use `requireRole` from `lib/server/pages.ts` if it needs sign-in), a view in `components/views/`, and its stylesheet.

**Debug a screen.** In the browser console, `window.__dc` is the live component: `__dc.state`, `__dc.setState({ sec: 'tx', sub: 'ledger' })`.

## Rules that live in the services, not the screens

- A posting is `pending` until an admin approves it; approval fills the card's boxes, reversal empties them again. Nothing is ever deleted. A posting always names the card it fills and **how many days** it covers; the amount is `days × dailyAmount`, computed by the server.
- A card opens with a daily amount (minimum ₦200) that never changes for that card. A saver may hold several cards at once.
- Filling box 31 takes one day's amount as commission, leaves 30 days payable on the card, and **rolls** into a fresh card automatically. A payment with more days than boxes left spills into the new card.
- A card is charged **once**, ever: at completion, or at withdrawal if the saver takes the money first. `commissions/{cardId}` is keyed by the card so it cannot happen twice. Savings earn no interest.
- A withdrawal may be whole or partial; what is available is paid in, less commission, less what was already taken. Paying is refused until 2 days after the request unless a super admin waives the notice.
- A loan's rate comes from settings (4% micro credit, 50% business goal), snapshotted onto the loan, never typed into the form.
- A collector can only *request* a saver; the office verifies and opens cards.
- The collector app queues postings in IndexedDB with a reference generated on the device, so re-sending a batch is safe.
- Stored messages redact PINs and reset links (`[hidden]`).

## Checks before you hand work back

```bash
npm run typecheck
npm run lint
npm test                    # unit tests
npm run test:emulator       # money, auth, messages, photos rules (emulator must be running)
npm run build
node scripts/smoke.mjs      # every route at 390px and 1440px against a running server
BROWSER=chrome npm run e2e # every journey end to end, against the seeded emulator
```

- The smoke check needs the app running (`BASE` defaults to http://localhost:3123; pass another URL as an argument), and for the signed-in screens the emulator seeded. It drives Microsoft Edge.
- `npm run e2e` ([scripts/e2e.mjs](../scripts/e2e.mjs)) is the end-to-end suite: every journey
  the co-op runs, including the Finance section (the books, the stream and its export, expenses,
  salaries, the cash book and reconciliation, loan aging and dormant money), about 16 minutes.
  It needs the emulator seeded and the app running on port 3123,
  and it **writes** — savers, cards, postings, loans — so re-seed afterwards. Sign-in always goes
  through the real form; after that each journey drives the console's own handlers where a person
  would click and `window.ZD` where the point is the rule rather than the button.
- `node --env-file=.env.local scripts/live-check.mjs` is the same idea against the live site, and
  is strictly **read-only**: it signs in as the super admin and reads, creating nothing. Run it
  after a deploy. Never point `e2e.mjs` at production.
- The console must be clean and no page may scroll sideways: `document.documentElement.scrollWidth <= window.innerWidth + 1`.
- Sign in as the super admin, open every admin section and sub-tab, and run one 3-dot action; the figures must change.
- Sign in as a collector, record a collection, then hand in cash — at 390px and 1440px.
- Offline: switch the network off in devtools, collect, switch it back on. The queued count clears on its own and the round total goes up.
- `npm run test:emulator -- photos.live` talks to the real Cloudinary account; it needs the `CLOUDINARY_*` values.

## Connecting the real Firebase project

1. Firebase console → create the Firestore database (Native mode, production mode; the location cannot change later).
2. Project settings → Service accounts → **Generate new private key**.
3. `npm run firebase:connect -- "C:\path\to\key.json"`, then delete the downloaded file.
4. `npm run firebase:check`, then `npm run firebase:rules` (publishes rules that refuse all browser access).
5. Publish `firestore.indexes.json` (Firebase console or `firebase deploy --only firestore:indexes`). Queries fail until the composite indexes exist.
6. **`npm run bootstrap:config:live`** — writes the two collections a real project cannot work
   without: `role_permissions` and `settings`. `can()` fails closed, so until the matrix is there
   **a collector cannot post a collection and an admin cannot approve a payout** — only a super
   admin can do anything. Safe to re-run: it fills in what is missing and leaves changed figures
   alone (`--reset-permissions` puts the matrix back).
7. `npm run bootstrap:admin:live` — the first super admin, from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
8. Then, from the console: the markets each collector walks (*Settings → Markets setup*), then
   staff, then savers and their cards. A saver cannot be onboarded before a market exists.

`npm run seed` is for the emulator only and refuses to run anywhere else: it carries the demo
passwords the README documents, and it now **clears** the collections it owns before writing.

## Deploying to Vercel

1. Import the git repo in Vercel and leave **Root Directory** empty (the app is the repo root). Framework: Next.js (detected).
2. Environment variables (Project → Settings → Environment Variables), the same names as `.env.example`:
   - `SESSION_SECRET` (32+ random characters), `APP_URL` (the public address)
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` — and **no** `FIRESTORE_EMULATOR_HOST`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `MAIL_*` once SMTP is chosen (blank keeps messages queued and unsent)
   - never `APP_DEBUG`
3. Deploy, then open `/health`: it should report the database as reachable.
4. Change the seeded passwords and PINs before real use, serve only over HTTPS, and add the domain in Vercel.

## What is left
See `list.md`. In short: SMS and email sending (a provider is not chosen), the public contact form (not wired), the two open credit questions in `context.md`, publishing indexes and rules to the real Firebase project, and production hardening.

## Conventions
- TypeScript strict; one concern per file; zod for input; no raw errors to the browser unless `APP_DEBUG`.
- Money is a whole-naira integer. Format only in the UI.
- Never hard-delete financial records. Use status changes and reversals.
- Dates are Lagos-time strings (`Africa/Lagos`).
