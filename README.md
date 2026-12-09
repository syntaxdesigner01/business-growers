# Business Growers — Thrift & Credit Co-op

*Small small, e go gather.* A daily contribution platform for Lagos market savers: public website, admin & super-admin console, and the collector app. Every page is one responsive view — the same URL on a phone and on a desktop.

## Run locally

```bash
cp .env.example .env
docker compose up -d --build
```

| What | Where |
|---|---|
| Website | http://localhost:8080 |
| Staff login → console | http://localhost:8080/staff/login → /admin |
| Collector login → app | http://localhost:8080/collector/login → /collector |
| Health | http://localhost:8080/health |
| MySQL | localhost:3307 · db `zion_delight` · user `zion` / `secret` |

Stop: `docker compose down`. Reset the database: `docker compose down -v`.

No Docker? Run `php -S localhost:8080 -t public public/index.php`. The pages work without the DB.

## Docs
- `context.md`: the business, users and rules
- `design_architecture.md`: how the screens are built, plus design tokens, components and charts
- `project_guide.md`: setup, structure, common tasks, roadmap
- `CLAUDE.md`: entry point for Claude Code

## Signing in

The seed data creates these accounts. **Change them before anything goes live.**

| Who | Sign in at | Credentials |
|---|---|---|
| Super admin | `/staff/login` | `superadmin@businessgrowers.local` / `super12345` |
| Admin | `/staff/login` | `admin@businessgrowers.local` / `admin12345` |
| Collector | `/collector/login` | `ifunanya@businessgrowers.local` / PIN `1234` |

Savers never sign in. The public site exists to win them over; the office reaches them by SMS.
