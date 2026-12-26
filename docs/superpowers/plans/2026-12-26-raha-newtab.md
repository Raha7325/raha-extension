# Raha New Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Raha Chrome MV3 new-tab extension exactly as specified in `docs/design.md` Revision 2: bilingual (EN/FA), light/dark with four palettes, free-form grid layout editing, timezone-aware clock, opt-in online data widgets, and zero telemetry.

**Architecture:** WXT 0.21 + React 19 + TypeScript + Tailwind 4 single new-tab entrypoint, no background script. Local state lives in versioned `chrome.storage.local` slices (with a preview fallback) and IndexedDB for one custom wallpaper. A pure push-down grid engine powers drag/resize/hide. Themes, palettes and five token-driven SVG wallpaper scenes are CSS-variable based. Online widgets (weather, markets, reading) call typed API modules only after explicit opt-in, with TTL caches in storage.

**Tech Stack:** WXT 0.21, React 19, TypeScript, Tailwind CSS 4, lucide-react, jalaali-js, Vitest, Biome, Playwright (dev).

**Spec:** `docs/design.md` (Revision 2; approved).

## Global Constraints

- Manifest permissions: `permissions: ["storage", "favicon"]`, `optional_permissions: ["bookmarks"]`, `optional_host_permissions: ["https://*/*"]`. No `host_permissions`, no background/service worker, no content scripts.
- Zero telemetry/analytics/ads/accounts. No extension-originated fetch on a fresh default page. Only `lib/online.ts` performs non-favicon fetches; `credentials: "omit"`, HTTPS, timeouts.
- All UI strings come from `messages.en.ts` / `messages.fa.ts` via `t()`; both catalogs must have identical keys and placeholders.
- Numbers/dates localized; Persian digits in `fa`; numeric runs isolated in RTL; layout uses logical CSS properties.
- Every persisted value and every import passes through a `normalize*` function. Never trust storage/import/feed HTML. No `dangerouslySetInnerHTML`.
- Visual tokens come from `styles/theme.css`; no raw hex colors in feature components where a token exists. No `transition-all` on container-query-sized elements.
- No entrance animation on new-tab load. Respect `prefers-reduced-motion`.
- Fonts bundled locally; no remote fonts/assets. No `@dnd-kit`; use the custom grid engine.
- Desktop grid: 12 columns, row unit 64px, gap 14px, max 24 rows; layout editing only at ≥900px, stacked below.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` must be green at each milestone. Commit each task.

## Review Focus

- **Stored data is hostile/corrupt**: garbage JSON, out-of-range rects, overlapping layouts, invalid fonts/URLs, huge arrays, non-https links, `javascript:` URLs in imported backups and feeds must be dropped or clamped, never crash the page.
- **Network stays silent until opted in**: no fetch for weather/markets/feeds while switches are off or lists empty; no fetch of weather at all without a saved city; geocoding only while the city dialog is open and typing. Permissions requested only from direct user clicks.
- **Time boundaries**: DST changes, non-hour offsets (Asia/Kathmandu, Asia/Tehran), cross-midnight date keys, Jalali leap years and month lengths, week starts (Sat/Mon), 12h AM/PM in both languages, `today` highlight following the chosen timezone.
- **Small/odd grid rects**: every widget at its min w×h and at extreme wide/tall rects must not clip critical controls or overflow. Hidden widgets and edits made in another open tab must be handled; a failed placement must leave the existing layout unchanged.
- **RTL + light theme**: mirrored layouts, dialogs, inputs and numbers stay readable; light glass cards keep contrast over the brightest and busiest wallpapers; favicon failures fall back to letter tiles; empty/error states never render blank cards.

---

## Task 1: Scaffold, fonts, tokens, manifest

**Files:** `package.json`, `pnpm-lock.yaml`, `.gitignore`, `wxt.config.ts`, `tsconfig.json`, `vitest.config.ts`, `biome.json`, `entrypoints/newtab/{index.html,main.tsx}`, `src/assets/fonts/*`, `src/styles/{index.css,fonts.css,theme.css}`, `src/app/App.tsx`.

**Interfaces:**
- Produces: WXT project where `pnpm build` emits `.output/chrome-mv3/manifest.json` with the exact permissions in the spec; `applyTheme()` sets `data-theme`, `data-palette`, `data-pattern` on `<html>`.
- Produces: CSS tokens `--text`, `--text-muted`, `--text-faint`, `--surface-card`, `--surface-solid`, `--surface-raised`, `--surface-input`, `--surface-glass`, `--line`, `--line-soft`, `--shadow-card`, `--sheen`, `--positive`, `--negative`, `--accent`, `--accent-rgb`, `--accent-strong`, `--on-accent`, `--wp-sky-a`, `--wp-sky-b`, `--wp-glow-1`, `--wp-glow-2`, `--wp-far`, `--wp-mid`, `--wp-near`, `--wp-pattern`, `--wp-disc`.

- [ ] Init git + pnpm project; install deps; copy fonts + OFL licenses; `.gitignore`.
- [ ] Write `wxt.config.ts`, tsconfig, Biome/Vitest config, `pnpm prepare` (`wxt prepare`).
- [ ] Write token CSS for both themes × 4 palettes; create `entrypoints/newtab` rendering a placeholder with wallpaper gradient; build and inspect manifest.
- [ ] Test manifest invariant and token contrast; run checks; commit.

## Task 2: i18n, formatting and time helpers

**Files:** `src/lib/i18n/{index.tsx,locales.ts,messages.en.ts,messages.fa.ts}`, `src/lib/time.ts`, tests.

**Interfaces:**
- Produces: `type Lang = 'en' | 'fa'`; `resolveLanguage(setting: Language): Lang`; `I18nProvider`, `useI18n(): { lang; dir; isFa; t(key, vars?); n(value, options?); }`; `t(key, vars?, lang?)` pure helper.
- Produces `lib/time.ts`: `isValidTimeZone(tz)`, `effectiveTimeZone(setting: 'local' | string): string`, `zonedParts(now: Date, tz: string): ZonedParts` (`{ year, month, day, hour, minute, second, weekday, dateKey }`), `dateKeyOf(parts)`, `todayKeyIn(tz, now)`, `parseDateKey`, `daysBetweenKeys(a, b)`, `addDaysKey(key, n)`, `listTimeZones(now): { id; city; offsetLabel; offsetMinutes }[]`, `timeZoneOffsetLabel(tz, now)`, `formatRelativeTime(iso, now, lang)`.
- Produces `toLocaleDigits(input, lang)`, `formatNumber(value, lang, options)`.

- [ ] Write failing tests: language auto resolution (fa-IR→fa, en-GB→en), interpolation, digit conversion, `zonedParts` for Asia/Tehran + America/New_York across DST, cross-midnight dateKey (Pacific/Kiritimati vs America/Los_Angeles), `daysBetweenKeys`, timezone list includes local/known zones with offsets, i18n key parity/placeholder parity/no stray Persian outside catalogs.
- [ ] Implement helpers and catalogs; run tests; commit.

## Task 3: Storage, settings and normalizers

**Files:** `src/lib/browser.ts`, `src/lib/storage.ts`, `src/lib/url.ts`, `src/features/settings/{settings.ts,SettingsProvider.tsx}`, `src/features/links/links-store.ts`, `src/features/reading/feeds-store.ts`, `src/features/companion/companion-store.ts`, tests/fixtures.

**Interfaces:**
- `browser.ts`: narrow `chromeApi` interface + `isExtension()` (checks `chrome.storage.local` + `chrome.runtime.id`) so preview/tests run without extension APIs.
- `storage.ts`: `readStored(key, normalize)`, `writeStored(key, value)`, `removeStored(keys)`, `subscribeStorage(key, cb)`, `useStorageSlice<T>(key, normalize, initial?)` → `{ value, setValue, ready }`; localStorage fallback in preview.
- `settings.ts`: `Settings`, `defaultSettings()`, `normalizeSettings(raw)`, `SETTINGS_KEY = 'raha.settings'`; includes `links.showBookmarks: boolean`, `appearance`, `clock.timezone`, `weather`, `markets`, `reading`, `companion`.
- `SettingsProvider`/`useSettings()` → `{ settings, update(fn: (s: Settings) => Settings), ready }`.
- `links`: `Shortcut`, `defaultLinks()`, `normalizeLinks(raw)`; `feeds`: `Feed`, `normalizeFeeds(raw)`; `companion`: `CompanionState`, `normalizeCompanion(raw, todayKey)`.
- `url.ts`: `normalizeHttpUrl(input)`, `hostOf(url)`, `uid()`.

- [ ] Tests: settings normalization rejects bad enum/URL/tz/quotes/city, fills defaults; links normalization drops non-http/javascript/oversized; feeds normalization validates https and dedupes origins/URLs; companion clamps moods 1–5, drops bad keys, prunes >730 days; preview storage slice round-trips.
- [ ] Implement; tests pass; commit.

## Task 4: Grid engine

**Files:** `src/features/layout/grid-engine.ts`, `src/features/layout/layout-defaults.ts` (re-exports limits/defaults), tests.

**Interfaces:**
- `type WidgetId`, `Rect`, `WidgetPlacement extends Rect { visible }`, `LayoutState { widgets: Record<WidgetId, WidgetPlacement> }`.
- `GRID_COLS = 12`, `MAX_ROWS = 24`, `ROW_UNIT = 64`, `GRID_GAP = 14`.
- `WIDGET_LIMITS: Record<WidgetId, { minW; minH; maxW; maxH; defaultRect: Rect }>` (values from spec §4.5), `WIDGET_ORDER: WidgetId[]`.
- `defaultLayout(): LayoutState`, `normalizeLayout(raw): LayoutState`.
- `resolveLayout(state, activeId, candidate): { ok: true; widgets } | { ok: false; reason }` (push-down, active first, others sorted y,x then tie by order; rejects invalid bounds/sizes and bottom > 24).
- `moveWidget`, `resizeWidget`, `hideWidget`, `showWidget` (findSpot), `isValidRect`.

- [ ] Tests: default layout has no overlaps; move into another widget pushes it down; cascade push; resize pushes; move works when moving away leaves gap (no compaction); invalid bounds/oversize/beyond-24 rejected; `normalizeLayout` repairs overlapping/garbage; `showWidget` finds free or bottom spot; hidden widgets don't collide; order deterministic.
- [ ] Implement; tests pass; commit.

## Task 5: UI primitives, providers, app shell

**Files:** `src/components/ui/{Dialog.tsx,ConfirmDialog.tsx,Switch.tsx,Segmented.tsx}`, `src/features/appearance/{theme.ts,ThemeProvider.tsx,palettes.ts}`, `src/app/{App.tsx,PageControls.tsx,ErrorBoundary.tsx}`, `entrypoints/newtab/main.tsx`, `src/styles/app.css` (base primitives).

**Interfaces:**
- `Dialog({ open, onClose, title, size?, footer?, children })` native dialog; `ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel, danger? })`.
- `Switch({ checked, onChange, label, disabled?, id? })` role=switch; `Segmented({ value, onChange, options, label })`.
- `palettes.ts`: `PALETTES` metadata (`id, labelKey, accentHex`), `PALETTE_IDS`, `SCENES` metadata (`id, labelKey, supportsPattern`).
- `ThemeProvider` sets html `data-theme` (resolved auto via matchMedia + listener), `data-palette`, `data-pattern`, `color-scheme`.
- `App`: providers + WallpaperLayer placeholder + SearchBar placeholder + PageControls + BentoGrid placeholder; editing state.

- [ ] Implement primitives + providers; `pnpm build`; manual preview screenshot dark/light; commit.

## Task 6: Appearance — scenes, wallpaper layer, custom upload

**Files:** `src/features/appearance/{WallpaperLayer.tsx,scenes/AmbientScene.tsx,DuskScene.tsx,GolestanScene.tsx,DawnScene.tsx,MinimalScene.tsx,SceneThumbnail.tsx,upload.ts}`, `src/lib/idb.ts`, `src/features/settings/AppearancePanel.tsx`.

**Interfaces:**
- `WallpaperLayer({ settings })`; `Scene({ pattern })` components using only `--wp-*` tokens; `SceneThumbnail({ scene })`; `uploadCustomWallpaper(file): Promise<{ ok: true } | { ok: false; error: 'type' | 'size' | 'decode' }>`, `getCustomWallpaper()`, `deleteCustomWallpaper()`; `useCustomWallpaperUrl(enabled)`.
- `AppearancePanel` (inside settings) updates `settings.appearance` live: theme, palette, wallpaper, dim, pattern, custom upload/replace/remove.

- [ ] Implement IDB + upload processing; scenes; WallpaperLayer with veil/vignette/grain; AppearancePanel.
- [ ] Component test/feedback: preview fallback renders scenes without error; unit test scene metadata pattern support; build; commit.

## Task 7: Search bar

**Files:** `src/features/search/{engines.ts,resolve-query.ts,SearchBar.tsx,EngineMenu.tsx}`, tests.

**Interfaces:** `SEARCH_ENGINES`, `BANGS`, `resolveQuery(input, settings): { url; engineId } | null`, `SearchBar` (controlled input, engine menu, bang hint, `/` + Ctrl/Cmd+K shortcut, Escape clears/blurs, navigates via `window.location.assign`).

- [ ] Tests: direct https URL, host-like inputs (`example.com`, `localhost:5173`, `sub.domain.co/path`), plain queries, bangs `!g/!d/!b/!w/!yt/!gh`, custom template validation/fallback, encoding.
- [ ] Implement UI + navigation; build; commit.

## Task 8: Clock, timezone dialog, calendar

**Files:** `src/features/clock/{ClockCard.tsx,ClockDialog.tsx,clock-logic.ts}`, `src/features/calendar/{calendar-logic.ts,CalendarCard.tsx}`, tests.

**Interfaces:**
- `clock-logic.ts`: `useNow(active: boolean)` hook in component; pure `formatClockTime(parts, { use24h, showSeconds, lang })`, `greetingForHour(hour)`, `timeZoneDisplayLabel(tz, now, lang)`.
- `calendar-logic.ts`: `resolvePrimaryCalendar(setting, lang)`, `weekStartForLang(lang)`, `buildGregorianMonth(year, month0, weekStart)`, `buildJalaliMonth(jy, jm, weekStart)` → `{ weeks, cells: DayCell[] }` with `{ gy, gm, gd, jy, jm, jd, inMonth, key, weekday }`; `shiftMonth`, `todayCells(now, tz, lang, primary)`, `monthTitle`, `secondaryRangeLabel`, `fullDateLabels`, `weekdayLabels`.
- `ClockCard` uses effective timezone + settings.clock + `useSettings`; `ClockDialog` timezone search + format toggles. `CalendarCard` takes `today` from effective timezone, follows primary calendar + week start, prev/next/today/selection, container-query fitted.

- [ ] Tests: Jalali month grids (Dey 1405 mapping, Esfand leap 1403/1404, 6-week months), Gregorian Feb/Dec 2026, week starts Sat/Mon, month shift across years, secondary range labels, full date labels, clock 12h/24h AM/PM en/fa, seconds, timezone label.
- [ ] Implement; build; screenshot preview; commit.

## Task 9: Quick links + optional bookmarks

**Files:** `src/features/links/{favicon.ts,bookmarks.ts,LinksCard.tsx,LinksDialog.tsx,LinkIcon.tsx}`, tests for link-utils/favicon helpers.

**Interfaces:** `normalizeHttpUrl`, `titleFromUrl`, `faviconUrl(url)`, `letterFor(title, url)`, `useBookmarks(enabled)` (requests nothing; loads bar recursively ≤24, listens to chrome.bookmarks events), `LinksCard`, `LinksDialog`.

- [ ] Tests: URL normalization/validation, letters, default links count/validity.
- [ ] Implement card (tile grid + scroll + fallback letter tiles + lock line), dialog (edit list, add/remove/up/down, validation, bookmarks switch with permission request directly in click, removal revokes permission).
- [ ] Build; commit.

## Task 10: Companion (pet + mood)

**Files:** `src/features/companion/{companion-logic.ts,CatArt.tsx,MoodFaces.tsx,CompanionCard.tsx,CompanionDialog.tsx}`, tests.

**Interfaces:** `dayNumber(adoptedAt, todayKey)`, `lastSevenDays(history, todayKey)`, `pruneMoodHistory(history, todayKey, keepDays=730)`, `bubbleKey({ timeOfDay, todayMood, override? })`, `timeOfDay(hour)`; `CatArt({ className })` inline SVG with useId; `MoodFaces`; `CompanionCard` (uses `useNow` hourly/at minute? simple 60s interval or computed on render with a 60s ticker; timezone-aware date key; pet click hearts + bubble override for 2.5s); `CompanionDialog` name editor.

- [ ] Tests: day counts across month/year, 7-day strip ordering/empty, pruning boundaries (future dates kept? clamp), bubble selection by time/mood, mood selection persistence uses effective timezone day key.
- [ ] Implement; build; preview both languages; commit.

## Task 11: Online data widgets

**Files:** `src/lib/online.ts`, `src/lib/cache.ts`, `src/features/weather/{weather-api.ts,wmo.ts,WeatherArt.tsx,WeatherCard.tsx,WeatherDialog.tsx}`, `src/features/markets/{frankfurter.ts,Sparkline.tsx,MarketsCard.tsx,MarketsDialog.tsx}`, `src/features/reading/{rss-parser.ts,feeds-api.ts,ReadingCard.tsx,FeedsDialog.tsx,permissions.ts}`, fixtures + tests.

**Interfaces:**
- `online.ts`: `NetworkError(kind, status?)`, `fetchText(url, { timeoutMs, signal })`, `fetchJson<T>(url, opts)`.
- Weather: `searchCities(query, signal)`, `buildForecastUrl(city, units)`, `parseForecast(raw)`, `wmoCondition(code)`, cache `{ key, fetchedAt, data }`, `WEATHER_TTL_MS = 20*60_000`.
- Markets: `buildSeriesUrl(base, quotes, today)`, `parseSeries(raw, quotes)`, `parseCurrencies(raw)`, `MARKET_TTL_MS = 6*60*60_000`, `CURRENCIES_TTL_MS = 7*24*60*60_000`, `FALLBACK_CURRENCIES`.
- Reading: `parseFeed(xml)`, `stripHtml`, `fetchFeed(url)`, `FEEDS_TTL_MS = 15*60_000`, `requestOriginPermission(origin)`, `removeOriginPermission(origin)`, `clearEntryAndRefresh...` helpers.
- Cards respect off states (no fetch), cache-first mount, background refresh when stale, keep cache on failure + stale marker, inline error + Retry with no cache, manual refresh control, internal scroll; dialogs implement add/enable/disable flows; feed permission request happens synchronously within the click handler; removing a feed revokes unused origin permission.

- [ ] Tests: fixtures for Open-Meteo geocode/forecast, WMO mapping, Frankfurter series with weekend/holiday gaps + missing quote + empty, currency parsing, RSS2/Atom/RDF/CDATA/malformed/unsafe links, TTL freshness, cache key stability.
- [ ] Implement; build; verify preview with mocked routes and real API smoke; commit.

## Task 12: Remaining settings panels, backup, reset

**Files:** `src/features/settings/{SettingsDialog.tsx,GeneralPanel.tsx,WidgetsPanel.tsx,PrivacyPanel.tsx,DataPanel.tsx}`, `src/features/backup/{backup-schema.ts,export-backup.ts,import-backup.ts,reset.ts}`, tests.

**Interfaces:** `SettingsDialog({ open, onClose })` with sidebar tabs; panels as in spec §5.4; `buildBackup()`, `downloadBackup()`, `validateBackup(raw): ImportResult`, `applyImport(data, wallpaperBlob)`, `resetAllData()`, `clearOnlineCaches()`.

- [ ] Tests: backup validation (good fixture, wrong app/schema, oversized values, bad URLs/enums/timezones, wallpaper mime/size/base64, summary counts); normalizers idempotent.
- [ ] Implement panels; dialog flows; Build; preview both languages; commit.

## Task 13: E2E, screenshots, README, final check

**Files:** `playwright.config.ts`, `tests/e2e/*`, `tests/e2e/serve.mjs`, `README.md`, `.gitignore` updates, `docs/screenshots/*`.

- [ ] Attempt `pnpm exec playwright install chromium`; write Playwright tests: fresh load zero fetch (route spy), theme/palette switch + attributes, language switch RTL, search URL resolution (stub navigation), grid drag/resize/hide + reload persistence, weather enable flow with mocked routes, markets enable flow, feed add with mocked feed (preview mode), export/import validation, reset.
- [ ] Extension smoke: launch Chromium persistent context with `.output/chrome-mv3`; open newtab override (`chrome://newtab/`); check no console errors, manifest permissions, zero network calls on fresh load, theme/locale screenshots.
- [ ] Capture screenshots: 1440×900 for dark Lapis Brass EN, light Porcelain Ink EN, dark Dusk EN, light Golestan FA, edit mode, settings appearance, weather/markets/reading active states (mocked data in preview mode).
- [ ] Write README (what, load unpacked steps, privacy table, customization, timezone/city, scripts, structure, verification/known limits).
- [ ] Run full `pnpm check`; inspect `.output/chrome-mv3/manifest.json`; scan bundle for unexpected remote URLs; final report + commit.
