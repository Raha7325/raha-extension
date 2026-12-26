# Design system — “Lapis Dusk”

Raha’s visual language is the approved blend of boards **A (Dusk Glass)** and **C (Golestan Modern)**: A’s wallpaper-first frosted bento and calm spacing, C’s lapis-night / brass / ivory palette, hairlines, restrained girih pattern and RTL-first composition — extended with a daylight expression (**Porcelain Glass**, light theme) and eight selectable palettes. The original boards are kept in [`../design/boards/`](../design/boards/); the approved spec is [`design.md`](design.md) §4.

**Source of truth:** `src/styles/theme.css` for colour/material tokens, `src/features/appearance/palettes.ts` for palette/scene metadata, `src/features/appearance/scenes.tsx` + `src/styles/wallpaper.css` for wallpaper scenes, and the component CSS files listed below. This document explains the rules; if a value here disagrees with `theme.css`, the CSS wins — and update this doc.

## 1. CSS architecture

`src/styles/index.css` is imported once from `main.tsx`:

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

| File | Owns |
| --- | --- |
| `fonts.css` | `@font-face` declarations for bundled woff2 files in `src/assets/fonts/` (OFL licenses alongside). Manrope latin variable 200–800, Vazirmatn arabic + latin variable 100–900, Lalezar arabic 400. |
| `theme.css` | All colour, surface, material, wallpaper-scene tokens for `[data-theme]` × `[data-palette]`; sets `color-scheme`. No selectors other than `:root[...]` token blocks. |
| `base.css` | Reset-ish base (html/body/root, fonts per `html[lang="fa"]`), focus ring, `.ltr`/`.bdi`/`.sr-only`, `.scroll-thin`, buttons (`.btn`, `.icon-btn`, `.chip`), forms (`.field`, `.label`, `.hint`, `.field-error`, `.input`, `.select`), `.switch`, `.switch-row`, `.segmented`, native `.dialog` + panel/head/body/foot/sections, `.form-grid`/`.form-stack`, `.spin`, keyframes (`spin`, `dialog-in`), reduced-motion override. |
| `wallpaper.css` | `.wallpaper-layer`, `.wp-scene` per scene, `.wp-pattern`, `.wp-custom`, `.wp-veil` (by `data-dim`), `.wp-vignette`, `.wp-grain`, `.wp-thumb` for thumbnails. |
| `layout.css` | `.page`, `.page-inner`, `.top-area`, `.page-controls`/`.top-ctrl`, search bar (`.search-root`, `.search-pill`, `.engine-chip`, `.engine-menu`, `.bang-hint`), edit helper, `.bento-wrap`/`.bento-grid` variables and grid, `.widget-shell` (container), `.grid-guide`, edit overlays (`.edit-chip`, `.edit-hide`, `.resize-handle`), `.glass-card` material, `.widget-card`, crash screen. |
| `widgets.css` | Shared widget internals (`.widget-head/title/actions`, `.widget-empty*`, `.widget-loading`, `.empty-icon`, `.pill-badge`, `.data-flag`) and all widget-specific styles + container queries. |
| `dialogs.css` | Dialog content styles (timezone list, city list, link edit rows, quote rows, feed rows), settings layout/nav/tabs/panels, palette/scene cards, widget toggles, privacy table, import errors. |

Tailwind v4 is used mainly as a reset/preflight and utility source; nearly all component styling is hand-written semantic CSS in these files. There is no `tailwind.config` (Tailwind 4 CSS-first), no CSS-in-JS and no inline theme colours in JSX except the palette preview swatches (`PALETTES[].preview`) and generated wallpaper/cat SVG gradients.

## 2. Tokens

### 2.1 Structural theme tokens (`:root[data-theme="dark"]` / `light`)

`:root, :root[data-theme="dark"]` defines the dark set; `:root[data-theme="light"]` overrides for daylight. `ThemeProvider` sets `data-theme` to the resolved value (`auto` → prefers-color-scheme); before JS, the `:root` default renders dark.

