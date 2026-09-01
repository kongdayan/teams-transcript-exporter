# Teams Transcript Exporter

[简体中文](README.zh-CN.md)

A privacy-friendly userscript that exports Microsoft Teams meeting transcripts when the built-in download option is unavailable.

It prefers Teams' own structured transcript data for accurate speakers and timestamps, then falls back to collecting the transcript from the virtualized meeting-recap list. Nothing is uploaded: all processing and file generation happen in your browser.

## Features

- One-click export to **TXT**, **WebVTT**, or **JSON**
- Works across Microsoft Teams and the embedded SharePoint transcript player
- Native transcript data first, virtual-list scrolling as a fallback
- English-first interface with Simplified Chinese support
- **Auto / English / 中文** language switch, saved across sites
- Accurate timestamp conversion from Teams' ISO 8601 offsets
- No analytics, ads, network service, or external runtime dependency
- Keyboard accessible, responsive floating toolbar

## Install

1. Install a userscript manager such as [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install from [Greasy Fork](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter), or install [teams-transcript-export.user.js](https://github.com/kongdayan/teams-transcript-exporter/raw/refs/heads/main/teams-transcript-export.user.js) directly.
3. Open a Teams meeting recap and select the **Transcript** tab.
4. Choose `TXT`, `VTT`, or `JSON`, then click **Export**.

The toolbar appears only after the script detects transcript data or the transcript list. If Teams was already open when you installed or updated the script, reload the page once.

## Language behavior

The source code, default metadata, and primary documentation are English. In **Auto** mode, the toolbar uses Simplified Chinese when the Teams document or browser language starts with `zh`; otherwise it uses English. Click the language control to cycle through:

`Auto → English → 中文`

The setting is stored by the userscript manager and does not change or translate the meeting transcript itself.

## How it works

The script starts early and observes Teams transcript-related `fetch` and XMLHttpRequest responses. When it finds Teams' temporary transcript URL or native entry payload, it uses that first. If the response was missed or unavailable, it locates Teams' virtualized transcript list, scrolls it in small steps, deduplicates rendered entries, and restores the original scroll position.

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
npm run verify
```

This runs syntax checks, metadata checks, and Node's built-in unit tests. See [CONTRIBUTING.md](CONTRIBUTING.md) for pull request guidance.

## Compatibility

- Chrome, Edge, Firefox, and Safari with a compatible userscript manager
- Modern Microsoft Teams meeting recap pages
- TXT is the safest universal export; VTT and native JSON are most accurate when Teams' structured transcript payload is available

## Acknowledgements

The API-first fallback strategy was informed by Exis' [MS Teams Transcript Downloader Gist](https://gist.github.com/exisz/746cad1c40292c8f9386af7826321856). That Gist does not declare a software license, so no source code from it is included in this project.

## License

[MIT](LICENSE) © 2026 Wenyan Kong
