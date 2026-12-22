# Business Growers — notes for Claude Code

A savings and credit co-operative platform for Lagos market savers, built around a **31-day daily contribution card**: a saver picks a daily amount, a collector marks boxes, and the co-op keeps one day's amount per card. Loans (micro credit, business goal) sit alongside it. A public site, an admin console and a collector app. **Next.js 16 + TypeScript**, data in **Firestore**, photos on **Cloudinary**, hosted on **Vercel**. The app is at the repo root. (It was converted from a PHP + MySQL app; that code is gone from the tree but is in git history before the "Remove the PHP app" commit.)

@context.md
@design_architecture.md
@project_guide.md

## Quick rules
- Run: `npm install && npm run emulator && npm run seed && npm run dev`, then http://localhost:3000. The emulator needs Docker Desktop running.
- Screens are `components/views/*.tsx`. They were generated from the old design files and keep the dc-lite shape: a logic class with `renderVals()` plus a read-only template. Keep logic in `renderVals()`, keep the markup read-only.
- **No inline CSS.** Every style is a class from `public/assets/css/base.css` (shared) or `public/assets/css/pages/<View>.css` (page-only) — the only exception is a style computed per row from live data (a status color, a bar width). See design_architecture.md §1a.
- Shared, state-free browser code lives in `lib/client/` (`zd-api.ts` is `window.ZD`, `zd-charts.ts` is `ZD.charts`, `dc.tsx` is the runtime). Logic that needs `this.state` stays in the view.
- Screens read data through `window.ZD` and the JSON API (`app/api/[...path]`, routed by `lib/server/api/routes.ts`). Business rules go in `lib/server/services`, reads in `lib/server/repositories`, and handlers stay thin.
- Every write action records an `audit_log` row. Actions call `this.act(...)`, which reloads the screen.
- Every page is ONE responsive view — no separate phone page. The phone layout is the base; the desktop diff is a single `@media (min-width:900px)` block in the page's stylesheet. See design_architecture.md §5.
- Keep the look: public pages and sign-in pages are black, gold & white (tokens `--brand-gold` etc. in base.css; dark ink `#1A1205` on gold, never white). Admin and collector are still green & white until migrated (phase 2). Fonts: Outfit + Fraunces + Caveat, white text on green buttons, no header shadow or underline, nowrap tables, 3-dot row menus, every chart has a hover/tap marker.
- Money is integer naira. IDs and references are always system-generated. Never hard-delete financial records.
- The spine is `customers → cards → postings`. A card is 31 boxes at a fixed daily amount; a saver may hold several at once, and a posting always names which card and **how many days** it covers. The amount is computed server-side as `days × dailyAmount`, never taken from the device. Boxes fill on approval. See `context.md` §The card.
- **The co-op keeps one day's amount per card** that has at least one box filled — taken when the card completes, or when the saver withdraws, whichever comes first, and written once to `commissions/{cardId}`. Savings earn no interest. Withdrawal notice is 2 days (`settings.withdrawal_notice_days`), waivable by a super admin.
- Stored messages never hold a PIN or reset link: `queueEmail` stores `[hidden]` in their place.
- **Finance** (super admin only) is the books: a saver's collection is a liability, not income — the
  co-op's only income is the day kept per card plus loan interest, less expenses. The accounting
  model is `lib/server/finance/entries.ts` (one `EntryKind` per money event, a signed effects table);
  reads are range-capped (92 days) and derived in memory, not a precomputed ledger. See
  `lib/server/repositories/finance.ts` and the section comment at the top of `entries.ts` before
  touching any money total.
- Staff and saver photos are private Cloudinary assets served only through `/api/photos/…` to signed-in staff. Never commit a photo, `.env*` file or key file.
- After changes: `npm run typecheck`, `npm run lint`, `npm test`, and open every route at 390px and 1440px with a clean console (`node scripts/smoke.mjs`). See "Checks" in project_guide.md.
- Demo sign-ins are in README.md.
- What is still open is tracked in `list.md`. The card rebuild's progress is tracked in `milestones.md` — read it before starting work, tick a box only when its checks actually pass. Decisions parked on purpose are in `concerns.md`.