| Group | Tokens | Dark | Light |
| --- | --- | --- | --- |
| Text | `--text` / `--text-muted` / `--text-faint` | `#f4ecdd` / `#a5b3bc` / `#8fa1ab` | `#16232c` / `#4e606c` / `#647580` |
| Solid surfaces | `--surface-solid` / `--surface-card-solid` / `--surface-raised` | `#0d2233` / `#0e2436` / `#12304a` | `#f7f9f6` / `#f2f5f2` / `#ffffff` |
| Cards | `--surface-card` | `linear-gradient(158deg, rgba(18,42,61,.80), rgba(9,26,40,.66))` | `linear-gradient(158deg, rgba(255,255,255,.78), rgba(243,246,243,.62))` |
| Translucent controls | `--surface-glass` / `--surface-input` / `--surface-chip` | `rgba(6,20,32,.62)` / `rgba(255,255,255,.055)` / `rgba(255,255,255,.05)` | `rgba(255,255,255,.66)` / `rgba(255,255,255,.62)` / `rgba(255,255,255,.55)` |
| Hairlines | `--line` (derived), `--line-soft` | `rgb(accent / .22)`, `rgba(255,255,255,.08)` | `rgb(accent / .32)`, `rgba(22,35,44,.10)` |
| Depth | `--shadow-card`, `--shadow-pop`, `--shadow-tile`, `--sheen` | dark inset highlight + deep shadows | soft cool shadows + white inset/high sheen |
| Semantics | `--positive`, `--negative`, `--positive-bg`, `--negative-bg`, `--danger`, `--danger-strong`, `--danger-bg`, `--danger-border`, `--on-danger` | mint `#7fc8b2`, coral `#f09286`; on-danger dark ink | deep teal `#157a62`, rust `#b23b2e`; on-danger white |
| Interaction | `--focus-ring`, `--scrollbar`, `--scrollbar-hover`, `--dialog-backdrop`, `--tab-active-bg`, `--tab-active-text`, `--input-placeholder` | accent ring, light scrollbar, dark blur backdrop | accent ring, dark scrollbar, milky active tab, faint backdrop |
| Overlays | `--veil-soft/medium/deep` (`--wp-veil-*` aliases in wallpaper), `--vignette`, `--grain-opacity` | dark teal veins `rgba(3,10,17,.26/.42/.58)`, grain `.14` | light veil `rgba(240,242,236,.22/.38/.56)`, grain `.10` |
| Editing | `--guide-line`, `--guide-line-strong`, `--edit-chip-bg` | faint white lines, dark chip | faint ink lines, white chip |
| Scene opacity | `--pattern-opacity` | `.42` | `.26` |
| Misc | `--bg-fallback` (body background before wallpaper) | `#06121d` | `#dfe8ee` |

`--line` is derived at the end of `theme.css`: `rgb(var(--accent-rgb) / .22)` for dark and `.32` for light, so changing a palette automatically re-tints card borders, chips and controls. `--focus-ring` = `--accent`.

### 2.2 Palettes (`[data-palette]`)

Each palette block exists for dark and light in `theme.css`; `PALETTES` in `palettes.ts` holds only id, label/description keys and three preview swatches per theme.

| Id | Accent fill | On-accent | Accent text dark / light | World (dark → light) |
| --- | --- | --- | --- | --- |
| `lapis` **Lapis & Brass** (default) | `#d6a548` | `#1b1408` | `#ecc67d` / `#7a5410` | `#06121d→#11364e` lapis night, brass glow, brass pattern → `#dce8f0→#b9d0e4` porcelain-blue dawn |
| `dusk` **Dusk Glass** | `#f2a65a` | `#24160a` | `#f7c085` / `#8f4a12` | `#05141b→#0e333b` teal midnight, saffron/celadon glows → `#dff0ec→#b7dcd6` sea-mist (positive token overridden to `#0f7660`) |
| `golestan` **Golestan** | `#e2b25c` | `#1d1508` | `#f0cc86` / `#805a16` | `#061716→#123b36` garden night, brass + pomegranate → `#eef2e2→#cfe0c7` cream garden |
| `porcelain` **Porcelain Ink** | `#3b63e0` | `#ffffff` | `#9db7ff` / `#1f3fb0` | `#0c1014→#1c2a36` graphite ink, blue glow → `#f4f6f3→#d8e2ec` porcelain |
| `sakura` **Sakura** | `#f25c9a` | `#2a0b1a` | `#f8a8ca` / `#a61e63` | `#1a0b2e→#4a1440` plum/magenta night, violet glow → `#fff0f6→#f6c9dc` blossom mist |
| `emerald` **Emerald** | `#34d399` | `#04261b` | `#6ee7b7` / `#047857` | `#041a17→#0c3b34` forest/jade night, cyan glow → `#e9fbf4→#bcebdd` mint morning |
| `violet` **Ultraviolet** | `#7c3aed` | `#ffffff` | `#c4b5fd` / `#5b21b6` | `#0b071c→#2b1263` indigo/violet night, magenta glow → `#f3eeff→#d7c8fa` lavender haze |
| `crimson` **Crimson** | `#e11d48` | `#ffffff` | `#fda4af` / `#9f1239` | `#1c0910→#4a101f` ruby/ember night, amber glow → `#fff1f2→#f7c8d0` warm blush |

