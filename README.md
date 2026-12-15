# Teams Meeting Exporter

[简体中文](README.zh-CN.md) · [Install on Greasy Fork](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter) · [Ask an AI agent to install it](#install-with-an-ai-agent)

**Save Teams meeting transcripts and SharePoint Stream recording audio in one click — without scrolling.** Open a Teams recap or Stream recording, check the items you want, and export **TXT / VTT / JSON** (optional split by speaker) together with **M4A / WAV** audio. Already-exported meetings stay silent automatically, and every export is tracked in a local **AI-ready history table**.

![Teams Meeting Exporter dock in light and dark themes, showing selectable Transcript and Audio rows, auto-detect prompt, full-width One-Click Export button, manual completion mark, and collapsed progress spheres.](docs/assets/ui-showcase.png)

## Install once

1. Add [Tampermonkey](https://www.tampermonkey.net/) from your browser’s extension store.
2. Open [Greasy Fork script #593870](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter). Click **Install this script**, then **Install** in Tampermonkey.

Already using **Teams Transcript Exporter**? That’s the name you’ll still see in the installer. Keep your existing copy.

## Install with an AI agent

Prefer a browser agent? Copy this prompt instead of following the manual steps.

```text
Install Teams Meeting Exporter in my current browser profile.
The project homepage is https://github.com/kongdayan/teams-transcript-exporter
1. Check for Tampermonkey. If missing, follow https://www.tampermonkey.net/ to the official
   extension store for this browser and start installation. Let me confirm permissions.
2. Open https://greasyfork.org/en/scripts/593870-teams-transcript-exporter
   Verify script #593870 by wild goose (Teams Transcript Exporter).
   Choose “Install this script” and finish in Tampermonkey. If it already exists,
   update the existing copy when needed. Do not install a duplicate.
3. Verify one enabled copy in the dashboard and report its version.
   Stop for any browser confirmation or organization restriction.
   Do not open meetings or download transcripts.
```

More help for agents and users in the [installation guide](docs/ai-install.md).

## Save transcripts & audio

1. **Open the meeting.** Go to **Recap → Transcript** in Teams on the web, or open a SharePoint Stream recording with **Transcript** visible. Play or refresh once on Stream to capture the audio manifest.
2. **Choose what to include.** Check or uncheck **Transcript** and **Audio** directly on each row (checked rows highlight; unchecked rows dim). Click a row label to expand options such as multi-select formats, **Split by speaker**, **M4A / WAV**, and download concurrency (`4 / 6 / 8`).
3. **Export in one click.** Click the full-width **One-Click Export** button at the bottom to download every selected resource using your saved presets, or use a row’s secondary button to export just one track. Collapse the dock into a draggable floating sphere anytime.

| Format | Best for |
| --- | --- |
| **TXT** | Readable notes with speakers and timestamps (combined or split by speaker) |
| **VTT** | Timed subtitles for a video player |
| **JSON** | Structured entries and completeness metadata for scripts or AI pipelines |
| **M4A** | Original AAC recording audio from SharePoint Stream (fast, lossless remux) |
| **WAV** | Uncompressed 16-bit PCM audio transcoded locally in your browser |

## Auto-detect, manual mark & AI history table

- **Smart auto-detect (`Auto`)**: When opening a meeting, the dock checks your cross-site local ledger (`Teams` + `Stream`). If everything selected is already exported, it stays completely silent; if anything ready is missing, it prompts cleanly at the bottom.
- **Mark legacy meetings as manual**: Already downloaded an older recording before installing this script? Click **Already downloaded? Mark as manual** to record it as manually completed and silence future prompts.
- **Standalone history table (`🕒` → Table view)**: Open a full-page local ledger with summary cards, search, Script/Manual filtering, one-click **Copy for AI** (clean Markdown table), **Export TXT**, and **Export CSV** (UTF-8 BOM for Excel).

![Standalone local export history table showing meeting KPI cards, script and manual filters, one-click Copy for AI, and Export TXT / CSV actions.](docs/assets/history-table.png)

<details>
<summary>Missing toolbar, no Ready message, or an incomplete file?</summary>

- Reload the meeting page after installation. Open the transcript and check that Tampermonkey is allowed to run userscripts.
- If **Ready** doesn't appear, try **Export**. When **Collect by scrolling** is offered, pause playback and keep the tab in front. Older layouts may scroll automatically.
- On SharePoint Stream, if **Audio** is still waiting, play or refresh the video once so the DASH manifest loads.
- A filename ending in `-unverified` means the total couldn’t be checked. A `-partial` file contains only recovered entries. Try again before relying on it as a full record.
- If the browser asks to allow multiple downloads, allow them for the site or export one format at a time.

</details>

Files and history metadata are generated locally in your browser (`exportHistory` stores meeting titles, timestamps, and resource flags only — never transcript text or tokens). The script does not upload data to external services. Only save content you’re authorized to keep.

**Planned** · Video export and built-in AI analysis.

[Examples and technical reference](docs/reference.md) · [Releases](https://github.com/kongdayan/teams-transcript-exporter/releases) · [Report an issue](https://github.com/kongdayan/teams-transcript-exporter/issues) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

An independent project by **wild goose**, unaffiliated with Microsoft.
