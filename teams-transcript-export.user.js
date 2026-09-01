// ==UserScript==
// @name         Teams Transcript Exporter
// @name:zh-CN   Teams 会议文字记录导出器
// @namespace    https://github.com/kongdayan/teams-transcript-exporter
// @version      2.0.0
// @description  Export Microsoft Teams meeting transcripts as TXT, VTT, or JSON, even when the built-in download option is unavailable.
// @description:zh-CN 将 Microsoft Teams 会议文字记录导出为 TXT、VTT 或 JSON，即使页面没有提供下载按钮。
// @author       Wenyan Kong
// @license      MIT
// @homepageURL  https://github.com/kongdayan/teams-transcript-exporter
// @supportURL   https://github.com/kongdayan/teams-transcript-exporter/issues
// @match        https://teams.microsoft.com/*
// @match        https://teams.cloud.microsoft/*
// @match        https://*.teams.microsoft.com/*
// @match        https://*.teams.microsoft.us/*
// @match        https://*.sharepoint.com/*/xplatplugins.aspx*
// @match        https://*.sharepoint.us/*/xplatplugins.aspx*
// @match        https://*.sharepoint.de/*/xplatplugins.aspx*
// @match        https://*.sharepoint.cn/*/xplatplugins.aspx*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        unsafeWindow
// ==/UserScript==

