// ==UserScript==
// @name         Teams Transcript Exporter
// @name:zh-CN   Teams 会议文字记录导出器
// @namespace    https://github.com/kongdayan/teams-transcript-exporter
// @version      2.1.0
// @description  Export Microsoft Teams meeting transcripts as TXT, VTT, or JSON, even when the built-in download option is unavailable.
// @description:zh-CN 将 Microsoft Teams 会议文字记录导出为 TXT、VTT 或 JSON，即使页面没有提供下载按钮。
// @author       Wenyan Kong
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
      cancel: 'Cancel', cancelled: 'Export cancelled.', clearSearch: 'Clear the transcript search before exporting.',
      pauseVideo: 'Pause the video before collecting the transcript.', switched: 'The meeting or transcript changed. Please export again.',
      incomplete: 'Collected {count} / {total} entries; completeness checks failed. Keep this tab in the foreground and retry.',
      unverified: 'Exported {count} entries; completeness could not be verified.', verified: 'Exported {count} entries; completeness verified.',
      unstable: 'The list does not expose stable entry IDs or positions. Export stopped to avoid losing repeated speech.',
      noTiming: 'Some entries have no timestamp. Choose TXT or JSON instead.',
    },
    'zh-CN': {
      appName: 'Teams 会议文字记录导出器', export: '导出', exportTitle: '导出完整会议文字记录',
      formatTitle: '导出格式', languageTitle: '语言：{mode}。点击切换。',
      modeAuto: '自动', modeEnglish: 'English', modeChinese: '中文', collecting: '正在收集… {count}',
      exported: '已导出 {count} 条', unknownSpeaker: '未知发言人',
      noTranscript: '未找到文字记录。请先打开会议回顾并加载“文字记录”选项卡。',
      fetchFailed: '无法读取原始文字记录数据。', exportFailed: '导出失败：{message}',
      cancel: '取消', cancelled: '已取消导出。', clearSearch: '请先清空文字记录搜索框，避免导出筛选后的内容。',
      pauseVideo: '请先暂停视频，避免自动滚动干扰收集。', switched: '会议或转录面板已切换，请重新导出。',
      incomplete: '仅收集到 {count} / {total} 条，未通过完整性检查。请保持标签页在前台并重试。',
      unverified: '已导出 {count} 条；完整性未经核验。', verified: '已导出 {count} 条，完整性核对通过。',
      unstable: '页面没有提供稳定条目 ID 或序号，已停止导出以免遗漏重复发言。',
      noTiming: '部分条目没有时间戳，请改用 TXT 或 JSON。',
    },
  };
  const state = {
    transcriptUrl: '', nativePayload: null, pageFetch: null, languageMode: 'auto',
    exportFormat: 'txt', ui: null, installTimer: 0, context: '', controller: null,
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
    return resolveLanguage(state.languageMode, globalThis.document?.documentElement?.lang, globalThis.navigator?.languages || []);
  }
  function t(key, values) { const language = getLanguage(); return interpolate(messages[language][key] || messages.en[key] || key, values); }

  function parseIsoDuration(value) {
    const match = String(value || '').match(/^PT(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
    if (!match || match.slice(1).every((part) => part === undefined)) return null;
    return Math.round(((Number(match[1]) || 0) * 3600 + (Number(match[2]) || 0) * 60 + (Number(match[3]) || 0)) * 1000);
  }
  function parseClock(value) {
    const match = String(value || '').match(/\b(\d+):(\d{2})(?::(\d{2}))?(?:[.,](\d{1,3}))?\b/);
    if (!match) return null;
    const hasHours = match[3] !== undefined;
    const hours = hasHours ? Number(match[1]) : 0;
    const minutes = hasHours ? Number(match[2]) : Number(match[1]);
    const seconds = hasHours ? Number(match[3]) : Number(match[2]);
    if (seconds >= 60 || (hasHours && minutes >= 60)) return null;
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
    const clock = text.match(/\b\d+:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?\b/);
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
    const candidates = []; const seen = new Set();
    function visit(value, path = '', depth = 0) {
      if (!value || typeof value !== 'object' || depth > 8 || seen.has(value)) return;
      seen.add(value);
      for (const [key, item] of Object.entries(value)) {
        const context = `${path}/${key}`;
        if (['temporaryDownloadUrl', 'transcriptContentUrl', 'downloadUrl'].includes(key) && typeof item === 'string' &&
          (/transcript|caption/i.test(context) || /transcript|caption/i.test(item))) candidates.push(item);
        else if (typeof item === 'object') visit(item, context, depth + 1);
      }
    }
    visit(payload);
    for (const raw of candidates) {
      try { const url = new URL(raw); if (url.protocol !== 'https:') continue; url.searchParams.set('format', 'json'); return url.toString(); } catch (_) { /* continue */ }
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
  function positiveInteger(value) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? number : null;
  }
  function parseVisibleEntries(doc, scroller) {
    const root = scroller || doc;
    let items = [...root.querySelectorAll('[data-transcript-copy-field="text"], [id^="sub-entry-"][role="listitem"]')];
    if (!items.length) items = [...root.querySelectorAll('[role="group"] [role="listitem"], [data-tid*="transcript-text" i], [data-tid*="caption-text" i]')];
    // Each text item is a separate entry; one group can contain several utterances.
    return items.map((item, index) => {
      const group = item.closest('[role="group"]') || item.parentElement;
      const row = item.closest('[id^="listItem-"]') || group;
      const text = cleanText(item.textContent); if (!text || !group) return null;
      const label = cleanText(group.getAttribute('aria-label'));
      const timeElement = row?.querySelector('[data-transcript-copy-field="timestamp"], time, [data-tid*="timestamp" i], [data-tid*="time" i]');
      const labelTime = extractTimeLabel(label);
      const time = labelTime || extractTimeLabel(timeElement?.getAttribute('datetime') || timeElement?.textContent);
      const explicitSpeaker = cleanText(row?.querySelector('[data-transcript-copy-field="speaker"]')?.textContent);
      const labelSpeaker = labelTime ? cleanText(label.replace(labelTime, '').replace(/^[\s,，:|–—-]+|[\s,，:|–—-]+$/g, '')) : '';
      const positionMatch = item.id?.match(/^sub-entry-(\d+)$/);
      const position = positiveInteger(item.getAttribute('aria-posinset')) ?? (positionMatch ? Number(positionMatch[1]) + 1 : null);
      const id = item.getAttribute('data-transcript-entry-id') || (position !== null ? `position:${position}` : '');
      return { index, id, position, kind: item.querySelector('[class*="eventSpeakerName"]') ? 'event' : 'speech',
        total: positiveInteger(item.getAttribute('aria-setsize')) || 0,
        speaker: labelSpeaker || explicitSpeaker || pickSpeaker(group, item, label, time),
        text, startMs: parseTimeMs(time), endMs: null, time };
    }).filter(Boolean);
  }
  function checkCompleteness(entries, expected) {
    if (!expected || entries.length !== expected) return false;
    const positions = new Set(entries.map((entry) => entry.position));
    return positions.size === expected && entries.every((entry) => Number.isSafeInteger(entry.position) && entry.position >= 1 && entry.position <= expected);
  }
  function assertUnfiltered(doc, scroller) {
    const scope = scroller?.closest('[role="complementary"], [role="dialog"]') || scroller?.parentElement;
    const search = doc.getElementById('transcriptSearchBox') || [...(scope?.querySelectorAll('input') || [])]
      .find((input) => /搜索|search/i.test(`${input.placeholder} ${input.getAttribute('aria-label')}`));
    if (search?.value.trim()) throw new Error(t('clearSearch'));
  }
  function assertPaused(doc) {
    if ([...doc.querySelectorAll('video')].some((video) => !video.paused && !video.ended)) throw new Error(t('pauseVideo'));
  }
  function pageContext(doc = document) { return `${doc.location.href}\n${doc.title}`; }
  function syncContext() {
    const context = pageContext();
    if (state.context !== context) { state.context = context; state.nativePayload = null; state.transcriptUrl = ''; }
    return context;
  }
  async function collectTranscriptFromDom(doc, onProgress, options = {}) {
    const { signal, wait = sleep, now = Date.now, timeoutMs = 180000 } = options;
    const scroller = findScroller(doc); if (!scroller || !scroller.clientHeight) throw new Error(t('noTranscript'));
    assertUnfiltered(doc, scroller); assertPaused(doc);
    const originalTop = scroller.scrollTop; const originalBehavior = scroller.style.scrollBehavior;
    const context = pageContext(doc); const found = new Map(); const positions = new Map(); let expected = 0; let switched = false;
    const meetingChanged = () => { switched = true; throw new Error(t('switched')); };
    const check = () => {
      if (signal?.aborted) throw new Error(t('cancelled'));
      if (!scroller.isConnected || pageContext(doc) !== context || findScroller(doc) !== scroller) meetingChanged();
      assertUnfiltered(doc, scroller); assertPaused(doc);
    };
    const collect = () => {
      check();
      for (const entry of parseVisibleEntries(doc, scroller)) {
        if (!entry.id) throw new Error(t('unstable'));
        if (entry.total && expected && entry.total !== expected) meetingChanged();
        expected = Math.max(expected, entry.total);
        if (entry.position !== null) {
          if (positions.has(entry.position) && positions.get(entry.position) !== entry.id) meetingChanged();
          positions.set(entry.position, entry.id);
        }
        const previous = found.get(entry.id);
        if (previous && previous.position !== entry.position) meetingChanged();
        found.set(entry.id, entry);
      }
      onProgress?.(found.size, expected);
    };
    const finish = (complete) => {
      const entries = [...found.values()].sort((a, b) => (a.position ?? a.startMs ?? a.index) - (b.position ?? b.startMs ?? b.index));
      return { entries: entries.map(({ total, ...entry }, index) => ({ ...entry, index,
        endMs: entries[index + 1]?.startMs ?? (entry.startMs === null ? null : entry.startMs + 5000) })),
      expectedCount: expected || null, complete, source: 'dom' };
    };
    const start = now();
    const scrollTo = (top) => { scroller.scrollTop = top; scroller.dispatchEvent(new doc.defaultView.Event('scroll')); };
    try {
      scroller.style.scrollBehavior = 'auto';
      for (const delay of [180, 400]) {
        check(); scrollTo(0); await wait(delay * 2);
        let bottomRounds = 0; let stuckRounds = 0;
        while (now() - start < timeoutMs) {
          collect();
          if (checkCompleteness([...found.values()], expected)) return finish(true);
          const before = scroller.scrollTop; const bottom = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
          if (before >= bottom - 2) {
            if (++bottomRounds >= 5) {
              if (!expected && found.size) return finish(false);
              break;
            }
          } else bottomRounds = 0;
          scrollTo(Math.min(bottom, before + Math.max(40, scroller.clientHeight * 0.65)));
          await wait(delay);
          stuckRounds = Math.abs(scroller.scrollTop - before) < 1 && before < bottom - 2 ? stuckRounds + 1 : 0;
          if (stuckRounds >= 8) break;
        }
      }
      throw new Error(t('incomplete', { count: found.size, total: expected || '?' }));
    } finally {
      // A newly selected meeting must not inherit the old meeting's scroll position.
      if (!switched && scroller.isConnected && pageContext(doc) === context) scrollTo(originalTop);
      scroller.style.scrollBehavior = originalBehavior;
    }
  }

  function makeTxt(entries, unknownSpeaker = 'Unknown speaker') {
    return entries.map((entry) => {
      const time = entry.startMs == null ? entry.time : formatTimestamp(entry.startMs);
      const prefix = [time, entry.speaker || unknownSpeaker].filter(Boolean).join(' | ');
      return `${prefix ? `[${prefix}] ` : ''}${entry.text}`;
    }).join('\n');
  }
  function makeVtt(entries, unknownSpeaker = 'Unknown speaker') {
    entries = entries.filter((entry) => entry.kind !== 'event');
    if (entries.some((entry) => !Number.isFinite(entry.startMs))) throw new Error(t('noTiming'));
    const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const cues = entries.map((entry, index) => {
      const startMs = entry.startMs ?? 0;
      const endMs = Math.max(startMs + 1, entry.endMs ?? entries[index + 1]?.startMs ?? (startMs + 5000));
      return `${index + 1}\n${formatTimestamp(startMs, true)} --> ${formatTimestamp(endMs, true)}\n<v ${escape(entry.speaker || unknownSpeaker)}>${escape(entry.text)}`;
    });
    return `WEBVTT\n\n${cues.join('\n\n')}\n`;
  }
  function sanitizeFilename(value) {
    return cleanText(value).replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-').replace(/[. ]+$/g, '').slice(0, 100) || 'teams-transcript';
  }
  function downloadFile(filename, content, mimeType) {
    const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: `${mimeType};charset=utf-8` }));
    const link = document.createElement('a'); link.href = url; link.download = filename; link.style.display = 'none';
    document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function meetingTitle() {
    const title = cleanText(document.title).replace(/\s+[|–—-]\s+Microsoft Teams.*$/i, '');
    return sanitizeFilename(title && !/^microsoft teams$/i.test(title) ? title : 'teams-transcript');
  }
  function nativeMatchesDom(entries, visible) {
    if (!visible.length) return false;
    return visible.every((entry) => {
      const candidate = entry.position ? entries[entry.position - 1] : null;
      return candidate && candidate.text === entry.text && candidate.startMs === entry.startMs && candidate.speaker === entry.speaker;
    });
  }
  async function loadEntries(onProgress, signal) {
    const context = syncContext(); const scroller = findScroller(document);
    assertUnfiltered(document, scroller);
    let payload = state.nativePayload;
    if (!payload && state.transcriptUrl && state.pageFetch) {
      const requestController = new AbortController();
      const abort = () => requestController.abort();
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) abort();
      const timer = setTimeout(abort, 15000);
      try {
        const response = await state.pageFetch(state.transcriptUrl, { credentials: 'include', signal: requestController.signal });
        if (!response.ok) throw new Error(t('fetchFailed'));
        payload = await response.json();
      } catch (_) { /* Expired URLs and network failures fall back to the visible transcript. */ }
      finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
    }
    if (signal?.aborted) throw new Error(t('cancelled'));
    if (pageContext() !== context) throw new Error(t('switched'));
    assertUnfiltered(document, scroller);
    if (payload) {
      const entries = normalizeNativeTranscript(payload);
      const visible = scroller ? parseVisibleEntries(document, scroller) : [];
      const expectedCount = Math.max(0, ...visible.map((entry) => entry.total)) || null;
      // A response may be paginated or belong to another recap on the same SPA route.
      if (entries.length && (!scroller || (nativeMatchesDom(entries, visible) && (!expectedCount || entries.length === expectedCount)))) {
        onProgress?.(entries.length, expectedCount);
        return { entries, source: 'native', expectedCount, complete: expectedCount !== null && entries.length === expectedCount };
      }
    }
    return collectTranscriptFromDom(document, onProgress, { signal });
  }
  async function exportTranscript() {
    const ui = ensureUi(); if (!ui || ui.busy) return;
    const format = state.exportFormat; const context = syncContext();
    ui.busy = true; ui.exportButton.disabled = true; ui.formatSelect.disabled = true; ui.languageButton.disabled = true;
    ui.cancelButton.hidden = false; state.controller = new AbortController();
    try {
      ui.status.textContent = t('collecting', { count: 0 });
      const result = await loadEntries((count, total) => { ui.status.textContent = t('collecting', { count: `${count}${total ? ` / ${total}` : ''}` }); }, state.controller.signal);
      if (state.controller.signal.aborted) throw new Error(t('cancelled'));
      if (pageContext() !== context) throw new Error(t('switched'));
      if (!result.entries.length) throw new Error(t('noTranscript'));
      const basename = `${meetingTitle()}-${new Date().toISOString().replace(/[:.]/g, '-')}${result.complete ? '' : '-unverified'}`;
      const unknown = t('unknownSpeaker');
      if (format === 'vtt') downloadFile(`${basename}.vtt`, makeVtt(result.entries, unknown), 'text/vtt');
      else if (format === 'json') downloadFile(`${basename}.json`, JSON.stringify({ title: document.title, exportedAt: new Date().toISOString(),
        source: result.source, complete: result.complete, expectedCount: result.expectedCount, count: result.entries.length, entries: result.entries }, null, 2), 'application/json');
      else downloadFile(`${basename}.txt`, makeTxt(result.entries, unknown), 'text/plain');
      const count = format === 'vtt' ? result.entries.filter((entry) => entry.kind !== 'event').length : result.entries.length;
      ui.status.textContent = t(result.complete ? 'verified' : 'unverified', { count });
    } catch (error) {
      // Do not log native payloads or signed URLs to the console.
      ui.status.textContent = t('exportFailed', { message: error?.message || String(error) });
    } finally {
      ui.busy = false; ui.exportButton.disabled = false; ui.formatSelect.disabled = false; ui.languageButton.disabled = false;
      ui.cancelButton.hidden = true; state.controller = null;
    }
  }

  function modeLabel(mode, language) {
    return mode === 'en' ? messages[language].modeEnglish : mode === 'zh-CN' ? messages[language].modeChinese : messages[language].modeAuto;
  }
  function updateUiText() {
    const ui = state.ui; if (!ui) return;
    const label = modeLabel(state.languageMode, getLanguage());
    ui.exportButton.textContent = t('export'); ui.exportButton.title = t('exportTitle'); ui.exportButton.setAttribute('aria-label', ui.exportButton.title);
    ui.cancelButton.textContent = t('cancel');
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
          flex-wrap: wrap;
          max-width: min(420px, calc(100vw - 40px));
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
        .cancel { background: #3b3b3b; padding: 0 10px; }
        .status { flex-basis: 100%; font-weight: 400; line-height: 1.5; padding: 4px 8px; }
        .status:empty { display: none; }
        [hidden] { display: none !important; }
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
      <div class="panel" role="toolbar"><button class="export" type="button"></button><select class="format"><option value="txt">TXT</option><option value="vtt">VTT</option><option value="json">JSON</option></select><button class="language" type="button"></button><button class="cancel" type="button" hidden></button><div class="status" role="status" aria-live="polite"></div></div>`;
    const panel = shadow.querySelector('.panel'); const exportButton = shadow.querySelector('.export');
    const formatSelect = shadow.querySelector('.format'); const languageButton = shadow.querySelector('.language');
    const cancelButton = shadow.querySelector('.cancel'); const status = shadow.querySelector('.status');
    cancelButton.addEventListener('click', () => state.controller?.abort());
    formatSelect.value = state.exportFormat; exportButton.addEventListener('click', exportTranscript);
    formatSelect.addEventListener('change', () => { state.exportFormat = EXPORT_FORMATS.includes(formatSelect.value) ? formatSelect.value : 'txt'; writeSetting('exportFormat', state.exportFormat); });
    languageButton.addEventListener('click', cycleLanguage);
    state.ui = { host, shadow, panel, exportButton, formatSelect, languageButton, cancelButton, status, busy: false }; updateUiText(); return state.ui;
  }

  async function inspectTranscriptResponse(requestUrl, response, context) {
    if (!/transcript|caption|\/media\b/i.test(requestUrl || '')) return;
    const contentType = response.headers?.get('content-type') || ''; if (contentType && !/json/i.test(contentType)) return;
    try {
      inspectTranscriptPayload(await response.json(), context);
    } catch (_) { /* unrelated media response */ }
  }
  function inspectTranscriptPayload(payload, context) {
    if (syncContext() !== context) return false;
    const url = findTranscriptUrl(payload); const transcript = findNativeTranscript(payload);
    if (!url && !transcript) return false;
    if (url) { state.transcriptUrl = url; state.nativePayload = null; }
    if (transcript) { state.nativePayload = payload; if (!url) state.transcriptUrl = ''; }
    scheduleInstall(); return true;
  }
  function installNetworkCapture() {
    let pageWindow; try { pageWindow = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window; } catch (_) { pageWindow = window; }
    if (pageWindow?.fetch && !pageWindow.__teamsTranscriptExporterFetchPatched) {
      const originalFetch = pageWindow.fetch; state.pageFetch = originalFetch.bind(pageWindow);
      pageWindow.fetch = async function (...args) {
        const request = args[0]; const requestUrl = typeof request === 'string' ? request : request?.url || String(request || '');
        const context = syncContext();
        const response = await originalFetch.apply(this, args);
        if (/transcript|caption|\/media\b/i.test(requestUrl)) {
          try { inspectTranscriptResponse(requestUrl, response.clone(), context).catch(() => {}); } catch (_) { /* preserve the page response */ }
        }
        return response;
      };
      pageWindow.__teamsTranscriptExporterFetchPatched = true;
    }
    const xhrPrototype = pageWindow?.XMLHttpRequest?.prototype;
    if (xhrPrototype && !xhrPrototype.__teamsTranscriptExporterPatched) {
      const originalOpen = xhrPrototype.open; const originalSend = xhrPrototype.send;
      xhrPrototype.open = function (method, url, ...args) {
        this.__teamsTranscriptExporterUrl = String(url || '');
        this.__teamsTranscriptExporterContext = syncContext();
        return originalOpen.call(this, method, url, ...args);
      };
      xhrPrototype.send = function (...args) {
        this.addEventListener('load', () => {
          if (!/transcript|caption|\/media\b/i.test(this.__teamsTranscriptExporterUrl || '')) return;
          try {
            const payload = this.responseType === 'json' ? this.response : JSON.parse(this.responseText);
            inspectTranscriptPayload(payload, this.__teamsTranscriptExporterContext);
          } catch (_) { /* unrelated media response */ }
        }, { once: true });
        return originalSend.apply(this, args);
      };
      xhrPrototype.__teamsTranscriptExporterPatched = true;
    }
  }
  function install() { syncContext(); if (state.transcriptUrl || state.nativePayload || findScroller(document)) ensureUi(); }
  function scheduleInstall() {
    if (state.installTimer) return;
    state.installTimer = setTimeout(() => { state.installTimer = 0; install(); }, 250);
  }
  function bootstrap() {
    const language = readSetting('languageMode', 'auto'); const format = readSetting('exportFormat', 'txt');
    state.languageMode = LANGUAGE_MODES.includes(language) ? language : 'auto'; state.exportFormat = EXPORT_FORMATS.includes(format) ? format : 'txt';
    installNetworkCapture();
    const observe = () => { new MutationObserver(scheduleInstall).observe(document.documentElement, { childList: true, subtree: true }); install(); };
    if (document.documentElement) observe(); else document.addEventListener('DOMContentLoaded', observe, { once: true });
  }

  return { cleanText, detectLanguage, resolveLanguage, parseIsoDuration, parseClock, parseLocalizedDuration, parseTimeMs,
    extractTimeLabel, formatTimestamp, findTranscriptUrl, findNativeTranscript, normalizeNativeTranscript,
    parseVisibleEntries, checkCompleteness, collectTranscriptFromDom, nativeMatchesDom,
    makeTxt, makeVtt, sanitizeFilename, bootstrap };
});
