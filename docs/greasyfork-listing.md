# Teams Meeting Exporter · Greasy Fork listing guide

Maintain the [six Markdown descriptions](greasyfork/) together. Lead with one-click transcript (TXT / VTT / JSON, optional split by speaker) and SharePoint Stream audio (M4A / WAV) export without scrolling, followed by auto-detect, manual completion mark, the AI-ready export history table, the scrolling fallback, and a localized browser-agent prompt. Keep the script name, namespace, author and ID stable. Use synthetic examples in every screenshot and demo. Identify video export and built-in AI analysis as future plans.

Greasy Fork supports syncing the userscript source and localized **Additional Info (Markdown)** from separate GitHub `main` URLs. Configure and verify each field separately; a source-code sync does not prove that descriptions have updated.

## Synced Source URL

- Script URL: `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js`

## Synced Additional Info URLs (Select **Markdown**)

Local review copies: [English](greasyfork/en.md) · [简体中文](greasyfork/zh-CN.md) · [Français](greasyfork/fr.md) · [Deutsch](greasyfork/de.md) · [한국어](greasyfork/ko.md) · [日本語](greasyfork/ja.md).

| Greasy Fork Field | Language | Raw Markdown URL |
| --- | --- | --- |
| Default additional info (matches `@name`) | English (`en`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/en.md` |
| Localized additional info (`@name:zh-CN`) | 简体中文 (`zh-CN`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/zh-CN.md` |
| Localized additional info (`@name:fr`) | Français (`fr`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/fr.md` |
| Localized additional info (`@name:de`) | Deutsch (`de`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/de.md` |
| Localized additional info (`@name:ko`) | 한국어 (`ko`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/ko.md` |
| Localized additional info (`@name:ja`) | 日本語 (`ja`) | `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/greasyfork/ja.md` |

## Update and Review Checklist

1. Update all six descriptions together when behavior changes. Keep public attribution as **wild goose** and exclude real meeting data, tenant details and signed URLs.
2. Run `npm run verify`, including `audit:permissions`, before publishing changes through the repository's review process.
3. After merge, check the source sync and each configured Additional Info URL. Periodic syncing is not an immediate push notification; use **Admin → Update and sync now** when a manual check is needed.
4. Read back the public listing in all six languages. Check the project name, localized instructions, demo image and installation prompt separately from the displayed script version.

## Optional Push Sync via GitHub Webhook

The documented default is periodic source syncing, without a push webhook. The following is optional setup, not confirmation that a webhook or all description sync fields are enabled.

1. Open your Greasy Fork account **Set up Webhook** page and copy the Payload URL and Secret.
2. In GitHub repository **Settings → Webhooks → Add webhook**, paste the URL and Secret, choose `application/json`, and select **Just the push event**.
3. Verify a delivery for a push to `main`, then check the public script version and all six descriptions. A webhook requests a sync; delivery success alone does not prove that every configured source has updated.
