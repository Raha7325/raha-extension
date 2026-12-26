# Raha — a quieter new tab

<p>
  <img src="public/icon/128.png" width="88" alt="Raha icon" align="left" hspace="12" />
  A personal Chrome new-tab extension: calm, customizable, bilingual, local-first, and free of ads, promos, accounts and telemetry.<br />
  Built with WXT, React, TypeScript and Tailwind CSS.
</p>

<br clear="left" />

![Raha in Lapis & Brass dark theme](docs/screenshots/03-lapis-dark-en.png)

## What it is

Raha replaces Chrome's new tab with a quiet bento dashboard. Everything lives on your device. The only things that ever touch the network are the online data widgets you explicitly turn on, and they talk straight to their source — there is no Raha server, no analytics, no background worker, and no advertising machinery.

- **Calm by default.** No onboarding, tours, popups, toasts, badges, asks or release notes. The page opens instantly with no entrance animation.
- **Free-form bento layout.** Every widget has a real `(x, y, w, h)` spot on a 12-column grid. Drag cards anywhere, pull the corner to resize, hide what you don't need, then press Done.
- **Light, dark and automatic themes** with four built-in palettes — **Lapis & Brass**, **Dusk Glass**, **Golestan**, **Porcelain Ink** — and five offline wallpaper scenes painted from the active palette + theme, plus one custom wallpaper slot.
- **English and Persian** with instant switching, full RTL mirroring, and **Gregorian + Jalali calendars side by side**.
- **Widgets:** search, quick links + optional Chrome bookmarks, clock & date (with any IANA time zone), weather, month calendar (with configurable weekend days), RSS/Atom reading, ECB currency watchlist, network IP + latency, and a companion (cat or dog) that combines a small pet with a daily mood check-in.
- **Your data stays yours.** Settings, links, feeds, mood history, layout and wallpaper live in `chrome.storage.local` + IndexedDB. JSON export/import and a full reset are built in.

| Dusk Glass, dark | Porcelain Ink, light |
| --- | --- |
| ![Dusk Glass dark](docs/screenshots/04-dusk-dark-en.png) | ![Porcelain Ink light](docs/screenshots/05-porcelain-light-en.png) |
| **Golestan, Persian RTL, dark** | **Layout edit mode** |
| ![Golestan dark Persian](docs/screenshots/06-golestan-dark-fa.png) | ![Edit mode](docs/screenshots/08-edit-mode-dark.png) |

## Install (unpacked, personal use)

Requirements: Node 24+, pnpm, a Chromium-based browser (Chrome 109+).

```bash
pnpm install
pnpm build
```

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the `.output/chrome-mv3` folder.
4. Open a new tab. Raha is now your new tab.

To go back to Chrome's default new tab, disable or remove the extension on `chrome://extensions`; nothing else in your browser is touched.

To update after pulling changes: `pnpm install && pnpm build`, then press the reload icon on Raha's card in `chrome://extensions`.

## First run

- The default layout is ready immediately: clock & date, calendar, quick links, companion, plus tasteful **off** states for Weather, Reading, Markets and Network.
- **Weather**, **Markets**, **Reading** and **Network** make no network request until you turn them on or add a feed.
- Theme follows your system by default (`Auto`). Palette defaults to **Lapis & Brass**, wallpaper to **Lapis Night**, clock to your local time zone.
- No permissions are requested at install or on open.

### Turning on online widgets

| Widget | How to enable | What it contacts |
| --- | --- | --- |
| Weather | Weather card → **Set up city** → search a city, pick it, optionally tick "Also set the clock to this city's time zone" → **Save** | Open-Meteo geocoding (only while typing in the dialog) and Open-Meteo forecast |
| Markets | Markets card → **Turn on markets**; edit the watchlist from the pencil button | Frankfurter / ECB reference rates, and the currencies list when the edit dialog opens |
| Reading | Reading card → **Add a feed** (or a quick-start chip) → enters a URL; Chrome asks to allow access to that feed's host | That feed's own site only |
| Network | Network card → **Turn on network**; Chrome asks to allow access to `api.ipmyp.ir` | `api.ipmyp.ir` (returns the public IP; latency is the request round-trip) |

