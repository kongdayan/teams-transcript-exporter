# Greasy Fork Multilingual Auto-Sync Guide

Greasy Fork supports syncing both the userscript source and localized **Additional Info (Markdown)** pages directly from GitHub `main`.

## Synced Source URL

- Script URL: `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js`

## Synced Additional Info URLs (Select **Markdown**)

| Greasy Fork Field | Language | Raw Markdown URL |
| --- | --- | --- |
| Default additional info (matches `@name`) | English (`en`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/en.md` |
| Localized additional info (`@name:zh-CN`) | 简体中文 (`zh-CN`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/zh-CN.md` |
| Localized additional info (`@name:fr`) | Français (`fr`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/fr.md` |
| Localized additional info (`@name:de`) | Deutsch (`de`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/de.md` |
| Localized additional info (`@name:ko`) | 한국어 (`ko`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/ko.md` |
| Localized additional info (`@name:ja`) | 日本語 (`ja`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/ja.md` |

## Optional Instant Sync via GitHub Webhook

1. Open your Greasy Fork account **Set up Webhook** page and copy the Payload URL and Secret.
2. In GitHub repository **Settings → Webhooks → Add webhook**, paste the URL and Secret, choose `application/json`, and select **Just the push event**.
3. Once saved, every merged PR into `main` triggers an immediate Greasy Fork sync of both code and all 6 localized descriptions.
