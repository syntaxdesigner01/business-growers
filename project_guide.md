# Project guide

How to run, change and grow this project. Read `context.md` for the business and `design_architecture.md` for the UI system.

## Stack

- **PHP 8.3** (no framework, no Composer packages yet) behind **Apache**.
- **MySQL 8.4**.
- **Front end:** `views/*.html` design components rendered in the browser by `public/assets/js/dc-lite.js`, a dependency-free runtime of about 300 lines. One responsive view per page. No build step.
- **Docker Compose** for local development.

## Folder layout

```
business-growers/
├── app/
│   ├── bootstrap.php     PSR-4 autoloader for App\, .env loading, error handling, Lagos time
│   ├── routes.php        URL → view map, with the sign-in guards
│   ├── api.php           every /api endpoint → controller method
│   ├── View.php          splits a view file, rewrites links/images, caches, prints the page
│   ├── Api/              one controller per area; thin, they just guard and delegate
│   ├── Service/          the business rules: savings, packages, loans, withdrawals, remittance, sync
│   ├── Repository/       read queries, shaped for the screens that use them
│   ├── Auth/             sign-in, sessions, CSRF, the role_permissions checks
│   ├── Http/             Request, Response, Router, HttpException
│   └── Support/          Database (PDO), Ids, Settings, Audit
├── views/                the 8 screens (*.html): edit these to change the UI
│   └── partials/         shared fragments a view pulls in with <!--include:name-->
├── public/               web root (the only folder Apache serves)
│   ├── index.php         front controller: /api, /health, guards, old-path redirects, render
│   ├── .htaccess         fallback routing for non-docker Apache hosts
│   └── assets/
│       ├── js/
│       │   ├── dc-lite.js     the render engine
│       │   ├── zd-api.js      window.ZD: HTTP calls, formatters, the collector's offline queue
│       │   └── zd-charts.js   window.ZD.charts: the stateless SVG chart builders
│       └── css/
│           ├── app.css        the page shell (resets, #app sizing)
│           ├── base.css       classes shared by 2+ pages
│           └── pages/<View>.css   that page's own classes — no view has inline CSS
├── database/
│   ├── schema.sql        all tables (runs on the first `docker compose up`) — the fresh-install path
│   ├── seed.sql          markets, staff with sign-ins, savers, two months of postings, products
│   ├── migrations/       the upgrade path for an installation that already holds data — see its README.md
│   └── migrate.php       applies pending migrations; `--status` lists them without changing anything
├── docker/apache/vhost.conf, docker/php/php.ini
├── storage/cache/        parsed-view cache (safe to delete)
├── Dockerfile, docker-compose.yml, .env.example
├── CLAUDE.md             entry point for Claude Code (imports the three docs)
├── context.md, design_architecture.md, project_guide.md
└── README.md
```


## Run it

### With Docker (recommended)
```bash
cp .env.example .env          # optional: change ports/passwords
docker compose up -d --build
open http://localhost:8080    # site
open http://localhost:8080/health
```
- MySQL is on `localhost:3307` (user `zion` / `secret`, db `zion_delight`). Use any SQL client.
- `schema.sql` and `seed.sql` only run when the DB volume is **empty**. To reset: `docker compose down -v && docker compose up -d`.
- A database that already holds data is brought to the current shape with
  `docker compose exec app php database/migrate.php` instead of a reset — see `database/migrations/README.md`.
- Code is live-mounted. Edit a view and refresh.
- Logs: `docker compose logs -f app`.

### Without Docker
```bash
php -S localhost:8080 -t public public/index.php
```
Pages work without a database. `/health` will report `database.ok: false` until MySQL is reachable through the `DB_*` env vars.

## Routes

| URL | View |
|---|---|
| `/` `/about` `/contact` `/privacy` | Main, About, Contact, Privacy |
| `/staff/login` | AdminLogin — the office (email + password) |
| `/collector/login` | CollectorLogin — field agents (phone + PIN) |
| `/admin` | Admin (admin + super admin) |
| `/collector` | Collector (phone and desktop, one view) |
| `/health` | JSON: app, PHP version, DB status |

Every page is one responsive view, so there is no `/m/...` route and no device sniffing. The old
phone paths and the old design-file links 301-redirect: `/m/about` → `/about`,
`/m/collector` → `/collector`, `/CollectorApp.html` → `/collector`, `/Admin.dc.html` → `/admin`
(see `GONE` and `MERGED_VIEWS` in `public/index.php`).

## Common tasks

**Change a screen.** Edit `views/<Name>.html`. Markup only reads values, so put the logic in `renderVals()` (see design_architecture §1). Refresh: the cache keys on file mtime.

**Style something.** No inline CSS except a style computed per row from live data (design_architecture §1a). Reuse a class from `base.css` or `pages/<View>.css` if one already does the job; otherwise add one to the page's own `public/assets/css/pages/<View>.css` (or `base.css` if it's genuinely needed on another page too) and reference it with `class="…"` in the view. Don't hand-name a `zd-h<hash>` class — those are machine-generated from the declarations they hold; change the markup, not the selector.

**Add a page.**
1. Create `views/Thing.html` in the same format (copy a small one like `Privacy.html`), including the shared responsive block in its `<helmet><style>`.
2. Add `'/thing' => ['view' => 'Thing']` to `app/routes.php` (add `'guard'` and `'login'` if it needs a signed-in user).
3. Links written as `Thing.html` inside views are rewritten to `/thing` automatically.
4. Create `public/assets/css/pages/Thing.css` for its styles — `View.php` links it automatically if the file exists.