## Using Raha

### Search

- Type a query and press Enter to search with the selected engine; the engine chip next to the input opens a menu (DuckDuckGo default, Google, Brave, Startpage, Ecosia, Bing, Wikipedia, and a custom HTTPS template you can add right in the menu).
- Type a URL (`example.com`, `https://…`, `localhost:5173`) to navigate directly.
- Bangs override the engine for one search: `!g` Google, `!d` DuckDuckGo, `!b` Brave, `!w` Wikipedia, `!yt` YouTube, `!gh` GitHub. Typing `!` shows the available shortcuts.
- `/` or `Ctrl/Cmd+K` focuses the search bar from anywhere on the page; `Escape` clears/blurs it. No remote suggestions, no stored search history.

### Layout mode

Click **Layout** in the top-right corner.

- **Move:** drag a card anywhere on the 12-column grid. Cards in the way are pushed down; gaps stay until you fill them (no surprise compaction). In Persian RTL, dragging and resizing mirror to match the right-to-left grid.
- **Resize:** pull the diagonal handle at the bottom-end corner of a card. Each widget has sensible min/max sizes.
- **Hide:** the eye icon on the card's top-end corner. Bring widgets back from **Settings › Widgets**.
- **Keyboard:** focus a card and use arrow keys to nudge it one cell at a time, `Shift + arrows` to resize, `H` to hide, `Esc` to finish.
- Layout changes are saved immediately and apply to other open new tabs. A move that would push anything past row 24 is rejected and the previous valid position is kept.
- Layout editing works at window widths of 900 px and above. Narrower windows stack widgets in their reading order.

### Widgets

- **Clock & date** — click the time-zone label to choose any time zone from the searchable list, toggle 24-hour time, seconds and the greeting. The chosen time zone also decides the calendar's "today" and the companion's day keys. The date line shows both the primary and secondary calendar.
- **Calendar** — month view in the primary calendar (Gregorian in English, Jalali in Persian, or force either in Settings › General). Each cell shows the other calendar's day underneath. Click a day to see its full date in both calendars; **Today** jumps back. Weekend days are highlighted in the accent colour; choose which weekdays count as the weekend in Settings › General (defaults: Thursday/Friday in Persian, Saturday/Sunday in English).
- **Quick links** — edit titles/URLs, reorder, delete. Tiles wrap into two balanced rows for up to 8 links and three rows for more (scroll inside the card when needed). Icons come from Chrome's favicon service with a letter-tile fallback. **Show Chrome bookmarks** asks for the `bookmarks` permission only when you switch it on; up to 24 bookmarks from your bookmarks bar appear after your own shortcuts.
- **Weather** — current temperature, condition, high/low, feels-like, wind and humidity. Refreshes at most every 20 minutes while a new tab is open; cached data is shown instantly, and a small warning icon marks stale data if a refresh fails. Click the pencil to change city or °C/°F, or turn weather off.
- **Reading** — newest-first stories from your RSS/Atom feeds with source, relative time, title and a short plain-text summary. Refreshes at most every 15 minutes while a tab is open. Feed manager shows per-feed status and lets you refresh/remove; removing the last feed from a host gives the host permission back.
- **Markets** — up to four currency pairs against a base currency, with 14-day sparkline and daily change. Refreshes at most every 6 hours while a tab is open, with manual refresh available.
- **Network** — turn it on once to fetch your public IP and latency from `api.ipmyp.ir`; Chrome asks for permission to reach that one host. Data refreshes at most every 5 minutes while a tab is open, with manual refresh available. Turn it off from the pencil dialog or Privacy & network.
- **Companion** — choose a cat or a dog, then click the pet to say hi (hearts and one of several random cute replies), pick one of five mood faces for today, and see the last seven days as dots. Mood is stored under the effective time zone's date. The name and pet kind are editable from the pencil button; the card adapts its layout from compact squares to tall and wide boxes.

### Settings

