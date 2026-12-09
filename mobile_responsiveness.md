# Mobile responsiveness — how this project does it

How the Admin console was made to work on a phone and a tablet, written down so the next
person (or the next Claude Code session) repeats the same decisions instead of inventing new
ones. The general rules live in `design_architecture.md` §5; this is the working method and
the traps.

Read `design_architecture.md` first. Nothing here replaces it.

---

## The five rules that decide everything

**1. One breakpoint. 900px. No others.**
`@media (max-width: 899px)` is phone *and* tablet; `@media (min-width: 900px)` is the desktop
diff. A portrait iPad is 768px and deliberately gets the phone treatment. Do not add a second
breakpoint without a stated reason — the single breakpoint is what keeps the file reviewable.

**2. The phone is the base; the desktop is the diff.**
Write the phone layout as the default and restore the desktop inside the 900px block. The
exception, already taken, is the table-to-card collapse (see below), which lives in a
`max-width: 899px` query for a specificity reason that is explained there.

**3. Never compute a responsive class in `renderVals()`.**
Layout must not depend on component state, or a `setState` would change the layout. Structural
classes are literals in the markup. The one state-driven class in the file is the sidebar
drawer's open/closed flag, and the 900px block neutralises it so it cannot affect layout above
the breakpoint.

**4. A static inline style that differs between layouts must become a class.**
A stylesheet cannot beat an inline declaration without `!important`. So when a property needs
to differ on a phone, take it *out* of the inline style and let a class own both values. Keep
inline only what is computed per row from live data (a status colour, a bar width, a border
colour that changes with state).

Watch for shorthands: `border: 1px solid {{colour}}` bundles the *width*, so no stylesheet rule
can remove the border. Split it — `border-color` inline, `border-width`/`border-style` in the
class.

`!important` is reserved for show/hide (`zd-only-narrow` / `zd-only-wide`) and nothing else.

**5. Never edit a `zd-h<hash>` selector.**
Those names are generated from the declarations they hold. Append a new rule *after* the hashed
one and let source order win. If the content must change, change the markup.

---

## The vocabulary

| class | phone / tablet | ≥900px |
|---|---|---|
| `zd-only-narrow` / `zd-only-wide` | the other one is hidden | defined once in `base.css`, shared by Collector and Admin |
| `zd-adm-side`, `zd-adm-side-open`, `zd-adm-scrim`, `zd-adm-navtoggle` | off-canvas sidebar, its scrim and hamburger | static sticky 248px column; scrim and hamburger hidden |
| `zd-adm-chiprow` | one line, scrolls sideways, scrollbar hidden | wraps normally |
| `zd-adm-rowmenu` | 3-dot button with no ring | ring restored |
| `zd-grp-back`, `zd-grp-acct`, `zd-grp-bar` | group detail screen | same, it is width-agnostic |

---

## Patterns, in order of preference

**Intrinsic layout, no query at all.** `repeat(auto-fit, minmax(240px, 1fr))` and `flex-wrap`
reflow on their own. The hub-card grid needs no media query.

**`clamp()` for anything that merely scales.** Paddings, title sizes, chart heights. When a
card's padding is clamped, clamp the header's matching negative margins with the *same*
expression so it still bleeds to the card edge.

**`display: contents` to regroup without touching markup.** It removes a wrapper from the box
tree so its children become items of the grandparent and can be ordered independently. Used for
the maturing list, so a name, a balance, a detail line and an interest line could be rearranged
into two rows with no markup change.

**A class for a real structural switch** — column count, direction, show/hide — and only then.

---

## Tables become cards

Fifteen tables, one rule set. Cells are placed by **what they are**, never by counting columns:

| selector | role |
|---|---|
| `td:first-child` | the card's head — the name or reference, label suppressed |
| `td[data-l="STATUS"]` | the status pill, riding in the head row |
| `td:not([data-l])` | the row menu — action cells deliberately carry no label |
| `td[data-fig]` | the one promoted figure, set in Fraunces |
| everything else | a label-above-value pair, two to a row |

Every `<td>` carries a static `data-l="COLUMN NAME"`, and `td::before { content: attr(data-l) }`
prints it. **Any new table cell needs a `data-l`** or it renders unlabelled.

Two things to know:

