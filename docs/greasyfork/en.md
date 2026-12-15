## Teams Meeting Exporter

**Save Teams transcripts and SharePoint Stream recording audio in one click — without scrolling.** Check the rows you want, export **TXT / VTT / JSON** (with optional split by speaker) and **M4A / WAV** audio together, and track every meeting in a local **AI-ready history table**.

1. Install [Tampermonkey](https://www.tampermonkey.net/), then click **Install this script** above and confirm in Tampermonkey.
2. Reload the Teams recap or Stream recording and open **Transcript** (play or refresh once on Stream to capture the audio stream).
3. Check **Transcript** and/or **Audio** on the dock (click a row label to pick **TXT / VTT / JSON**, **Split by speaker**, **M4A / WAV**, or concurrency), then click the full-width **One-Click Export** button.
4. **Auto-detect & Manual mark**: Previously exported meetings stay silent automatically. Already downloaded an older meeting? Click **Already downloaded? Mark as manual** to avoid duplicate prompts.
5. **Export History Table (`🕒`)**: Open the full-page table view to search, filter **Script / Manual**, one-click **Copy for AI** (Markdown table), or export **TXT / CSV**.

If **Ready** doesn’t appear, try **Export**. If prompted to **Collect by scrolling**, pause playback and keep the tab visible.

![Light and dark dock with One-Click Export, auto-detect prompt, and collapsed spheres](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/ui-showcase.png)

![Standalone export history table with Copy for AI and TXT / CSV export](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/history-table.png)

### Copy this prompt to a browser agent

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

Files and history metadata are created locally in your browser (never storing transcript text or tokens). Save only content you are authorized to keep. Video export and built-in AI analysis are planned.

[GitHub](https://github.com/kongdayan/teams-transcript-exporter) · MIT · wild goose · Independent project, unaffiliated with Microsoft.