| Tab | What it controls |
| --- | --- |
| General | Language (Auto / English / فارسی), your name for the clock greeting, primary calendar, weekend days |
| Appearance | Theme (Auto / Light / Dark), palette, wallpaper (5 scenes or a custom image), backdrop dim, girih pattern |
| Widgets | Show/hide each widget, reset layout to defaults |
| Privacy & network | Opt-in switches for online widgets, active feed hosts, clear online caches, the complete outbound-request table |
| Data | Download backup (JSON), restore from backup (with a confirmation summary), erase all data |

### Time zone and city preferences

- **Clock time zone**: Settings are opened from the clock card. "Local time" follows your system; any IANA zone (searchable by city, zone or offset) can be pinned. The clock, calendar "today", relative-day math and the companion's daily mood keys all follow it.
- **Weather city**: single saved city with °C/°F. Searching happens inside the weather dialog through Open-Meteo's geocoder; nothing is looked up until you type. When saving a city you can optionally sync the clock to that city's time zone.
- Weather uses the city's own local time zone for the daily high/low returned by Open-Meteo; it does not change your clock unless you tick the sync option.

## Privacy, permissions and network

### Manifest permissions

```json
{
  "permissions": ["storage", "favicon"],
  "optional_permissions": ["bookmarks"],
  "optional_host_permissions": ["https://*/*"]
}
```

- `storage` — save settings, layout, links, feeds, caches and companion state in `chrome.storage.local` (plus IndexedDB for one custom wallpaper).
- `favicon` — use Chrome's built-in favicon endpoint for shortcut icons; if an icon is missing, a letter tile is shown.
- `bookmarks` (optional) — requested only when you flip **Show Chrome bookmarks** in the Quick links dialog. Declining or revoking it leaves manual shortcuts untouched.
- `https://*/*` (optional hosts) — never granted at install. At runtime Raha asks only for the specific origin of an RSS/Atom feed you add, or `https://api.ipmyp.ir/*` when you turn on the Network widget. Removing the feed (or the last feed on that host), turning off Network, or removing the Network host releases it.

No `host_permissions`, no `tabs`, `history`, `cookies`, `management` or `geolocation`; **no background service worker**; no content scripts; no remote code or fonts.

### Complete list of outbound requests

| Trigger | Destination | Data sent | When |
| --- | --- | --- | --- |
| Search submit | Chosen search engine | Query string | Only on Enter |
| Weather enabled & stale | `api.open-meteo.com` | City lat/lon, unit preference | New tab open, ≥20 min after last success, or manual refresh |
| City search in weather dialog | `geocoding-api.open-meteo.com` | Typed city text | Only while that dialog is open |
| Markets enabled & stale | `api.frankfurter.dev` | Base/quote codes, 20-day date range | New tab open, ≥6 h after last success, or manual refresh |
| Currencies list in Markets dialog | `api.frankfurter.dev/v1/currencies` | None | When the edit dialog opens and the 7-day cache is stale |
| RSS feed add / refresh | That feed's origin only | Plain GET of the feed URL | On add, when ≥15 min stale while a tab is open, or manual refresh |
| Network enabled & stale | `api.ipmyp.ir` | None (plain GET) | New tab open, ≥5 min after last success, or manual refresh |
| Shortcut icons | Chrome's `_favicon` service | Saved shortcut URL | When tiles render; Chrome may load an icon from its cache or the site |
| Opening a link/article | Destination site | Normal navigation | Only when you click |

- **Zero telemetry.** No analytics, accounts, ads, crash reporting, remote logging, cookies or fingerprinting — ever. Every fetch uses `credentials: 'omit'`, HTTPS only, with timeouts.
- **No background work.** Nothing runs when a new tab is not open. Feeds, weather, markets and network refresh only while a new-tab page is open and their data is stale.
- **Fresh install = zero extension API calls.** Only Chrome's own favicon lookups for the five default shortcuts can occur, and the five shortcut tiles fall back to letter tiles if favicons are unavailable.
- **Feeds are treated as untrusted text.** HTML in descriptions is stripped and never injected; titles/summaries are rendered as React text; links must be `http(s)`.

