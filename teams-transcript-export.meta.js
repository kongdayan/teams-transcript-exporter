// ==UserScript==
// @name         Teams Transcript Exporter
// @name:zh-CN   Teams 会议文字记录导出器
// @name:fr      Exportateur de transcription Teams
// @name:de      Teams-Transkript-Exporter
// @name:ko      Teams 회의 대본 내보내기
// @name:ja      Teams 会議トランスクリプトエクスポーター
// @namespace    https://github.com/kongdayan/teams-transcript-exporter
// @version      2.5.1
// @description  Export authorized Teams transcripts as TXT, VTT or JSON. Prepare supported Stream transcripts without scrolling.
// @description:zh-CN 将获准保存的 Teams 文字记录导出为 TXT、VTT 或 JSON。支持在 Stream 面板免滚动准备。
// @description:fr Exportez les transcriptions Teams autorisées en TXT, VTT ou JSON. Préparation sans défilement sur Stream.
// @description:de Erlaubte Teams-Transkripte als TXT, VTT oder JSON exportieren. Vorbereitung in Stream ohne Scrollen.
// @description:ko 저장이 허용된 Teams 대본을 TXT, VTT 또는 JSON으로 내보냅니다. 지원되는 Stream에서는 스크롤 없이 준비합니다.
// @description:ja 保存が許可された Teams の文字起こしを TXT、VTT、JSON で出力します。対応する Stream ではスクロールせずに準備できます。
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
