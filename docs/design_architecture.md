# Design architecture

How the screens are built and styled, so new work looks and behaves the same. Business rules are in `context.md`, and how to run and extend the project is in `project_guide.md`.

## 1. How a page is put together

```
app/admin/page.tsx  ──►  components/views/Admin.tsx  ──►  logic class + template, rendered by lib/client/dc.tsx
```

Each screen is one file in `components/views/`. It has two parts, kept from the old design-component format so the screens did not have to be rewritten:

```tsx
class Component extends DCLogic {                 // the logic
  constructor(props) { super(props); this.state = { … }; }
  renderVals() { return { …everything the markup reads… }; }
}
export default createView(Component, (v) => (<>…markup reading v.*…</>), "/staff/login");
```

The files were generated from the original `.html` design files by a one-off converter (now in git history) and are edited by hand from here on. They start with `// @ts-nocheck`; typing them properly is open work (`list.md`).

`lib/client/dc.tsx` is the runtime. `DCLogic` is a React class component whose `setState` merges synchronously and re-renders through a hook in `createView`. It keeps its own state: React copies its (never updated) state onto a class instance before each render, so the accessor on `state` ignores that copy after the first render. Helpers `S, A, B, T, E, L, V, C, R` mirror the old template holes (text, whole-attribute values, booleans, `sc-if`, handlers, lists, controlled inputs, refs).

Public pages (`/`, `/about`, `/contact`, `/privacy`) are rendered on the server and hydrated. The signed-in screens and the sign-in forms are built in the browser only (`components/screens.tsx`, `dynamic(..., { ssr: false })`): they read the clock, the device and local storage.

**The console keeps itself up to date.** `Admin.tsx` asks `GET /api/pulse` every 60 seconds —
count aggregates and one timestamp — and only runs a full `reload()` when that answer changes.
Polling `reload()` itself would be the obvious thing and the wrong one: it is ten endpoints which
between them read most of the database whole, several times per pass, so on a console left open
all day it is not a refresh, it is a bill. The tick holds off while a dialog or row menu is open,
while an action is saving, and while the tab is in the background; coming back to the tab checks
immediately. A background pass never writes `apiError` — a refresh nobody asked for has no
business reporting its own failure over the message an operator was meant to read.

Page guards live in the route files (`lib/server/pages.ts`: `requireRole`, `skipIfSignedIn`); the browser also sends a 401 back to the right login (`ZD.loginPath`).


### 1a. Where CSS and JS live

Nothing in a view is inline CSS. `app/layout.tsx` links `app.css` and `base.css`, and `PageStyles` links the page's own sheet, in this order:

```
/assets/css/app.css              the page shell: resets, #app sizing — rarely touched
/assets/css/base.css             shared classes: used on 2+ pages (zd-flex, zd-col, zd-th, zd-card, …)
/assets/css/pages/<View>.css     that view's own classes, plus what used to be its inline `<style>` block
```

A view's markup only ever carries `class="…"`. The one exception is a style that is **computed per
row in JS** — a status pill's color, a chart bar's width — written with `style="{{row.style}}"` or
`style="color: {{fg}}"`. That has to stay inline: a CSS class can't express a value that changes with
the data, and `renderVals()` has no way to pick a class based on live state either. Everything else —
every layout, every color, every fixed size — is a class.

Most class names in `pages/*.css` are hand-named (`zd-card`, `zd-pill`, `zd-th`). The rest —
hundreds of once-off layout combinations across a console the size of Admin — are named
`zd-h<hash>`, a short hash of their own declarations. That's a machine-generated name, not a
hand-written one, and it's deterministic: the same declarations always produce the same class, so
regenerating the stylesheet from the views (see the migration note below) reproduces it exactly.
Don't hand-edit a `zd-h*` rule's selector; if the content needs to change, change the view's markup
and the right class follows.

`lib/client/`: `dc.tsx` is the render runtime. `zd-api.ts` is `window.ZD` — HTTP calls, formatters (`ZD.money`, `ZD.date`,
`ZD.initials`, …), and the collector's offline queue; every view loads it. `zd-charts.ts` is
`window.ZD.charts` — the hand-built SVG chart shapes (`bars`, `donut`, `rings`) that don't depend on
component state. A chart builder that *does* need state (a hover index held in `this.state`, a reset
bound to `this.setState`) stays in the view's own logic block instead — `chArea`, `chFancy` and
`chPair` in Admin's logic are like that, and each starts from `ZD.charts.CH0`, the shared default
shape, the same way the state-free builders do.

### 1b. Shared markup