### Data at rest and backup

- Storage keys are prefixed `raha.` (`raha.settings`, `raha.layout`, `raha.links`, `raha.feeds`, `raha.companion`, plus `raha.cache.*` for online data). The custom wallpaper is a processed WebP/JPEG blob ≤ 2560 px on its long edge in an IndexedDB store (`raha` → `wallpapers` → `custom`).
- Uploading a custom wallpaper accepts PNG, JPEG, WebP or AVIF up to 12 MB, resizes it in-page, and stores it locally. It is never uploaded anywhere.
- **Export** produces a JSON file (`raha-backup-YYYY-MM-DD.json`, ≤ 12 MB on import) with settings, layout, links, feeds, companion state and the custom wallpaper as base64 (up to 4 MB). Caches are excluded. **Import** validates the file strictly, shows what will be replaced, and only then applies it; invalid files leave existing data untouched. A missing custom wallpaper in a backup falls back to the Lapis Night scene.
- **Erase all data** removes all `raha.*` keys and the wallpaper database, then reloads to first-run defaults.
- All stored and imported values pass through `normalize*` validators; corrupted data is dropped or clamped rather than trusted.

Limits worth knowing: up to 16 manual shortcuts, 24 bookmarks, 40 feeds, 30 stories cached per feed, 4 market pairs, mood history kept for 730 days, and a 24-row layout grid.

## Commands

| Command | Does |
| --- | --- |
| `pnpm dev` | WXT dev mode in Chrome |
| `pnpm build` | Production build into `.output/chrome-mv3` |
| `pnpm zip` | Zips the built extension |
| `pnpm typecheck` | TypeScript (`tsc --noEmit`) |
| `pnpm lint` / `pnpm format` | Biome check / auto-format |
| `pnpm test` | Unit tests (Vitest, jsdom) |
| `pnpm e2e` | Playwright end-to-end suite (preview + unpacked-extension test) |
| `pnpm check` | Typecheck, lint, unit tests and production build |
| `pnpm screenshots` | Regenerates `docs/screenshots/*` (needs the preview server below) |
| `pnpm icons` | Re-renders `public/icon/{16,32,48,128}.png` from `public/icon/icon.svg` (needs ImageMagick) |

- E2E and screenshot generation need Playwright's Chromium: `pnpm exec playwright install chromium` (if the default download host is blocked in your region, set `PLAYWRIGHT_DOWNLOAD_HOST` to a mirror before running it). `pnpm e2e` starts its own static preview server on port 4173 and expects a build in `.output/chrome-mv3` (`pnpm build` first).
- Screenshots expect the same preview server: `node tests/e2e/serve.mjs .output/chrome-mv3 4173` in one terminal, then `pnpm screenshots` in another.

## Documentation map

| Start here | What it covers |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Short operating manual for future coding sessions (human or AI): rules, commands, gotchas |
| [docs/CONTEXT.md](docs/CONTEXT.md) | Current state, what is verified, open threads and a ready-to-paste next-session prompt |
| [docs/README.md](docs/README.md) | Index of every document and which one to read for a given task |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Runtime structure, data flow, storage, theming, grid engine and how to add widgets |
| [docs/DATA-MODEL.md](docs/DATA-MODEL.md) | Every stored shape, key, cache, limit and migration rule |
| [docs/WIDGETS.md](docs/WIDGETS.md) | Per-widget behavior, states, APIs, TTLs and files |
| [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) | Tokens, palettes, wallpaper scenes, layout/container-query rules, accessibility |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Setup, preview mode, extension testing, extension recipes (add widget/locale/scene/feed provider) |
| [docs/TESTING.md](docs/TESTING.md) | Test map, fixtures, how to add tests, manual verification checklist |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Why things are the way they are (decision log) |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Candidate next steps and known gaps |
| [docs/design.md](docs/design.md) | Approved Revision 2 design spec + post-build notes |
| [docs/superpowers/plans/2026-12-26-raha-newtab.md](docs/superpowers/plans/2026-12-26-raha-newtab.md) | Original task-by-task implementation plan |
| [CHANGELOG.md](CHANGELOG.md) | Version history (starts at 0.1.0) |
| [src/README.md](src/README.md), [src/features/README.md](src/features/README.md), [src/styles/README.md](src/styles/README.md), [tests/README.md](tests/README.md) | Folder-level conventions colocated with the code |