Accent fills/on-accent are shared between themes for each palette (same contrast pair, verified ≥4.5:1); `--accent-strong` (text/icons on surfaces), scene tokens, and sometimes semantic tokens vary per theme. Scene tokens per palette × theme: `--wp-sky-a`, `--wp-sky-b`, `--wp-glow-1`, `--wp-glow-2`, `--wp-far`, `--wp-mid`, `--wp-near`, `--wp-pattern`, `--wp-disc`.

`tests/unit/theme-contrast.test.ts` parses `theme.css` directly: structural `text/text-muted/text-faint/positive/negative` must reach ≥4.5:1 on `--surface-solid` for both themes, and each of the 8 palettes' `accent`/`on-accent` and `accent-strong`/surface pairs must reach ≥4.5:1. Current worst case is light `--text-faint` at 4.51:1. If you add or change tokens, keep this test passing rather than loosening it.

### 2.3 Wallpaper scenes

All scenes live in `src/features/appearance/scenes.tsx` (pure SVG/CSS, no images, no network) and are styled by `wallpaper.css` with `--wp-*` tokens. They render at any size, including inside `.wp-thumb` settings previews. `WallpaperLayer` stacks scene → veil (`data-dim`) → vignette → grain.

| Id | Name (en / fa keys) | Character | Pattern layer? |
| --- | --- | --- | --- |
| `ambient` (default) | Lapis Night / شب لاجوردی | Layered linear gradient with two large soft radial glows (ambient `.wp-glow-a/b`), optional girih corner | Yes |
| `dusk` | Dusk Glass / شیشهٔ غروب | Radial sky glows, a soft moon/sun disc, three SVG ridge/lake silhouettes with a horizon stroke | No |
| `golestan` | Golestan / گلستان | Garden gradient, elliptical horizon glow, bottom horizon band, girih pattern over a wider fade | Yes |
| `dawn` | Saffron Dawn / سپیدهٔ زعفرانی | Warm sky, large low sun glow, three soft SVG horizon bands | No |
| `minimal` | Minimal / مینیمال | Two-stop gradient, corner glow, 36 deterministic star dots (`.wp-stars`) | No |

- **Girih pattern (`GirihPattern`)**: inline SVG with viewBox 0 0 1440 900, `preserveAspectRatio="xMidYMid slice"`, `<pattern>` 104 px tile (two rotated squares, circle, spokes, connecting lines), stroke `var(--wp-pattern)`, radial fade mask from the top inline-start corner. Unique ids via `useId().replace(/[^a-zA-Z0-9]/g,'')`. CSS sets `opacity: var(--pattern-opacity)`, mirrors horizontally with `scaleX(-1)` when `html[dir="rtl"]`. `pattern` setting is gated by `sceneSupportsPattern(wallpaperId)`; custom wallpapers and non-pattern scenes ignore it.
- **Custom wallpaper** (`wp-custom`): `background-size: cover; background-position: center`, rendered over the theme veil/vignette/grain. The upload pipeline lives in `appearance/upload.ts` (see `ARCHITECTURE.md` §4).

## 3. Typography

