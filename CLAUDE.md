# Business Growers — notes for Claude Code

A savings and credit co-operative platform for Lagos market savers, built around eight products (individual savings, group savings, business goal, fixed savings, target savings, fixed deposit, micro credit, food baskets) — **not** an ajo/esusu daily-contribution scheme, no 30-day cycle, no agreed daily amount. A public site, an admin console and a collector app. **Next.js 16 + TypeScript**, data in **Firestore**, photos on **Cloudinary**, hosted on **Vercel**. The app lives in `web/`. (It was converted from a PHP + MySQL app; that code is gone from the tree but is in git history before the "Remove the PHP app" commit.)

@context.md
@design_architecture.md
@project_guide.md

## Quick rules
- Run: `cd web && npm install && npm run emulator && npm run seed && npm run dev`, then http://localhost:3000. The emulator needs Docker Desktop running.
- Screens are `web/components/views/*.tsx`. They were generated from the old design files and keep the dc-lite shape: a logic class with `renderVals()` plus a read-only template. Keep logic in `renderVals()`, keep the markup read-only.
- **No inline CSS.** Every style is a class from `web/public/assets/css/base.css` (shared) or `web/public/assets/css/pages/<View>.css` (page-only) — the only exception is a style computed per row from live data (a status color, a bar width). See design_architecture.md §1a.
- Shared, state-free browser code lives in `web/lib/client/` (`zd-api.ts` is `window.ZD`, `zd-charts.ts` is `ZD.charts`, `dc.tsx` is the runtime). Logic that needs `this.state` stays in the view.
- Screens read data through `window.ZD` and the JSON API (`web/app/api/[...path]`, routed by `web/lib/server/api/routes.ts`). Business rules go in `lib/server/services`, reads in `lib/server/repositories`, and handlers stay thin.
- Every write action records an `audit_log` row. Actions call `this.act(...)`, which reloads the screen.
- Every page is ONE responsive view — no separate phone page. The phone layout is the base; the desktop diff is a single `@media (min-width:900px)` block in the page's stylesheet. See design_architecture.md §5.
- Keep the look: public pages and sign-in pages are black, gold & white (tokens `--brand-gold` etc. in base.css; dark ink `#1A1205` on gold, never white). Admin and collector are still green & white until migrated. Fonts: Outfit + Fraunces + Caveat, white text on green buttons, no header shadow or underline, nowrap tables, 3-dot row menus, every chart has a hover/tap marker.
- Money is integer naira. IDs and references are always system-generated. Never hard-delete financial records.
- The spine is `products → accounts → postings`. A saver may hold several accounts at once; a posting always names which one. Rates are flat for the whole term, snapshotted onto the account at opening, and never editable after — see `context.md` §Products, accounts and groups.
- **No fees anywhere** except the SMS alert credit. A payout is the balance plus interest, nothing deducted. Withdrawal notice is 48 hours (`settings.withdrawal_notice_hours`); an immediate payout only happens when the account actually reached its end.
- Stored messages never hold a PIN or reset link: `queueEmail` stores `[hidden]` in their place.
- Staff and saver photos are private Cloudinary assets served only through `/api/photos/…` to signed-in staff. Never commit a photo, `.env*` file or key file.
- After changes: `npm run typecheck`, `npm run lint`, `npm test`, and open every route at 390px and 1440px with a clean console (`node scripts/smoke.mjs`). See "Checks" in project_guide.md.
- Demo sign-ins are in README.md.
- What is still open is tracked in `list.md`.
