# Plan: app-like UI, better reading UX and PWA

> Record of finished work. Everything still open (device tests, icon, screenshots, authors page, search) is in [`TASKS.md`](../TASKS.md).

Status: plan approved by Bishoy 2026-12-08; phases 1 to 5 implemented (see section 10). Only real-device tests remain. Written 2026-12-08.

## 1. Where the site is today

- Astro 7 static site (`output: 'static'`, `trailingSlash: 'always'`, directory format), deployed as Cloudflare Workers static assets (`wrangler.jsonc`, no Worker script). Not deployed yet.
- 6 works (2 stories, 4 books, 83 HTML pages). A full build is **2.6 MB on disk, about 0.7 MB gzipped**, 85 files. CSS is inlined by Astro, so there are no separate CSS/JS files. The one image is a 64 KB WebP.
- Pages: home list, book chapter list, chapter/story page. Shared layout `src/layouts/Base.astro`, one stylesheet (`src/styles/global.css`, ~2 KB), reading controls in `src/components/Controls.astro`.
- Already good: RTL (`lang="ar" dir="rtl"`), three themes (paper, night, green) with no flash on load, font size control, per-chapter scroll position saved in `localStorage` (`qs-pos:<url>`, `qs-last`), "continue reading" link on the home page, a single narrow reading column.
- Gaps for an app feel: no manifest, icons or service worker; fonts are system fonts only (looks different on every phone, tashkeel rendering varies); the header is a plain `<select>` and two text buttons; no chapter list inside the reader, no progress, no read state, no bottom navigation, no safe-area handling; the chapter pager arrows point the wrong way for RTL (see section 5).

## 2. Goals and non-goals

Goals: installable on Android and iOS, opens fullscreen, reads fully offline, feels like a reader app, stays fast and tiny, keeps the plain static-site workflow (add a Markdown file, build, deploy).

Non-goals (for now): accounts or sync across devices, push notifications, a backend, a JS framework, any change to translation text or the content collections.

## 3. UI and UX improvements

**Reading screen (highest value)**
1. Slim top bar that hides on scroll down and returns on scroll up; thin reading-progress line under it.
2. One "Aa" button opening a bottom sheet: theme swatches (radio group, replaces the `<select>`), **reading font choice (Amiri default, Scheherazade New, Noto Naskh; saved as `qs-font`, applied before paint like the theme; only the selected font is downloaded and cached, others load on demand)**, font-size slider, line-height, text alignment (justified or start-aligned), optional "keep screen on" (Screen Wake Lock API, feature-detected). Keep the existing `qs-theme` and `qs-fs` keys so saved settings survive.
3. Chapter drawer (table of contents of the current book) with read state; opens from the top bar.
4. Large prev/next buttons at the end of a chapter, thumb-sized (at least 44 px), plus keyboard arrows on desktop. No swipe-to-turn at first: it fights with text selection and browser back gestures.
5. Remember position per chapter as now, and show "continue" everywhere it helps. Mark a chapter read when the reader reaches about 95%.

**Home and book pages**
6. Home: a "continue reading" card at the top (title, chapter, percent), then works as cards. Cards use CSS-only typographic covers (title, author, a colour per work) so no images are needed and the file count stays small.
7. Book page: chapter list with read/unread, per-book progress, "start" or "continue" button, and the offline button from section 4.
8. Light first-run hint only where it matters (install help, see below). No tour.

**App chrome**
9. Bottom tab bar on phones in standalone mode only (Library, Continue, Settings), hidden on the reading screen so text gets the full height. In a normal browser tab keep the current simple header.
10. Native cross-document view transitions (`@view-transition { navigation: auto; }`) for page changes. Do **not** adopt Astro's client router: it would break the inline scripts and adds JS for little gain.
11. `env(safe-area-inset-*)` padding, `100dvh`, `overscroll-behavior`, `-webkit-tap-highlight-color`, `touch-action`, `prefers-reduced-motion` respected, `color-scheme` set per theme.
12. Default theme follows `prefers-color-scheme` until the reader picks one. Update `<meta name="theme-color">` when the theme changes so the status bar matches.

**Typography**
13. **Fonts (compared 2026-12-08 on a real chapter passage; recommendation: Amiri for reading, IBM Plex Sans Arabic for the interface).** Amiri has the classic printed-book look and handles tashkeel well. Scheherazade New is the runner-up for reading (very clear at large sizes). Noto Naskh is neutral but plainer; Vazirmatn, Markazi and Lateef were weaker for long text. Self-host the chosen fonts (all OFL) as woff2 so every phone renders the same. Subset to Arabic plus Latin plus punctuation but **keep tashkeel (U+064B to U+0652) and quotation marks**. Expect roughly 100 to 250 KB; it is precached once. Use `font-display: swap`.
14. Revisit `line-height: 2.1` and `text-align: justify`: Arabic justification without kashida leaves uneven gaps on narrow screens. Default to justified only above a width threshold, or let the reader choose (item 2).

