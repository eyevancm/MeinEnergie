# MeinEnergie Design System

**MeinEnergie** is a personal energy lifestyle tracker for Vienna residents. It makes household energy consumption visible, understandable, and actionable across three domains — **electricity**, **transport**, and **heating** — and connects personal behavior to Vienna's 2040 climate neutrality target.

This folder is the single source of truth for colors, type, components, and brand for any MeinEnergie surface — the dashboard, marketing, reports, decks, anything.

---

## Sources this was built from

| Source | Notes |
|---|---|
| `uploads/PRD - MeinEnergie v2.md` | Full product spec for v2. Contains the three-domain model, life-event layer, curtailment/civic accountability, stages. |
| `uploads/Style-system.md` | **Authoritative** color palette (sea-serpent, cranberry-splash, cerulean, nymph's-delight, lucky-grey, vivid-orange) and font system (Tangerine, Montserrat ALL CAPS, Hind Madurai). |
| Figma file — "Mein Energie style guide.fig" | Structure and component inventory (buttons, inputs, tables, charts, shadows). **Note:** the Figma file's visible colors and fonts (purple/violet, Inter, Rotunda, SF Pro) are **stale** and were superseded by Style-system.md. We used Figma for layout/structure, not color/type. |
| `frontend_v1/` | Imported v1 dashboard (`index.html`, `css/style.css`, `js/app.js`). Vanilla JS + Chart.js. Kept for tone-of-voice, copy examples, and data-viz patterns (grid, summary stats, benchmark bars, CFE coloring). |
| GitHub: `eyevancm/MeinEnergie` | Codebase. `frontend/` was imported into `frontend_v1/`. |

---

## Index

```
colors_and_type.css      — CSS vars: scales + semantic tokens + typography
assets/                  — Logo, mark, any copied brand images
preview/                 — HTML preview cards that populate the Design System tab
ui_kits/dashboard/       — The MeinEnergie dashboard UI kit (React/JSX)
frontend_v1/             — Imported v1 codebase (reference only)
uploads/                 — User-uploaded source files
SKILL.md                 — Agent Skills declaration (cross-compatible with Claude Code)
```

---

## Product scope at a glance

Three domains the dashboard treats equally:

| Domain | Status | Data source |
|---|---|---|
| **Electricity** | Instrumented | Wiener Netze smart meter, 15-min intervals |
| **Transport** | Estimated | Commute profile × published emission factors |
| **Heating** | Estimated → instrumented in v2 Stage 5 | Heating type × m² benchmarks (Wien Energie API later) |

Across all three: personal carbon budget vs. Vienna average vs. 2040 per-capita target. Life events (WFH, new appliance, PV install, EV acquired) anchor *why* consumption changes.

---

## Content fundamentals

### Voice

Grounded, numerate, civic. This is a tool for a Vienna resident who takes climate seriously but isn't a specialist. It respects the reader's intelligence, names the sources of its numbers, and never preaches.

### Tone

- **Explanatory, not motivational.** "Down-bars show kWh consumed during hours when the Austrian grid was ≥80% renewable." Not "Great job being green today!"
- **Numerate.** Real units everywhere (kWh, kgCO₂, €, %, g/kWh). Numbers are tabular-aligned. Footnotes cite the source — *E-Control*, *Umweltbundesamt*, *Statistik Austria*, *APG*, *ENTSO-E*.
- **Civic.** Names the institutions responsible (APG, E-Control, BMK). The product connects personal behavior to policy — it doesn't pretend the user is the only lever.
- **Pragmatic about estimates.** Heating and transport are estimated — copy says so plainly. v1 disclaimers: "Vienna average: E-Control reference values, adjusted −15% for Vienna (apartment density, district heating)."

### Casing & typography in copy

- **Headings: ALL CAPS** (Montserrat). Use for card titles, section labels, navigation.
- **Body: sentence case** (Hind Madurai). Normal prose rules.
- **Domain/benchmark labels: Title Case**. "Vienna average", "2040 target", "Your household".
- **Statistical/official terms: exact German where appropriate** — *Arbeitspreis*, *Grundpreis*, *Netzentgelt*, *Fernwärme*, *Smart Meter*. Italics not required; the German word *is* the right word.

### Person

**"You"** for the reader. "Your household", "you consumed", "how you compare". Never "we think you should". First-person *we* is reserved for the product's own voice on methodology — "We estimate heating from…".

### Emoji

**No emoji.** Not brand-appropriate for a civic/data product. Status uses color + text labels (Green / Amber / Red grid signal), not 🟢🟡🔴.

### Example copy (from v1, representative)

> **Consumption & clean energy match** · Day / Week / Month · CFE ≥ 80%
> Down-bars show kWh consumed during hours when the Austrian grid was ≥80% renewable. 24/7 Carbon-Free Energy matching evaluates physical alignment between consumption and renewable generation, hour by hour — unlike Guarantees of Origin, which can be traded across time and borders.

> **How does your household compare?**
> Your household — based on last 14 days · 2,840 kWh/year · 3-person household, annualised
> *vs Vienna average: −12%* · *vs 2040 target: +38%*

> Gross amounts (inkl. 6% Gebrauchsabgabe + 20% USt.) as per contract.

---

## Visual foundations

### Color — what each color *does*

The palette is **six named scales**, each with a job. Do not use a color outside its job without a reason.

- **sea-serpent (teal, #3d8283)** — the brand. Clean/matched energy, primary actions, the product's own voice. The color of "you're aligned with the renewable grid".
- **cranberry-splash (deep red, #6c1e2d)** — danger, over-budget, carbon-heavy hours, destructive actions.
- **cerulean (deep blue, #245170)** — information, cost, wholesale price, civic/policy context. "You" in benchmark bars.
- **nymph's-delight (dusty lilac, #c3b9c8)** — quiet accent for secondary surfaces and the "life event" markers (events are life-neutral, not good/bad).
- **lucky-grey (#7a7a7a)** — workhorse neutral. Text ramp, borders, neutral bars ("Vienna average").
- **vivid-orange (#ff5c00)** — warning, peak hours, heating domain accent, CO₂ line on charts.

Each scale has 11 steps (50 → 950) in `colors_and_type.css`. Use `--fg-1/2/3/4`, `--bg-*`, and semantic tokens (`--success`, `--danger`, `--info`, `--warning`) rather than raw scale values wherever possible.

### Type — the three-family system

- **Tangerine (special display)** — warm, handwritten italic serif. Used *very sparingly* for a single humanising moment — e.g. the word "mein" in the logo, a hero numeral, a pull quote. Never for UI or body.
- **Montserrat ALL CAPS** (200–900) — every heading, every card title, every button label, every nav item. Tracked letter-spacing (0.04em → 0.18em as size decreases). Creates the data-product feel.
- **Hind Madurai** (300–700) — all body copy, footnotes, disclaimers, table cells. Softer contrast than a typical grotesque; humane.

Semantic classes: `.h1 .h2 .h3 .h4 .eyebrow .p .p-lead .p-small .caption .display-hero .num-hero .num-stat .code`.

### Spacing

4-px base grid. Tokens: `--space-1` (4) through `--space-9` (96). Cards pad at `--space-5` (24) typically; section gaps at `--space-6–7`.

### Radius

`--radius-xs` 4 (inputs, tight chips), `--radius-sm` 6 (buttons), `--radius-md` 10 (most cards), `--radius-lg` 16 (promoted cards), `--radius-xl` 24 (large framing / marketing), `--radius-pill` (tags, toggles).

### Shadows

Six levels tinted with the sea-serpent deep tone (`rgba(26,55,56,·)`) so shadows sit warmly on the grey-50 app background — they do **not** use figma's violet-cast default. Plus `--shadow-brand` for primary buttons (teal-tinted lift).

### Backgrounds

- App background: `--grey-50` (#fafafa). Warm off-white.
- Cards: pure white with `--shadow-2` and optional `1px solid var(--border-subtle)`.
- **No full-bleed illustrations, no photography, no gradients.** This is a data product; the content is the numbers. A subtle `--bg-muted` (nymph-50) can tint "secondary context" surfaces (e.g. life-event row backgrounds).
- **No repeating patterns or textures.**
- Allowed gradient: a single *chart fill* gradient — the CO₂ line getting a translucent orange area fill. Nothing else.

### Animation

Restrained. Four allowed motions:

1. **Fade + 2px rise** on card/content mount (220ms `cubic-bezier(.2,.8,.2,1)`).
2. **Width transition on benchmark bars** (400ms ease) — this is already in v1.
3. **Hover tint** on interactive rows (150ms).
4. **Chart data update** — Chart.js default easing is fine.

No bouncy springs, no parallax, no animated illustrations. No full-page transitions.

### Hover & press states

- **Hover on buttons/links/rows:** tint — step 1 darker on the color scale (primary button: `--sea-serpent-700` → `--sea-serpent-800`). Background rows: `--bg-surface` → `--brand-subtle-bg`.
- **Press/active:** step 2 darker. No shrink/scale transforms — this is a dashboard, not a mobile game.
- **Focus:** 2px outline in `--cerulean-300` with 2px offset.
- **Disabled:** `opacity: 0.5` + `cursor: not-allowed`. No grey-out.

### Borders

Default `1px solid var(--border-subtle)` (grey-200) for card edges. `--border-default` (grey-300) for form fields at rest. Section dividers: `1px` in `--grey-200`, never thicker. No double borders, no decorative borders, no coloured left-accent borders (anti-pattern in this system).

### Transparency & blur

**Avoid both.** This is a dense data UI; translucency hurts readability. The only translucency allowed is chart-fill alpha (`rgba(..., 0.22)` as seen in v1 Chart.js configs).

### Imagery vibe

There is no imagery in v1 and little in v2. If imagery is ever added (marketing, about page), it should be:
- Vienna-specific (Ringstraße, trams, district map, rooftops for PV).
- Documentary, daylight, real — no stock photography of smiling people pointing at tablets.
- Processed cool (cerulean cast) or neutral — never warm orange cast.

### Corner radii on cards

Most cards: `--radius-md` (10). Promoted/hero cards: `--radius-lg` (16). Never mix radii in a single card group.

### Layout rules

- Max content width: `1280px` centred; gutters `32px` on desktop, `16px` on mobile.
- Dashboard uses a 2-column grid (`2fr 1fr`) at ≥ 860px; stacks below.
- Sticky header with bottom border; no drop-shadow on it.
- Footer is small, tight, credits-style (see v1 EcoIndex footer — that style is **kept**, it's on-brand for a sustainability product to measure its own carbon).

---

## Iconography

**Approach:** line icons, 1.75px stroke, rounded joins/caps, 20×20 and 24×24 sizes.

**Source:** We use **[Lucide](https://lucide.dev)** from CDN as a stand-in. This is a substitution — v1 had no icon set, the Figma file's icons were from a different visual system (violet-era inventory, unsuitable for the harmonized palette). Lucide is a good match for Hind Madurai + Montserrat's warm-ish geometry and ships the civic/energy icons we need (bolt, car, home, thermometer, activity, calendar, leaf, gauge, arrow-up-right).

> **🚩 Substitution flag** — if MeinEnergie commissions or adopts a proprietary icon set later, swap `<LucideIcon>` wrappers for that set. All icon usage goes through the wrapper component in `ui_kits/dashboard/Icon.jsx`.

**Usage:**
- Three domain icons are fixed: `⚡ Zap` → electricity, `🚊 Train` → transport, `🔥 Flame` → heating.
- Grid signal: dot (no icon needed).
- Life events use `Calendar` + domain icon in the same row.
- CTAs pair icon + uppercase label: `⟶ VIEW DETAILS`, `＋ LOG EVENT`.

**Emoji:** never in UI. The ⚡🚊🔥 above are illustrative — the real implementation uses Lucide SVGs.

**Unicode as icons:** allowed only for math/typography: `€`, `²`, `→`, `·`, `−`, `×`, `≥`.

---

## CAVEATS — please review

See the summary at the end of this task — this README covers the happy path.
