# Changelog

## 2.1.0 - 2026-12-07

- Support SharePoint `stream.aspx` replay pages in addition to embedded players.
- Collect every text entry by stable ID; preserve repeated speech and hidden speaker metadata.
- Verify expected totals and contiguous positions; retry gaps with a slower pass and reject incomplete lists.
- Add progress, cancellation, search/playback guards, and scroll restoration.
- Invalidate metadata on navigation, check native entries against the visible meeting, and fall back when native URLs fail.
- Mark unknown completeness explicitly. JSON now uses normalized entries and completeness metadata instead of raw payloads.
- Preserve meeting events in TXT/JSON, omit them from VTT, escape subtitle text, and reject untimed speech in VTT.
- Add DOM regression coverage with jsdom (development only).
- Add a stable GitHub update/download channel, generated update metadata with CI validation, and open-source contribution/release guidance.

## 2.0.0 - 2026-08-31

- Make English the primary project and interface fallback language.
- Add Simplified Chinese metadata, documentation, and an Auto/English/中文 switch.
- Add API-first transcript discovery with a virtual-list DOM fallback.
- Add TXT, WebVTT, and JSON export formats.
- Expand support to current Teams and SharePoint Online cloud domains.
- Add privacy documentation, tests, metadata validation, and CI.

## 1.0.0 - 2026-08-28

- Initial local TXT/JSON exporter for the SharePoint transcript iframe.