## Project structure

```
src/
  entrypoints/newtab/     # Chrome new-tab entry (index.html, main.tsx bootstrap)
  app/                    # App, Page, PageControls, ErrorBoundary
  components/ui/          # Button, IconButton, Dialog, ConfirmDialog, Switch, Segmented
  features/
    appearance/           # ThemeProvider, palettes, 5 wallpaper scenes, WallpaperLayer, upload, AppearancePanel
    backup/               # backup schema validation, export/import/reset IO
    calendar/             # Gregorian + Jalali grid builders, labels, CalendarCard
    clock/                # ClockCard, ClockDialog, clock logic
    companion/            # CatArt, MoodFaces, CompanionCard, CompanionDialog, logic + store
    layout/               # grid-engine (pure), layout-store, BentoGrid (drag/resize/hide/keyboard/edit overlay)
    links/                # LinksCard, LinksDialog, bookmarks, favicon, links-store
    markets/              # Frankfurter parsing/cache, MarketsCard, MarketsDialog, Sparkline
    network/              # api.ipmyp.ir client/cache, NetworkCard, NetworkDialog
    reading/              # RSS/Atom parser, feeds api/cache/store, ReadingCard, FeedsDialog
    search/               # engines, bangs, resolve-query, SearchBar
    settings/             # settings types/defaults/normalizers, SettingsProvider, SettingsDialog + 5 panels
    weather/              # Open-Meteo api, WMO map, WeatherCard, WeatherDialog, WeatherArt
  lib/
    browser.ts            # narrow typed Chrome API surface + preview detection
    storage.ts            # chrome.storage.local slices with preview fallback, hooks, events
    online.ts             # timeout/abort fetch helpers; the only entry point for non-favicon fetches
    permissions.ts        # optional permission + origin helpers
    time.ts               # time zone listing, zoned parts, date keys, offsets
    i18n/                 # locales, en/fa catalogs, formatting, calendar names
    hooks/useNow.ts       # minute/second-aligned clock
    cache.ts, idb.ts, text.ts, url.ts
  styles/                 # fonts.css, theme.css (tokens/palettes/scenes), base.css, layout.css, widgets.css, dialogs.css
  assets/fonts/           # bundled woff2 + OFL licenses
public/icon/              # 16/32/48/128 PNG icons
tests/unit/               # 128 Vitest specs
tests/e2e/                # Playwright specs, preview server, screenshot script
docs/design.md            # approved design doc, revision 2 + implementation notes
docs/superpowers/plans/   # implementation plan
docs/screenshots/         # generated previews (see visual.mjs)
design/boards/            # approved visual direction boards (A / B / C)
scripts/render-icons.sh   # renders the PNG icons from public/icon/icon.svg
```

## Verification

What is already checked automatically:

