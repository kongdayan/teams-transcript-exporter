// ==UserScript==
// @name         Teams Transcript Exporter
// @name:zh-CN   Teams 会议文字记录导出器
// @name:fr      Exportateur de transcription Teams
// @name:de      Teams-Transkript-Exporter
// @name:ko      Teams 회의 대본 내보내기
// @name:ja      Teams 会議トランスクリプトエクスポーター
// @namespace    https://github.com/kongdayan/teams-transcript-exporter
// @version      2.4.0
// @description  Export Microsoft Teams meeting transcripts as TXT, VTT, or JSON with a Fluent UI, even when the built-in download option is unavailable.
// @description:zh-CN 使用 Microsoft Fluent 风格界面将 Microsoft Teams 会议文字记录导出为 TXT、VTT 或 JSON，即使页面没有提供下载按钮。
// @description:fr Exportez les transcriptions de réunions Microsoft Teams en TXT, VTT ou JSON avec une interface Fluent, même sans bouton de téléchargement intégré.
// @description:de Exportieren Sie Microsoft Teams-Besprechungstranskripte im Fluent-Design als TXT, VTT oder JSON, auch ohne integrierte Download-Option.
// @description:ko 기본 다운로드 버튼이 없을 때도 Fluent UI로 Microsoft Teams 회의 대본을 TXT, VTT 또는 JSON으로 내보냅니다.
// @description:ja ダウンロードボタンがない場合でも、Fluent UIでMicrosoft Teams会議のトランスクリプトをTXT、VTT、またはJSONでエクスポートします。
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
