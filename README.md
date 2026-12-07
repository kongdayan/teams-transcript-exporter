# Teams Transcript Exporter

[![Version](https://img.shields.io/badge/version-2.2.0-5b5fc7?style=flat-square)](https://github.com/kongdayan/teams-transcript-exporter/releases)
[![CI](https://github.com/kongdayan/teams-transcript-exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/kongdayan/teams-transcript-exporter/actions/workflows/ci.yml)
[![Greasy Fork](https://img.shields.io/badge/Greasy%20Fork-593870-670000?style=flat-square)](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter)
[![Languages](https://img.shields.io/badge/i18n-EN%20%7C%20ZH%20%7C%20FR%20%7C%20DE%20%7C%20KO%20%7C%20JA-2b88d8?style=flat-square)](#internationalization)
[![Privacy](https://img.shields.io/badge/privacy-100%25%20local-107c10?style=flat-square)](#privacy-and-permissions)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

[English](README.md) · [简体中文](README.zh-CN.md) · [AI Auto-Install Guide (`llms.txt`)](llms.txt) · [Greasy Fork](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter)

A fast, privacy-first Tampermonkey / Violentmonkey userscript with a **Microsoft Fluent 2** floating command bar that exports Microsoft Teams and SharePoint Stream meeting transcripts as **TXT**, **WebVTT**, or **JSON** — even when the built-in download button is disabled or unavailable.

All parsing and file generation run **100% locally in your browser**. Nothing is uploaded, tracked, or shared.

## Preview

![Interactive demo of Teams Transcript Exporter Fluent 2 toolbar](docs/assets/demo.gif)

![Fluent 2 Dark and Light theme toolbar showcase](docs/assets/ui-showcase.png)

> Transparent background cutouts for media/docs: [Dark UI (`ui-dark.png`)](docs/assets/ui-dark.png) · [Light UI (`ui-light.png`)](docs/assets/ui-light.png)

---

## Highlights

- **Microsoft Fluent 2 / Teams UI**: Translucent acrylic floating command bar that adapts to Light & Dark themes, with live determinate progress, semantic status feedback, and a one-click minimize pill so it never blocks video controls.
- **Native-First, Verified DOM Fallback**: Prefers Teams' structured transcript payload for exact speakers and ISO 8601 timestamps; automatically falls back to virtual-list scrolling with stable entry IDs, total & contiguous-sequence verification, retry passes, and scroll restoration.
- **Three Export Formats**: Clean **TXT**, standard **WebVTT** (`.vtt` subtitles with escaped markup), and structured **JSON** with completeness metadata.
- **6 Built-In Languages (`i18n`)**: Automatic detection + 1-click switcher for **English**, **简体中文**, **Français**, **Deutsch**, **한국어**, and **日本語**, including localized Teams duration and search-box recognition.
- **Zero Dependencies & Audited CI**: Single readable `.user.js` file (< 60 KB, ~17 KB gzip), zero external `@require` scripts, automated PR checks for lint, i18n key parity, permission allowlists, compile/load latency, and memory footprint.

---

## Quick Install

### Option 1: One-Click Install (Recommended)

1. Install a userscript manager: [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install from **[Greasy Fork](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter)**, or click the **[Direct GitHub Userscript](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js)** link.
3. Open a Teams meeting recap or SharePoint Stream recording and switch to the **Transcript** tab.
4. Clear transcript search (if active). For DOM collection, pause video playback and keep the tab in the foreground.
5. Select `TXT`, `VTT`, or `JSON` and click **Export**.

### Option 2: Install via AI Assistant (Zero Manual Steps)

If you use an AI browser agent or coding assistant (e.g., Antigravity, Codex, Claude, ChatGPT with browser, Cursor), paste this repo URL and prompt:

> "Read `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/llms.txt` and install Teams Transcript Exporter into my browser's Tampermonkey."

See [llms.txt](llms.txt) and [docs/ai-install.md](docs/ai-install.md) for machine-readable installation, migration, and verification instructions.

> **Migrating from an older local script?** If you previously installed a local script named “Teams 回放文字记录导出”, disable it in your userscript manager first (its name and namespace differ) to avoid duplicate toolbars and conflicting scroll operations, then reload the meeting page.

---

## Export Formats

| Format | Best For | Details |
| --- | --- | --- |
| **TXT** | Reading, notes, AI summarization | `[HH:MM:SS \| Speaker] Utterance` — includes meeting events |
| **VTT** | Subtitles, video players | Standard `WEBVTT` with `<v Speaker>` voice tags; speech only; requires valid timestamps |
| **JSON** | Automation, scripts, analytics | Normalized envelope: `{ title, exportedAt, source, complete, expectedCount, count, entries }` |

---

## Internationalization

The toolbar automatically detects your Teams page language or browser locale (`Auto`) and lets you switch instantly via the language dropdown without translating the meeting transcript itself:

| Code | Language | Localized Metadata | Localized Duration & UI Selectors |
| --- | --- | :---: | :---: |
| `en` | English (default) | Yes | Yes |
| `zh-CN` | 简体中文 | Yes | Yes |
| `fr` | Français | Yes | Yes |
| `de` | Deutsch | Yes | Yes |
| `ko` | 한국어 | Yes | Yes |
| `ja` | 日本語 | Yes | Yes |

---

## Automatic Updates

- **GitHub channel**: Installing via the direct GitHub raw link registers `@updateURL` (`teams-transcript-export.meta.js`) and `@downloadURL` (`teams-transcript-export.user.js`) on `main`. Updates ship when a version bump is merged into `main`.
- **Greasy Fork channel**: Installing via Greasy Fork uses Greasy Fork's own update channel, which periodically syncs the userscript source from GitHub `main`.

---

## How It Works

1. **Early Network Observation (`@run-at document-start`)**: Passively inspects Teams' own transcript-related `fetch` and `XMLHttpRequest` JSON responses to capture structured transcript entries or temporary download URLs without making extra authentication calls.
2. **Integrity Cross-Check**: Native entries are validated against the visible transcript list and expected total. Expired URLs or mismatched SPA routes automatically fall back to DOM collection.
3. **Verified Virtual-List Collection**: Scrolls the virtualized transcript container in controlled steps, deduplicates by stable entry IDs (preserving repeated speech), checks both total count and contiguous `1..N` positions, performs a slower retry pass if gaps occur, and restores your original scroll position.
4. **Honest Completeness Reporting**: If a page does not expose a total count, exports are explicitly marked `unverified` in both the status bar and filename.

---

## Privacy and Permissions

This script follows a strict **least-privilege** permission model enforced by automated CI audits (`npm run audit:permissions`):

| Permission / Scope | Purpose |
| --- | --- |
| `GM_getValue` / `GM_setValue` | Persist your preferred export format and UI language locally |
| `unsafeWindow` | Observe existing in-page `fetch` / `XMLHttpRequest` transcript responses |
| `@match` (Teams & SharePoint Stream/xplatplugins only) | Restrict execution strictly to Microsoft Teams and SharePoint replay surfaces |
| Network / External Code | **None.** Zero `@require`, zero `@connect`, zero analytics, zero third-party requests |

---

## Development & CI Quality Gates

The published userscript is intentionally readable with **zero build step** and **zero runtime dependencies**. Every pull request runs automated checks across Node 20 & 22:

```bash
npm ci
npm run verify
```

| Check | Command | What It Enforces |
| --- | --- | --- |
| Metadata & Policy | `scripts/validate-userscript.mjs` | All 6 localized headers, version sync, Greasy Fork compliance |
| Metadata Sync | `scripts/sync-userscript-metadata.mjs --check` | `.meta.js` exactly matches `.user.js` header |
| Style & i18n Lint | `npm run lint` | Clean JS rules, LF endings, zero missing/extra i18n keys across 6 locales |
| Permission & Privacy Audit | `npm run audit:permissions` | Strict `@grant` & `@match` allowlists, zero external URLs in body |
| Unit & DOM Regression Tests | `npm test` | Core parsing, i18n, virtual-scroll completeness, Shadow DOM UI flows |
| Performance & Memory Budget | `npm run bench` | Bundle size, V8 compile time, bootstrap time, 2,000-entry throughput & heap delta |

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md) for guidelines.

---

## Disclaimer

- **Independent Open-Source Project**: This project is created by **wild goose** and is **not affiliated with, endorsed by, or sponsored by Microsoft Corporation**. "Microsoft" and "Microsoft Teams" are trademarks of Microsoft Corporation.
- **Authorization & Compliance**: Only export meeting transcripts that you are legally and organizationally authorized to access, download, and retain. You are solely responsible for complying with your organization's IT, privacy, and data-governance policies.
- **No Warranty**: Provided **"AS IS"** under the [MIT License](LICENSE), without warranty of any kind. Microsoft may change internal Teams or SharePoint DOM structures and APIs at any time without notice.
- **Issue Privacy**: Never attach confidential transcripts, tenant identifiers, cookies, access tokens, or temporary signed URLs to public GitHub issues.

---

## Acknowledgements

The API-first fallback concept was informed by Exis' [MS Teams Transcript Downloader Gist](https://gist.github.com/exisz/746cad1c40292c8f9386af7826321856). No code from that Gist is included in this repository.

## License

[MIT](LICENSE) © 2026 wild goose