(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined' && typeof document !== 'undefined') api.bootstrap();
})(function () {
  'use strict';

  const PREFIX = '[Teams Transcript Exporter]';
  const HOST_ID = 'teams-transcript-exporter-host';
  const SCROLLER_SELECTOR = '#scrollToTargetTargetedFocusZone';
  const LANGUAGE_MODES = ['auto', 'en', 'zh-CN'];
  const EXPORT_FORMATS = ['txt', 'vtt', 'json'];
  const messages = {
    en: {
      appName: 'Teams Transcript Exporter', export: 'Export', exportTitle: 'Export the complete meeting transcript',
      formatTitle: 'Export format', languageTitle: 'Language: {mode}. Click to change.',
      modeAuto: 'Auto', modeEnglish: 'English', modeChinese: '中文', collecting: 'Collecting… {count}',
      exported: 'Exported {count} entries', unknownSpeaker: 'Unknown speaker',
      noTranscript: 'No transcript was found. Open the meeting recap and load the Transcript tab first.',
      fetchFailed: 'The original transcript data could not be loaded.', exportFailed: 'Export failed: {message}',
    },
    'zh-CN': {
      appName: 'Teams 会议文字记录导出器', export: '导出', exportTitle: '导出完整会议文字记录',
      formatTitle: '导出格式', languageTitle: '语言：{mode}。点击切换。',
      modeAuto: '自动', modeEnglish: 'English', modeChinese: '中文', collecting: '正在收集… {count}',
      exported: '已导出 {count} 条', unknownSpeaker: '未知发言人',
      noTranscript: '未找到文字记录。请先打开会议回顾并加载“文字记录”选项卡。',
      fetchFailed: '无法读取原始文字记录数据。', exportFailed: '导出失败：{message}',
    },
  };
  const state = {
    transcriptUrl: '', nativePayload: null, pageFetch: null, languageMode: 'auto',
    exportFormat: 'txt', ui: null, installTimer: 0,
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function cleanText(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
  function interpolate(template, values = {}) {
    return Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);
  }
  function detectLanguage(documentLanguage, navigatorLanguages = []) {
    const languages = [documentLanguage, ...navigatorLanguages].filter(Boolean).map((value) => String(value).toLowerCase());
    return languages.some((value) => value === 'zh' || value.startsWith('zh-')) ? 'zh-CN' : 'en';
  }
  function resolveLanguage(mode, documentLanguage, navigatorLanguages) {
    return mode === 'en' || mode === 'zh-CN' ? mode : detectLanguage(documentLanguage, navigatorLanguages);
  }
  function readSetting(key, fallback) {
    try { return typeof GM_getValue === 'function' ? GM_getValue(key, fallback) : fallback; }
    catch (error) { console.warn(`${PREFIX} Could not read ${key}`, error); return fallback; }
  }
  function writeSetting(key, value) {
    try { if (typeof GM_setValue === 'function') GM_setValue(key, value); }
    catch (error) { console.warn(`${PREFIX} Could not save ${key}`, error); }
  }
  function getLanguage() {
    return resolveLanguage(state.languageMode, document.documentElement?.lang, navigator.languages || [navigator.language]);
  }
  function t(key, values) { const language = getLanguage(); return interpolate(messages[language][key] || messages.en[key] || key, values); }

  function parseIsoDuration(value) {
    const match = String(value || '').match(/^PT(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
    if (!match) return null;
    return Math.round(((Number(match[1]) || 0) * 3600 + (Number(match[2]) || 0) * 60 + (Number(match[3]) || 0)) * 1000);
  }
  function parseClock(value) {
    const match = String(value || '').match(/\b(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,3}))?)?\b/);
    if (!match) return null;
    const hasHours = match[3] !== undefined;
    const hours = hasHours ? Number(match[1]) : 0;
    const minutes = hasHours ? Number(match[2]) : Number(match[1]);
    const seconds = hasHours ? Number(match[3]) : Number(match[2]);
    const milliseconds = Number(String(match[4] || '').padEnd(3, '0')) || 0;
    return ((hours * 60 + minutes) * 60 + seconds) * 1000 + milliseconds;
  }
  function parseLocalizedDuration(value) {
    const text = String(value || '').toLowerCase();
    const units = [
      { names: 'hours?|hrs?|小时|小時|时|時', multiplier: 3600000 },
      { names: 'minutes?|mins?|分钟|分鐘|分', multiplier: 60000 },
      { names: 'seconds?|secs?|秒钟|秒鐘|秒', multiplier: 1000 },
    ];
    let total = 0; let found = false;
    units.forEach(({ names, multiplier }) => {
      const match = text.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(?:${names})`, 'iu'));
      if (match) { total += Number(match[1]) * multiplier; found = true; }
    });
    return found ? Math.round(total) : null;
  }
  function parseTimeMs(value) { return parseIsoDuration(value) ?? parseClock(value) ?? parseLocalizedDuration(value); }
  function extractTimeLabel(value) {
    const text = cleanText(value);
    const iso = text.match(/PT(?:(?:\d+(?:\.\d+)?)H)?(?:(?:\d+(?:\.\d+)?)M)?(?:(?:\d+(?:\.\d+)?)S)?/i);
    if (iso && parseIsoDuration(iso[0]) !== null) return iso[0];
    const clock = text.match(/\b\d{1,2}:\d{2}(?::\d{2}(?:[.,]\d{1,3})?)?\b/);
    if (clock) return clock[0];
    const localized = text.match(/(?:\d+(?:\.\d+)?\s*(?:hours?|hrs?|minutes?|mins?|seconds?|secs?|小时|小時|时|時|分钟|分鐘|分|秒钟|秒鐘|秒)\s*)+/iu);
    return localized ? cleanText(localized[0]) : '';
  }
  function formatTimestamp(milliseconds, includeMilliseconds = false) {
    const safe = Math.max(0, Number(milliseconds) || 0);
    const parts = [Math.floor(safe / 3600000), Math.floor((safe % 3600000) / 60000), Math.floor((safe % 60000) / 1000)];
    const base = parts.map((value) => String(value).padStart(2, '0')).join(':');
    return includeMilliseconds ? `${base}.${String(Math.floor(safe % 1000)).padStart(3, '0')}` : base;
  }

  function findObjects(rootValue, predicate, maxDepth = 8) {
    const matches = []; const seen = new Set();
    function visit(value, depth) {
      if (!value || typeof value !== 'object' || depth > maxDepth || seen.has(value)) return;
      seen.add(value); if (predicate(value)) matches.push(value);
      (Array.isArray(value) ? value : Object.values(value)).forEach((item) => visit(item, depth + 1));
    }
    visit(rootValue, 0); return matches;
  }
  function findTranscriptUrl(payload) {
    const candidates = findObjects(payload, (value) => ['temporaryDownloadUrl', 'transcriptContentUrl', 'downloadUrl']
      .some((key) => typeof value[key] === 'string' && /^https:\/\//i.test(value[key])));
    for (const candidate of candidates) {
      const raw = candidate.temporaryDownloadUrl || candidate.transcriptContentUrl || candidate.downloadUrl;
      try { const url = new URL(raw); url.searchParams.set('format', 'json'); return url.toString(); } catch (_) { /* continue */ }
    }
    return '';
  }
  function findNativeTranscript(payload) {
    return findObjects(payload, (value) => Array.isArray(value.entries) && value.entries.some((entry) =>
      entry && typeof entry === 'object' && typeof (entry.text || entry.content || entry.displayText) === 'string'))[0] || null;
  }
  function normalizeNativeTranscript(payload) {
    const transcript = findNativeTranscript(payload);
    if (!transcript) return [];
    const entries = transcript.entries.map((entry, index) => {
      const startRaw = entry.startOffset ?? entry.startTime ?? entry.offset ?? entry.start;
      const endRaw = entry.endOffset ?? entry.endTime ?? entry.end;
      const startMs = typeof startRaw === 'number' ? startRaw : parseTimeMs(startRaw);
      const endMs = typeof endRaw === 'number' ? endRaw : parseTimeMs(endRaw);
      return {
        index,
        speaker: cleanText(entry.speakerDisplayName || entry.speakerName || entry.participantName || entry.speaker?.displayName || entry.speaker?.name),
        text: cleanText(entry.text || entry.content || entry.displayText),
        startMs, endMs, time: startMs === null ? cleanText(startRaw) : formatTimestamp(startMs),
      };
    }).filter((entry) => entry.text);
    return entries.map((entry, index) => ({
      ...entry, endMs: entry.endMs ?? entries[index + 1]?.startMs ?? ((entry.startMs ?? 0) + 5000),
    }));
  }

  function isScrollable(element) { return Boolean(element && element.scrollHeight > element.clientHeight + 20); }
  function findScroller(doc) {
    const primary = doc.querySelector(SCROLLER_SELECTOR); if (primary) return primary;
    let current = doc.querySelector('[data-tid*="transcript" i], [aria-label*="transcript" i], [aria-label*="文字记录"], [aria-label*="文字記錄"]');
    while (current && current !== doc.body) { if (isScrollable(current)) return current; current = current.parentElement; }
    current = doc.querySelector('[role="group"] [role="listitem"]')?.closest('[role="group"]')?.parentElement;
    while (current && current !== doc.body) { if (isScrollable(current)) return current; current = current.parentElement; }
    return null;
  }
  function pickSpeaker(group, entryElement, label, timeLabel) {
    const preferred = group.querySelector('[data-tid*="speaker" i], [data-tid*="author" i], [data-tid*="name" i], [class*="speaker" i], [class*="author" i]');
    if (preferred) return cleanText(preferred.textContent);
    const entryText = cleanText(entryElement.textContent);
    const candidates = [...group.querySelectorAll('p, span, [data-tid]')].map((node) => cleanText(node.textContent))
      .filter((text) => text && text !== entryText && text !== timeLabel && text.length <= 160);
    if (candidates.length) return candidates[0];
    return cleanText(label.replace(timeLabel, '').replace(entryText, '').replace(/^[\s,，:|–—-]+|[\s,，:|–—-]+$/g, ''));
  }
  function parseVisibleEntries(doc, scroller) {
    return [...(scroller || doc).querySelectorAll('[role="group"]')].map((group, index) => {
      const item = group.querySelector('[role="listitem"], [data-tid*="transcript-text" i], [data-tid*="caption-text" i]');
      if (!item) return null;
      const text = cleanText(item.textContent); if (!text) return null;
      const label = cleanText(group.getAttribute('aria-label'));
      const timeElement = group.querySelector('time, [data-tid*="timestamp" i], [data-tid*="time" i]');
      const time = extractTimeLabel(timeElement?.getAttribute('datetime') || timeElement?.textContent || label);
      return { index, speaker: pickSpeaker(group, item, label, time), text, startMs: parseTimeMs(time), endMs: null, time };
    }).filter(Boolean);
  }
  function entryKey(entry) { return `${entry.speaker}\u0000${entry.time}\u0000${entry.text}`; }
  async function collectTranscriptFromDom(doc, onProgress) {
    const scroller = findScroller(doc); if (!scroller) throw new Error(t('noTranscript'));
    const originalTop = scroller.scrollTop; const found = new Map();
    const collect = () => { parseVisibleEntries(doc, scroller).forEach((entry) => found.set(entryKey(entry), entry)); onProgress?.(found.size); };
    try {
      scroller.scrollTop = 0; await sleep(250); collect(); let unchanged = 0;
      for (let round = 0; round < 600; round += 1) {
        const before = found.size; const previousTop = scroller.scrollTop;
        scroller.scrollTop = Math.min(scroller.scrollTop + Math.max(320, scroller.clientHeight * 0.82), scroller.scrollHeight);
        await sleep(130); collect(); unchanged = found.size === before ? unchanged + 1 : 0;
        const atBottom = scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 3;
        if ((atBottom && unchanged >= 2) || (scroller.scrollTop === previousTop && unchanged >= 3)) break;
      }
    } finally { scroller.scrollTop = originalTop; }
    const entries = [...found.values()];
    return entries.map((entry, index) => ({ ...entry, index, endMs: entry.endMs ?? entries[index + 1]?.startMs ?? ((entry.startMs ?? 0) + 5000) }));
  }

  function makeTxt(entries, unknownSpeaker = 'Unknown speaker') {
    return entries.map((entry) => {
      const time = entry.startMs == null ? entry.time : formatTimestamp(entry.startMs);
      const prefix = [time, entry.speaker || unknownSpeaker].filter(Boolean).join(' | ');
      return `${prefix ? `[${prefix}] ` : ''}${entry.text}`;
    }).join('\n');
  }
  function makeVtt(entries, unknownSpeaker = 'Unknown speaker') {
    const cues = entries.map((entry, index) => {
      const startMs = entry.startMs ?? 0;
      const endMs = Math.max(startMs + 1, entry.endMs ?? entries[index + 1]?.startMs ?? (startMs + 5000));
      return `${index + 1}\n${formatTimestamp(startMs, true)} --> ${formatTimestamp(endMs, true)}\n<v ${entry.speaker || unknownSpeaker}>${entry.text}`;
    });
    return `WEBVTT\n\n${cues.join('\n\n')}\n`;
  }
  function sanitizeFilename(value) {
    return cleanText(value).replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-').replace(/[. ]+$/g, '').slice(0, 100) || 'teams-transcript';
  }
  function downloadFile(filename, content, mimeType) {
    const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: `${mimeType};charset=utf-8` }));
    const link = document.createElement('a'); link.href = url; link.download = filename; link.style.display = 'none';
    document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function meetingTitle() {
    const title = cleanText(document.title).replace(/\s+[|–—-]\s+Microsoft Teams.*$/i, '');
    return sanitizeFilename(title && !/^microsoft teams$/i.test(title) ? title : 'teams-transcript');
  }
  async function loadEntries(onProgress) {
    let payload = state.nativePayload;
    if (!payload && state.transcriptUrl && state.pageFetch) {
      const response = await state.pageFetch(state.transcriptUrl, { credentials: 'include' });
      if (!response.ok) throw new Error(`${t('fetchFailed')} HTTP ${response.status}`);
      payload = await response.json(); state.nativePayload = payload;
    }
    if (payload) {
      const entries = normalizeNativeTranscript(payload);
      if (entries.length) { onProgress?.(entries.length); return { entries, payload, source: 'native' }; }
    }
    return { entries: await collectTranscriptFromDom(document, onProgress), payload: null, source: 'dom' };
  }
  async function exportTranscript() {
    const ui = ensureUi(); if (!ui || ui.busy) return;
    ui.busy = true; ui.exportButton.disabled = true;
    try {
      ui.exportButton.textContent = t('collecting', { count: 0 });
      const result = await loadEntries((count) => { ui.exportButton.textContent = t('collecting', { count }); });
      if (!result.entries.length) throw new Error(t('noTranscript'));
      const basename = `${meetingTitle()}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
      const unknown = t('unknownSpeaker');
      if (state.exportFormat === 'vtt') downloadFile(`${basename}.vtt`, makeVtt(result.entries, unknown), 'text/vtt');
      else if (state.exportFormat === 'json') downloadFile(`${basename}.json`, JSON.stringify(result.payload || { source: result.source, entries: result.entries }, null, 2), 'application/json');
      else downloadFile(`${basename}.txt`, makeTxt(result.entries, unknown), 'text/plain');
      ui.exportButton.textContent = t('exported', { count: result.entries.length }); setTimeout(updateUiText, 2200);
    } catch (error) {
      console.error(`${PREFIX} Export failed`, error); alert(t('exportFailed', { message: error?.message || String(error) })); updateUiText();
    } finally { ui.busy = false; ui.exportButton.disabled = false; }
  }

  function modeLabel(mode, language) {
    return mode === 'en' ? messages[language].modeEnglish : mode === 'zh-CN' ? messages[language].modeChinese : messages[language].modeAuto;
  }
  function updateUiText() {
    const ui = state.ui; if (!ui) return;
    const label = modeLabel(state.languageMode, getLanguage());
    ui.exportButton.textContent = t('export'); ui.exportButton.title = t('exportTitle'); ui.exportButton.setAttribute('aria-label', ui.exportButton.title);
    ui.formatSelect.title = t('formatTitle'); ui.formatSelect.setAttribute('aria-label', ui.formatSelect.title);
    ui.languageButton.textContent = `🌐 ${label}`; ui.languageButton.title = t('languageTitle', { mode: label });
    ui.languageButton.setAttribute('aria-label', ui.languageButton.title); ui.panel.setAttribute('aria-label', t('appName'));
  }
  function cycleLanguage() {
    state.languageMode = LANGUAGE_MODES[(LANGUAGE_MODES.indexOf(state.languageMode) + 1) % LANGUAGE_MODES.length];
    writeSetting('languageMode', state.languageMode); updateUiText();
  }
  function ensureUi() {
    if (!document.body) return null;
    if (state.ui && document.getElementById(HOST_ID)) return state.ui;
    let host = document.getElementById(HOST_ID);
    if (!host) { host = document.createElement('div'); host.id = HOST_ID; document.body.appendChild(host); }
    const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host { all: initial; }
        .panel {
          position: fixed;
          right: 20px;
          bottom: 20px;
          z-index: 2147483647;
          display: flex;
          align-items: stretch;
          gap: 1px;
          padding: 3px;
          border: 1px solid rgba(255, 255, 255, .55);
          border-radius: 10px;
          background: #242424;
          box-shadow: 0 5px 20px rgba(0, 0, 0, .28);
          color: #fff;
          font: 600 13px/1.2 "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
        }
        button, select {
          min-height: 36px;
          border: 0;
          color: inherit;
          font: inherit;
          cursor: pointer;
        }
        button:focus-visible, select:focus-visible {
          outline: 2px solid #fff;
          outline-offset: -3px;
        }
        .export {
          min-width: 86px;
          padding: 0 14px;
          border-radius: 7px 0 0 7px;
          background: #5b5fc7;
        }
        .export:hover { background: #4f52b2; }
        .export:disabled { cursor: wait; opacity: .72; }
        .format {
          padding: 0 7px;
          background: #3b3b3b;
          text-transform: uppercase;
        }
        .language {
          padding: 0 10px;
          border-radius: 0 7px 7px 0;
          background: #3b3b3b;
          white-space: nowrap;
        }
        .format:hover, .language:hover { background: #4a4a4a; }
        @media (max-width: 480px) {
          .panel { right: 10px; bottom: 10px; }
          .export { min-width: 72px; padding-inline: 10px; }
          .language { padding-inline: 8px; }
        }
        @media (prefers-reduced-motion: no-preference) {
          .panel { animation: enter .18s ease-out; }
          @keyframes enter {
            from { opacity: 0; transform: translateY(6px); }
          }
        }
      </style>
      <div class="panel" role="toolbar"><button class="export" type="button"></button><select class="format"><option value="txt">TXT</option><option value="vtt">VTT</option><option value="json">JSON</option></select><button class="language" type="button"></button></div>`;
    const panel = shadow.querySelector('.panel'); const exportButton = shadow.querySelector('.export');
    const formatSelect = shadow.querySelector('.format'); const languageButton = shadow.querySelector('.language');
    formatSelect.value = state.exportFormat; exportButton.addEventListener('click', exportTranscript);
    formatSelect.addEventListener('change', () => { state.exportFormat = EXPORT_FORMATS.includes(formatSelect.value) ? formatSelect.value : 'txt'; writeSetting('exportFormat', state.exportFormat); });
    languageButton.addEventListener('click', cycleLanguage);
    state.ui = { host, shadow, panel, exportButton, formatSelect, languageButton, busy: false }; updateUiText(); return state.ui;
  }

  async function inspectTranscriptResponse(requestUrl, response) {
    if (!/transcript|caption|\/media\b/i.test(requestUrl || '')) return;
    const contentType = response.headers?.get('content-type') || ''; if (contentType && !/json/i.test(contentType)) return;
    try {
      inspectTranscriptPayload(await response.json());
    } catch (_) { /* unrelated media response */ }
  }
  function inspectTranscriptPayload(payload) {
    const url = findTranscriptUrl(payload); const transcript = findNativeTranscript(payload);
    if (!url && !transcript) return false;
    if (url) state.transcriptUrl = url; if (transcript) state.nativePayload = payload; scheduleInstall(); return true;
  }
  function installNetworkCapture() {
    let pageWindow; try { pageWindow = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window; } catch (_) { pageWindow = window; }
    if (pageWindow?.fetch && !pageWindow.__teamsTranscriptExporterFetchPatched) {
      const originalFetch = pageWindow.fetch; state.pageFetch = originalFetch.bind(pageWindow);
      pageWindow.fetch = async function (...args) {
        const request = args[0]; const requestUrl = typeof request === 'string' ? request : request?.url || '';
        const response = await originalFetch.apply(this, args); inspectTranscriptResponse(requestUrl, response.clone()).catch(() => {}); return response;
      };
      pageWindow.__teamsTranscriptExporterFetchPatched = true;
    }
    const xhrPrototype = pageWindow?.XMLHttpRequest?.prototype;
    if (xhrPrototype && !xhrPrototype.__teamsTranscriptExporterPatched) {
      const originalOpen = xhrPrototype.open; const originalSend = xhrPrototype.send;
      xhrPrototype.open = function (method, url, ...args) {
        this.__teamsTranscriptExporterUrl = String(url || '');
        return originalOpen.call(this, method, url, ...args);
      };
      xhrPrototype.send = function (...args) {
        this.addEventListener('load', () => {
          if (!/transcript|caption|\/media\b/i.test(this.__teamsTranscriptExporterUrl || '')) return;
          try {
            const payload = this.responseType === 'json' ? this.response : JSON.parse(this.responseText);
            inspectTranscriptPayload(payload);
          } catch (_) { /* unrelated media response */ }
        }, { once: true });
        return originalSend.apply(this, args);
      };
      xhrPrototype.__teamsTranscriptExporterPatched = true;
    }
  }
  function install() { if (state.transcriptUrl || state.nativePayload || findScroller(document)) ensureUi(); }
  function scheduleInstall() { clearTimeout(state.installTimer); state.installTimer = setTimeout(install, 80); }
  function bootstrap() {
    const language = readSetting('languageMode', 'auto'); const format = readSetting('exportFormat', 'txt');
    state.languageMode = LANGUAGE_MODES.includes(language) ? language : 'auto'; state.exportFormat = EXPORT_FORMATS.includes(format) ? format : 'txt';
    installNetworkCapture();
    const observe = () => { new MutationObserver(scheduleInstall).observe(document.documentElement, { childList: true, subtree: true }); install(); };
    if (document.documentElement) observe(); else document.addEventListener('DOMContentLoaded', observe, { once: true });
  }

  return { cleanText, detectLanguage, resolveLanguage, parseIsoDuration, parseClock, parseLocalizedDuration, parseTimeMs,
    extractTimeLabel, formatTimestamp, findTranscriptUrl, findNativeTranscript, normalizeNativeTranscript,
    makeTxt, makeVtt, sanitizeFilename, bootstrap };
});
