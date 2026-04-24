---
name: meinenergie-design
description: Use this skill to generate well-branded interfaces and assets for MeinEnergie — a personal energy lifestyle tracker for Vienna residents across electricity, transport, and heating — either for production or throwaway prototypes, mocks, or slides. Contains essential design guidelines, colors, type, fonts, assets, and UI kit components for prototyping.
user-invocable: true
---

# MeinEnergie Design System

Read the `README.md` file within this skill, and explore the other available files. Key entry points:

- `README.md` — product context, content fundamentals, visual foundations, iconography, and an index of everything in this folder.
- `colors_and_type.css` — CSS variables for the color scales, semantic tokens, type ramps, spacing, radius, and shadows. Import this stylesheet into any HTML you produce.
- `assets/` — logo and mark.
- `ui_kits/dashboard/` — React/JSX recreation of the core product. `primitives.jsx`, `composites.jsx`, `Chart.jsx`, `Dashboard.jsx`. The `index.html` shows a full working click-thru prototype of the dashboard.
- `preview/` — one HTML card per token / component group. Good shortcut to see what a thing looks like before wiring it into a new design.
- `uploads/` — the original PRD and the authoritative style system spec.

If creating visual artifacts (slides, mocks, throwaway prototypes, reports):
- Always link `colors_and_type.css` and use the CSS variables rather than hardcoding hex values.
- Copy assets from `assets/` into your new file rather than referencing them across directories.
- Fonts load from Google Fonts already in `colors_and_type.css` — don't re-import them.
- Use Lucide icons from CDN (`https://unpkg.com/lucide@latest`) with 1.75px stroke.
- Respect the color-job assignments in `README.md` — each color has a semantic meaning. Don't use cranberry-splash for a primary button.

If working on production code:
- Read the PRD in `uploads/` to understand the three-domain model (electricity, transport, heating) and the life-event layer.
- Read `ui_kits/dashboard/` components as reference implementations. They're cosmetic React; they encode the correct component structure, spacing, color usage, and interaction states.

If the user invokes this skill without any other guidance, ask them what they want to build or design, ask some focused questions (audience, surface, fidelity, scope), and act as an expert designer who outputs HTML artifacts **or** production code, depending on the need.

## Quick reference — must-know rules

- **Headings** ALWAYS Montserrat ALL CAPS with tracked letter-spacing.
- **Body** ALWAYS Hind Madurai, sentence case.
- **Tangerine** script font used *sparingly* — the logo's "mein", pull quotes, hero moments.
- **Three domain colors** are non-negotiable: electricity = sea-serpent teal, transport = cerulean blue, heating = vivid-orange.
- **No emoji** in product UI.
- **No gradients** except chart area fills.
- **No full-bleed imagery** in product UI.
- **Tabular numerals** for any number that could vary in size (`font-variant-numeric: tabular-nums`).
- **Real units** on numbers (kWh, kgCO₂, €, %, g/kWh) — always.
- **Cite data sources** in footnotes — E-Control, APG, Umweltbundesamt, Statistik Austria.
- **Second-person "you"** for the reader; "we" reserved for methodology statements.

## Substitution flags (please update if available)

- **Hind Madurai** — ✅ self-hosted (licensed `.ttf` files in `fonts/`, weights 300/400/500/600/700).
- **Montserrat** — ✅ self-hosted (licensed `.ttf` files in `fonts/`, full weight range 100–900 + italics).
- **Tangerine** — still loaded from Google Fonts (open-source OFL). If you want it self-hosted, drop TTFs into `fonts/` and extend `@font-face` in `colors_and_type.css`.
- **Lucide** icons are a stand-in. If a proprietary icon set is commissioned, swap the `<Icon>` wrapper in `ui_kits/dashboard/primitives.jsx`.