- **Manrope** — Latin UI, labels, Latin numerals; weights 300–800. Clock time is Manrope 300 with tabular numerals; market rates use Manrope 650.
- **Vazirmatn** — all Persian UI and Persian digits; `html[lang="fa"] body` switches the stack to Vazirmatn first; rules with `.fa`-like fallback use the combined stack `"Manrope", "Vazirmatn"`. Persian line-height defaults to 1.7 (`html[lang="fa"] body`).
- **Lalezar** (arabic subset, 400) — only the brand wordmark in the settings sidebar (`.settings-wordmark`, `t('app.brandName')`: “Raha” / “رها”). Never body copy.
- All fonts are bundled woff2 files from Fontsource with OFL license texts in `src/assets/fonts/licenses/`. No Google Fonts or remote font requests. Base font size 13 px; body line-height 1.5 (Latin) / 1.7 (Persian).
- Type scale in use: clock `clamp(48px, 24cqw, 112px)` weight 300 letter-spacing −0.04em; weather temp `clamp(42px, 15cqw, 66px)` weight 300; card titles 15 px/700; widget empty titles 12.5–13 px/650; body 12–13 px; labels 12 px/650 muted; meta 10–11.5 px; table/dialog body 11.5–13.5 px.
- **Mixed-direction text:** numeric runs, code/currency pairs and URLs use `<bdi className="ltr">` or `dir="ltr"` (e.g., clock time, market rates/change, pair codes, URLs). Persian digits come from `toLocaleDigits` / `Intl` formatting, never hardcoded (the i18n test forbids Persian code points outside `lib/i18n`).
- Avoid all-caps tracking, decorative eyebrow labels, or text baked into images; only the settings brand wordmark is display type.

## 4. Layout metrics and breakpoints

### Page and grid

- `.page` min-height 100dvh; `.page-inner` max-width **1408 px**, `margin: 0 auto`, padding `22px clamp(20px, 4vw, 64px) 28px`. At 1440×900 the content area is ~1293 px wide (close to the 1280 px design target) and the default layout fits in exactly 900 px with no page scroll.
- `.top-area` min-height 54 px, margin-bottom 18 px; `SearchBar` root max-width 640 px, pill height 54 px, radius 999 px; `.page-controls` absolutely centred at the inline end on wide screens. `@media (max-width: 1120px)` stacks the controls below the search bar and removes the search max-width. `@media (max-width: 560px)` hides the key hint.
- `.bento-grid`: 12 columns `minmax(0,1fr)`, `grid-auto-rows: 64px`, gap 14 px. Row height for `h` rows = `h × 64 + (h − 1) × 14` px. Default layout is three full-height 4-column stacks of 10 rows: columns 0–3 = clock (0–3), links (3–6), markets (6–10); columns 4–7 = weather (0–3), calendar (3–8), network (8–10); columns 8–11 = reading (0–6), companion (6–10). The 8 widgets still total 10 rows and fit 1440×900 without page scroll.
- Widget shells carry inline `--h` and grid placement. `.widget-shell` has `container-type: size`, so every widget’s CSS can size itself from its actual card box. `.glass-card` fills the shell (`width/height: 100%`), `border-radius: 22px`, padding `20px 22px`.
- `@media (max-width: 899px)`: grid switches to a single-column flex stack with reading-order DOM; each shell gets explicit height from `--h`; `.grid-guide` and `.edit-helper` are hidden. No JavaScript layout recalculation.
- Edit overlays: Move chip and Hide button sit centred on the card’s top edge (`top: -11px`, 26 px tall); the resize handle sits on the bottom edge (`bottom: -11px`, 30×30). This keeps them out of the card content while remaining inside the 14 px gaps/above the outer outline. `.widget-shell.is-editing` gets a dashed accent outline offset 4 px; dragging raises z-index to 20 and shows a solid accent ring + pop shadow.

### Dialog widths and breakpoints

- `.dialog` is a full-viewport native dialog; `.dialog-panel` widths: `sm` 430 px, `md` 560 px, `lg` 740 px, `xl` 960 px (`--dialog-w`). Max height `min(88dvh, 800px)`; `SettingsDialog` sets `height: min(640px, 84dvh)` and hides body padding so its grid can fill. Settings breakpoint ≤720 px turns the sidebar into a horizontal scroller. Link edit rows switch from 4 columns to a 2-row grid below 640 px.
- `dialog` animation is a 180 ms fade + 6 px rise/scale; native backdrop gets 6 px blur.

### Container queries (per widget, measured on `.widget-shell`)

