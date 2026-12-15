// ==UserScript==
// @name         Teams Transcript Exporter
// @name:zh-CN   Teams 会议文字记录导出器
// @name:fr      Exportateur de transcription Teams
// @name:de      Teams-Transkript-Exporter
// @name:ko      Teams 회의 대본 내보내기
// @name:ja      Teams 会議トランスクリプトエクスポーター
// @namespace    https://github.com/kongdayan/teams-transcript-exporter
// @version      2.6.1
// @description  Export authorized Teams transcripts (TXT, VTT, JSON) & SharePoint Stream audio (M4A, WAV) in one click, with auto-detect, manual mark & AI history table.
// @description:zh-CN 一键导出获准保存的 Teams 文字记录（TXT/VTT/JSON）与 SharePoint Stream 录音音频（M4A/WAV），支持自动检测、手动标记与 AI 历史表格页。
// @description:fr Exportez en un clic transcriptions Teams (TXT, VTT, JSON) et audio Stream (M4A, WAV), avec détection auto, marquage manuel et tableau IA.
// @description:de Exportiere Teams-Transkripte (TXT, VTT, JSON) und Stream-Audio (M4A, WAV) mit einem Klick, inkl. Auto-Erkennung, manuellem Status und KI-Verlaufstabelle.
// @description:ko Teams 대본(TXT/VTT/JSON)과 SharePoint Stream 오디오(M4A/WAV)를 원클릭으로 저장하고 자동 감지·수동 표시·AI용 기록 표를 제공합니다.
// @description:ja Teams 文字起こし（TXT/VTT/JSON）と SharePoint Stream 音声（M4A/WAV）を一括保存。自動検知・手動完了・AI 用履歴テーブルに対応。
// @author       wild goose
// @license      MIT
// @homepageURL  https://github.com/kongdayan/teams-transcript-exporter
// @supportURL   https://github.com/kongdayan/teams-transcript-exporter/issues
// @updateURL    https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.meta.js
// @downloadURL  https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js
// @match        https://teams.microsoft.com/*
// @match        https://teams.cloud.microsoft/*
// @match        https://*.teams.microsoft.com/*
// @match        https://*.teams.microsoft.us/*
// @match        https://*.sharepoint.com/*/stream.aspx*
// @match        https://*.sharepoint.us/*/stream.aspx*
// @match        https://*.sharepoint.de/*/stream.aspx*
// @match        https://*.sharepoint.cn/*/stream.aspx*
// @match        https://*.sharepoint.com/*/xplatplugins.aspx*
// @match        https://*.sharepoint.us/*/xplatplugins.aspx*
// @match        https://*.sharepoint.de/*/xplatplugins.aspx*
// @match        https://*.sharepoint.cn/*/xplatplugins.aspx*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        unsafeWindow
// ==/UserScript==
