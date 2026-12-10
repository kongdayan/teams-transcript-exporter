## Summary

Export Microsoft Teams and SharePoint Stream meeting transcripts as **TXT**, **WebVTT**, or **JSON** with a clean **Microsoft Fluent 2** floating toolbar — even when the built-in download button is unavailable.

![Teams Transcript Exporter Interactive Demo](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/demo.gif)

![Fluent 2 Dark and Light UI Showcase](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/ui-showcase.png)

- **Fluent 2 / Teams UI**: Translucent acrylic command bar, automatic Light/Dark mode, live progress bar, and one-click minimize pill so it never blocks video controls.
- **6 Languages Built-In**: Automatically detects the page or browser language: **English, 简体中文, Français, Deutsch, 한국어, 日本語**. No manual language dropdown.
- **100% Local & Private**: All processing and file generation run locally in your browser. Nothing is uploaded, tracked, or shared.

## Usage

1. Open a Microsoft Teams meeting recap or SharePoint Stream recording and switch to the **Transcript** tab.
2. Clear transcript search if active. For DOM collection, pause video playback and keep the tab in the foreground.
3. Select one or more formats (`TXT`, `VTT`, `JSON`), then click **Export** to download all selected files from one collection pass. Live progress is shown and export can be cancelled anytime.
   Drag the six-dot handle to move the toolbar, or drag the collapsed pill. Selected formats and position are saved locally.
4. Click the minimize button (`—`) to collapse the bar into a compact floating icon when not needed.
5. If migrating from an older local script named “Teams 回放文字记录导出”, disable it first and reload the meeting page.

## Completeness & Formats

- Prefers Teams' native structured transcript data for exact speakers and ISO 8601 timestamps; automatically falls back to virtual-list scrolling with stable entry IDs (preserving repeated speech), total and contiguous-position checks, retry passes, and scroll restoration.
- Native JSON and WebVTT (`text/vtt`) are supported; paginated responses are automatically merged with HTTPS/host checks, loop protection, and a 50-page limit. Long requests use staged timeouts and up to three transient retries.
- DOM scanning pauses while the tab is hidden, resumes in the foreground, and requests a Screen Wake Lock where supported. Completeness failures after collecting entries offer an explicit incomplete export with a `-partial` filename; cancellation, meeting changes, active search, and playing video do not enable it.
- When a page does not expose a total count, exports are explicitly marked `unverified` in the status bar and filename.
- **TXT** & **JSON** retain meeting events; **VTT** contains speech only (DOM end times are inferred from the next start time, with a 5-second final cue).

## AI Auto-Install & Links

- [GitHub Repository & Release Notes](https://github.com/kongdayan/teams-transcript-exporter)
- [AI Auto-Install Guide (`llms.txt`)](https://github.com/kongdayan/teams-transcript-exporter/blob/main/llms.txt)
- [Report an Issue](https://github.com/kongdayan/teams-transcript-exporter/issues)

## Disclaimer

Only export meeting content you are legally and organizationally authorized to access and retain. Never attach confidential transcripts, cookies, access tokens, or signed URLs to public issues. Provided **AS-IS** under the [MIT License](https://github.com/kongdayan/teams-transcript-exporter/blob/main/LICENSE) by **wild goose**; not affiliated with or endorsed by Microsoft Corporation.
