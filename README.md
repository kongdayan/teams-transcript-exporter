# Teams Meeting Exporter

[简体中文](README.zh-CN.md) · [Install on Greasy Fork](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter) · [Ask an AI agent to install it](#install-with-an-ai-agent)

**Save a Teams meeting transcript without scrolling through the recording.** Open the transcript in Teams or SharePoint Stream. When the toolbar says **Ready**, choose a format and click **Export**. You can keep watching while you save.

![An example transcript stays in place as the user selects TXT and VTT and clicks Export.](docs/assets/demo.gif)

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

## Save a transcript

1. Open **Recap → Transcript** in Teams on the web, or **Transcript** beside a SharePoint Stream recording. Clear any transcript search.
2. Look for **Ready · 128 entries verified**. The count is specific to your meeting. On supported Stream panels the script checks the full list in memory, so you can leave the page right where it is.
3. Pick one or more formats and click **Export**. Each format gets its own file. The toolbar remembers your choices.

| Choose | When you want |
| --- | --- |
| **TXT** | Readable notes with speakers and timestamps |
| **VTT** | Timed subtitles for a video player |
| **JSON** | Structured entries and completeness information for a script |

<details>
<summary>Missing toolbar, no Ready message, or an incomplete file?</summary>

- Reload the meeting page after installation. Open the transcript and check that Tampermonkey is allowed to run userscripts.
- If **Ready** doesn't appear, try **Export**. When **Collect by scrolling** is offered, pause playback and keep the tab in front. Older layouts may scroll automatically.
- A filename ending in `-unverified` means the total couldn’t be checked. A `-partial` file contains only recovered entries. Try again before relying on it as a full record.
- If the browser asks to allow multiple downloads, you can also save one format at a time.

![The current toolbar in light and dark themes](docs/assets/ui-showcase.png)

</details>

Files are generated in your browser. The script can read transcript data from Microsoft and doesn't upload it to an AI service. Only save content you’re authorized to keep.

**Planned** · Audio export, video export and AI analysis. The current version exports transcripts only.

[Examples and technical reference](docs/reference.md) · [Releases](https://github.com/kongdayan/teams-transcript-exporter/releases) · [Report an issue](https://github.com/kongdayan/teams-transcript-exporter/issues) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

An independent project by **wild goose**, unaffiliated with Microsoft.