The old PHP `<!--include:name-->` partials are gone. The public pages' footer is still written out in each page's view; if it is ever shared, make it an ordinary React component rather than a template include. Only share markup that is genuinely identical — the admin sidebar nav and the public top nav carry real per-page state (which item is active, an on-page anchor versus a cross-page link) and are better left where they are.


### Template language (the original dc-lite format)

The views are React now, but the template was converted one to one: `{{x}}` became `{S(v.x)}`, `<sc-if>` became `T(v.x) ? … : null`, `<sc-for>` became `.map`. The rules below still describe how a screen is meant to be written.

| Syntax | Meaning |
|---|---|
| `{{name}}`, `{{row.amount}}` | Insert a value. In an attribute, a hole that fills the whole attribute passes the raw value (function, bool, number). |
| `<sc-if value="{{flag}}">…</sc-if>` | Render the children when the value is truthy. |
| `<sc-for list="{{rows}}" as="r">…</sc-for>` | Loop. Inside it, `{{r.x}}` and `{{$index}}` work. |
| `onClick="{{fn}}"`, `onChange`, `onInput`, `onFocus`, `onBlur`, `onKeyDown`, `onMouseMove`, `onMouseEnter`, `onMouseLeave`, … | Events. `onChange` on text inputs fires on every keystroke, as in React. |
| `value="{{v}}"` / `checked="{{b}}"` | Controlled inputs, set as properties. A literal `value="x"` is only the starting value. |
| `ref="{{fn}}"` | Called with the element after render (used for scroll and IntersectionObserver animations). |
| `hint-*` attributes | Editor-only hints, ignored. |

**Rules of the format:**
- **No logic in markup.** Every computed string, list and handler is built in `renderVals()`. The markup only reads.
- **No inline CSS**, with one exception: a style computed per row from live data (`style="{{row.style}}"`, `style="color: {{fg}}"`) stays inline, because a class can't express a value that changes with the data. Every static style is a class — see §1a.
- **State lives in the component** (`this.state`). Data comes from the API: `componentDidMount` loads it into `this.state.api`, and `renderVals()` shapes it for the markup. Write actions go through `this.act(...)`, which calls PHP, reloads, and shows a confirmation.
- `componentDidMount`, `componentDidUpdate` and `componentWillUnmount` are available (Main/Mobile use them for count-up stats).