- These rules live inside `@media (max-width: 899px)` rather than the unconditional base. That
  is on purpose: `.zd-table td` is specificity (0,1,1) and deliberately outranks the per-cell
  hashed classes at (0,1,0), which is exactly what the card layout needs and exactly what must
  not leak into the desktop table where those cells own their own padding and alignment.
- `data-fig` marks the headline number per table. Accounts and Withdrawals both carry `BALANCE`
  *and* `PAYS OUT` and want opposite ones, so the column is chosen by a header only that table
  has — not by a global priority list.

---

## Traps that cost real time

**Flexbox decides line breaks on the *basis* size, before it shrinks anything.**
A head with `flex: 1 1 55%` plus a wide status pill plus a menu overflowed and wrapped the menu
onto its own line — even though the head would have shrunk to its `min-width` and everything
would have fitted. Setting the basis *to* the floor (`flex: 1 1 9.5rem`) fixed it. If something
wraps that should not, compare the sum of the **bases**, not the rendered widths.

**`overflow-wrap: anywhere` breaks words mid-letter.**
Combined with a collapsed container it rendered a name one character per line. Use
`break-word`, which only breaks a word that cannot fit, and give any flex head a `min-width`
floor so it can never collapse that far.

**Nested white panels waste width.**
Each table sat in a white panel with 20px side padding. Once rows became white cards that was a
white box inside a white box costing 40px of a 390px screen. Below 900px the panel gives up its
background, border, radius and padding and the cards become the objects.

**A setter built from the render snapshot drops fields.**
`setState` assigns state synchronously but defers the render to a microtask. A setter that
rebuilds from `s` (the snapshot captured when `renderVals` last ran) loses any update that
landed before that render — a browser autofill setting several fields in one task loses all but
the last. Use the functional form: `this.setState((st) => ({ ... }))`. Where the base is a
seeded fallback (`s.xDraft || {from the selection}`), keep the fallback:
`{ ...(st.xDraft || xDraft), ...patch }`.

**Docker serves a stale file.**
The bind mount can serve the previous copy of something you just edited. If a change appears to
do nothing, `docker compose restart app` **before** concluding the CSS is wrong. This wasted a
whole debugging round: the fix had been correct and the browser was reading the old stylesheet.

**`dc-lite` binds `onChange` on a text input to the `input` event, not `change`.**
Only `<select>`, checkbox, radio, file, range and date inputs use `change`. A test that
dispatches `change` on a text field silently does nothing — which once produced a convincing but
entirely false bug report.

---

## How to verify — measure, do not eyeball

A screenshot shows one width of one screen. Drive the real app instead. The method that caught
every regression in this work:

1. Sign in, then walk **all 23 sections and sub-tabs** at **390, 768 and 1440**, asserting on
   each: `document.documentElement.scrollWidth <= window.innerWidth + 1` and a clean console.
   That single assertion catches a missed fixed width or an override that needed `!important`.
2. When something overflows, do not guess. Enumerate the offenders and their ancestors with
   their computed `display`, `flex`, `min-width` and `overflow`, and fix the outermost cause.
   Leaf elements are usually symptoms.
3. Prove the fix did the work. Revert it, re-run the same check, and compare — the field-dropping
   fix was confirmed that way (3 of 4 fields lost before, 4 of 4 after).
4. Check both sides of the breakpoint every time. A phone fix that quietly changes the desktop
   is a regression, not a fix.
5. If the work writes to the database, delete every row, audit entry and queued message it
   created, and re-check the counts, so the demo data is left as it was found.

---

## When a control does not fit, change the control

Squeezing is not responsiveness.

- Six sub-tabs wrapped onto three lines → they moved into the hamburger drawer, expanding per
  section, and the pill row is `zd-only-wide`.
- Nine product filter chips ran to five rows and 250px → a native `<select>` below 900px, built
  from the same array as the chips so the two cannot disagree.
- Four or five filter chips wrapped → one line that scrolls sideways with the scrollbar hidden
  (`scrollbar-width: none`, `-ms-overflow-style: none`, `::-webkit-scrollbar { display: none }`).
  The row owns the scroll, so the page itself still never scrolls sideways.
- A member table could not fit a 340px drawer → the group detail replaces the list instead,
  with a back link.

The page body must never scroll sideways. Only a table, a chart or a code block may exceed the
width, each inside its own `overflow-x: auto` container.
