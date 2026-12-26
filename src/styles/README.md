# `src/styles/` — CSS guide

All styling lives here as plain CSS imported through `src/styles/index.css` (which is imported once from `src/entrypoints/newtab/main.tsx`). Biome does **not** lint or format CSS; verify changes by building (`pnpm build`) and reviewing screenshots/E2E.

```css
@import "tailwindcss";
@import "./fonts.css";
@import "./theme.css";
@import "./base.css";
@import "./wallpaper.css";
@import "./layout.css";
@import "./widgets.css";
@import "./dialogs.css";
```

| File | What belongs here |
| --- | --- |
| `fonts.css` | `@font-face` rules only (Manrope variable latin 200–800; Vazirmatn variable arabic + latin 100–900; Lalezar 400 arabic for the brand wordmark). Relative URLs into `../assets/fonts/`. |
| `theme.css` | Design tokens only, as `:root`, `:root[data-theme="…"]` and `:root[data-palette="…"][data-theme="…"]` blocks: colours, surfaces, shadows, veils, guide lines, `--wp-*` scene tokens, `--line`/`--focus-ring` derivation. No component selectors. `tests/unit/theme-contrast.test.ts` parses this file — keep the selector shapes. |
| `base.css` | Global element defaults, body font stacks, focus-visible, selection, utilities (`.ltr`, `.bdi`, `.sr-only`, `.scroll-thin`, `.spin`), buttons/chips/inputs/switch/segmented, native dialog shell and panel, shared dialog section/error/success patterns, `@keyframes spin/dialog-in`, reduced-motion override. |
| `wallpaper.css` | Background layers: `.wallpaper-layer`, `.wp-scene` and scene classes (`wp-ambient`, `wp-dusk*`, `wp-golestan*`, `wp-dawn*`, `wp-minimal`, `wp-stars`), `.wp-pattern*`, `.wp-custom`, `.wp-veil`/`--vignette`/`--grain`, `.wp-thumb*`. |
| `layout.css` | Page shell and grid: `.page`, `.page-inner`, `.top-area`, `.page-controls`/`.top-ctrl`, top search bar styles (`.search-*`, `.engine-*`, `.bang-*`, `.custom-engine`), `.edit-helper`, `.bento-wrap` / `.bento-grid` variables, `.widget-shell`, `.grid-guide`, edit overlay controls (`.edit-*`, `.resize-handle`), `.glass-card` material base, `.widget-card`, empty state, crash screen, `pop-in` keyframes, responsive rules for ≤1120 px and ≤899 px. |
| `widgets.css` | Shared widget internals (`.widget-head/title/actions`, `.widget-empty*`, `.widget-loading`, `.empty-icon`, `.pill-badge`, `.data-flag`) and per-widget sections in this order: Clock, Weather, Calendar, Quick links, Network, Reading, Markets, Companion (including their `@container` queries and companion heart animation). |
| `dialogs.css` | Dialog-body content patterns (timezone list, weather search/city list/selected chip, link edit rows, market quote rows, feed rows), then the Settings layout/sidebar/tabs/brand/content/sections, appearance palette & scene cards, widget toggle list, privacy table, import errors, and the ≤720 px / ≤640 px responsive rules. |

## Non-negotiable styling rules

