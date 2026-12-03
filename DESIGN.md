# Design — Silent Gear Encyclopedia & Forge Simulator

## Direction
A fast, calm, workbench-grade encyclopedia and stat simulator for Silent Gear 1.21.1 players: dense and scannable where numbers live, spacious and clear where mechanics are taught, accurate down to the decimal.
Register: **app** (interactive utility + technical reference). Theme: **both** Dark and Light (true neutral OKLCH palettes, system default + 1-click toggle).

## Specificity
What only this product has: layered multi-part SVG gear silhouettes colored directly by real Silent Gear 1.21.1 material hex swatches, live multi-material part slots with Grade & Starlight Charge modifiers, real-time Synergy math breakdown, Trait condition & cancellation evaluation, and interactive Grader Bell Curve & Starlight Charger 7×7 multiblock diagrams.

## Locks
- **Accent:** `--color-accent` (Forge Amber) — strictly for the single primary action per view, active chart/data marks, active navigation underline, and focus rings. Selected rows, active pills, and TOC items use crisp neutral elevation steps (`--bg-selected`, `--border-selected`) so color stays on data and actions. Semantic status colors (`--color-positive`, `--color-negative`, `--color-warning`, `--color-info`) are strictly for stat deltas, unmet conditions, and active Starlight tiers (never on "off" / `0` states).
- **Shape:** Tight-crisp workbench geometry — `--radius-xs` (`4px`), `--radius-sm` (`6px`), `--radius-md` (`8px`), `--radius-lg` (`12px`), `--radius-pill` (`9999px` for small badges only). Nested radii stay concentric (`inner = outer - padding`).
- **Theme:** One theme per viewport (`[data-theme="dark"]` or `[data-theme="light"]`), no accidental mid-page inversions; transitions suppressed for 1 frame on theme switch.
- **Families:** `IBM Plex Sans` (UI, prose, and aligned tabular figures via `font-variant-numeric: tabular-nums`) and `IBM Plex Mono` (item/tag IDs, Java formulas, and `<kbd>` shortcuts only).

## Tokens
Live in `src/styles/tokens.css`:
- **Tier 1 (Primitives):** `--neutral-*`, `--amber-*`, `--emerald-*`, `--crimson-*`, `--gold-*`, `--sky-*`, `--space-*`, `--radius-*`, `--dur-*`, `--ease-*`, `--z-*`.
- **Tier 2 (Semantic):**
  - Grounds & surfaces: `--bg-canvas`, `--bg-recessed`, `--bg-surface`, `--bg-elevated`, `--bg-interactive`, `--bg-interactive-hover`, `--bg-interactive-active`, `--bg-selected`
  - Ink: `--ink-primary` (≥14:1), `--ink-secondary` (≥7:1), `--ink-muted` (≥5:1), `--ink-disabled`
  - Borders: `--border-subtle`, `--border-default`, `--border-strong`, `--border-selected`
  - Accent: `--color-accent`, `--color-accent-hover`, `--color-accent-subtle`, `--color-accent-border`, `--ink-on-accent` (≥5:1)
  - Status: `--color-positive` / `--bg-positive-subtle`, `--color-negative` / `--bg-negative-subtle`, `--color-warning` / `--bg-warning-subtle`, `--color-info` / `--bg-info-subtle`
  - Focus: `--focus-ring` (2px solid, 2px offset, ≥3:1)

## Type Scale · Spacing · Radii · Elevation · Motion
- **Type scale (`rem`):** `--text-xs` (`0.75rem`), `--text-sm` (`0.875rem`), `--text-base` (`1rem`), `--text-lg` (`1.125rem`), `--text-xl` (`1.375rem`), `--text-2xl` (`1.625rem`), `--text-kpi` (`1.75rem`). UI data defaults to `14px`; prose to `15–16px` in `--ink-primary`, measure capped at `66ch`, line-height `1.6`.
- **Spacing:** 4px base (`4, 8, 12, 16, 20, 24, 32, 40, 48`). Logical properties (`padding-inline`, `margin-block`) used throughout.
- **Elevation:** Flat surfaces separated by `1px` borders or a single tone step; layered shadow (`--shadow-overlay`) reserved strictly for dialogs, popovers, command palette, and toasts.
- **Motion:** `--dur-instant` (`90ms`), `--dur-fast` (`130ms`), `--dur-base` (`180ms`), `--dur-panel` (`220ms`); `--ease-out` (`cubic-bezier(0.2, 0, 0, 1)`). Only `transform` and `opacity` animate; never `transition: all`; keyboard list navigation has zero animation; `prefers-reduced-motion: reduce` swaps movement for opacity cross-fades.

## Do / Don't
- **Do** format all numbers through `src/engine/format.ts` with `tabular-nums` in `IBM Plex Sans`.
- **Do** group related controls with spacing and `1px` hairlines before nesting bordered boxes.
- **Do** keep one primary filled CTA per view and pair every status color with a `+`/`−` sign, icon, or label.
- **Do** push browser history on tab/selection changes (`popstate` supported), keep working build/pack/slot state in `localStorage` instead of the URL, and generate shareable build links on demand.
- **Don't** use purple gradients, gradient fills, decorative glows, emoji/star glyphs as icons, `Step N` decorative boxes, or muddy tinted chrome on selected lists.
- **Don't** put hover states outside `@media (hover: hover)` or let focused elements slide beneath sticky headers (`--header-height` tracks responsive header height).