| Scope | Query | Effect |
| --- | --- | --- |
| Generic empty states | `max-height: 245px` | hides `.empty-icon`, tightens gaps and lowers body/title size so 2–3 row cards fit |
| Clock | `max-height: 190px` | compacts padding, hides top row (greeting/timezone), smaller clock/date |
| Clock | `max-width: 290px` | reduces clock/date/timezone size, hides the pencil icon, shrinks greeting pill |
| Weather | `max-height: 195px` / `162px` | compacts padding/temp/icon; hides the facts row at 162 px |
| Weather | `max-width: 300px` | smaller meta text/gaps |
| Calendar | `max-height: 410px` / `345px` | compacts padding/footer; hides footer |
| Calendar | `max-width: 320px` | reduces padding/title/Today button |
| Calendar | weekend styling | headers and day cells with `data-weekend="true"` use `--accent-strong` (today keeps `--on-accent`); colors come from tokens |
| Quick links | `max-height: 240px` | compacts padding/gaps, 42 px tiles, tighter rows and note so the default two rows fit |
| Quick links | `max-height: 205px` | hides lock note |
| Quick links | `max-width: 330px` | tighter grid gaps, 10 px labels, smaller favicon/letter |
| Network | `max-height: 180px` / `max-width: 300px` | compacts padding/gap/IP; shrinks IP and latency values |
| Reading | `max-height: 330px` | hides snippets, compact rows and 13 px titles |
| Markets | `max-width: 330px` | hides sparkline column (2-column rows) |
| Markets | `max-height: 230px` | compacts padding/rows/footer |
| Companion | `max-width: 360px` | compact row, 24 px mood buttons, smaller bubble/labels/edit button, fluid art capped at 128 px |
| Companion | `max-height: 260px` / `205px` | hides hint/dots and tightens rows; then hides bubble/labels/caption and caps art at 88 px |
| Companion | `max-width: 340px` and `min-height: 280px` | switched to a centered vertical layout: fluid pet on top, info underneath, pencil pinned to the head’s inline-end |

Rules when editing these: use `cqw`/`cqh` only on descendants of `.widget-shell`; the container itself cannot query itself; never `transition-all` on a `cq`-sized element; always check the widget at its minimum w×h and at wide/tall extremes.

## 5. Materials and components