**Reuse markup across pages.** Only when it's genuinely identical (design_architecture §1b): extract it to `views/partials/<name>.html` and pull it in with `<!--include:name-->`, parameterizing the handful of spots that differ with `{{partial:key}}` and a JSON object on the include comment. Don't do this for anything with real per-page state (an active nav item, a different link per page) — that's more parameters than the markup is worth.

**Add an image.** Drop it in `public/assets/img/` and use `/assets/img/name.jpg`.

**Debug a screen.** In the browser console, `window.__dc` is the live component: `__dc.state`, `__dc.setState({sec:'tx', sub:'ledger'})`.

## How a screen gets its data

The screens no longer hold sample data. Each component loads from the API on mount and
re-reads after every action, so the totals on screen always match the database.

```
views/Admin.html             componentDidMount → reload()
  → window.ZD (public/assets/js/zd-api.js)   GET /api/bootstrap, /api/dashboard, /api/customers, …
    → public/index.php        /api/... → app/api.php
      → app/Api/*Controller   guard the role, read the request
        → app/Service/*       the business rule (and an audit_log row)
        → app/Repository/*    the read query
```

**Writing an action.** Controllers stay thin: check the role, validate, call a service. The service
owns the rule, runs inside a transaction, and writes the audit row. A view calls it through
`this.act(...)`, which runs the call, reloads, and shows a confirmation:

```js
this.act('post' + id, () => ZD.post('/api/postings/' + id + '/approve'), 'Posting approved.');
```

**Rules that live in the services, not the screens**
- A posting is `pending` until an admin approves it; approval moves the account's balance, reversal
  moves it back. Nothing is ever deleted (`SavingsService`). A posting always names the account it
  goes into — a saver may hold several at once.
- An account opens against a product; the rate and term are snapshotted from `product_terms` at
  that moment and never change after, even if the catalogue does (`AccountService::open`).
- Closing an account at maturity pays the balance plus flat interest, with nothing deducted; closing
  it early returns the principal only, with no interest and no penalty. Rolling over carries the
  balance (plus any interest) into a fresh term with **no fee** (`AccountService::close/rollOver`).
- A withdrawal can be approved immediately, but `pay()` refuses until 48 hours have passed since the
  request — unless the account genuinely reached its end, in which case it is payable right away
  (`WithdrawalService`, `Settings::withdrawalNoticeHours()`).
- Food baskets are accounts on the `food_basket` product whose target is the basket's price
  (`packages`/`package_items` stay as the catalogue). There is no missed-day concept and no finish
  date — a saver can cover several days at once or nothing for weeks. Cash-out pays the full
  balance; there is no fee (`PackageService`).
- A group (`GroupService`) holds accounts exactly as a saver does; `group_members` is a roster, and
  a matured group account pays out once, to the group.
- A loan's rate comes from its product (4% flat for micro credit, 50% for business goal) and is
  never supplied by whoever fills the form (`LoanService`).
- A collector can only *request* a saver; the office verifies them, and opens accounts for them,
  separately (`CustomerService`).
- The collector app queues postings in IndexedDB with a reference generated on the device, so
  re-sending a batch is safe (`ZD.queue` and `SyncService`). A queued posting names its account —
  there is no daily amount or day count to carry.

## What is left

1. **SMS and email.** `MessageService` queues rows in `messages`; a worker or cron still has to send
   them once the provider is chosen. The composer's "Schedule" option is disabled until then.
2. **The public contact form** does not submit anywhere — it needs the same provider, plus the real
   office email address.
3. **Two open questions on credit**: whether business goal disburses to the vendor or reimburses the
   member, and whose KYC covers a group loan if the chair changes. Everything else about interest and
   fees is settled — see `context.md` §Things still open with the client.
4. **Production hardening.** Turn off `display_errors`, set `opcache.validate_timestamps=0`, serve
   over HTTPS with secure cookies, change the seeded passwords and PINs, and take nightly backups.

### Conventions for new PHP
- `declare(strict_types=1)`, one class per file in `app/`, PDO prepared statements only.
- Money is a whole-naira integer (`BIGINT`). Format only in the UI.
- Never hard-delete financial rows. Use status changes and reversals.
- JSON responses: `{ "ok": true, "data": … }` or `{ "ok": false, "error": "…" }` with a proper HTTP status.
- When Composer is added, move classes to PSR-4 `App\` under `app/`.

## Checks before you hand work back
- `php -l` on any PHP changed.
- `curl localhost:8080/health` → `database.ok: true` when running in Docker.
- Open every route at **390px and 1440px**. The console must be clean and the page must not scroll
  sideways: `document.documentElement.scrollWidth <= window.innerWidth + 1`. That one assertion
  catches a missed fixed width or an override that needed `!important`.
- Sign in as the super admin, open every admin section and sub-tab, and run one 3-dot action. The
  browser console must have no errors and the figures must change after the action.
- Sign in as a collector at `/collector/login`, record a collection, then hand in cash — at 390px and again at 1440px, where the same page shows the sidebar and the data tables.
- Offline: switch the network off in devtools, collect, switch it back on. The queued count should
  clear on its own and the round total should go up by what you collected.
- **Editing PHP under Docker:** this project's bind mount can serve a stale copy of a file you just
  edited. If a change seems to do nothing, `docker compose restart app`.
