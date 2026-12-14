## Teams Meeting Exporter

**Open the transcript and save it without scrolling.** On supported SharePoint Stream pages, you can keep watching while the toolbar prepares the transcript.

1. Install [Tampermonkey](https://www.tampermonkey.net/), then click **Install this script** above and confirm in Tampermonkey.
2. Reload the Teams recap or Stream recording and open **Transcript**.
3. When you see **Ready**, choose **TXT** for notes, **VTT** for subtitles or **JSON** for data. Click **Export**. Select several formats to save them together.

If **Ready** doesn’t appear, try **Export**. If prompted to **Collect by scrolling**, pause playback and keep the tab visible.

![Export TXT and VTT without scrolling](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/demo.gif)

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

Files are created in your browser. Save only transcripts you are authorized to keep. Audio, video and AI analysis are planned.

[GitHub](https://github.com/kongdayan/teams-transcript-exporter) · MIT · wild goose · Independent project, unaffiliated with Microsoft.