- **128 unit tests** (`pnpm test`): i18n key/placeholder parity and no stray Persian literals outside `lib/i18n`; zoned time, DST, non-hour offsets, date keys, day maths; settings/links/feeds/companion normalizers (including companion kind and weekend days); grid engine move/resize/push-down/cascade/24-row cap/normalize/show-find-spot plus LTR/RTL pointer math; Gregorian + Jalali grids including leap Esfand and 6-week months plus long weekday labels; clock formatting and date labels; search URL/bang/custom-template resolution; Frankfurter series parsing with gaps and missing quotes; RSS 2.0/Atom/RDF/malformed/unsafe-link parsing; Open-Meteo geocode/forecast parsing and WMO mapping; network IP parsing/cache normalization; link row grouping; companion logic including random pet replies without immediate repeats; backup schema validation, size/base64/wallpaper checks; preview-storage backup round-trip and reset; WCAG AA contrast for every palette × theme pair and structural text token.
- **15 Playwright tests** (`pnpm e2e`): fresh preview load with zero external requests, no errors and the 5 default shortcuts wrapped into 2 rows; language/theme/palette/wallpaper switching and persistence; custom wallpaper upload/persist/remove; search engines, URL navigation and bangs; layout edit mode with real pointer drag, keyboard resize/nudge/hide, row-24 rejection, reload persistence and re-enabling from Settings; network opt-in with the IP/latency fetch, privacy row, cache reuse and manual refresh; RTL drag/resize mirroring; weather dialog geocoding-only-while-typing, single forecast fetch and cache reuse; markets opt-in, watchlist edit adding a pair and cache reuse; RSS add flow, rejection of http/invalid feeds, rendering and cache reuse; clock time zone, companion mood/pet persistence, cat-to-dog switch and non-repeating click replies; weekend day selection updating settings and calendar highlights; backup export → import → invalid import → reset. One of the 15 loads the **built unpacked extension** in Chromium, checks that `chrome://newtab` is overridden by Raha, asserts the exact minimal manifest permissions, no background script, zero external requests on fresh load, and `chrome.storage.local` persistence.
- **Live extension CORS check** (manual, during the build): from the loaded extension's own origin, `fetch` to `api.open-meteo.com`, `geocoding-api.open-meteo.com` and `api.frankfurter.dev` all returned 200 without any host permissions; this is why weather and markets need none at install time.
- **Visual review**: 20 screenshots in `docs/screenshots/` cover all four palettes in both themes, both languages/RTL, edit mode, every settings tab and every widget dialog at 1440×900 and 1280×800.

What only you can verify in your own browser:

1. Loading unpacked in your daily Chrome profile and using it as the real new tab for a day.
2. The exact Chrome permission prompt wording and flow when toggling **Show Chrome bookmarks**, adding a real RSS feed, and turning on the Network widget (`api.ipmyp.ir` host) (the preview suite runs with permissions auto-granted; the extension test does not trigger prompts).
3. Real favicon appearance in a profile with browsing history (the fresh test profile only had generic icons/cached misses).
4. Visual taste on your display (screenshots use the bundled fonts and fixed sample data), including brightness of the girih pattern and glass opacity at your monitor settings.
5. Optional: switching real live data on for a few cycles (weather auto-refresh after 20 minutes, markets after 6 hours, feeds after 15 minutes, network after 5 minutes). Fresh loads and manual refreshes are covered by tests; long TTL waits are not.

## Deliberately out of scope for this version

- Toman/IRR, gold and crypto rates — no trustworthy keyless source; Markets covers ECB fiat reference rates only.
- Accounts, sync, Chrome Sync storage, push notifications, analytics, telemetry, ads, partner widgets, mini-apps, news aggregation, AI features.
- Google Calendar / OAuth, events in the calendar, multiple weather cities, world-clock list, tasks/notes/habits/Pomodoro widgets.
- Light-theme-specific illustration art beyond the token-driven wallpaper scenes; custom accent hex picker (palettes are built-in for now).
- Additional languages beyond English and Persian (the locale registry is ready for another catalog).
- Store listing assets, Firefox packaging, mobile layouts.

## Credits

- Bundled fonts (SIL Open Font License, license texts in `src/assets/fonts/licenses/`): **Manrope**, **Vazirmatn**, **Lalezar** (via Fontsource).
- Icons: [Lucide](https://lucide.dev) (ISC). Jalali conversion: [jalaali-js](https://github.com/jalaali/jalaali-js).
- Weather data: [Open-Meteo](https://open-meteo.com). Currency data: [Frankfurter](https://frankfurter.dev) / European Central Bank reference rates. Network info: `api.ipmyp.ir`.
- Built as a calmer, ad-free, privacy-first reinterpretation of the ideas in [Widgetify](https://github.com/widgetify-app/widgetify-extension); no Widgetify code, branding or services are used.

Personal project — no license has been chosen yet.
