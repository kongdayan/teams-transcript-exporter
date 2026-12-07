# Teams Transcript Exporter

[简体中文](README.zh-CN.md)

A privacy-friendly userscript that exports Microsoft Teams meeting transcripts when the built-in download option is unavailable.

It prefers Teams' own structured transcript data for accurate speakers and timestamps, then falls back to collecting the transcript from the virtualized meeting-recap list. Nothing is uploaded: all processing and file generation happen in your browser.

## Features

- One-click export to **TXT**, **WebVTT**, or **JSON**
- Works across Teams recaps, SharePoint Stream replay pages, and embedded transcript players
- Native transcript data first, virtual-list scrolling as a fallback
- English-first interface with Simplified Chinese support
- **Auto / English / 中文** language switch, saved across sites
- Accurate timestamp conversion from Teams' ISO 8601 offsets
- Stable entry IDs, total and sequence checks, preserving repeated speech
- Collection progress, cancellation, and restored scroll position
- No analytics, ads, network service, or external runtime dependency
- Keyboard accessible, responsive floating toolbar

## Install

1. Install a userscript manager such as [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install from [Greasy Fork](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter), or install [teams-transcript-export.user.js](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js) directly.
3. Open a Teams meeting recap and select the **Transcript** tab.
4. Clear transcript search. For DOM collection, pause playback and keep the tab in the foreground.
5. Choose `TXT`, `VTT`, or `JSON`, then click **Export**.

If you installed the separate local script named “Teams 回放文字记录导出”, disable it in your userscript manager before installing this version. Its name and namespace differ, so installing this script does not replace it automatically. Run one exporter at a time to avoid duplicate panels and competing scroll operations.

The toolbar appears only after the script detects transcript data or the transcript list. If Teams was already open when you installed or updated the script, reload the page once.

## Automatic updates

Install the GitHub version from the direct userscript link above to use the GitHub update channel. The script declares a stable `@updateURL` for its metadata and `@downloadURL` for its source on `main`. Tampermonkey can check for newer versions and install them according to your manager settings. Updates become available after a version bump is merged into `main`; feature branches and open PRs do not publish stable updates.

A locally pasted script with a different name/namespace or no update URL needs a one-time migration: disable the old local script, install the official GitHub script, and reload the meeting page. Check the new script's settings for the update URL and enabled update checks. Local edits can require manual updates.

Greasy Fork installations use their own update channel. The project listing is configured to periodically sync the userscript from GitHub `main`, so a merged version bump can also reach Greasy Fork users after its next successful sync. This is not an immediate push-triggered update; listing descriptions are maintained separately.

## Language behavior

The source code, default metadata, and primary documentation are English. In **Auto** mode, the toolbar uses Simplified Chinese when the Teams document or browser language starts with `zh`; otherwise it uses English. Click the language control to cycle through:

`Auto → English → 中文`

The setting is stored by the userscript manager and does not change or translate the meeting transcript itself.

## How it works

The script starts early and observes Teams transcript-related `fetch` and XMLHttpRequest responses. When it finds Teams' temporary transcript URL or native entry payload, it uses that first. If the response was missed or unavailable, it locates Teams' virtualized transcript list, scrolls it in small steps, merges by stable entry IDs, and restores the original scroll position. When a total is available, export requires both the expected count and contiguous positions. A slower second pass retries missing rows; remaining gaps fail the export.

Native entries are checked against the current visible entries and list total. Expired transcript URLs fall back to DOM collection. Page or meeting changes invalidate cached metadata and stop ongoing collection. When no total is available, exports are explicitly marked `unverified` in the filename and status. JSON now uses a consistent envelope with `source`, `complete`, `expectedCount`, `count`, and normalized `entries`, instead of returning the raw API response.

DOM-based VTT end times are inferred from the next start time, with a five-second final cue. Meeting event rows are retained in TXT and JSON as `kind: "event"`; VTT includes speech only. Use TXT or JSON when speech start times are missing.

Supported surfaces include the commercial Teams web domains, US government Teams subdomains, and transcript-player pages on commercial and sovereign SharePoint Online domains. Microsoft can change internal APIs and DOM structure without notice; please open an issue with the browser, Teams URL domain, and console error if a meeting stops working. Never attach a confidential transcript to a public issue.

## Privacy and permissions

- `GM_getValue` / `GM_setValue`: remember the language and export format.
- `unsafeWindow`: observe the page's existing `fetch` responses for transcript metadata.
- No transcript data is sent to this project, GitHub, Greasy Fork, or another service.
- Exports are created locally with the browser Blob API.

Only export meeting content you are authorized to access and retain. This project is not affiliated with or endorsed by Microsoft.

## Development

The published userscript is intentionally readable and has no build step or runtime dependencies.

```bash
npm ci
npm run verify
```

This runs syntax checks, metadata checks, and Node's built-in unit tests. See [CONTRIBUTING.md](CONTRIBUTING.md) for pull request guidance.

## Compatibility

- Chrome, Edge, Firefox, and Safari with a compatible userscript manager
- Modern Microsoft Teams meeting recap pages
- TXT is the safest universal export; VTT timing is most accurate when Teams' structured transcript payload is available

## Acknowledgements

The API-first fallback strategy was informed by Exis' [MS Teams Transcript Downloader Gist](https://gist.github.com/exisz/746cad1c40292c8f9386af7826321856). That Gist does not declare a software license, so no source code from it is included in this project.

## License

[MIT](LICENSE) © 2026 Wenyan Kong
