# Design — Silent Gear Encyclopedia & Forge Simulator

## Direction
A fast, calm, workbench-grade encyclopedia and stat simulator for Silent Gear 1.21.1 players: dense and scannable where numbers live, spacious and clear where mechanics are taught, accurate down to the decimal.
Register: **app** (interactive utility + technical reference). Theme: **both** Dark and Light (crafted OKLCH palettes, system default + 1-click toggle).

## Specificity
What only this product has: real Silent Gear 1.21.1 material hex swatches, live multi-material part slots with Grade & Starlight Charge modifiers, real-time Synergy math breakdown, Trait condition & cancellation evaluation, and interactive Grader Bell Curve & Starlight Charger 7×7 multiblock diagrams.

## Locks
- **Accent:** `--color-accent` (Forge Amber) — primary actions, active navigation indicator, selected states, and focus rings. Semantic status colors (`--color-positive`, `--color-negative`, `--color-warning`, `--color-info`) are strictly for stat deltas, unmet conditions, and charge/grade badges.
- **Shape:** Soft-crisp workbench geometry — `--radius-sm` (`4px`), `--radius-md` (`8px`), `--radius-lg` (`12px`), `--radius-pill` (`9999px` for small badges only). Nested radii stay concentric (`inner = outer - padding`).
- **Theme:** One theme per viewport (`[data-theme="dark"]` or `[data-theme="light"]`), no accidental mid-page inversions.
- **Families:** `IBM Plex Sans` (UI and prose, chosen for crisp technical legibility and clean tabular numerals) and `IBM Plex Mono` (stat readouts, formulas, keyboard shortcuts, and item/tag IDs only).

## Tokens
Live in `src/styles/tokens.css`:
- **Tier 1 (Primitives):** `--iron-*`, `--stone-*`, `--amber-*`, `--emerald-*`, `--crimson-*`, `--sky-*`, `--space-*`, `--radius-*`, `--dur-*`, `--ease-*`, `--z-*`.
- **Tier 2 (Semantic):**
  - Grounds & surfaces: `--bg-canvas`, `--bg-recessed`, `--bg-surface`, `--bg-elevated`, `--bg-interactive`, `--bg-interactive-hover`
  - Ink: `--ink-primary` (≥12:1), `--ink-secondary` (≥6:1), `--ink-muted` (≥4.6:1), `--ink-disabled`
  - Borders: `--border-subtle`, `--border-default`, `--border-strong`
  - Accent: `--color-accent`, `--color-accent-hover`, `--color-accent-subtle`, `--ink-on-accent` (≥4.8:1)
  - Status: `--color-positive` / `--bg-positive-subtle`, `--color-negative` / `--bg-negative-subtle`, `--color-warning` / `--bg-warning-subtle`, `--color-info` / `--bg-info-subtle`
  - Focus: `--focus-ring` (2px solid, 2px offset, ≥3:1)

## Type Scale · Spacing · Radii · Elevation · Motion
- **Type scale (`rem`):** `--text-xs` (`0.75rem`), `--text-sm` (`0.875rem`), `--text-base` (`1rem`), `--text-lg` (`1.125rem`), `--text-xl` (`1.375rem`), `--text-2xl` (`1.75rem`). Prose measure capped at `66ch`, line-height `1.6`.
- **Spacing:** 4px base (`4, 8, 12, 16, 20, 24, 32, 40, 48`). Logical properties (`padding-inline`, `margin-block`) used throughout.
- **Elevation:** Tonal surface steps first, hairline `--border-subtle` borders; soft layered shadow (`--shadow-overlay`) reserved strictly for dialogs, popovers, and command palette.
- **Motion:** `--dur-fast` (`110ms`), `--dur-base` (`180ms`), `--dur-panel` (`240ms`); `--ease-out` (`cubic-bezier(0.2, 0, 0, 1)`). Only `transform` and `opacity` animate; never `transition: all`; keyboard list navigation has zero animation; `prefers-reduced-motion: reduce` swaps motion to subtle fades.

## Do / Don't
- **Do** use `tabular-nums` on every stat, table column, delta, and probability readout.
- **Do** group related controls with spacing and tonal wells before reaching for nested boxes.
- **Do** pair every status color with a `+`/`−` sign, text label, or Lucide icon (never color alone).
- **Do** keep URL state synced for active tab, gear build, selected material/trait, and compare state.
- **Don't** use purple gradients, gradient text, decorative glows, emoji icons, eyebrow pills above headings, or thick left accent bars on cards.
- **Don't** put hover states outside `@media (hover: hover)` or hide focused elements beneath the sticky top bar (`scroll-padding-top` matches header height).
