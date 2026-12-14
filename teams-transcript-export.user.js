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
  const SUPPORTED_LANGUAGES = ['en', 'zh-CN', 'fr', 'de', 'ko', 'ja'];
  const LANGUAGE_MODES = ['auto', ...SUPPORTED_LANGUAGES];
  const EXPORT_FORMATS = ['txt', 'vtt', 'json'];

  const messages = {
    en: {
      appName: 'Teams Transcript Exporter',
      export: 'Export',
      exporting: 'Exporting…',
      exportTitle: 'Export the complete meeting transcript',
      formatTitle: 'Export formats',
      dragTitle: 'Drag to move',
      collapseTitle: 'Minimize exporter toolbar',
      expandTitle: 'Open Teams Transcript Exporter',
      collecting: 'Collecting… {count}',
      ready: 'Ready · {count} entries verified',
      started: 'Transcription started',
      stopped: 'Transcription stopped',
      scrollAction: 'Collect by scrolling',
      scrollHint: 'No verified source. Pause playback to collect by scrolling.',
      exported: 'Exported {count} entries',
      unknownSpeaker: 'Unknown speaker',
      noTranscript: 'No transcript was found. Open the meeting recap and load the Transcript tab first.',
      fetchFailed: 'The original transcript data could not be loaded.',
      exportFailed: 'Export failed: {message}',
      cancel: 'Cancel',
      cancelled: 'Export cancelled.',
      clearSearch: 'Clear the transcript search before exporting.',
      pauseVideo: 'Pause the video before collecting the transcript.',
      switched: 'The meeting or transcript changed. Please export again.',
      incomplete: 'Collected {count} / {total} entries; completeness checks failed. Keep this tab in the foreground and retry.',
      unverified: 'Exported {count} entries; completeness could not be verified.',
      verified: 'Exported {count} entries; completeness verified.',
      unstable: 'The list does not expose stable entry IDs or positions. Export stopped to avoid losing repeated speech.',
      noTiming: 'Some entries have no timestamp. Choose TXT or JSON instead.',
      backgroundCollection: 'Return to this tab to keep transcript collection running.',
      exportPartial: 'Export collected (incomplete)',
      partialExported: 'Exported {count} / {total} entries; this transcript is incomplete.',
    },
    'zh-CN': {
      appName: 'Teams 会议文字记录导出器',
      export: '导出',
      exporting: '导出中…',
      exportTitle: '导出完整会议文字记录',
      formatTitle: '导出格式（可多选）',
      dragTitle: '拖动移动位置',
      collapseTitle: '最小化导出工具栏',
      expandTitle: '展开 Teams 会议文字记录导出器',
      collecting: '正在收集… {count}',
      ready: '已就绪 · 已核验 {count} 条',
      started: '转录已开始',
      stopped: '转录已停止',
      scrollAction: '滚动采集',
      scrollHint: '未找到可核验的完整数据。暂停播放后可选择滚动采集。',
      exported: '已导出 {count} 条',
      unknownSpeaker: '未知发言人',
      noTranscript: '未找到文字记录。请先打开会议回顾并加载“文字记录”选项卡。',
      fetchFailed: '无法读取原始文字记录数据。',
      exportFailed: '导出失败：{message}',
      cancel: '取消',
      cancelled: '已取消导出。',
      clearSearch: '请先清空文字记录搜索框，避免导出筛选后的内容。',
      pauseVideo: '请先暂停视频，避免自动滚动干扰收集。',
      switched: '会议或转录面板已切换，请重新导出。',
      incomplete: '仅收集到 {count} / {total} 条，未通过完整性检查。请保持标签页在前台并重试。',
      unverified: '已导出 {count} 条；完整性未经核验。',
      verified: '已导出 {count} 条，完整性核对通过。',
      unstable: '页面没有提供稳定条目 ID 或序号，已停止导出以免遗漏重复发言。',
      noTiming: '部分条目没有时间戳，请改用 TXT 或 JSON。',
      backgroundCollection: '请切回此标签页，以便继续收集文字记录。',
      exportPartial: '导出已收集（不完整）',
      partialExported: '已导出 {count} / {total} 条；此文字记录不完整。',
    },
    fr: {
      appName: 'Exportateur de transcription Teams',
      export: 'Exporter',
      exporting: 'Export…',
      exportTitle: 'Exporter la transcription complète de la réunion',
      formatTitle: 'Formats d’exportation',
      dragTitle: 'Glisser pour déplacer',
      collapseTitle: 'Réduire la barre d’exportation',
      expandTitle: 'Ouvrir l’exportateur de transcription Teams',
      collecting: 'Collecte… {count}',
      ready: 'Prêt · {count} entrées vérifiées',
      started: 'Transcription démarrée',
      stopped: 'Transcription arrêtée',
      scrollAction: 'Collecter par défilement',
      scrollHint: 'Source non vérifiée. Mettez en pause pour collecter par défilement.',
      exported: '{count} entrées exportées',
      unknownSpeaker: 'Intervenant inconnu',
      noTranscript: 'Aucune transcription trouvée. Ouvrez d’abord le récapitulatif et l’onglet Transcription.',
      fetchFailed: 'Impossible de charger les données de transcription d’origine.',
      exportFailed: 'Échec de l’exportation : {message}',
      cancel: 'Annuler',
      cancelled: 'Exportation annulée.',
      clearSearch: 'Effacez la recherche dans la transcription avant d’exporter.',
      pauseVideo: 'Mettez la vidéo en pause avant de collecter la transcription.',
      switched: 'La réunion ou la transcription a changé. Veuillez relancer l’exportation.',
      incomplete: '{count} / {total} entrées collectées ; la vérification d’intégralité a échoué. Gardez cet onglet au premier plan et réessayez.',
      unverified: '{count} entrées exportées ; intégralité non vérifiée.',
      verified: '{count} entrées exportées ; intégralité vérifiée.',
      unstable: 'La liste n’expose pas d’identifiants ni de positions stables. Exportation arrêtée pour éviter toute perte.',
      noTiming: 'Certaines entrées n’ont pas d’horodatage. Choisissez TXT ou JSON.',
      backgroundCollection: 'Revenez à cet onglet pour poursuivre la collecte.',
      exportPartial: 'Exporter la collecte (incomplète)',
      partialExported: '{count} / {total} entrées exportées ; cette transcription est incomplète.',
    },
    de: {
      appName: 'Teams-Transkript-Exporter',
      export: 'Exportieren',
      exporting: 'Exportiert…',
      exportTitle: 'Vollständiges Besprechungstranskript exportieren',
      formatTitle: 'Exportformate',
      dragTitle: 'Zum Verschieben ziehen',
      collapseTitle: 'Exportleiste minimieren',
      expandTitle: 'Teams-Transkript-Exporter öffnen',
      collecting: 'Sammle… {count}',
      ready: 'Bereit · {count} Einträge geprüft',
      started: 'Transkription gestartet',
      stopped: 'Transkription beendet',
      scrollAction: 'Durch Scrollen erfassen',
      scrollHint: 'Keine geprüfte Quelle. Wiedergabe zum Scrollen pausieren.',
      exported: '{count} Einträge exportiert',
      unknownSpeaker: 'Unbekannter Sprecher',
      noTranscript: 'Kein Transkript gefunden. Öffnen Sie zuerst die Besprechungszusammenfassung und den Tab „Transkript“.',
      fetchFailed: 'Die ursprünglichen Transkriptdaten konnten nicht geladen werden.',
      exportFailed: 'Export fehlgeschlagen: {message}',
      cancel: 'Abbrechen',
      cancelled: 'Export abgebrochen.',
      clearSearch: 'Leeren Sie vor dem Export das Transkript-Suchfeld.',
      pauseVideo: 'Pausieren Sie das Video vor dem Erfassen des Transkripts.',
      switched: 'Die Besprechung oder das Transkript wurde gewechselt. Bitte erneut exportieren.',
      incomplete: '{count} / {total} Einträge erfasst; Vollständigkeitsprüfung fehlgeschlagen. Lassen Sie diesen Tab im Vordergrund und versuchen Sie es erneut.',
      unverified: '{count} Einträge exportiert; Vollständigkeit nicht bestätigt.',
      verified: '{count} Einträge exportiert; Vollständigkeit bestätigt.',
      unstable: 'Die Liste liefert keine stabilen Eintrags-IDs oder Positionen. Export gestoppt, um Datenverlust zu vermeiden.',
      noTiming: 'Einige Einträge enthalten keinen Zeitstempel. Bitte wählen Sie TXT oder JSON.',
      backgroundCollection: 'Kehren Sie zu diesem Tab zurück, um die Erfassung fortzusetzen.',
      exportPartial: 'Erfasste Einträge exportieren (unvollständig)',
      partialExported: '{count} / {total} Einträge exportiert; dieses Transkript ist unvollständig.',
    },
    ko: {
      appName: 'Teams 회의 대본 내보내기',
      export: '내보내기',
      exporting: '내보내는 중…',
      exportTitle: '전체 회의 대본 내보내기',
      formatTitle: '내보내기 형식',
      dragTitle: '드래그하여 이동',
      collapseTitle: '도구 모음 최소화',
      expandTitle: 'Teams 회의 대본 내보내기 열기',
      collecting: '수집 중… {count}',
      ready: '준비 완료 · {count}개 확인됨',
      started: '대화 기록 시작',
      stopped: '대화 기록 중지',
      scrollAction: '스크롤로 수집',
      scrollHint: '확인된 데이터가 없습니다. 재생을 일시 중지한 후 스크롤로 수집하세요.',
      exported: '{count}개 항목 내보냄',
      unknownSpeaker: '알 수 없는 화자',
      noTranscript: '대본을 찾을 수 없습니다. 먼저 회의 요약에서 대본 탭을 열어 주세요.',
      fetchFailed: '원본 대본 데이터를 불러오지 못했습니다.',
      exportFailed: '내보내기 실패: {message}',
      cancel: '취소',
      cancelled: '내보내기가 취소되었습니다.',
      clearSearch: '내보내기 전에 대본 검색어를 지워 주세요.',
      pauseVideo: '대본을 수집하기 전에 동영상을 일시 중지해 주세요.',
      switched: '회의 또는 대본 패널이 변경되었습니다. 다시 내보내 주세요.',
      incomplete: '{count} / {total}개 항목만 수집되어 무결성 검사를 통과하지 못했습니다. 이 탭을 활성 상태로 두고 다시 시도해 주세요.',
      unverified: '{count}개 항목 내보냄; 무결성 미확인.',
      verified: '{count}개 항목 내보냄; 무결성 확인 완료.',
      unstable: '목록에서 안정적인 항목 ID나 순서를 제공하지 않아 중복 발화 누락을 막기 위해 중단했습니다.',
      noTiming: '일부 항목에 타임스탬프가 없습니다. TXT 또는 JSON을 선택해 주세요.',
      backgroundCollection: '대본 수집을 계속하려면 이 탭으로 돌아와 주세요.',
      exportPartial: '수집한 항목 내보내기 (불완전)',
      partialExported: '{count} / {total}개 항목 내보냄; 이 대본은 불완전합니다.',
    },
    ja: {
      appName: 'Teams 会議トランスクリプトエクスポーター',
      export: 'エクスポート',
      exporting: '出力中…',
      exportTitle: '会議トランスクリプト全体をエクスポート',
      formatTitle: 'エクスポート形式',
      dragTitle: 'ドラッグして移動',
      collapseTitle: 'ツールバーを最小化',
      expandTitle: 'Teams 会議トランスクリプトエクスポーターを開く',
      collecting: '収集中… {count}',
      ready: '準備完了 · {count} 件を確認済み',
      started: '文字起こしを開始しました',
      stopped: '文字起こしを停止しました',
      scrollAction: 'スクロールして収集',
      scrollHint: '確認済みのデータがありません。再生を一時停止してスクロールで収集できます。',
      exported: '{count} 件をエクスポートしました',
      unknownSpeaker: '不明な話者',
      noTranscript: 'トランスクリプトが見つかりません。先に会議の要約で「トランスクリプト」タブを開いてください。',
      fetchFailed: '元のトランスクリプトデータを読み込めませんでした。',
      exportFailed: 'エクスポート失敗: {message}',
      cancel: 'キャンセル',
      cancelled: 'エクスポートをキャンセルしました。',
      clearSearch: 'エクスポート前にトランスクリプトの検索ボックスをクリアしてください。',
      pauseVideo: 'トランスクリプトを収集する前に動画を一時停止してください。',
      switched: '会議またはトランスクリプトが切り替わりました。もう一度エクスポートしてください。',
      incomplete: '{count} / {total} 件のみ収集され、整合性チェックに失敗しました。このタブを前面に保って再試行してください。',
      unverified: '{count} 件をエクスポートしました（整合性未検証）。',
      verified: '{count} 件をエクスポートしました（整合性検証済み）。',
      unstable: '安定した項目 ID または順序が取得できないため、重複発言の欠落を防ぐため停止しました。',
      noTiming: 'タイムスタンプのない項目があります。TXT または JSON を選択してください。',
      backgroundCollection: '収集を続けるには、このタブに戻ってください。',
      exportPartial: '収集済みを出力（不完全）',
      partialExported: '{count} / {total} 件を出力しました。このトランスクリプトは不完全です。',
    },
  };

  const state = {
    transcriptUrl: '',
    prepared: null,
    streamSeen: false,
    streamDirty: true,
    modelContexts: new WeakMap(),
    nativePayload: null,
    nativePayloadUrl: '',
    partialExport: null,
    pageFetch: null,
    exportFormats: ['txt'],
    collapsed: false,
    position: null,
    ui: null,
    installTimer: 0,
    context: '',
    controller: null,
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function cleanText(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
  function interpolate(template, values = {}) {
    return Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);
  }
  function matchLanguageTag(raw) {
    const tag = String(raw || '').trim().toLowerCase();
    if (!tag) return '';
    if (tag === 'zh' || tag.startsWith('zh-')) return 'zh-CN';
    if (tag === 'fr' || tag.startsWith('fr-')) return 'fr';
    if (tag === 'de' || tag.startsWith('de-')) return 'de';
    if (tag === 'ko' || tag.startsWith('ko-')) return 'ko';
    if (tag === 'ja' || tag.startsWith('ja-')) return 'ja';
    if (tag === 'en' || tag.startsWith('en-')) return 'en';
    return '';
  }
  function detectLanguage(documentLanguage, navigatorLanguages = []) {
    const candidates = [documentLanguage, ...(Array.isArray(navigatorLanguages) ? navigatorLanguages : [])];
    for (const candidate of candidates) {
      const matched = matchLanguageTag(candidate);
      if (matched) return matched;
    }
    return 'en';
  }
  function resolveLanguage(mode, documentLanguage, navigatorLanguages) {
    return SUPPORTED_LANGUAGES.includes(mode) ? mode : detectLanguage(documentLanguage, navigatorLanguages);
  }
  function readSetting(key, fallback) {
    try { return typeof GM_getValue === 'function' ? GM_getValue(key, fallback) : fallback; }
    catch (error) { console.warn(`${PREFIX} Could not read ${key}`, error); return fallback; }
  }
  function writeSetting(key, value) {
    try { if (typeof GM_setValue === 'function') GM_setValue(key, value); }
    catch (error) { console.warn(`${PREFIX} Could not save ${key}`, error); }
  }
  function normalizeExportFormats(value) {
    const list = Array.isArray(value) ? value : (typeof value === 'string' ? [value] : []);
    const normalized = EXPORT_FORMATS.filter((format) => list.includes(format));
    return normalized.length ? normalized : ['txt'];
  }
  function getLanguage() {
    const nav = globalThis.navigator;
    const navLanguages = Array.isArray(nav?.languages) && nav.languages.length
      ? nav.languages
      : (nav?.language ? [nav.language] : []);
    return resolveLanguage('auto', globalThis.document?.documentElement?.lang, navLanguages);
  }
  function t(key, values) {
    const language = getLanguage();
    return interpolate(messages[language]?.[key] || messages.en[key] || key, values);
  }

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
      { names: 'stunden?|heures?|hours?|hrs?|std\\.?|小时|小時|时|時|시간|時間', multiplier: 3600000 },
      { names: 'minuten?|minutes?|mins?|min\\.?|分钟|分鐘|分|분', multiplier: 60000 },
      { names: 'sekunden?|secondes?|seconds?|secs?|sek\\.?|秒钟|秒鐘|秒|초', multiplier: 1000 },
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
    const localized = text.match(/(?:\d+(?:\.\d+)?\s*(?:stunden?|heures?|hours?|hrs?|std\.?|minuten?|minutes?|mins?|min\.?|sekunden?|secondes?|seconds?|secs?|sek\.?|小时|小時|时|時|分钟|分鐘|分|秒钟|秒鐘|秒|시간|분|초|時間)\s*)+/iu);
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
      try {
        const url = new URL(raw); if (url.protocol !== 'https:') continue;
        // Even reserializing a signed query can change its escaping or parameter order.
        if ([...url.searchParams.keys()].some((key) => /^(?:sig|signature|x-amz-.+|x-goog-.+|tempauth|sv|se|sp|token|access_token)$/i.test(key))) return raw;
        url.searchParams.set('format', 'json'); return url.toString();
      } catch (_) { /* continue */ }
    }
    return '';
  }
  function findNativeTranscript(payload) {
    return findObjects(payload, (value) => Array.isArray(value.entries) && value.entries.some((entry) =>
      entry && typeof entry === 'object' && typeof (entry.text || entry.content || entry.displayText) === 'string'))[0] || null;
  }
  function isVtt(text) { return /^\s*WEBVTT(?:[ \t\r\n]|$)/.test(String(text).replace(/^\uFEFF/, '')); }
  function parseVttTranscript(text) {
    const entries = [];
    const input = String(text || '').replace(/^\uFEFF/, '').trimStart().replace(/\r\n?/g, '\n');
    if (!isVtt(input)) return { entries };
    const decode = (value) => value.replace(/&(amp|lt|gt|quot|#39|nbsp);/g,
      (_, entity) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' })[entity]);
    const timestamp = '(?:\\d{2,}:)?[0-5]\\d:[0-5]\\d\\.\\d{3}';
    const timing = new RegExp(`^(${timestamp})[ \t]+-->[ \t]+(${timestamp})(?:[ \t]+.*)?$`);
    for (const block of input.split(/\n[ \t]*\n/).slice(1)) {
      const lines = block.trim().split('\n');
      if (/^(?:NOTE(?:[ \t]|$)|STYLE$|REGION$)/.test(lines[0])) continue;
      const timeIndex = lines[0]?.includes('-->') ? 0 : 1;
      const match = lines[timeIndex]?.match(timing); if (!match) continue;
      const startOffset = parseTimeMs(match[1]); const endOffset = parseTimeMs(match[2]);
      if (startOffset === null || endOffset === null || endOffset <= startOffset) continue;
      const cue = lines.slice(timeIndex + 1).join(' ');
      const voice = cue.match(/<v(?:\.[^\s>]+)*[ \t]+([^>]+)>/i);
      const speakerDisplayName = cleanText(decode(voice?.[1] || ''));
      // Strip cue markup before decoding so escaped literal angle brackets survive.
      const content = cleanText(decode(cue.replace(/<[^>]*>/g, '')));
      if (content) entries.push({ speakerDisplayName, text: content, startOffset, endOffset });
    }
    return { entries };
  }
  function parseTranscriptText(text, contentType = '') {
    return /vtt/i.test(contentType) || isVtt(text) ? parseVttTranscript(text) : JSON.parse(text);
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
      ...entry, index, endMs: entry.endMs ?? entries[index + 1]?.startMs ?? ((entry.startMs ?? 0) + 5000),
    }));
  }

  function isScrollable(element) { return Boolean(element && element.scrollHeight > element.clientHeight + 20); }
  function findScroller(doc) {
    const primary = doc.querySelector(SCROLLER_SELECTOR); if (primary) return primary;
    let current = doc.querySelector('[data-tid*="transcript" i], [aria-label*="transcript" i], [aria-label*="transcription" i], [aria-label*="transkript" i], [aria-label*="文字记录"], [aria-label*="文字記錄"], [aria-label*="대화 내용"], [aria-label*="대본"], [aria-label*="トランスクリプト"]');
    while (current && current !== doc.body) { if (isScrollable(current)) return current; current = current.parentElement; }
    current = doc.querySelector('[data-transcript-entry-id], [data-transcript-copy-field="text"]')?.parentElement;
    while (current && current !== doc.body) { if (isScrollable(current)) return current; current = current.parentElement; }
    // Older panels expose only ARIA positions and a timestamp on the group.
    // A generic group/listitem pair also occurs in unrelated chat and people lists.
    for (const row of doc.querySelectorAll('[role="group"] [role="listitem"][aria-posinset]')) {
      if (!positiveInteger(row.getAttribute('aria-posinset'))) continue;
      const group = row.closest('[role="group"]');
      const time = group.querySelector('time');
      const label = extractTimeLabel(group.getAttribute('aria-label')) ||
        extractTimeLabel(time?.getAttribute('datetime') || time?.textContent);
      if (parseTimeMs(label) === null) continue;
      current = group.parentElement;
      while (current && current !== doc.body) { if (isScrollable(current)) return current; current = current.parentElement; }
    }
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
      .find((input) => /搜索|搜尋|search|rechercher|suchen|검색|検索/i.test(`${input.placeholder} ${input.getAttribute('aria-label')}`));
    if (search?.value.trim()) throw new Error(t('clearSearch'));
  }
  function assertPaused(doc) {
    if ([...doc.querySelectorAll('video')].some((video) => !video.paused && !video.ended)) throw new Error(t('pauseVideo'));
  }
  function pageContext(doc = document) { return `${doc.location.href}\n${doc.title}`; }
  function syncContext() {
    const context = pageContext();
    if (state.context !== context) {
      state.prepared = null;
      if (state.context.split('\n')[0] !== document.location.href) state.streamSeen = false;
      if (state.ui) {
        state.ui.scrollButton.hidden = true;
        if (state.ui.status.dataset.state !== 'error') setStatus(state.ui, '');
      }
      state.context = context; state.nativePayload = null; state.nativePayloadUrl = ''; state.transcriptUrl = ''; clearPartialExport();
    }
    return context;
  }
  async function collectTranscriptFromDom(doc, onProgress, options = {}) {
    const { signal, wait = sleep, now = Date.now, stallTimeoutMs = 30000 } = options;
    const scroller = findScroller(doc); if (!scroller || !scroller.clientHeight) throw new Error(t('noTranscript'));
    assertUnfiltered(doc, scroller); assertPaused(doc);
    const originalTop = scroller.scrollTop; const originalBehavior = scroller.style.scrollBehavior;
    const context = pageContext(doc); const found = new Map(); const positions = new Map(); let expected = 0; let switched = false;
    const start = now(); let lastProgress = start;
    let hiddenSince = doc.hidden ? start : null; let hiddenMs = 0;
    const visibilityChanged = () => {
      if (doc.hidden) hiddenSince ??= now();
      else {
        if (hiddenSince !== null) hiddenMs += now() - hiddenSince;
        hiddenSince = null; lastProgress = now();
      }
      options.onVisibilityChange?.(Boolean(doc.hidden));
    };
    const elapsed = () => now() - start - (options.timeoutMs !== undefined ? 0
      : hiddenMs + (hiddenSince === null ? 0 : now() - hiddenSince));
    const safetyLimit = () => options.timeoutMs ?? Math.min(1800000, Math.max(180000, expected ? expected * 350 : 600000));
    const incomplete = () => {
      const error = new Error(t('incomplete', { count: found.size, total: expected || '?' }));
      if (found.size) error.partialResult = { ...finish(false), partial: true };
      return error;
    };
    const meetingChanged = () => { switched = true; throw new Error(t('switched')); };
    const check = () => {
      if (signal?.aborted) throw new Error(t('cancelled'));
      if (!scroller.isConnected || pageContext(doc) !== context || findScroller(doc) !== scroller) meetingChanged();
      assertUnfiltered(doc, scroller); assertPaused(doc);
    };
    const checkBudget = () => {
      check();
      if (elapsed() >= safetyLimit() || (!doc.hidden && now() - lastProgress >= stallTimeoutMs)) throw incomplete();
    };
    const collect = () => {
      checkBudget(); const previousSize = found.size;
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
      if (found.size > previousSize) lastProgress = now();
      onProgress?.(found.size, expected);
    };
    const finish = (complete) => {
      const entries = [...found.values()].sort((a, b) => (a.position ?? a.startMs ?? a.index) - (b.position ?? b.startMs ?? b.index));
      return { entries: entries.map(({ total, ...entry }, index) => ({ ...entry, index,
        endMs: entries[index + 1]?.startMs ?? (entry.startMs === null ? null : entry.startMs + 5000) })),
      expectedCount: expected || null, complete, source: 'dom' };
    };
    const scrollTo = (top) => { scroller.scrollTop = top; scroller.dispatchEvent(new doc.defaultView.Event('scroll')); };
    const complete = () => expected > 0 && found.size === expected && positions.size === expected && checkCompleteness([...found.values()], expected);
    const pause = async (ms) => {
      do {
        checkBudget();
        let abort;
        try {
          await Promise.race([
            wait(Math.max(0, Math.min(ms, safetyLimit() - elapsed(), doc.hidden ? Infinity : stallTimeoutMs - (now() - lastProgress)))),
            new Promise((_, reject) => {
              abort = () => reject(cancelledError());
              signal?.addEventListener('abort', abort, { once: true });
              if (signal?.aborted) abort();
            }),
          ]);
        } finally { signal?.removeEventListener('abort', abort); }
        checkBudget();
        // Hidden tabs must not exhaust the finite gap-repair passes while rendering is throttled.
      } while (doc.hidden);
    };

    const scan = async (delay, from = 0, to = null) => {
      checkBudget(); scrollTo(from); await pause(delay * 2);
      let bottomRounds = 0;
      while (true) {
        collect();
        if (complete()) return true;
        const before = scroller.scrollTop;
        const bottom = Math.min(to ?? Infinity, Math.max(0, scroller.scrollHeight - scroller.clientHeight));
        const waitingForMore = expected > 0 && found.size < expected;
        const rounds = to !== null ? 2 : waitingForMore ? 8 : 5;
        if (before >= bottom - 2) {
          if (++bottomRounds >= rounds) return false;
        } else bottomRounds = 0;
        scrollTo(Math.min(bottom, before + Math.max(40, scroller.clientHeight * (to === null ? 0.65 : 0.35))));
        if (scroller.scrollTop > before + 1) lastProgress = now();
        await pause(delay * (waitingForMore && bottomRounds >= 5 ? 3 : 1));
        // Some virtualizers apply the scroll asynchronously.
        if (scroller.scrollTop > before + 1) lastProgress = now();
      }
    };
    try {
      doc.addEventListener('visibilitychange', visibilityChanged);
      options.onVisibilityChange?.(Boolean(doc.hidden));
      scroller.style.scrollBehavior = 'auto';
      if (await scan(180)) return finish(true);
      if (expected > 0 && found.size < expected) {
        const gaps = []; let missing = 0;
        for (let position = 1; position <= expected; position++) {
          if (positions.has(position)) continue;
          missing++;
          const last = gaps[gaps.length - 1];
          if (last && last.end === position - 1) last.end = position;
          else gaps.push({ start: position, end: position });
        }
        if (missing <= Math.max(50, Math.ceil(expected * 0.2))) {
          for (const gap of gaps) {
            const margin = scroller.clientHeight * 1.5;
            const from = Math.max(0, ((gap.start - 1) / expected) * scroller.scrollHeight - margin);
            const to = (gap.end / expected) * scroller.scrollHeight + margin;
            if (await scan(350, from, to)) return finish(true);
          }
        }
      }
      if (await scan(400)) return finish(true);
      if (!expected && found.size) return finish(false);
      throw incomplete();
    } finally {
      doc.removeEventListener('visibilitychange', visibilityChanged);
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
    const url = URL.createObjectURL(new Blob(mimeType === 'application/json' ? [content] : ['\uFEFF', content], { type: `${mimeType};charset=utf-8` }));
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
      const timingMatches = candidate && (Number.isFinite(candidate.startMs) && Number.isFinite(entry.startMs)
        ? Math.abs(candidate.startMs - entry.startMs) <= 1000 : candidate.startMs === entry.startMs);
      return candidate && candidate.text === entry.text && timingMatches && candidate.speaker === entry.speaker;
    });
  }
  function cancelledError() { const error = new Error(t('cancelled')); error.name = 'AbortError'; return error; }
  async function requestStage(operation, timeoutMs, controller) {
    let timer; let abort;
    try {
      return await Promise.race([
        new Promise((resolve, reject) => {
          abort = () => reject(controller.signal.reason || cancelledError());
          controller.signal.addEventListener('abort', abort, { once: true });
          if (controller.signal.aborted) { abort(); return; }
          timer = setTimeout(() => {
            const error = new Error(t('fetchFailed')); error.name = 'TimeoutError'; controller.abort(error);
          }, timeoutMs);
        }),
        Promise.resolve().then(() => {
          if (controller.signal.aborted) throw controller.signal.reason || cancelledError();
          return operation();
        }),
      ]);
    } finally { clearTimeout(timer); controller.signal.removeEventListener('abort', abort); }
  }
  async function abortableDelay(ms, signal) {
    let timer; let abort;
    try {
      await new Promise((resolve, reject) => {
        abort = () => reject(cancelledError());
        signal?.addEventListener('abort', abort, { once: true });
        if (signal?.aborted) { abort(); return; }
        timer = setTimeout(resolve, ms);
      });
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
  }
  async function fetchTranscriptPayload(url, signal) {
    for (let attempt = 0; ; attempt++) {
      if (localPanelOnly()) throw new Error(t('fetchFailed'));
      const controller = new AbortController(); const abort = () => controller.abort(cancelledError());
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) abort();
      let reader; let retryDelay = 1000 * (2 ** attempt); let failure;
      try {
        const response = await requestStage(() => state.pageFetch(url, { credentials: 'include', signal: controller.signal }), 45000, controller);
        if (!response.ok) {
          const retryAfter = response.headers?.get('Retry-After');
          const seconds = retryAfter == null ? NaN : Number(retryAfter);
          const delay = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(retryAfter) - Date.now();
          if (Number.isFinite(delay)) retryDelay = Math.max(retryDelay, delay);
          const error = new Error(t('fetchFailed'));
          error.retryable = [408, 429, 500, 502, 503, 504].includes(response.status);
          if (response.body?.cancel) Promise.resolve(response.body.cancel()).catch(() => {});
          throw error;
        }
        const contentType = response.headers?.get('content-type') || '';
        if (!response.body?.getReader) {
          if (response.text) return parseTranscriptText(await requestStage(() => response.text(), 60000, controller), contentType);
          return await requestStage(() => response.json(), 60000, controller);
        }
        reader = response.body.getReader();
        const decoder = new TextDecoder(); const chunks = [];
        while (true) {
          const { done, value } = await requestStage(() => reader.read(), 20000, controller);
          if (done) break;
          chunks.push(decoder.decode(value, { stream: true }));
        }
        chunks.push(decoder.decode());
        return parseTranscriptText(chunks.join(''), contentType);
      } catch (error) { failure = error; }
      finally {
        if (reader) {
          if (failure && reader.cancel) { try { Promise.resolve(reader.cancel()).catch(() => {}); } catch (_) { /* already closed */ } }
          try { reader.releaseLock?.(); } catch (_) { /* pending read aborted */ }
        }
        signal?.removeEventListener('abort', abort);
      }
      if (signal?.aborted) throw cancelledError();
      const retryable = failure.retryable ?? ['TimeoutError', 'AbortError', 'TypeError', 'NetworkError'].includes(failure.name);
      if (!retryable || attempt >= 3) throw failure;
      await abortableDelay(retryDelay, signal);
    }
  }
  function findNextLink(payload) {
    const keys = ['@odata.nextLink', 'nextLink', 'nextPageUrl', 'nextPage', 'next'];
    for (const object of findObjects(payload, (value) => !Array.isArray(value))) {
      for (const key of keys) {
        if (typeof object[key] === 'string' && /^[a-z][a-z\d+.-]*:/i.test(object[key].trim())) return object[key].trim();
      }
    }
    return '';
  }
  function paginationUrl(raw, currentUrl) {
    const url = new URL(raw);
    const current = new URL(currentUrl || document.location.href, document.location.href);
    const trusted = /(?:^|\.)(?:sharepoint\.(?:com|us|de|cn)|microsoft\.(?:com|us)|cloud\.microsoft|microsoftonline\.com|office\.com|office365\.com)$/i;
    if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443') ||
      (url.hostname !== current.hostname && !trusted.test(url.hostname))) throw new Error(t('fetchFailed'));
    url.hash = ''; return url.href;
  }
  // The native command governs file requests only. An open transcript can be
  // formatted locally without asking the server for a file or another page.
  function streamCommand() { return document.getElementById('downloadTranscript'); }
  function localPanelOnly() {
    const command = streamCommand();
    if (command || (/\/stream\.aspx$/i.test(document.location.pathname) &&
        document.querySelector('[role="complementary"] ' + SCROLLER_SELECTOR))) state.streamSeen = true;
    return state.streamSeen && (!command || command.matches(':disabled, [aria-disabled="true"], [disabled]'));
  }
  function readablePanel(scroller) {
    return scroller?.isConnected && scroller.clientHeight > 0 &&
      !scroller.closest('[hidden], [aria-hidden="true"]') &&
      !!scroller.querySelector('[data-transcript-copy-field="text"][data-transcript-entry-id]');
  }

  // Inspect only the mounted transcript row's ancestors. React's internal layout
  // is optional, and a sandboxed userscript can see a different DOM wrapper.
  function streamModel(scroller, expected) {
    const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const root = page.document.querySelector(SCROLLER_SELECTOR);
    if (!root || root.id !== scroller.id) return null;
    const row = root.querySelector('[data-transcript-copy-field="text"][data-transcript-entry-id]');
    if (!row) return null;
    const key = Object.keys(row).find((name) => name.startsWith('__reactFiber$') || name.startsWith('__reactInternalInstance$'));
    if (!key) return null;
    const path = [];
    let fiber = row[key];
    while (fiber && path.length < 100) { path.push(fiber); fiber = fiber.return; }
    if (fiber) return null;
    const top = path[path.length - 1];
    const current = top?.stateNode?.current;
    const alternate = current && current !== top;
    if (alternate && top.alternate !== current) return null;
    const candidates = new Set();
    for (const node of path) {
      const props = (alternate ? node.alternate : node)?.memoizedProps;
      for (const items of [props?.items, props?.entries]) {
        if (Array.isArray(items) && items.length === expected && items[0]?.entryId) candidates.add(items);
      }
    }
    return candidates.size === 1 ? candidates.values().next().value : null;
  }

  function normalizeStreamModel(model) {
    const entries = []; const ids = new Set(); const snapshot = [];
    for (let index = 0; index < model.length; index++) {
      const item = model[index];
      const id = item?.entryId;
      if (typeof id !== 'string' || !id.trim() || ids.has(id)) return null;
      ids.add(id);
      snapshot.push({ id, type: item.type, timestamp: item.timestamp, endTime: item.endTime,
        speaker: item.speakerDisplayName, text: item.text });
      const event = item.type === 'StartEvent' || item.type === 'StopEvent';
      if (!event && item.type !== 'Text') return null;
      const startMs = parseIsoDuration(item.timestamp);
      const endMs = parseIsoDuration(item.endTime);
      if (startMs === null || (index && startMs < entries[index - 1].startMs) ||
          (!event && (endMs === null || endMs < startMs))) return null;
      const text = cleanText(item.text);
      if (!event && !text) return null;
      entries.push({ index, position: index + 1, id, kind: event ? 'event' : 'speech',
        speaker: cleanText(item.speakerDisplayName), text: text || t(item.type === 'StartEvent' ? 'started' : 'stopped'),
        startMs, endMs, time: formatTimestamp(startMs) });
    }
    return { entries, snapshot };
  }

  function unchangedModel(snapshot, model) {
    return snapshot.length === model.length && snapshot.every((saved, i) => {
      const item = model[i];
      return item && saved.id === item.entryId && saved.type === item.type && saved.timestamp === item.timestamp &&
        saved.endTime === item.endTime && saved.speaker === item.speakerDisplayName && saved.text === item.text;
    });
  }

  function matchesStreamRows(entries, visible) {
    let speech = false;
    for (const row of visible) {
      const entry = entries[row.position - 1];
      if (row.total !== entries.length || !entry || entry.id !== row.id || entry.kind !== row.kind) return false;
      if (entry.kind === 'event') continue;
      speech = true;
      if (entry.text !== row.text || entry.speaker !== row.speaker || row.startMs === null ||
          Math.abs(entry.startMs - row.startMs) > 1000) return false;
    }
    return speech;
  }

  function prepareStream(scroller, recheck = false) {
    const previous = state.prepared;
    state.prepared = null;
    if (!scroller?.matches(SCROLLER_SELECTOR) || !readablePanel(scroller)) return null;
    try {
      assertUnfiltered(document, scroller);
      const first = scroller.querySelector('[data-transcript-copy-field="text"][data-transcript-entry-id]');
      const expected = positiveInteger(first?.getAttribute('aria-setsize'));
      if (!expected) return null;
      const model = streamModel(scroller, expected);
      if (!model) return null;
      // A route change can arrive before React swaps the old panel.
      const owner = state.modelContexts.get(model);
      if (owner && owner !== document.location.href) return null;
      state.modelContexts.set(model, document.location.href);
      const visible = parseVisibleEntries(document, scroller);
      if (previous?.scroller === scroller && previous.models.has(model) &&
          (!recheck || unchangedModel(previous.snapshot, model)) && matchesStreamRows(previous.result.entries, visible)) {
        state.prepared = previous;
        return previous.result;
      }
      const normalized = normalizeStreamModel(model);
      if (!normalized || !matchesStreamRows(normalized.entries, visible)) return null;
      const result = { entries: normalized.entries, source: 'memory', complete: true, expectedCount: expected };
      state.prepared = { scroller, models: new WeakSet([model]), snapshot: normalized.snapshot, result };
      return result;
    } catch (_) { return null; } // Unsupported page wrapper or a changing component tree.
  }

  async function loadEntries(onProgress, signal, onVisibilityChange, allowScroll) {
    const context = syncContext(); const scroller = findScroller(document);
    assertUnfiltered(document, scroller);
    const localOnly = localPanelOnly();
    if (localOnly && !readablePanel(scroller)) throw new Error(t('noTranscript'));
    const prepared = prepareStream(scroller, true);
    if (prepared) return prepared;
    if (allowScroll) return collectTranscriptFromDom(document, onProgress, { signal, onVisibilityChange });
    if (localOnly) return null;
    let payload = state.nativePayload; let payloadUrl = state.nativePayloadUrl || state.transcriptUrl;
    if (!payload && state.transcriptUrl && state.pageFetch) {
      try { payload = await fetchTranscriptPayload(state.transcriptUrl, signal); payloadUrl = state.transcriptUrl; }
      catch (_) { /* Expired URLs and network failures fall back to the visible transcript. */ }
    }
    const check = () => {
      if (signal?.aborted) throw cancelledError();
      if (pageContext() !== context || findScroller(document) !== scroller) throw new Error(t('switched'));
      assertUnfiltered(document, scroller);
    };
    check();
    if (payload) {
      try {
        const visible = scroller ? parseVisibleEntries(document, scroller) : [];
        const expectedCount = Math.max(0, ...visible.map((entry) => entry.total)) || null;
        const rawEntries = [...(findNativeTranscript(payload)?.entries || [])];
        const visitedUrls = new Set();
        if (payloadUrl) { const initial = new URL(payloadUrl, document.location.href); initial.hash = ''; visitedUrls.add(initial.href); }
        let next = findNextLink(payload); let pages = 1;
        onProgress?.(normalizeNativeTranscript({ entries: rawEntries }).length, expectedCount);
        while (next) {
          check();
          const url = paginationUrl(next, payloadUrl);
          if (visitedUrls.has(url) || pages >= 50 || !state.pageFetch) throw new Error(t('fetchFailed'));
          visitedUrls.add(url); pages++;
          const page = await fetchTranscriptPayload(next, signal);
          check();
          const transcript = findNativeTranscript(page) || findObjects(page, (value) => Array.isArray(value.entries) && !value.entries.length)[0];
          if (!transcript) throw new Error(t('fetchFailed'));
          rawEntries.push(...transcript.entries);
          onProgress?.(normalizeNativeTranscript({ entries: rawEntries }).length, expectedCount);
          next = findNextLink(page); payloadUrl = url;
        }
        const merged = { entries: rawEntries }; const entries = normalizeNativeTranscript(merged);
        check();
        // Verify all pages together against the current recap before caching or exporting.
        if (!localPanelOnly() && entries.length && (!scroller || (nativeMatchesDom(entries, parseVisibleEntries(document, scroller)) && (!expectedCount || entries.length === expectedCount)))) {
          if (!state.nativePayload || entries.length >= normalizeNativeTranscript(state.nativePayload).length) {
            state.nativePayload = merged; state.nativePayloadUrl = payloadUrl;
          }
          return { entries, source: 'native', expectedCount, complete: expectedCount !== null && entries.length === expectedCount };
        }
      } catch (_) { check(); /* An incomplete page chain must pass the independent DOM checks. */ }
    }
    if (localPanelOnly() || streamCommand()) return prepareStream(scroller, true);
    return collectTranscriptFromDom(document, onProgress, { signal, onVisibilityChange });
  }

  function setStatus(ui, text, variant = 'idle') {
    if (!ui) return;
    ui.status.textContent = text;
    ui.status.dataset.state = text ? variant : 'idle';
  }
  function setProgress(ui, count, total) {
    if (!ui) return;
    if (!ui.busy) {
      ui.progress.hidden = true;
      ui.progressFill.style.width = '0%';
      ui.progress.dataset.mode = 'determinate';
      return;
    }
    ui.progress.hidden = false;
    if (total && total > 0) {
      const percent = Math.min(100, Math.max(4, Math.round((count / total) * 100)));
      ui.progress.dataset.mode = 'determinate';
      ui.progressFill.style.width = `${percent}%`;
    } else {
      ui.progress.dataset.mode = 'indeterminate';
      ui.progressFill.style.width = '40%';
    }
  }

  function buildExportFiles(result, formats, basename, unknownSpeaker) {
    const exportedAt = new Date().toISOString();
    return formats.map((format) => {
      if (format === 'vtt') return { format, filename: `${basename}.vtt`, content: makeVtt(result.entries, unknownSpeaker), mimeType: 'text/vtt' };
      if (format === 'json') {
        return {
          format,
          filename: `${basename}.json`,
          content: JSON.stringify({
            title: document.title, exportedAt, source: result.source,
            ...(result.partial ? { partial: true } : {}),
            complete: result.complete, expectedCount: result.expectedCount,
            count: result.entries.length, entries: result.entries,
          }, null, 2),
          mimeType: 'application/json',
        };
      }
      return { format, filename: `${basename}.txt`, content: makeTxt(result.entries, unknownSpeaker), mimeType: 'text/plain' };
    });
  }

  function clearPartialExport() {
    state.partialExport = null;
    if (state.ui) state.ui.partialButton.hidden = true;
  }
  function exportPartialTranscript() {
    const ui = state.ui; const pending = state.partialExport;
    if (!ui || ui.busy || !pending) return;
    if (localPanelOnly() && !readablePanel(findScroller(document))) { clearPartialExport(); setStatus(ui, t('noTranscript'), 'warn'); return; }
    if (pageContext() !== pending.context) {
      clearPartialExport(); setStatus(ui, t('switched'), 'error'); return;
    }
    ui.partialButton.disabled = true;
    try {
      const basename = `${meetingTitle()}-${new Date().toISOString().replace(/[:.]/g, '-')}-partial`;
      const files = buildExportFiles(pending.result, normalizeExportFormats(state.exportFormats), basename, t('unknownSpeaker'));
      for (const file of files) {
        if (pageContext() !== pending.context) throw new Error(t('switched'));
        downloadFile(file.filename, file.content, file.mimeType);
      }
      setStatus(ui, t('partialExported', { count: pending.result.entries.length, total: pending.result.expectedCount || '?' }), 'warn');
      clearPartialExport();
    } catch (error) { setStatus(ui, t('exportFailed', { message: error.message }), 'error'); }
    finally { ui.partialButton.disabled = false; }
  }
  async function exportTranscript(allowScroll = false) {
    const ui = ensureUi(); if (!ui || ui.busy) return;
    const formats = normalizeExportFormats(state.exportFormats); const context = syncContext();
    clearPartialExport();
    ui.scrollButton.hidden = true;
    ui.busy = true;
    ui.panel.dataset.busy = 'true';
    ui.exportButton.disabled = true;
    ui.formatButtons.forEach((button) => { button.disabled = true; });
    ui.cancelButton.hidden = false;
    ui.exportLabel.textContent = t('exporting');
    state.controller = new AbortController();
    setProgress(ui, 0, 0);
    let wakeLock; let wakeLockFinished = false;
    // A delayed or rejected Wake Lock request must never block export or cancellation.
    Promise.resolve().then(() => globalThis.navigator?.wakeLock?.request?.('screen')).then(async (lock) => {
      if (wakeLockFinished) { try { await lock?.release(); } catch (_) { /* optional browser feature */ } }
      else wakeLock = lock;
    }).catch(() => {});
    try {
      setStatus(ui, t('collecting', { count: 0 }), 'busy');
      const result = await loadEntries((count, total) => {
        setStatus(ui, document.hidden ? t('backgroundCollection') : t('collecting', { count: `${count}${total ? ` / ${total}` : ''}` }), document.hidden ? 'warn' : 'busy');
        setProgress(ui, count, total);
      }, state.controller.signal, (hidden) => {
        if (hidden) setStatus(ui, t('backgroundCollection'), 'warn');
        else setStatus(ui, t('collecting', { count: '…' }), 'busy');
      }, allowScroll);
      if (state.controller.signal.aborted) throw new Error(t('cancelled'));
      if (pageContext() !== context) throw new Error(t('switched'));
      if (!result) {
        ui.scrollButton.hidden = false; setStatus(ui, t('scrollHint'), 'warn'); return;
      }
      if (!result.entries.length) throw new Error(t('noTranscript'));
      const basename = `${meetingTitle()}-${new Date().toISOString().replace(/[:.]/g, '-')}${result.complete ? '' : '-unverified'}`;
      const unknown = t('unknownSpeaker');
      const files = buildExportFiles(result, formats, basename, unknown);
      for (let i = 0; i < files.length; i++) {
        if (i > 0) await abortableDelay(120, state.controller.signal);
        if (state.controller.signal.aborted) throw cancelledError();
        if (pageContext() !== context) throw new Error(t('switched'));
        if (localPanelOnly() && (result.source === 'native' || !readablePanel(findScroller(document)))) throw new Error(t('switched'));
        if (result.source === 'memory' && (state.prepared?.result !== result ||
            (i > 0 && prepareStream(findScroller(document), true) !== result))) throw new Error(t('switched'));
        downloadFile(files[i].filename, files[i].content, files[i].mimeType);
      }
      const count = formats.length === 1 && formats[0] === 'vtt'
        ? result.entries.filter((entry) => entry.kind !== 'event').length
        : result.entries.length;
      const suffix = formats.length > 1 ? ` (${formats.map((f) => f.toUpperCase()).join(', ')})` : '';
      setStatus(ui, `${t(result.complete ? 'verified' : 'unverified', { count })}${suffix}`, result.complete ? 'success' : 'warn');
    } catch (error) {
      if (error?.partialResult && !state.controller.signal.aborted && pageContext() === context) {
        state.partialExport = { context, result: error.partialResult }; ui.partialButton.hidden = false;
      }
      // Do not log native payloads or signed URLs to the console.
      setStatus(ui, t('exportFailed', { message: error?.message || String(error) }), 'error');
    } finally {
      wakeLockFinished = true;
      try { await wakeLock?.release(); } catch (_) { /* optional browser feature */ }
      ui.busy = false;
      ui.panel.dataset.busy = 'false';
      ui.exportButton.disabled = false;
      ui.formatButtons.forEach((button) => { button.disabled = false; });
      ui.cancelButton.hidden = true;
      ui.exportLabel.textContent = t('export');
      setProgress(ui, 0, 0);
      state.controller = null;
    }
  }

  function detectPageTheme() {
    try {
      const bg = globalThis.getComputedStyle?.(document.body)?.backgroundColor || '';
      const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (match && (match[4] === undefined || Number(match[4]) > 0.2)) {
        const luminance = (0.299 * Number(match[1]) + 0.587 * Number(match[2]) + 0.114 * Number(match[3])) / 255;
        return luminance > 0.55 ? 'light' : 'dark';
      }
    } catch (_) { /* ignore computed style errors */ }
    return 'auto';
  }

  function syncFormatButtons(ui) {
    if (!ui) return;
    const active = new Set(normalizeExportFormats(state.exportFormats));
    ui.formatButtons.forEach((button) => {
      button.setAttribute('aria-pressed', active.has(button.dataset.format) ? 'true' : 'false');
    });
  }

  function applyPanelPosition(ui, left, top) {
    if (!ui || !Number.isFinite(left) || !Number.isFinite(top)) return;
    const margin = 8;
    const viewportWidth = globalThis.window?.innerWidth || 1024;
    const viewportHeight = globalThis.window?.innerHeight || 768;
    const rect = ui.panel.getBoundingClientRect();
    const maxLeft = Math.max(margin, viewportWidth - rect.width - margin);
    const maxTop = Math.max(margin, viewportHeight - rect.height - margin);
    const clampedLeft = Math.round(Math.min(Math.max(margin, left), maxLeft));
    const clampedTop = Math.round(Math.min(Math.max(margin, top), maxTop));
    ui.panel.style.left = `${clampedLeft}px`;
    ui.panel.style.top = `${clampedTop}px`;
    ui.panel.style.right = 'auto';
    ui.panel.style.bottom = 'auto';
    state.position = { left: clampedLeft, top: clampedTop };
  }

  function clampPanelPosition(ui) {
    if (ui && state.position) applyPanelPosition(ui, state.position.left, state.position.top);
  }

  function attachDrag(handle, ui, { suppressClickOnDrag = false } = {}) {
    let suppressNextClick = false;
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      const rect = ui.panel.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;
      const originLeft = rect.left;
      const originTop = rect.top;
      let moved = false;

      const onMove = (moveEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        if (!moved && Math.hypot(dx, dy) >= 4) {
          moved = true;
          ui.panel.dataset.dragging = 'true';
        }
        if (moved) {
          moveEvent.preventDefault?.();
          applyPanelPosition(ui, originLeft + dx, originTop + dy);
        }
      };

      const onUp = () => {
        globalThis.window?.removeEventListener('pointermove', onMove);
        globalThis.window?.removeEventListener('pointerup', onUp);
        globalThis.window?.removeEventListener('pointercancel', onUp);
        if (moved) {
          ui.panel.dataset.dragging = 'false';
          writeSetting('panelPosition', state.position);
          if (suppressClickOnDrag) {
            suppressNextClick = true;
            setTimeout(() => { suppressNextClick = false; }, 0);
          }
        }
      };

      globalThis.window?.addEventListener('pointermove', onMove);
      globalThis.window?.addEventListener('pointerup', onUp);
      globalThis.window?.addEventListener('pointercancel', onUp);
    });

    if (suppressClickOnDrag) {
      handle.addEventListener('click', (event) => {
        if (suppressNextClick) {
          event.stopImmediatePropagation();
          event.preventDefault();
          suppressNextClick = false;
        }
      }, true);
    }
  }

  function updateUiText() {
    const ui = state.ui; if (!ui) return;
    ui.exportLabel.textContent = ui.busy ? t('exporting') : t('export');
    ui.exportButton.title = t('exportTitle');
    ui.exportButton.setAttribute('aria-label', ui.exportButton.title);
    ui.cancelButton.textContent = t('cancel');
    ui.partialButton.textContent = t('exportPartial');
    ui.scrollButton.textContent = t('scrollAction');
    ui.formatGroup.title = t('formatTitle');
    ui.formatGroup.setAttribute('aria-label', ui.formatGroup.title);
    ui.dragHandle.title = t('dragTitle');
    ui.dragHandle.setAttribute('aria-label', ui.dragHandle.title);
    ui.collapseButton.title = t('collapseTitle');
    ui.collapseButton.setAttribute('aria-label', ui.collapseButton.title);
    ui.expandButton.title = t('expandTitle');
    ui.expandButton.setAttribute('aria-label', ui.expandButton.title);
    ui.panel.setAttribute('aria-label', t('appName'));
  }

  function applyCollapsedState(ui) {
    if (!ui) return;
    ui.panel.dataset.collapsed = state.collapsed ? 'true' : 'false';
    ui.bar.hidden = state.collapsed;
    ui.status.hidden = state.collapsed;
    ui.expandButton.hidden = !state.collapsed;
    clampPanelPosition(ui);
  }

  function ensureUi() {
    if (!document.body) return null;
    if (state.ui && document.getElementById(HOST_ID)) return state.ui;
    let host = document.getElementById(HOST_ID);
    if (!host) { host = document.createElement('div'); host.id = HOST_ID; document.body.appendChild(host); }
    const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
    const theme = detectPageTheme();
    shadow.innerHTML = `
      <style>
        :host { all: initial; }
        .panel {
          --brand: #5b5fc7;
          --brand-hover: #4f52b2;
          --brand-active: #444791;
          --brand-glow: rgba(91, 95, 199, 0.32);
          --bg: rgba(36, 36, 36, 0.90);
          --bg-control: rgba(255, 255, 255, 0.08);
          --bg-hover: rgba(255, 255, 255, 0.14);
          --border: rgba(255, 255, 255, 0.14);
          --specular: rgba(255, 255, 255, 0.16);
          --text: #ffffff;
          --text-muted: #c8c8c8;
          --shadow: 0 8px 28px rgba(0, 0, 0, 0.34), 0 1px 4px rgba(0, 0, 0, 0.24);
          --ok: #54b054;
          --warn: #fce100;
          --err: #f1707b;
          position: fixed;
          right: 20px;
          bottom: 20px;
          z-index: 2147483647;
          display: flex;
          flex-direction: column;
          max-width: min(460px, calc(100vw - 32px));
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--bg);
          backdrop-filter: blur(18px) saturate(150%);
          -webkit-backdrop-filter: blur(18px) saturate(150%);
          box-shadow: var(--shadow), inset 0 1px 0 var(--specular);
          color: var(--text);
          font: 500 13px/1.3 "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
          overflow: hidden;
        }
        @media (prefers-color-scheme: light) {
          .panel[data-theme="auto"] {
            --bg: rgba(255, 255, 255, 0.92);
            --bg-control: rgba(0, 0, 0, 0.045);
            --bg-hover: rgba(0, 0, 0, 0.085);
            --border: rgba(0, 0, 0, 0.10);
            --specular: rgba(255, 255, 255, 0.85);
            --text: #242424;
            --text-muted: #616161;
            --shadow: 0 8px 28px rgba(0, 0, 0, 0.14), 0 1px 4px rgba(0, 0, 0, 0.08);
            --ok: #107c10;
            --warn: #8a5700;
            --err: #c50f1f;
          }
        }
        .panel[data-theme="light"] {
          --bg: rgba(255, 255, 255, 0.92);
          --bg-control: rgba(0, 0, 0, 0.045);
          --bg-hover: rgba(0, 0, 0, 0.085);
          --border: rgba(0, 0, 0, 0.10);
          --specular: rgba(255, 255, 255, 0.85);
          --text: #242424;
          --text-muted: #616161;
          --shadow: 0 8px 28px rgba(0, 0, 0, 0.14), 0 1px 4px rgba(0, 0, 0, 0.08);
          --ok: #107c10;
          --warn: #8a5700;
          --err: #c50f1f;
        }
        .panel[data-collapsed="true"] {
          border-radius: 999px;
          padding: 0;
          background: var(--brand);
          border-color: rgba(255, 255, 255, 0.22);
          box-shadow: 0 6px 20px var(--brand-glow), 0 2px 6px rgba(0, 0, 0, 0.22);
        }
        .bar {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px;
        }
        .drag-handle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 22px;
          height: 32px;
          padding: 0;
          border-radius: 7px;
          background: transparent;
          color: var(--text-muted);
          cursor: grab;
          touch-action: none;
          user-select: none;
          flex: 0 0 auto;
        }
        .drag-handle:hover { background: var(--bg-hover); color: var(--text); }
        .panel[data-dragging="true"] { transition: none !important; user-select: none; }
        .panel[data-dragging="true"] .drag-handle,
        .panel[data-dragging="true"] .expand { cursor: grabbing; }
        button {
          height: 32px;
          border: 1px solid transparent;
          border-radius: 7px;
          color: var(--text);
          font: inherit;
          cursor: pointer;
          transition: background-color 120ms ease, border-color 120ms ease, transform 80ms ease, opacity 120ms ease;
        }
        button:focus-visible {
          outline: 2px solid var(--brand);
          outline-offset: 1px;
        }
        .format-group {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          height: 32px;
          padding: 2px;
          box-sizing: border-box;
          border: 1px solid var(--border);
          border-radius: 7px;
          background: var(--bg-control);
        }
        .format-option {
          height: 26px;
          padding: 0 8px;
          border-radius: 5px;
          background: transparent;
          color: var(--text-muted);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.03em;
          text-transform: uppercase;
        }
        .format-option:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
        .format-option[aria-pressed="true"] {
          background: rgba(91, 95, 199, 0.30);
          border-color: rgba(139, 143, 247, 0.45);
          color: #ffffff;
        }
        .panel[data-theme="light"] .format-option[aria-pressed="true"] {
          background: rgba(91, 95, 199, 0.14);
          border-color: rgba(91, 95, 199, 0.36);
          color: var(--brand);
        }
        @media (prefers-color-scheme: light) {
          .panel[data-theme="auto"] .format-option[aria-pressed="true"] {
            background: rgba(91, 95, 199, 0.14);
            border-color: rgba(91, 95, 199, 0.36);
            color: var(--brand);
          }
        }
        .format-option:disabled { opacity: 0.55; cursor: not-allowed; }
        .export {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-width: 92px;
          padding: 0 13px;
          background: var(--brand);
          color: #ffffff;
          font-weight: 600;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
        }
        .export:hover:not(:disabled) { background: var(--brand-hover); }
        .export:active:not(:disabled) { background: var(--brand-active); transform: scale(0.98); }
        .export:disabled { cursor: not-allowed; opacity: 0.65; }
        .panel[data-busy="true"] .export:disabled { cursor: wait; opacity: 0.82; }
        .spinner { display: none; }
        .panel[data-busy="true"] .spinner { display: inline-flex; animation: spin 0.85s linear infinite; }
        .panel[data-busy="true"] .download-icon { display: none; }
        .cancel, .collection-action {
          padding: 0 10px;
          background: var(--bg-control);
          border-color: var(--border);
          color: var(--err);
          font-size: 12px;
          font-weight: 600;
        }
        .cancel:hover, .collection-action:hover { background: var(--bg-hover); }
        .collection-action {
          margin: 0 8px 8px;
          height: auto;
          min-height: 32px;
          white-space: normal;
          color: var(--warn);
        }
        .panel[data-collapsed="true"] .collection-action { display: none; }
        .collapse {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          padding: 0;
          background: transparent;
          color: var(--text-muted);
        }
        .collapse:hover { background: var(--bg-hover); color: var(--text); }
        .expand {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          padding: 0;
          border-radius: 999px;
          background: transparent;
          color: #ffffff;
          touch-action: none;
          user-select: none;
        }
        .expand:hover { background: rgba(255, 255, 255, 0.12); }
        .progress {
          height: 3px;
          width: 100%;
          background: var(--bg-control);
          overflow: hidden;
        }
        .progress-fill {
          height: 100%;
          width: 0%;
          background: linear-gradient(90deg, #5b5fc7 0%, #8b8ff7 100%);
          transition: width 160ms ease-out;
        }
        .progress[data-mode="indeterminate"] .progress-fill {
          animation: slide 1.2s ease-in-out infinite;
        }
        .status {
          padding: 6px 12px 8px;
          border-top: 1px solid var(--border);
          font-size: 12px;
          font-weight: 400;
          line-height: 1.45;
          font-variant-numeric: tabular-nums;
          color: var(--text-muted);
        }
        .status:empty { display: none; }
        .status[data-state="busy"] { color: var(--text); }
        .status[data-state="success"] { color: var(--ok); }
        .status[data-state="warn"] { color: var(--warn); }
        .status[data-state="error"] { color: var(--err); }
        [hidden] { display: none !important; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(260%); }
        }
        @media (max-width: 520px) {
          .panel { right: 10px; bottom: 10px; }
          .bar { gap: 4px; padding: 5px; }
          .format-option { padding: 0 6px; }
          .export { min-width: 78px; padding: 0 10px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .panel, button, .progress-fill, .spinner { animation: none !important; transition: none !important; }
        }
        @media (prefers-reduced-motion: no-preference) {
          .panel { animation: enter 180ms cubic-bezier(0.16, 1, 0.3, 1); }
          @keyframes enter {
            from { opacity: 0; transform: translateY(8px) scale(0.98); }
          }
        }
      </style>
      <div class="panel" role="toolbar" data-theme="${theme}" data-busy="false" data-collapsed="false" data-dragging="false">
        <div class="bar">
          <button class="drag-handle" type="button">
            <svg width="10" height="14" viewBox="0 0 10 14" fill="none" aria-hidden="true">
              <circle cx="2.75" cy="2.5" r="1.2" fill="currentColor"/>
              <circle cx="7.25" cy="2.5" r="1.2" fill="currentColor"/>
              <circle cx="2.75" cy="7" r="1.2" fill="currentColor"/>
              <circle cx="7.25" cy="7" r="1.2" fill="currentColor"/>
              <circle cx="2.75" cy="11.5" r="1.2" fill="currentColor"/>
              <circle cx="7.25" cy="11.5" r="1.2" fill="currentColor"/>
            </svg>
          </button>
          <div class="format-group" role="group">
            <button class="format-option" type="button" data-format="txt" aria-pressed="false">TXT</button>
            <button class="format-option" type="button" data-format="vtt" aria-pressed="false">VTT</button>
            <button class="format-option" type="button" data-format="json" aria-pressed="false">JSON</button>
          </div>
          <button class="export" type="button">
            <span class="download-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 2.25v7.5m0 0L5.25 7M8 9.75L10.75 7M3 12.75h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            <span class="spinner" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.7"/><path d="M13.5 8A5.5 5.5 0 0 0 8 2.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>
            <span class="export-label"></span>
          </button>
          <button class="cancel" type="button" hidden></button>
          <button class="collapse" type="button" aria-expanded="true">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          </button>
        </div>
        <button class="collection-action partial-export" type="button" hidden></button>
        <button class="collection-action scroll-export" type="button" hidden></button>
        <div class="progress" hidden data-mode="determinate"><div class="progress-fill"></div></div>
        <div class="status" role="status" aria-live="polite" data-state="idle"></div>
        <button class="expand" type="button" hidden aria-expanded="false">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.5 3A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17h9a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 14.5 3h-9ZM6.5 7h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1 0-1.5Zm0 3h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1 0-1.5Zm0 3h4.5a.75.75 0 0 1 0 1.5H6.5a.75.75 0 0 1 0-1.5Z" fill="currentColor"/></svg>
        </button>
      </div>`;
    const panel = shadow.querySelector('.panel');
    const bar = shadow.querySelector('.bar');
    const dragHandle = shadow.querySelector('.drag-handle');
    const formatGroup = shadow.querySelector('.format-group');
    const formatButtons = [...shadow.querySelectorAll('.format-option')];
    const exportButton = shadow.querySelector('.export');
    const exportLabel = shadow.querySelector('.export-label');
    const cancelButton = shadow.querySelector('.cancel');
    const partialButton = shadow.querySelector('.partial-export');
    const scrollButton = shadow.querySelector('.scroll-export');
    const collapseButton = shadow.querySelector('.collapse');
    const expandButton = shadow.querySelector('.expand');
    const progress = shadow.querySelector('.progress');
    const progressFill = shadow.querySelector('.progress-fill');
    const status = shadow.querySelector('.status');

    state.ui = {
      host, shadow, panel, bar, dragHandle, formatGroup, formatButtons, exportButton, exportLabel,
      cancelButton, partialButton, scrollButton, collapseButton, expandButton, progress, progressFill, status, busy: false,
    };

    cancelButton.addEventListener('click', () => state.controller?.abort());
    exportButton.addEventListener('click', () => exportTranscript());
    scrollButton.addEventListener('click', () => exportTranscript(true));
    partialButton.addEventListener('click', exportPartialTranscript);
    formatButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const format = button.dataset.format;
        if (!EXPORT_FORMATS.includes(format)) return;
        const current = normalizeExportFormats(state.exportFormats);
        const exists = current.includes(format);
        if (exists && current.length <= 1) return;
        state.exportFormats = normalizeExportFormats(exists ? current.filter((item) => item !== format) : [...current, format]);
        writeSetting('exportFormats', state.exportFormats);
        syncFormatButtons(state.ui);
      });
    });
    collapseButton.addEventListener('click', () => { state.collapsed = true; applyCollapsedState(state.ui); });
    expandButton.addEventListener('click', () => { state.collapsed = false; applyCollapsedState(state.ui); });
    attachDrag(dragHandle, state.ui);
    attachDrag(expandButton, state.ui, { suppressClickOnDrag: true });
    if (!globalThis.window?.__teamsTranscriptExporterResizeBound) {
      globalThis.window?.addEventListener('resize', () => clampPanelPosition(state.ui));
      if (globalThis.window) globalThis.window.__teamsTranscriptExporterResizeBound = true;
    }

    syncFormatButtons(state.ui);
    updateUiText();
    applyCollapsedState(state.ui);
    return state.ui;
  }

  async function inspectTranscriptResponse(requestUrl, response, context) {
    if (!/transcript|caption|\/media\b/i.test(requestUrl || '')) return;
    const contentType = response.headers?.get('content-type') || '';
    if (contentType && !/json|vtt|text\/plain/i.test(contentType)) {
      try { if (response.body?.cancel) Promise.resolve(response.body.cancel()).catch(() => {}); } catch (_) { /* already closed or locked */ }
      return;
    }
    try {
      const payload = response.text ? parseTranscriptText(await response.text(), contentType) : await response.json();
      inspectTranscriptPayload(payload, context, requestUrl);
    } catch (_) { /* unrelated media response */ }
  }
  function inspectTranscriptPayload(payload, context, requestUrl) {
    if (syncContext() !== context || localPanelOnly()) return false;
    const url = findTranscriptUrl(payload); const transcript = findNativeTranscript(payload);
    if (!url && !transcript) return false;
    if (url) state.transcriptUrl = url;
    if (transcript && (!state.nativePayload || normalizeNativeTranscript(payload).length >= normalizeNativeTranscript(state.nativePayload).length)) {
      state.nativePayload = payload; state.nativePayloadUrl = requestUrl || '';
    }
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
            const contentType = this.responseType === 'json' ? '' : this.getResponseHeader?.('content-type') || '';
            if (contentType && !/json|vtt|text\/plain/i.test(contentType)) return;
            const payload = this.responseType === 'json' ? this.response
              : parseTranscriptText(this.responseText, contentType);
            inspectTranscriptPayload(payload, this.__teamsTranscriptExporterContext, this.__teamsTranscriptExporterUrl);
          } catch (_) { /* unrelated media response */ }
        }, { once: true });
        return originalSend.apply(this, args);
      };
      xhrPrototype.__teamsTranscriptExporterPatched = true;
    }
  }
  function install() {
    syncContext();
    const scroller = findScroller(document);
    if (!state.transcriptUrl && !state.nativePayload && !scroller && !state.ui) return;
    const ui = ensureUi(); if (!ui) return;
    if (localPanelOnly()) {
      state.nativePayload = null; state.nativePayloadUrl = ''; state.transcriptUrl = '';
      if (!readablePanel(scroller)) {
        state.prepared = null; clearPartialExport(); ui.scrollButton.hidden = true;
        if (!ui.busy) setStatus(ui, t('noTranscript'), 'warn');
        return;
      }
    }
    if (ui.busy) return;
    const previous = state.prepared;
    if (previous && previous.scroller === scroller && !state.streamDirty) return;
    state.streamDirty = false;
    const prepared = prepareStream(scroller);
    if (prepared) {
      ui.scrollButton.hidden = true; clearPartialExport();
      if (previous?.result !== prepared) setStatus(ui, t('ready', { count: prepared.expectedCount }), 'success');
    } else if (previous) setStatus(ui, '');
  }
  function scheduleInstall() {
    if (state.installTimer) return;
    state.installTimer = setTimeout(() => { state.installTimer = 0; install(); }, 250);
  }
  function bootstrap() {
    const savedFormats = readSetting('exportFormats', null);
    const legacyFormat = savedFormats === null ? readSetting('exportFormat', 'txt') : null;
    state.exportFormats = normalizeExportFormats(savedFormats ?? legacyFormat);
    const savedPosition = readSetting('panelPosition', null);
    state.position = savedPosition && Number.isFinite(savedPosition.left) && Number.isFinite(savedPosition.top)
      ? { left: savedPosition.left, top: savedPosition.top }
      : null;
    installNetworkCapture();
    const observe = () => {
      new MutationObserver((changes) => {
        const root = state.prepared?.scroller;
        for (const { type, target } of changes) {
          if (root && root.contains(target)) state.streamDirty = true;
          if (type === 'childList' || target.id === 'downloadTranscript' || state.streamDirty ||
              target.hasAttribute?.('data-transcript-entry-id')) scheduleInstall();
        }
      }).observe(document.documentElement, { childList: true, subtree: true, characterData: true,
        attributeFilter: ['aria-disabled', 'disabled', 'aria-setsize', 'data-transcript-entry-id'] });
      document.addEventListener('input', (event) => {
        if (event.target.id === 'transcriptSearchBox') { state.streamDirty = true; scheduleInstall(); }
      });
      window.addEventListener('popstate', scheduleInstall);
      install();
    };
    if (document.documentElement) observe(); else document.addEventListener('DOMContentLoaded', observe, { once: true });
  }

  return {
    SUPPORTED_LANGUAGES, LANGUAGE_MODES, EXPORT_FORMATS, cleanText, detectLanguage, resolveLanguage,
    normalizeExportFormats, parseIsoDuration, parseClock, parseLocalizedDuration, parseTimeMs, extractTimeLabel,
    formatTimestamp, parseVttTranscript, findTranscriptUrl, findNativeTranscript, normalizeNativeTranscript, parseVisibleEntries,
    checkCompleteness, collectTranscriptFromDom, nativeMatchesDom, makeTxt, makeVtt, sanitizeFilename, bootstrap,
  };
});
