# Business Growers — Thrift & Credit Co-op

*Small small, e go gather.* A savings and credit co-operative platform for Lagos market savers: public website, admin & super-admin console, and the collector app. Every page is one responsive view — the same URL on a phone and on a desktop.

Next.js + TypeScript at the repo root, Firestore for data, Cloudinary for photos, Vercel for hosting.

## Run locally

Docker Desktop must be running (it hosts the Firestore emulator).

```bash
npm install
cp .env.example .env.local     # then set SESSION_SECRET
npm run emulator               # Firestore emulator
npm run seed                   # demo staff, savers and two months of postings
npm run dev
```

| What | Where |
|---|---|
| Website | http://localhost:3000 |
| Super admin login → console | /admin/login → /admin |
| Staff login → console | /staff/login → /admin |
| Collector login → app | /collector/login → /collector |
| Health | /health |

Stop the emulator with `npm run emulator:stop`.

## Docs
- [`context.md`](docs/context.md): the business, users and rules
- [`design_architecture.md`](docs/design_architecture.md): how the screens are built, plus design tokens, components and charts
- [`project_guide.md`](docs/project_guide.md): setup, structure, common tasks, deploying
- [`mobile_responsiveness.md`](docs/mobile_responsiveness.md): how the console was made to fit a phone
- [`list.md`](docs/list.md): what is done and what is still open
- [`milestones.md`](docs/milestones.md): progress on the 31-day card rebuild
- [`concerns.md`](docs/concerns.md): things parked on purpose, to deal with later
- [`CLAUDE.md`](docs/CLAUDE.md): entry point for Claude Code

## Signing in

The seed data creates these accounts. **Change them before anything goes live.**

**A door each.** A role may only sign in through its own; offered at another it is turned away
and told where to go.

| Who | Sign in at | Credentials |
|---|---|---|
| Super admin | `/admin/login` | `superadmin@businessgrowers.local` / `super12345` |
| Admin | `/staff/login` | `admin@businessgrowers.local` / `admin12345` |
| Collector | `/collector/login` | `ifunanya@businessgrowers.local` / `Collect0r!` |

Savers never sign in. The public site exists to win them over; the office reaches them by SMS and email.

### Your own super admin

The demo accounts are for the emulator only. To make a real one, put the details in `.env.local`:

```
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=something-long
ADMIN_NAME=Your Name
ADMIN_PHONE=            # optional
```

**Node 24** (`.nvmrc`) — `nvm use` first, or the `.ts` scripts stop with a note telling
you so. Then `npm run bootstrap:admin`, and sign in at `/admin/login`. That writes to the emulator. For the
real project, run `npm run firebase:connect` first (see `docs/project_guide.md`) and then
`npm run bootstrap:admin:live` — it reads the service account from `.env.firebase.local` and
ignores `FIRESTORE_EMULATOR_HOST`. It names the project before writing, so you can check.
Running it again resets that account's password and signs out its open sessions, which is the way
back in if the password is lost. The app itself never reads these settings, so you can clear them
once you are in.