**`componentDidUpdate` receives no usable previous state.** `DCLogic` keeps its own state and
bypasses React's (`get state()` returns `this.__state`), so the `prevState` React passes is the
object built in the constructor and it never advances. A guard written in the React idiom —
`if (prevState.date !== this.state.date) refetch()` — is therefore not comparing with the previous
value but with the *first* one, which does not mean "never fires": it means "fires forever once you
move off the initial value". Admin's Finance reads were refetching on every render because of it.
Keep what you need to compare on the instance instead (`Admin.tsx`'s `watched()` / `this.was`), and
take no arguments, so nobody is tempted by them again.

## 2. Design tokens

All values below are the ones actually used across the views.

### Colour

| Token | Hex | Use |
|---|---|---|
| `ink` | `#0B1F3A` | Headings, main text, dark navy buttons on the public site |
| `green-900` | `#0E5E3F` | Deep brand green: hero overlays, KYC panel, active pills |
| `green-700` | `#1C8236` | **Primary button background (text always white)** |
| `green-600` | `#1F8A3B` | Links, active nav text, chart lines/strokes |
| `green-500` | `#3DB54A` | Bright accent, chart fills, "paid" dots, rings |
| `green-100` | `#E3F4E6` | Soft green chips/badges, icon tiles |
| `green-150` | `#CFE8D6` | Borders on green-tinted surfaces |
| `green-50` | `#F4FBF5` / `#F4F7F5` | App backgrounds (admin canvas, collector screens) |
| `slate-700` | `#334155` | Body text in tables |
| `slate-600` | `#475569` | Secondary text |
| `slate-500` | `#64748B` | Muted labels, axis text |
| `slate-400` | `#94A3B8` | Placeholders, disabled |
| `line` | `#DDE3EA` / `#E5E9EF` / `#EEF1F4` | Borders, dividers, grid lines (dark → light) |
| `surface-2` | `#F4F6F8` / `#F1F4F7` | Input backgrounds, segmented controls |
| `orange` | `#C2410C` on `#FFF4E5` | "Behind", "pending" and "to deliver" warnings |
| `amber` | `#F2B233` | "Behind" bars (50–80% of target) |
| `coral` | `#E2533B` | "Far behind" bars (under 50%) |
| `red` | `#B42318` | Declined, far behind, suspend/delete |
| `black` | `#262626` | Staff chart's "collected" bars (the client asked to keep black + orange there) |

The brand is **black, gold & white** (tokens in `base.css` `:root`: gold `#E3B93C`, black
`#0D0D0D`, ink `#1A1205`). **Admin and Collector were migrated in phase 2 (M10)**, so the green
table above is history — kept only to explain what the old hexes meant. What each role became:

| Was (green) | Is now | Role |
|---|---|---|
| `#0E5E3F` | `#9A7410` deep gold | brand colour as text or accent on a light ground |
| `#1C8236` | `#E3B93C` gold | primary button — **with `#1A1205` ink on it, never white** |
| `#1F8A3B` | `#9A7410` | links, active nav text |
| `#3DB54A` | `#F0C94D` | bright accent, chart fills |
| `#E3F4E6` | `#FBF3D9` soft | chips, icon tiles |
| `#CFE8D6` | `#EBD99A` line | borders on tinted surfaces |
| `#F4FBF5` `#F4F7F5` `#EEF2EF` | `#FAF7EE` cream | app backgrounds |
| `#0B1F3A` navy | `#1A1205` ink | headings and body text |
| `rgba(14,94,63,…)` | `rgba(26,18,5,…)` | image overlays |

Two rules that are easy to get wrong:

- **Gold is a light colour.** Anything gold as a background takes ink text. A selected chip or
  pill is therefore *ink with cream text*, not gold with white — deep gold behind white reaches
  only 4.3:1, which fails AA at 14px.
- **The `zd-h*` names did not change, only their values.** Those names are a hash of their own
  declarations, so strictly they drift once a colour moves; there is no generator in the repo and
  they are hand-maintained already, so renaming thousands of classes would have bought nothing.
  Treat the name as an opaque id from here on.

### Type

| Role | Font | Notes |
|---|---|---|
| Display / page titles / big numbers on heroes | **Fraunces** (serif), 400–600 | e.g. "Good morning, Admin", "Big dreams begin…" |
| UI, body, tables, numbers in cards | **Outfit** (sans), 400–800 | The default `font-family` on body |
| Handwritten accent line | **Caveat** 600–700 | The green line above titles: "Small small, e go gather" (`.zd-hand`) |

Loaded from Google Fonts in `app/layout.tsx`. Tables use `white-space: nowrap`: rows stay on one line and the table scrolls sideways if needed.

### Shape, space and depth
- Radius: pills and buttons `999px`. Cards `16–24px`. Inputs `10–12px`. Small chips `3–6px`.
- Card: white, `1px solid #E5E9EF`, radius 16–20, padding 20–24.
- Shadows: soft and coloured, never grey-black blobs.
  - Primary button: `0 10px 22px rgba(28,130,54,.35)`
  - Raised card: `0 24px 50px -12px rgba(7,23,49,.14)`
  - Green hero card: `0 18px 40px -12px rgba(14,94,63,.35)`
  - Package cards were given extra shadow on request.
- **The sticky header has no shadow and no underline** (client request). The sidebar is sticky too.

## 3. Components and patterns

| Pattern | Where | Notes |
|---|---|---|
| **Sidebar nav** with count badges | Admin, CollectorDesk | Sticky. Sections: Dashboard, Users, Cards, Transactions, Finance, Loans, Communication, Settings. Help card and profile chip at the bottom. |
| **Sub-navigation in the sidebar** | every admin section with sub-pages | The `secs` map in Admin's logic gives each section its sub-pages; `navSubs` builds `subsPeople`, `subsTx` and so on, and the section you are in is the one expanded. There is no pill tab row above the content any more — it was a second shape for the same idea, and it ran out of room as sections grew. |
| **Photo hero** | top of each admin section, collector home | Market photo + green gradient overlay, Caveat line, Fraunces title, glass "chips" with key numbers. |
| **Hub cards** | each section's Overview | Icon tile, title, one-line description, big number, chart, a 3-stat strip and 2 actions. |
| **Data table** | ledger, withdrawals, loans, remittance, savings, customers, staff | Caps header, nowrap rows, status pill, **3-dot row menu** (approve / decline / view / close / roll over…). Collector filter dropdown above. No separate View button: clicking a name opens the detail drawer. |
| **Detail drawer** | staff, customers | Slides in from the right. Edit, suspend and delete live here. |
| **Modal** | Post collection, Add customer… | Centred white card. Lists sit inline in the modal (never a dropdown clipped by it). Has an empty state. |
| **Searchable select** | loan saver picker, collector filters | Input with a search icon plus a chevron button. The list shows avatar, name, ID · market and balance, with a "1 of 20 savers match" footer. |
| **Custom state dropdown** | loan KYC | Nigerian states only, typeable. |
| **Progress panel** | loan KYC | Dark green card with a % and 7 steps (To do / Done). |
| **Bottom sheet** | CollectorApp | Collect, Hand in, Add saver flows. |
| **Bottom tab bar + FAB** | CollectorApp | Today, Savers, (+ Collect), History, Me. |
| **Quick actions** | CollectorApp home | Stacked in one column. The primary green "Collect" card is followed by lighter white cards. |

## 4. Charts (hand-built SVG, no library)

Helpers in the Admin logic: `mkWave`/`chArea` (smooth area wave), `chPair` (paired bars), `chBars`, `chDonut`/`chRings`, `chFancy`.

- **Wave/area**: 2px green line, gradient fill `#3DB54A` from ~25% to 0, light dashed grid. Used for Collections, Customers, Ledger, Remittance and SMS.
- **Paired wide bars**: pale target bar (`#CFE8D6`) next to the actual bar, with a dashed **Avg** line and a dark tag "Avg ₦64k". The Staff card colours actual bars by performance: over 80% of target = green gradient (`#1F8A3B`→`#0E5E3F`), 50–80% = amber `#F2B233`, under 50% = coral `#E2533B`. The Remittance card keeps its two colours.
- **Donut/rings**: Money flow (kept vs paid out), collector ring (% of target).
- **Markers**: every chart has a hover **and tap** marker. A vertical dashed guide, a dot on the line and a dark tooltip (`#0B1F3A`, white text, radius 8). The tooltip is clamped inside the chart. Driven by `onMouseMove`/`onClick` + state, with `onMouseLeave` to clear.
- Thin, closely spaced bars. Never wide gaps.

## 5. Responsive approach

Every page is **one view on one route**. There is no phone twin and no `/m/...` route; the same
file serves a 390px phone and a 1440px desktop.

**The phone layout is the base.** Inline styles in the markup are the phone truth. The desktop is a
diff, written as a single `@media (min-width: 900px)` block in the view's page stylesheet. 900px is
the only breakpoint in the codebase — do not add a second one without a reason.

**Three mechanisms, in order of preference:**

1. **`clamp()` inline** for anything that just scales — section padding, headline sizes.
   `padding: clamp(56px, 8vw, 120px) clamp(20px, 2.2vw, 24px)` needs no media query at all.
2. **Intrinsic layout** where it works: `flex-wrap` with a flex-basis, or
   `grid-template-columns: repeat(auto-fit, minmax(250px, 1fr))`, reflow on their own.
3. **A stylesheet class** for a real structural switch (column count, flex direction, sticky, show/hide).

**The `!important` rule.** A stylesheet cannot beat an inline declaration without it, so when a
property differs between the two layouts, *take it out of the inline style* and let the class own
both values. The one exception is show/hide, where `!important` is unavoidable:

```css
@media (max-width: 899px){ .zd-only-wide{display:none !important} }
@media (min-width: 900px){ .zd-only-narrow{display:none !important} }
```

Hiding below the breakpoint (rather than showing above it) means each element keeps its own inline
`display` on the wide side, so one pair of rules covers flex, block and table elements alike.

**Never compute a responsive class in `renderVals()`.** Layout mode must not depend on state: a
`setState` re-render would change the layout. Responsive classes are static attributes in the markup.

### The shared vocabulary

| class | phone | ≥900px |
|---|---|---|
| `zd-rail` | full width | `max-width: 1280px`, centred |
| `zd-only-narrow` / `zd-only-wide` | — | the other one is hidden (defined in `base.css`, shared by Collector and Admin) |
| `zd-head` | left aligned | centred |
| `zd-btnrow`, `zd-pair`, `zd-hero-text` | `display: contents` — the wrapper vanishes so the phone stack is untouched | becomes a flex row/column |
| `zd-cards`, `zd-methods` | stacked | `repeat(auto-fit, minmax(…, 1fr))` grid |
| `zd-shell`, `zd-shell-main`, `zd-tabbar`, `zd-sidenav` | collector app shell | collector desk shell |
| `zd-sheet` / `zd-sheet-in`, `zd-full` | bottom sheet / full-screen panel | centred dialog |
| `zd-adm-side` (+ `zd-adm-side-open`), `zd-adm-scrim`, `zd-adm-navtoggle` | admin off-canvas sidebar, its scrim and its hamburger | the static sticky 248px column; scrim and hamburger hidden |

`display: contents` is the trick that keeps a phone design byte-identical while giving the desktop a
box to lay out with: on a phone the wrapper is not rendered at all.

### The collector shell

The collector view (`Collector.tsx`) is a `height: 100dvh` flex column with its own scrolling region
(`zd-shell-main`, which **must** keep `min-height: 0` or it will not scroll). The bottom tab bar is
`position: absolute` inside that shell — not `fixed`, so it still works when the shell becomes a row
beside the sidebar at 900px. The sidebar is `zd-only-wide`; the tab bar is hidden above the
breakpoint. The phone's full-screen panels become centred dialogs with `margin: auto` against
`inset: 0`, with a `0 0 0 100vmax` shadow standing in for the scrim.

Where a list genuinely needs two presentations — the collector's savers, round and payouts — both
are in the file: the phone's stacked cards (`zd-only-narrow`) and the desk's nowrap table
(`zd-only-wide`), fed by the same array from `renderVals()`.

### The admin shell

The admin view (`Admin.tsx`) is one responsive view too, down to 390px. The phone layout is the base and the whole
desktop console is a single `@media (min-width: 900px)` diff at the end of `pages/Admin.css`.

The sidebar is the **same `<aside>` markup** in both layouts. On a phone it leaves the flow as an
off-canvas drawer — `position: fixed; height: 100dvh; width: min(300px, 86vw)`, parked at
`translateX(-100%)` — slid in by `zd-adm-side-open` behind a fixed `zd-adm-scrim`, opened by a
`zd-adm-navtoggle` hamburger at the head of the sticky header. Above 900px the media block
neutralises *both* `zd-adm-side` and `zd-adm-side-open` back to the static sticky 248px column and
hides the hamburger and scrim, so the drawer flag can never change which layout is active. That flag
is the one state-driven class in the file (`navCls` in `renderVals()`, from `this.state.navOpen`):
it is open/closed **visibility** of an otherwise-static element, not a layout switch — the
structural class stays a literal in the markup. Every `go.*` nav handler is wrapped to call
`closeNav()`, so tapping a section dismisses the drawer; on desktop `navOpen` is always false and
that call is a no-op.

The 15 data tables keep **one set of markup** and collapse into stacked cards in CSS. Each `<td>`
carries a static `data-l="LABEL"` matching its column's `<th>`, and below 900px
`.zd-table td::before { content: attr(data-l) }` prints that label beside the value while the
`<thead>` is hidden and rows become bordered cards. Action and 3-dot-menu cells carry no `data-l`
and so print no label. Those collapse rules are the one part of the phone base kept inside a
`max-width: 899px` query rather than written unconditionally: `.zd-table td` is (0,1,1) and
deliberately outranks the per-cell hashed classes (`.zd-td`, `.zd-hb11a56d`, …) at (0,1,0), which is
what the card layout needs and exactly what must not leak into the desktop table, where those cells
own their own padding and text-align. It is still the same single breakpoint.

Everything else is intrinsic or `clamp()`: the hub grid is
`repeat(auto-fit, minmax(240px, 1fr))` with no query at all, the gutter/card paddings and the
header's matching negative margins scale together with `clamp()` so the header still bleeds to the
card edge, chart container heights are `clamp()` (the SVGs already had `viewBox` +
`width: 100%`), and the detail drawers go `flex: 1 1 100%` under a wrapping table wrapper. The
header keeps no shadow and no underline, as the client asked.

## 6. Images

`public/assets/img/` holds the logo and 9 market photos (market-woman-stall, fruit-seller-naira, pepper-seller, calabash-woman, plantain-seller, food-seller-grill, wheelbarrow, mother-daughter-shop, tailor). Map of design ids to files: `View::IMAGES`. To add an image, put the file in `public/assets/img` and reference `/assets/img/<file>` directly in the view.

## 7. Page inventory

| View | Route | Purpose |
|---|---|---|
| Main | `/` | Landing: hero, who can save, savings calculator, how it works, markets, FAQ, contact |
| About / Contact / Privacy | `/about` `/contact` `/privacy` | Public pages |
| AdminLogin | `/staff/login` | Office sign-in (email + password), with a link across to the collector page |
| CollectorLogin | `/collector/login` | Collector sign-in (email + password) |
| Admin | `/admin` | Admin & super admin console (~2,300 lines, desktop only) |
| Collector | `/collector` | Collector app: phone shell with a bottom tab bar, desk layout with a sidebar at 900px (offline-first) |

Each view declares a `$preview` width of 390 — the phone base it is designed from. It is an
authoring hint only; nothing in the served page depends on it.