**Optional later**
15. Offline search. A static index such as Pagefind works offline, but Arabic needs diacritic and alef/ya/ta-marbuta normalisation and I have not verified Pagefind's Arabic support, so treat this as a spike, not a commitment.

## 3a. Categories and filters (requested 2026-12-08)

Mockups: phone screens in `docs/mockups/recap.png` (home, filter sheet, book page, reader), and desktop in `docs/mockups/desktop-library.png` and `docs/mockups/desktop-reader.png` (sources: `mockup.html`, `recap.html`, `desktop.html`). On desktop the library gets a side nav, a card grid and the same filter row; the reader shows a chapter list on one side, a 640 px text column in the middle and the reading settings pinned on the other side, so nothing opens as a sheet. They are static illustrations, not the final design.

- **Data**: extend `Book` in `src/data/site.ts` with `genres: string[]` (e.g. رعب، قوطي، خيال علمي، غموض، فلسفي) and keep `kind` (قصة/رواية), `author`, `year`. Genres come from one fixed list in `site.ts` so spelling stays consistent. Reading length is computed at build time from the chapter word counts (no manual field). The final genre assignments need Bishoy's approval; the mockup uses a first guess.
- **Home**: search box (title and author, with Arabic normalisation: ignore tashkeel, unify alef/ya/ta marbuta), a row of genre chips, a second row with form chips and a "filters" button showing the active count, and a sort menu (newest, title, author, length).
- **Author list must not grow into a cloud.** In the sheet, authors are not chips. Show a single "المؤلف" row that opens a searchable picker (type to filter, authors sorted by Arabic name, work counts beside each, multi-select), with at most the 3 most-read authors as quick chips. Genre, form, status and length are small fixed lists, so they stay chips. If genres ever pass about 10, they get the same collapsed treatment (first 6 plus "المزيد"). A dedicated authors page (`/authors/`, one row per author with their works) is added once there are roughly 15 authors, and the search box already matches author names, so most readers never need the picker.
- **Filter sheet** (bottom sheet): genre (multi-select), form, author, status (not started, reading, finished, saved offline), length bucket. Counts update live ("عرض 2 نتيجة"), with a clear button.
- **Status filters** use data that exists only on the device (`localStorage` progress, SW cache list), so they run client-side. Everything else can be pre-rendered, so the list works without JS.
- **Implementation**: a small vanilla script that reads a JSON blob of works embedded in the home page; no framework and no network, so filtering works offline. Filter state goes in the URL hash so a filtered view can be shared or restored.
- **Scale**: with 6 works this is more than needed today, so build the chips and sheet in phase 4 but keep the data fields in phase 1 so new works are tagged from the start. Per-chapter filtering inside a book is not planned.

## 4. PWA design

**Manifest** (`public/manifest.webmanifest`): `name` "الرف الهادئ", `short_name` "الرف", `lang: "ar"`, `dir: "rtl"`, `start_url: "/?source=pwa"`, `scope: "/"`, `display: "standalone"`, `background_color` and `theme_color` from the paper theme, `description` from `site.tagline`, a `shortcuts` entry for "continue reading", and `screenshots` (narrow, phone) so Chrome Android shows the richer install sheet. Link it and `theme-color` from `Base.astro`.

**Icons**: one SVG master, generated with the existing `sharp` dependency by a script (`npm run icons`, same style as `scripts/optimize-images.mjs`): 192 and 512 PNG, a 512 **maskable** PNG with the safe zone respected, and a 180 `apple-touch-icon`. Needs a simple mark: the Arabic letter ر or a shelf motif on the paper background. I can draft it; Bishoy to approve.

**Service worker**: hand-written `public/sw.js` (about 80 lines, no dependency) plus a tiny build step that writes a precache list with a content hash per file. Alternative is `@vite-pwa/astro` with Workbox: less code to own, more dependencies and a config surface to learn. Recommendation: hand-written, because the site is static and the logic is small. To be confirmed against current docs when implementing.
- **App shell** (home, manifest, font, icons, 404/offline page): precached at install, versioned cache name `qs-shell-<hash>`.
- **Chapters and book pages**: runtime cache, stale-while-revalidate, so a visited page opens instantly and refreshes in the background. Translations get revised often (see `docs/revision-*.md`), so network-first for HTML when online is fine as well; the point is that offline always works.
- **Offline for whole books**: see decision A below. Mechanism either way: the page asks the SW (via `postMessage`) to fetch a list of URLs into a `qs-books` cache, and reports progress back. Never cached with `cache.addAll` in a way that fails the whole install on one 404.
- **Navigations when offline and uncached**: serve a friendly `/offline/` page ("هذا الفصل غير محفوظ للقراءة دون اتصال") with a link to the saved books.
- Match with `ignoreSearch` so `?source=pwa` does not create duplicate entries. URLs always end with `/` thanks to `trailingSlash: 'always'`, so cache keys are stable.
- Same-origin only; never cache the GitHub issue links.