1. **Tokens, not raw colours.** Use `var(--text)`, `var(--text-muted)`, `var(--text-faint)`, `var(--positive)`, `var(--negative)`, `var(--accent)`, `var(--accent-strong)`, `var(--accent-rgb)`, `var(--on-accent)`, `var(--line)`, `var(--line-soft)`, `var(--surface-*)`, `var(--shadow-*)`, `var(--wp-*)`, `var(--veil-*)`, `var(--guide-line*)`, `var(--scrollbar*)`, `var(--danger*)`. Allowed exceptions: `PALETTES[].preview` hex values in TS metadata, SVG gradients inside `CatArt`/scene components/Favicon art, and the heart colour in `widgets.css`. Need a new colour? Add a token to the appropriate theme/palette block(s) in `theme.css` and check contrast.
2. **RTL through logical properties.** `padding-inline`, `margin-inline-start/end`, `inset-inline-start/end`, `border-inline-start/end`, `text-align: start/end`. Use `html[dir="rtl"]` only for deliberate mirroring (girih pattern `scaleX(-1)`, switch thumb transform, search pill padding, companion bubble radius, links list padding, resize-handle `nesw-resize` cursor). Wrap LTR data inside `<bdi className="ltr">` or `dir="ltr"` in JSX — `.ltr` sets `direction: ltr; unicode-bidi: isolate;`.
3. **`.widget-shell` is the size container.** It has `container-type: size`. Use `cqw`/`cqh` only on descendants; `@container (…)` rules can style descendants of the shell (including the `.glass-card` itself, which is a child). Never put `container-type` on `.glass-card` instead — the shell is also used in stacked mode with an explicit height from `inline --h`.
4. **No `transition: all`** on container-query-sized elements or anything whose `cwq/cqh` sizes change; list explicit properties (`background-color`, `color`, `border-color`, `transform`, `opacity`). The current CSS never uses `transition-all`.
5. **No entrance animations on the page.** Motion is only user-triggered (hover/focus shifts, dialog/popover fade, hearts, spinner). All animations/transitions are disabled by the global `prefers-reduced-motion: reduce` block in `base.css`.
6. **Do not edit token values to fix a single component.** Fix the component or add a scoped variable/class. Palette-specific overrides belong in `theme.css` blocks.
7. **Respect the visible focus ring** (`:focus-visible` 2 px accent outline, 2 px offset). Do not set `outline: none` without a replacement; inputs use a custom border + 3 px ring on `:focus`.

## Layout facts to keep in mind

- Page content: max-width 1408 px, padding `22px clamp(20px, 4vw, 64px) 28px`. Search root max-width 640 px, pill height 54 px.
- Grid: 12 columns, rows 64 px, gap 14 px (`.bento-wrap` defines `--row-unit` and `--grid-gap`; if these ever change, update `ROW_UNIT`/`GRID_GAP` in `grid-engine.ts` and tests too). Default layout is 10 rows = `10×64 + 9×14 = 766px` tall; at 1440×900 the page fits without scrolling.
- Breakpoints: **1120 px** top-area stacks controls under search; **899 px** bento grid becomes a single-column flex stack (edit mode chrome hidden); **720 px** settings sidebar becomes horizontal; **640 px** link edit rows become a 2-row grid; **560 px** hides the search key hint. Container queries (on `.widget-shell`) do the rest per widget: clock 190 px height / 290 px width, weather 195/162 px height / 300 px width, calendar 410/345 px height / 320 px width, links 240 px height (compact two-row layout) / 205 px height (hide note) / 330 px width, network 180 px height / 300 px width, reading 330 px height, markets 330 px width / 230 px height, companion 360 px width / 260 & 205 px height plus the vertical layout at max-width 340 px + min-height 280 px, and the shared empty-state rule at 245 px height. Calendar weekend colouring uses `data-weekend` tokens in `widgets.css`. Adjust by editing the matching section, not by adding page-level media queries.
- Edit-mode overlay positions rely on the 14 px gap: Move chip and Hide button are 26 px tall sitting at `top: -11px`; the 30 px resize handle sits at `bottom: -11px`. They should not overlap card content; if the gap changes, revisit these offsets.

## Glass card recipe

`.glass-card` in `layout.css`: `--surface-card` background with `--surface-card-solid` fallback, 1 px `--line` border, 22 px radius, `--shadow-card`, `backdrop-filter: blur(20px) saturate(112%)`; `::before` top hairline gradient, `::after` top-end sheen; direct children sit above the pseudo-elements. `.widget-card` adds flex-column layout. For non-`backdrop-filter` environments an `@supports not` rule swaps to the solid background.

## Adding styles for a change

- New widget: add a section in `widgets.css` with `.widget-head` etc. inherited from the shared rules; scope every class with the widget prefix; add container queries for its compact sizes; avoid touching other sections.
- New dialog content: put shared form pieces in `base.css`, dialog-specific lists/rows in `dialogs.css`. Use `.dialog-foot-split` + `.dialog-foot-actions` only when there is a destructive action opposite the primary/cancel pair.
- New palette/scene: edit `theme.css` (tokens) and `palettes.ts`/`scenes.tsx` (metadata/components); run `pnpm test` (contrast test) and regenerate screenshots.
- After visual edits: `pnpm build`, regenerate screenshots with `pnpm screenshots` (preview server required, see `docs/DEVELOPMENT.md`), and inspect light/dark + en/fa. `pnpm e2e` covers many DOM/class assumptions; run it before finishing.

See `docs/DESIGN-SYSTEM.md` for the complete visual system reference and `docs/TESTING.md` for contrast/screenshot verification.
