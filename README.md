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
- [`CLAUDE.md`](docs/CLAUDE.md): entry point for Claude Code

## Signing in

The seed data creates these accounts. **Change them before anything goes live.**

| Who | Sign in at | Credentials |
|---|---|---|
| Super admin | `/staff/login` | `superadmin@businessgrowers.local` / `super12345` |
| Admin | `/staff/login` | `admin@businessgrowers.local` / `admin12345` |
| Collector | `/collector/login` | `ifunanya@businessgrowers.local` / PIN `1234` |

Savers never sign in. The public site exists to win them over; the office reaches them by SMS and email.
