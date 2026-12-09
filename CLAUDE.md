# Business Growers — notes for Claude Code

A savings and credit co-operative platform for Lagos market savers, built around eight products (individual savings, group savings, business goal, fixed savings, target savings, fixed deposit, micro credit, food baskets) — **not** an ajo/esusu daily-contribution scheme, no 30-day cycle, no agreed daily amount. A public site, an admin console and a collector app. PHP 8.3 + MySQL 8.4 in Docker. The UI is `views/*.html` design components rendered by `public/assets/js/dc-lite.js`, styled entirely from `public/assets/css/` — no inline CSS.

@context.md
@design_architecture.md
@project_guide.md

## Quick rules
- Run: `docker compose up -d --build`, then http://localhost:8080. Without Docker: `php -S localhost:8080 -t public public/index.php`.
- UI changes go in `views/*.html`. Keep logic in `renderVals()` and keep the markup read-only.
- **No inline CSS.** Every style is a class from `public/assets/css/base.css` (shared) or
  `public/assets/css/pages/<View>.css` (page-only) — the only exception is a style computed per row
  from live data (a status color, a bar width), which genuinely has to be inline. See design_architecture.md §1a.
- Shared, state-free JS (formatters, chart builders) lives in `public/assets/js/zd-api.js` and
  `zd-charts.js` as `window.ZD` / `window.ZD.charts`. Logic that needs `this.state` stays in the view.
- Genuinely identical markup across views can be factored into `views/partials/` and pulled in with
  `<!--include:name-->` — but only when it's boring; don't templatize something with real per-page
  state (an active nav item, a different link). See design_architecture.md §1b.
- Screens read the database through `window.ZD` and the JSON API. Put business rules in `app/Service`,
  read queries in `app/Repository`, and keep controllers thin.
- Every write action records an `audit_log` row. Actions call `this.act(...)`, which reloads the screen.
- Every page is ONE responsive view — no separate phone page, no `/m/...` route. The phone layout
  is the base (inline styles); the desktop diff is a single `@media (min-width:900px)` block in the
  view's page stylesheet. Spacing and type scale with `clamp()`. See design_architecture.md §5.
- Keep the look: green & white, Outfit + Fraunces + Caveat, white text on green buttons, no header shadow or underline, nowrap tables, 3-dot row menus, every chart has a hover/tap marker.
- Money is integer naira. IDs and references are always system-generated. Never hard-delete financial records.
- The spine is `products → accounts → postings`. A saver may hold several accounts at once; a posting always names which one. Rates are flat for the whole term, snapshotted onto the account at opening, and never editable after — see `context.md` §Products, accounts and groups.
- **No fees anywhere** except the SMS alert credit. A payout is the balance plus interest, nothing deducted. Withdrawal notice is 48 hours (`settings.withdrawal_notice_hours`); an immediate payout only happens when the account actually reached its end (term served, or target/basket price met) — otherwise it waits the 48 hours, same as an early exit. Food baskets have no finish date and no missed-day concept: progress is money against the price.
- After changes, open every route and check the console is clean (see "Checks" in project_guide.md).
- Demo sign-ins are in README.md. Editing PHP under Docker may need `docker compose restart app`.