- **Glass card (`.glass-card`)**: `--surface-card` background (opaque `--surface-card-solid` fallback for no-backdrop-filter), 1 px `--line` border, 22 px radius, `--shadow-card`, `backdrop-filter: blur(20px) saturate(112%)`. `::before` paints a 1 px top hairline gradient (transparent → accent 65% → transparent, 70% opacity); `::after` paints a top-end radial sheen (`--sheen`). Direct children are raised to z-index 1. `.widget-card` adds `display:flex; flex-direction:column; min-width/height:0`. Cards never use scrollbars on the outer box; inner list regions (`.links-scroll`, `.reading-list`, `.market-rows`) scroll with `.scroll-thin`.
- **Buttons (`.btn`)**: pill radius, 36 px md / 30 px sm, 13/12 px 650 weight. Variants: `primary` (accent gradient, `--on-accent` text, accent-tinted shadow), `ghost` (surface-input + accent-tinted line, backdrop blur), `quiet` (transparent, muted → surface hover), `danger` (danger fill, on-danger text), `dangerGhost` (danger-tinted background/border/text). `.icon-btn` is a 32 px square-round ghost icon button (28 px in `.widget-actions`); hover fills surface-input with line-soft border. Disabled = 50% opacity and no pointer.
- **Chips (`.chip`)**: 26 px pill, 11.5 px/650, surface-input + line border, used for header actions (Edit, 3 feeds) and starter feeds. `.chip-accent` and `.chip-danger` modifiers exist.
- **Pills/badges:** `.pill-badge` (accent-tinted greeting), `.data-flag` (inline warning icon in accent-strong, used for stale/error states).
- **Inputs:** `.input`/`.select` 38 px tall, 12 px radius, surface-input background, line-soft border, focus swaps to surface-solid + 3 px accent ring at 16% opacity. Labels 12 px/650 muted; hints 11.5 px faint; field errors 11.5 px negative colour. Inline errors sit directly under fields; form-level errors use `.dialog-error` (danger-tinted box) and success notes `.dialog-success`.
- **Switch:** 40×24 px pill, thumb 18 px, accent fill + `--on-accent` thumb when on; RTL slides the thumb the opposite way. `.switch-row` lays out label/description + switch with 16 px gap; `.is-disabled` drops opacity to .62.
- **Segmented:** a `<fieldset>` reset into an inline pill group; active option uses accent fill + on-accent text + accent shadow. Inside `.settings-section` it aligns to the start rather than stretching.
- **Dialog content blocks:** `.dialog-head` (title 17 px/700 + close icon; bottom hairline), `.dialog-body` (padding 18px 22px, scrollable), `.dialog-foot` (flex-end actions, 14/18 padding, top hairline). `.dialog-foot-split` places the destructive action at the inline start with `.dialog-foot-actions` pushed to the end. `.form-grid` is a 2-column grid, `.form-stack` a 14 px-gap column; `.dialog-section` separates blocks by 18 px with `.dialog-section-title` 13 px/700. `.dialog-message` is 13.5 px muted with `white-space: pre-line` for summary lists.
- **Settings:** `.settings-layout` grid 214 px sidebar + flexible content; `.settings-tab` buttons 36 px with `data-on` active using `--tab-active-bg/text`; `.settings-brand` pinned at the sidebar bottom (Lalezar wordmark + tagline). Sections use `.settings-section` blocks (20 px stack gap) with `.settings-section-title` 13 px/700. Weekend day choices are `.weekend-day` chips in a flex-wrap group inside a borderless `fieldset.weekend-section`; pressed chips use accent tint/border/text. Palette cards are 2-column micro-grids (three 12×30 px swatches spanning two rows + name/description) with accent ring when active. Scene options are 104 px-min thumbnail buttons; selected gets accent border/tint/ring. Widget toggle rows show a 34 px accent-tinted icon tile + copy + switch. Privacy lead text is 14 px/650, the request table sits in a rounded hairline container with `.privacy-table` (min-width 520 px, horizontal scroll on narrow).
- **Wallpaper thumbnails:** `.wp-thumb` has `aspect-ratio: 16/10`, 12 px radius, overflow hidden; scenes render inside at 100% size. Custom thumb is a background-image div; empty custom slot is a dashed placeholder with an image-plus icon.
- **Edit overlay:** `.edit-chip` and `.edit-hide` use `--edit-chip-bg`, accent line, blur(12px), 0 6px 16px shadow, 11 px/650 label; `.resize-handle` uses the same surface with a diagonal-line SVG. `touch-action: none` on editing shells and handles.
- **Icons:** `lucide-react` only, size 12–26 px, stroke 1.6–2.2; pin/icon accents use `--accent` or `--accent-strong`. Weather icons are lucide art inheriting accent-strong. Cat and dog art are inline SVGs (`CatArt`, `DogArt`, both class `.pet-art`) with cream/golden gradients and an accent-gradient collar; fluid size from `clamp(96px, 52cqh, 196px)` with its aspect ratio preserved; hearts use `#f08a7d` (the only fixed accent-like hex in widget CSS).
- **Scrollbars:** `.scroll-thin` (6 px, token-coloured thumb, transparent track); applied to lists, dialog bodies, settings content and the timezone list.

## 6. Motion

- **No entrance animation on page load.** Opening a tab must feel instant.
- Durations are 120–180 ms on colour, border, background, transform, opacity; 250 ms on veil changes; 900 ms pet hearts; dialogs 180 ms `dialog-in`; search menus `pop-in` 160 ms. `transition-all` is never used on container-query-sized elements (use named properties or `transition-ui`-style explicit lists as in the existing CSS).
- Pet hearts animate from the pet button with per-heart custom properties `--hx/--hy` and small delays; reduced-motion shortens everything to ~0 ms via the global `@media (prefers-reduced-motion: reduce)` block in `base.css` (animation-iteration-count 1, transitions effectively off). Stale indicators, mood changes and layout edits stay fully usable without motion.
- Grid previews during drag/resize snap live without CSS transitions (see ARCHITECTURE §5).

## 7. RTL and accessibility rules

