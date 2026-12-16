# Changelog

## 2.6.1 - 2026-12-15

- Sync userscript `@version`, update metadata (`teams-transcript-export.meta.js`), localized `@description` fields, and `package.json` to `2.6.1` so Greasy Fork and Tampermonkey automatic updates pick up the new release cleanly.
- Add SharePoint Stream DASH audio export (supports both AES-128-CBC encrypted and unencrypted streams) to lossless `.m4a` or browser-transcoded 16-bit PCM `.wav`, with configurable concurrency (`4 / 6 / 8`), `Retry-After` backoff, sibling worker abort on `401/403`, and Wake Lock protection.
- Redesign the floating Fluent 2 dock with a draggable `40×40` collapsed sphere, selectable **Transcript** and **Audio** rows (multi-select `TXT / VTT / JSON`, **Split by speaker**, `M4A / WAV`), and an elevated full-width **One-Click Export** primary action bar.
- Add cross-site metadata-only export history (`GM_getValue('exportHistory')`), smart auto-detect (silent when already exported, inline prompt when missing), **Mark as manual** completion for legacy recordings, and a CSP-safe standalone **Export History Table** webpage with **Copy for AI** (Markdown), **Export TXT**, and **Export CSV** (UTF-8 BOM).
- Refresh all promo visuals (`social-preview.png`, `ui-showcase.png`, `ui-light.png`, `ui-dark.png`, `history-table.png`, `history-table-zh-CN.png`), READMEs, and all six Greasy Fork listings.

## 2.5.1 - 2026-12-14

- Prepare and verify the loaded Stream transcript in memory, without scrolling or extra requests. A ready count appears on the toolbar. JSON reports the new source as `memory`.
- Offer manual scrolling on recognized Stream panels when needed. Retain the legacy fallback for timestamped ARIA lists with stable positions.
- Cancel remaining files on meeting changes or cancellation, keep meeting events out of VTT, and write JSON as UTF-8 without a BOM.
- Separate local formatting of an open transcript from Stream file downloads. When the native transcript command is disabled or missing on a recognized panel, skip file and pagination requests. Recheck the panel before saving.

## 2.5.0 - 2026-12-14

- Prepare verified transcripts in page memory on supported Stream panels. Check the mounted React list against visible rows and revalidate before exporting. The new JSON source is `memory`.
- Respect disabled transcript downloads. On recognized Stream panels, try native data next and offer explicit scrolling only if needed. Other surfaces retain their existing fallback.
- Stop pending downloads on cancellation or meeting changes, preserve meeting events outside VTT, and write JSON as UTF-8 without a BOM.

## 2.4.0 - 2026-12-10

- Recover long-meeting native requests with separate timeouts: 45 seconds to first byte (TTFB), 20 seconds of streaming inactivity, and 60 seconds for non-streaming responses. Retry transient failures up to three times with exponential backoff and `Retry-After` support; preserve signed URLs and fuller cached transcripts, and allow one-second timestamp precision differences between native and DOM entries.
- Parse native WebVTT (`text/vtt`) and automatically merge paginated transcript responses (`@odata.nextLink` and related fields), with a 50-page cap, loop detection, HTTPS/host safety checks, and filtering of `/media` binary streams.
- Use a 30-second no-progress timeout and an entry-count-based total limit (up to 30 minutes) for DOM virtual scrolling, prioritizing targeted gap repair. Pause collection while the tab is hidden, exclude hidden time from default budgets, and request a Screen Wake Lock where supported.
- Offer an explicit incomplete export when collection fails completeness checks after recovering entries, with `-partial` filenames and completeness metadata. Cancellation, meeting changes, active search, and playing video do not enable partial export.
- Add a tag-triggered GitHub Release workflow with version/changelog validation, full verification, SHA-256 checksums, and userscript/metadata assets. Add CI concurrency cancellation, test coverage summaries, dependency security auditing, weekly Dependabot updates, and structured issue/PR templates.
- Correct English and Chinese documentation and all six Greasy Fork descriptions for automatic language detection, multi-format selection, toolbar dragging, and transcript recovery behavior.

## 2.3.0 - 2026-12-08

- Auto-detect the interface language from the page and browser/system locale (`document.documentElement.lang`, `navigator.languages`, `navigator.language`) and remove the manual language dropdown for a more compact toolbar.
- Support multi-select export formats (`TXT`, `VTT`, `JSON`) with inline toggle pills so a single collection pass generates and downloads all selected files without fetching or scrolling twice.
- Replace the leftmost static document icon with a 6-dot drag handle (`.drag-handle`) to reposition the floating toolbar, and support dragging the collapsed pill without triggering expand, with viewport clamping and persisted position.

## 2.2.0 - 2026-12-07

- Redesign the floating toolbar with a Microsoft Fluent 2 / Teams aesthetic: translucent acrylic surface, adaptive Light/Dark themes, crisp inline SVG icons, live determinate/indeterminate progress bar, semantic status badges, and a collapsible floating pill mode.
- Add full 6-language i18n support: English, Simplified Chinese, French, German, Korean, and Japanese (`Auto` detection + 1-click selector), including localized Greasy Fork metadata, duration parsing, and Teams UI selectors.
- Update public author attribution to `wild goose` across userscript metadata, license, and documentation.
- Upgrade CI/CD PR pipeline with automated code style & i18n key-parity lint, strict userscript `@grant`/`@match` permission & privacy audit, and V8 compile-time / bootstrap / 2,000-entry export & heap-memory budget benchmarks.
- Add AI-readable GEO installation documentation (`llms.txt` and `docs/ai-install.md`) and explicit open-source disclaimers.

## 2.1.0 - 2026-12-07

- Support SharePoint `stream.aspx` replay pages in addition to embedded players.
- Collect every text entry by stable ID; preserve repeated speech and hidden speaker metadata.
- Verify expected totals and contiguous positions; retry gaps with a slower pass and reject incomplete lists.
- Add progress, cancellation, search/playback guards, and scroll restoration.
- Invalidate metadata on navigation, check native entries against the visible meeting, and fall back when native URLs fail.
- Mark unknown completeness explicitly. JSON now uses normalized entries and completeness metadata instead of raw payloads.
- Preserve meeting events in TXT/JSON, omit them from VTT, escape subtitle text, and reject untimed speech in VTT.
- Add DOM regression coverage with jsdom (development only).
- Add a stable GitHub update/download channel, generated update metadata with CI validation, and open-source contribution/release guidance.

## 2.0.0 - 2026-08-31

- Make English the primary project and interface fallback language.
- Add Simplified Chinese metadata, documentation, and an Auto/English/中文 switch.
- Add API-first transcript discovery with a virtual-list DOM fallback.
- Add TXT, WebVTT, and JSON export formats.
- Expand support to current Teams and SharePoint Online cloud domains.
- Add privacy documentation, tests, metadata validation, and CI.

## 1.0.0 - 2026-08-28

- Initial local TXT/JSON exporter for the SharePoint transcript iframe.