**Update handling**: the SW does not call `skipWaiting()` on its own. The page detects a waiting worker, shows a small bar "تحديث جديد متاح، اضغط للتحديث", and on tap posts `SKIP_WAITING` then reloads on `controllerchange`. Old caches are deleted on `activate`. This avoids the page changing under a reader mid-chapter. Position restore uses scroll ratio, so it survives revised text.

**Install prompt**:
- Android/desktop Chromium: capture `beforeinstallprompt`, show a dismissible card on the home page after the reader has opened a chapter (not on first paint), remember dismissal for 30 days, hide when `display-mode: standalone` or after `appinstalled`.
- iOS Safari: there is no install event. Show a one-time hint with Arabic steps (Share, then "Add to Home Screen"), only on iOS Safari and not standalone. Needs `apple-mobile-web-app-capable`, `apple-mobile-web-app-title` and the touch icon. Note iOS standalone has its own storage, separate from Safari tabs, so saved position and offline copies do not carry over.
- Keep an "Install app" item in Settings that always works.

**Hosting (Cloudflare static assets)**: add `public/_headers`: `sw.js` and `manifest.webmanifest` with `Cache-Control: no-cache`, correct manifest content type, and a long immutable cache for the hashed font and icons. HTTPS is provided by workers.dev, which a service worker requires. `not_found_handling: "404-page"` stays. File count stays far below the 20,000 limit. Deploy only after the launch checklist, as today.

**Persisted state**: keep `localStorage` for settings and position (small, synchronous, already used). Add `navigator.storage.persist()` request after the first offline save, to reduce eviction. Moving read state to IndexedDB is not needed at this size.

## 5. RTL and Arabic specifics

- Pager arrows are inverted for RTL today: the previous link sits on the right with a left-pointing arrow. In RTL, "السابق" should point right (→) and "التالي" left (←). Fix with logical layout and icons that mirror, not hard-coded arrow characters.
- Use logical CSS everywhere new (`margin-inline`, `padding-inline`, `inset-inline`, `border-inline`); the bottom tab bar, drawer, and bottom sheet then mirror for free. The chapter drawer should slide in from the right (start side).
- Latin text inside Arabic UI (original titles, "CC0", "MIT", author names in parentheses) goes in `<bdi>` or `dir="ltr"` spans to stop punctuation jumping.
- Digits: choose one style (Western 1 2 3, matching the file names and chapter numbers in titles, or Arabic-Indic) and use it consistently for progress percentages and counts. Recommend Western digits, since the current content uses them.
- Manifest and `<html>` carry `lang="ar"` and `dir="rtl"`; install and update strings, offline page, and aria labels are all Arabic.
- Fonts must keep tashkeel and render ligatures; test with the diacritic-heavy passages (Dorian Gray epigrams, poetry-like lines).
- Screen reader labels in Arabic, `aria-current="page"` in the drawer, visible focus rings, skip-to-content link, contrast checked for all three themes. Measured muted-text ratios: paper `#7a6e5c` on `#F5EFE0` is 4.35:1 (just under the 4.5:1 AA bar for small text, so darken it slightly), night is 5.36:1 and green is 4.8:1 (both pass).

## 6. Phases

Each phase is its own PR, small enough to review on a phone, and `npm run build` must stay green.

1. **Foundations and PWA shell** (DONE in the phase 1 PR) (smallest useful result): icons script and icons, manifest, `theme-color`, `apple-touch-icon`, `_headers`, self-hosted font, safe-area CSS, minimal `sw.js` with shell precache and offline page, install card (Android) and iOS hint, update bar. Result: installable, opens fullscreen, shell works offline.
2. **Offline reading** (DONE in the phase 2 PR): runtime cache for visited chapters, "save book for offline" buttons with progress, storage persist request, offline state indicator. Depends on decision A.
3. **Reader UX** (DONE in the phase 3 PR): top bar auto-hide, progress line, "Aa" settings sheet, chapter drawer, new pager, read state. Fix RTL arrows here.
4. **Library UX** (DONE in the phase 4 PR): covers, continue card, book progress, standalone-only tab bar, view transitions.
5. **Polish and audit** (DONE in the phase 5 PR; real-device tests still to do after deploy): contrast, a11y pass (screen reader, keyboard), Lighthouse PWA and performance, tests on real Android and iPhone, optional search spike.

