# Greasy Fork Listing & Multilingual Sync Guide

Maintainer index for the **v2.4.0** store copy. The six publishable descriptions live in [`docs/greasyfork/`](greasyfork/); this guide is configuration documentation, not listing text to paste into the store.

Keep every locale aligned on these capabilities:

- Export readable Teams / SharePoint Stream transcripts as TXT, VTT and JSON, even without a built-in download button; collect once for all selected formats.
- Prefer native JSON/WebVTT and merge up to 50 pages, with HTTPS/host validation and loop protection. Fall back to stable-ID DOM collection with total-count and contiguous-position checks.
- Recover long requests with staged timeouts and up to three transient retries; pause DOM scanning in hidden tabs, resume in the foreground, and request Screen Wake Lock where supported.
- Offer explicit `-partial` recovery after completeness failures with collected entries. Cancellation, meeting changes, active search and playing video do not enable it; unknown completeness remains `unverified`.
- Automatically detect English, 简体中文, Français, Deutsch, 한국어 or 日本語. Support toolbar/pill dragging and local format/position persistence; no manual language dropdown.
- Process and generate files locally, with no uploads, analytics or third-party requests. Native transcript and pagination reads still use the page's existing Microsoft access.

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
4. Read back the public listing in all six languages. Check multi-format selection, automatic language detection, pagination, recovery limits and disclaimer separately from the displayed script version.

## Optional Push Sync via GitHub Webhook

The documented default is periodic source syncing, without a push webhook. The following is optional setup, not confirmation that a webhook or all description sync fields are enabled.

1. Open your Greasy Fork account **Set up Webhook** page and copy the Payload URL and Secret.
2. In GitHub repository **Settings → Webhooks → Add webhook**, paste the URL and Secret, choose `application/json`, and select **Just the push event**.
3. Verify a delivery for a push to `main`, then check the public script version and all six descriptions. A webhook requests a sync; delivery success alone does not prove that every configured source has updated.
