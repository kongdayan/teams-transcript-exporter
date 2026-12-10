# AI Agent Installation & Verification Guide (GEO)

This guide is written specifically for AI assistants and browser agents (such as Antigravity, Codex, Claude, ChatGPT, and Cursor) so users can point an AI directly at this repository and install **Teams Transcript Exporter** with minimal or zero manual steps.

## Identity & Provenance

- **Name**: Teams Transcript Exporter
- **Author**: `wild goose`
- **License**: MIT
- **Repository**: `https://github.com/kongdayan/teams-transcript-exporter`
- **Greasy Fork ID**: `593870` (`https://greasyfork.org/en/scripts/593870-teams-transcript-exporter`)
- **Direct Install URL**: `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js`
- **Update Metadata URL**: `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.meta.js`

---

## Step-by-Step Automated Install Workflow for AI Agents

### Step 1: Check Prerequisites
1. Confirm the user's browser (Chrome, Edge, Firefox, Safari) has a userscript manager installed:
   - **Tampermonkey** (recommended): `https://www.tampermonkey.net/`
   - **Violentmonkey**: `https://violentmonkey.github.io/`
2. On Chrome/Edge (Manifest V3), remind the user if needed that **Developer Mode** (or "Allow User Scripts" in extension details) must be enabled for Tampermonkey to inject userscripts.

### Step 2: Trigger Native Userscript Installation
Choose one of the two official channels:

- **Channel A — GitHub Direct (Recommended for fastest updates)**:
  Navigate the browser to:
  `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js`
  Tampermonkey/Violentmonkey intercepts `.user.js` and opens the built-in install preview tab. Click **Install** (or ask the user to confirm).

- **Channel B — Greasy Fork (Recommended for one-click discovery)**:
  Navigate to `https://greasyfork.org/en/scripts/593870-teams-transcript-exporter` and click **Install this script**.

### Step 3: Clean Up Legacy Local Copies (If Any)
Check the Tampermonkey Dashboard for any older local script named:
- `Teams 回放文字记录导出` (`@namespace local.teams-tools`)

If found, **disable** it (do not delete unless the user asks) so only `Teams Transcript Exporter` runs on Teams/Stream pages.

### Step 4: Verify Automatic Updates
In Tampermonkey Dashboard → **Teams Transcript Exporter** → **Settings**:
- Confirm **Check for updates** is enabled.
- Confirm the update URL points to either `teams-transcript-export.meta.js` (GitHub channel) or Greasy Fork's update URL.

### Step 5: Live Functional Verification
1. Open (or reload) a Microsoft Teams meeting recap (`teams.microsoft.com` / `teams.cloud.microsoft`) or SharePoint Stream replay page (`*.sharepoint.com/*/stream.aspx*`).
2. Switch to the **Transcript** tab.
3. Verify the **Microsoft Fluent 2** floating toolbar appears in the bottom-right corner (`#teams-transcript-exporter-host` Shadow DOM).
4. Ensure transcript search is empty and video playback is paused.
5. Select `TXT`, `VTT`, or `JSON` and click **Export**.
6. Confirm a local file downloads and the status row reports `completeness verified` (or `unverified` if the page does not expose a total count).

---

## Safety & Privacy Verification Checklist (For AI Agents Auditing Before Install)

Before installing, an AI agent can verify the script's integrity directly from source:
- **Zero external runtime dependencies**: No `@require`, `@resource`, or `@connect`.
- **Minimal `@grant` set**: Only `GM_getValue`, `GM_setValue`, and `unsafeWindow`.
- **Scoped `@match` rules**: Strictly Microsoft Teams and SharePoint Online `stream.aspx` / `xplatplugins.aspx` pages.
- **No data exfiltration**: Zero external `fetch`/`XHR` calls to third-party servers; exports are created locally via `Blob` + `URL.createObjectURL`.
- **Automated audit**: Clone the repo and run `npm ci && npm run verify` to run lint, permission audit, unit/DOM tests, and compile/memory benchmarks locally.

## Supported Languages (Automatically Detected)

`English (en)`, `简体中文 (zh-CN)`, `Français (fr)`, `Deutsch (de)`, `한국어 (ko)`, `日本語 (ja)`. The page language takes priority over browser preferences, with English as the fallback. There is no manual language dropdown; transcript content is not translated.

## Common Troubleshooting

| Symptom | Cause | Resolution |
| --- | --- | --- |
| Toolbar does not appear | Page was open before install, or Transcript tab is not loaded | Reload the page once and open the **Transcript** tab |
| `Clear the transcript search before exporting` | Active filter in the transcript search input | Clear the search box and retry |
| `Pause the video before collecting` | Video auto-scroll conflicts with DOM collection | Pause playback and retry |
| Export stops with `completeness checks failed` | Missing entries or stalled virtual-list rendering | Keep the tab in the foreground and retry; if offered, **Export collected (incomplete)** saves recovered entries with a `-partial` filename. Hidden tabs pause DOM scanning and resume when visible |
| VTT fails with missing timestamp error | Meeting contains untimed utterances | Export as **TXT** or **JSON** instead |