Phase 1 plus 2 deliver the PWA ask; 3 and 4 deliver the app feel. Phases 3 and 4 can run in either order.

## 7. Testing

- Lighthouse (installability, offline, performance) and Chrome DevTools Application panel on a production build served by `npm run preview`.
- Manual matrix: Android Chrome (install, offline airplane mode, update flow), iOS Safari (add to home screen, offline, storage after a few days), desktop Chrome, one small-screen device.
- Update test: deploy v1, open a chapter, deploy v2 with a text change, confirm the update bar appears and the position is kept.
- Add a build-time check next to `check-file-count.mjs` that every URL in the precache list exists in `dist/`.

## 8. Risks

- **Stale content stuck on phones**: a buggy SW can pin old pages. Mitigations: `sw.js` served `no-cache`, versioned caches, explicit update flow, and a documented kill switch (publish a SW that unregisters itself).
- **iOS**: no install event, separate storage in standalone, and Safari tabs may evict site data after about 7 days without use. Installed web apps are not subject to that eviction, so the install hint is worth showing.
- **Cache growth**: now about 0.7 MB gzipped for everything, but 30 or 50 works could reach tens of MB. Decision A keeps room to grow without a redesign.
- **Revised translations**: heavy revision means readers may keep old text offline. Stale-while-revalidate plus the update bar limits this; a visible "last updated" date per chapter would help trust. Optional.
- **Inline scripts**: pages use `is:inline` scripts (theme, position, resume). A strict CSP would need hashes; none is set today, so no conflict, but do not add a CSP casually.
- **Scope creep**: view transitions, search and swipe gestures are nice but each adds surface to test; they are last in the order for that reason.
- **Unverified**: Astro 7 specifics for a build-time precache integration, Pagefind Arabic quality, and exact font sizes after subsetting. These are checked at the start of the relevant phase.

## 9. Open questions for Bishoy

A. **Offline scope. DECIDED 2026-12-08 by Bishoy: option 3 (auto-cache visited pages plus a save-whole-book button).** (1) Precache the whole library on install (simplest, about 0.7 MB now), (2) offline per book via a "save for offline" button (scales, one extra tap), or (3) both: auto-cache pages you open, plus a save-whole-book button. Recommendation: 3, with the library-wide option left off until it is small enough to not matter.

   Update 2026-12-19: a "download the library" button was added on `/settings/` (opt-in, illustrations optional). It reads `offline-manifest.json` and fetches only missing or changed files, so it stays usable as the library grows. Precaching everything and per-work bundles were rejected.
B. **App icon and colours.** Draft an icon (ر on paper background, or a shelf motif) for approval, or will Bishoy supply one?
C. **Hosting address.** The manifest and the service worker scope depend on the final URL; if a custom domain is planned instead of workers.dev, it is better to decide before launch because installed apps are tied to the origin.
D. **Font.** Recommendation: Amiri for reading plus IBM Plex Sans Arabic for the interface (see item 13 and the mockups). Alternative: Scheherazade New for reading.
E. **Scope of reader features.** Fine to skip search and swipe for now?

## 10. Implementation notes (added after phases 1 to 5)

- **Audits (2026-12-08, production build, mobile emulation)**: axe-core (WCAG 2.1 AA and best practices) reports no violations on home, book, chapter, story and offline pages in all three themes. Lighthouse: home 97 performance / 100 accessibility / 100 best practices / 100 SEO; chapter page 100 / 100 / 100 / 100.
- **Offline behaviour verified in Chromium**: shell and visited pages work offline; saved books open offline; unsaved pages show `/offline/`; update bar and reload-on-update work; old shell caches are removed.
- **Not verified yet (needs the deployed site and real phones)**: Android install prompt, iPhone Add to Home Screen, iOS storage eviction, the standalone-only tab bar.
- **Deviations from the plan**: no Chrome `screenshots` in the manifest (add once real screenshots exist); no `/authors/` page (planned for about 15 authors); search spike (Pagefind) not done, the home search covers titles and authors only; swipe-to-turn pages not done, by design.
- **Where things live**: manifest and icons in `public/`, worker in `src/sw.template.js` plus `scripts/build-sw.mjs`, install and update UI in `src/components/Pwa.astro`, reader behaviour in `ReaderUi.astro` and `SettingsSheet.astro`, library in `Library.astro`, per-work genres and cover colours in `src/data/site.ts`.
- **Maintenance notes**: new genres go in `GENRES` in `site.ts` first. Every deploy changes the service-worker version, so readers see the update bar after each deploy. If a bad worker ever ships, publish a worker that unregisters itself (kill switch).