- Layout uses logical properties almost everywhere (`inset-inline-start/end`, `padding-inline`, `margin-inline-start`, `border-inline-end`). Physical exceptions are deliberate: SVG pattern mirroring via `scaleX(-1)`, heart origin coordinates, directional chevrons swapped in JS, and the RTL resize-handle cursor (`nesw-resize`). Grid pointer drag/resize math mirrors `x` and width in RTL via `layout/pointer-math.ts`; in RTL `x=0` is the rightmost column.
- `dir="ltr"`/`.ltr` (inline-size isolate) wraps clock time, URLs, network IPs, numeric quotes, rate/change values, market pair codes and engine/bang shortcuts so mixed bidi strings stay readable in Persian.
- Focus: global `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px }`; icon buttons/inputs rely on it; only `:focus` outline is globally suppressed so custom focus rings (inputs) are not doubled. Never remove focus outlines without a replacement.
- Native semantics: `<section>` cards, `<button>` for every interactive element (never clickable `<div>`s, except the documented BentoGrid drag surface which carries `role="group"`, `tabIndex`, keyboard handlers and ARIA labels), `<a>` for links, `<nav>` for settings sections, `<dialog>` for modals, `<fieldset>` for segmented groups. Form inputs have labels or aria-labels; errors are adjacent text; status/error messages inside dialogs use `role="status"`/`role="alert"` where appropriate.
- Icons paired with text/labels are `aria-hidden`; standalone icon buttons carry `aria-label` + `title`; decorative scenes/cat/hearts are hidden from assistive tech; `data-flag` warnings carry `role="img"` + `aria-label` or adjacent explanatory text.
- Keyboard: Search (`/`, `Ctrl/Cmd+K`, Escape clear/blur); edit mode (see WIDGETS/ARCHITECTURE); all dialogs close on Escape and restore focus; switches/segmented/mood buttons expose pressed/checked state. Calendar cells are buttons (35–42 tab stops — a roving tabindex is on the roadmap).
- Contrast: see `theme-contrast.test.ts`; text sizes stay ≥10.5 px only for non-essential metadata (faint colours still pass AA on solid dialog surfaces; glass cards sit over a narrowed tonal range of wallpapers + veil).

## 8. Adding visual things

- **New palette:** follow `ARCHITECTURE.md` §11.2; add both theme blocks in `theme.css`, metadata + preview in `palettes.ts`, catalog keys, palette id in the contrast test and `DATA-MODEL.md` enum, and add/refresh screenshots. Keep accent/on-accent ≥4.5:1 and accent-strong ≥4.5:1 on the theme’s `--surface-solid`.
- **New scene:** follow `ARCHITECTURE.md` §11.3; add component + CSS using only `--wp-*` tokens; add metadata/catalog keys; if it supports the girih pattern, render `<GirihPattern />` only when `pattern` is true and declare `supportsPattern: true`; check it inside `.wp-thumb` as well as full-screen in both themes/palettes.
- **New widget styles:** put layout inside the existing `.widget-*` pattern in `widgets.css`, prefix classes with the widget name, add container queries near it, and verify at every allowed size class (min, default, max width and min/max height) in both themes and both directions. Do not use raw colours; use `--text*`, `--accent*`, `--surface*`, `--positive/negative`, `--line*`.
- **Icon changes:** edit `public/icon/icon.svg` (rounded-square lapis gradient, girih corner lines, brass arched doorway, sun disc, base line) and run `pnpm icons` (ImageMagick). Manifest entries are in `wxt.config.ts`.

## 9. Visual verification

- `pnpm screenshots` regenerates the 24 files in `docs/screenshots/` (needs the preview server, see `DEVELOPMENT.md`). The script seeds demo data (Tehran weather, four Iran-market assets, three feeds, a two-week companion mood history) and captures: first-run light/dark, Lapis dark, Dusk dark, Porcelain light, Golestan dark/light Persian, Sakura dark, Emerald light, Ultraviolet dark Persian, Crimson light, edit mode, five settings tabs, six dialogs and a 1280×800 view. Review the affected shots after any visual change and commit the updated PNGs.
- When reviewing, check: 1440×900 and 1280×800; light and dark; English and Persian (RTL); all eight palettes; at least one non-default scene plus custom upload; edit mode at minimum widget sizes; calendar with a 6-week month; stale/loading/error states; reduced-motion (toggle OS setting) for hearts/dialog animations.
