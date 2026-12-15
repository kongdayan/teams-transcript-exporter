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
  const AUDIO_FORMATS = ['m4a', 'wav'];
  const AUDIO_CONCURRENCIES = [4, 6, 8];

  const messages = {
    en: {
      appName: 'Teams Transcript Exporter',
      dockTitle: 'Teams Exporter',
      transcript: 'Transcript',
      transcriptWaiting: 'Open transcript panel to prepare',
      speakers: '{count} speakers',
      formatLabel: 'Format',
      splitLabel: 'Files',
      splitSingle: 'Combined',
      splitSpeaker: 'By speaker',
      configToggle: 'Toggle options',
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
      audio: 'Audio',
      audioTitle: 'Download the recording audio',
      audioReady: 'Audio ready',
      audioWaiting: 'Play or refresh once to load stream',
      audioDownloading: 'Downloading audio… {done} / {total}',
      audioConverting: 'Converting to WAV…',
      audioExported: 'Audio exported',
      audioParallel: 'Parallel',
      audioStream: 'Stream',
      audioSegments: '{count} segs',
      audioManifestMissing: 'Play or refresh the recording once so the audio manifest is ready, then try again.',
      audioUnsupported: 'This recording does not expose a supported AES-128-CBC audio stream.',
      audioFetchFailed: 'Could not download the audio stream.',
    },
    'zh-CN': {
      appName: 'Teams 会议文字记录导出器',
      dockTitle: 'Teams 导出',
      transcript: '文字记录',
      transcriptWaiting: '打开文字记录面板后自动就绪',
      speakers: '{count} 位发言人',
      formatLabel: '格式',
      splitLabel: '分类',
      splitSingle: '合并导出',
      splitSpeaker: '按发言人拆分',
      configToggle: '展开或收起配置',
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
      audio: '音频',
      audioTitle: '下载录音音频',
      audioReady: '音频已就绪',
      audioWaiting: '播放或刷新一次以加载音频流',
      audioDownloading: '正在下载音频… {done} / {total}',
      audioConverting: '正在转码 WAV…',
      audioExported: '音频已导出',
      audioParallel: '并发',
      audioStream: '流信息',
      audioSegments: '{count} 片',
      audioManifestMissing: '请先播放或刷新一次录音，等音频清单加载后再试。',
      audioUnsupported: '此录音未提供受支持的 AES-128-CBC 音频流。',
      audioFetchFailed: '无法下载音频流。',
    },
    fr: {
      appName: 'Exportateur de transcription Teams',
      dockTitle: 'Export Teams',
      transcript: 'Transcription',
      transcriptWaiting: 'Ouvrez la transcription pour préparer',
      speakers: '{count} intervenants',
      formatLabel: 'Format',
      splitLabel: 'Fichiers',
      splitSingle: 'Combiné',
      splitSpeaker: 'Par intervenant',
      configToggle: 'Afficher les options',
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
      audio: 'Audio',
      audioTitle: 'Télécharger l’audio de l’enregistrement',
      audioReady: 'Audio prêt',
      audioWaiting: 'Lisez ou actualisez pour charger',
      audioDownloading: 'Téléchargement de l’audio… {done} / {total}',
      audioConverting: 'Conversion en WAV…',
      audioExported: 'Audio exporté',
      audioParallel: 'Flux',
      audioStream: 'Piste',
      audioSegments: '{count} seg.',
      audioManifestMissing: 'Lisez ou actualisez l’enregistrement une fois pour charger le manifeste audio, puis réessayez.',
      audioUnsupported: 'Cet enregistrement n’expose pas de flux audio AES-128-CBC pris en charge.',
      audioFetchFailed: 'Impossible de télécharger le flux audio.',
    },
    de: {
      appName: 'Teams-Transkript-Exporter',
      dockTitle: 'Teams-Export',
      transcript: 'Transkript',
      transcriptWaiting: 'Transkript-Panel zum Vorbereiten öffnen',
      speakers: '{count} Sprecher',
      formatLabel: 'Format',
      splitLabel: 'Dateien',
      splitSingle: 'Gesamt',
      splitSpeaker: 'Nach Sprecher',
      configToggle: 'Optionen umschalten',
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
      audio: 'Audio',
      audioTitle: 'Audio der Aufnahme herunterladen',
      audioReady: 'Audio bereit',
      audioWaiting: 'Zum Laden abspielen oder aktualisieren',
      audioDownloading: 'Audio wird heruntergeladen… {done} / {total}',
      audioConverting: 'WAV wird erstellt…',
      audioExported: 'Audio exportiert',
      audioParallel: 'Parallel',
      audioStream: 'Stream',
      audioSegments: '{count} Seg.',
      audioManifestMissing: 'Starten oder aktualisieren Sie die Aufnahme einmal, damit das Audio-Manifest geladen wird, und versuchen Sie es erneut.',
      audioUnsupported: 'Diese Aufnahme stellt keinen unterstützten AES-128-CBC-Audiostream bereit.',
      audioFetchFailed: 'Der Audiostream konnte nicht heruntergeladen werden.',
    },
    ko: {
      appName: 'Teams 회의 대본 내보내기',
      dockTitle: 'Teams 내보내기',
      transcript: '대본',
      transcriptWaiting: '대본 패널을 열면 자동 준비됩니다',
      speakers: '화자 {count}명',
      formatLabel: '형식',
      splitLabel: '분류',
      splitSingle: '하나로 합치기',
      splitSpeaker: '화자별 분할',
      configToggle: '설정 펼치기/접기',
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
      audio: '오디오',
      audioTitle: '녹음 오디오 다운로드',
      audioReady: '오디오 준비됨',
      audioWaiting: '재생하거나 새로 고쳐 스트림 로드',
      audioDownloading: '오디오 다운로드 중… {done} / {total}',
      audioConverting: 'WAV 변환 중…',
      audioExported: '오디오를 내보냈습니다',
      audioParallel: '동시',
      audioStream: '스트림',
      audioSegments: '{count}조각',
      audioManifestMissing: '녹음을 한 번 재생하거나 새로 고쳐 오디오 매니페스트를 불러온 뒤 다시 시도해 주세요.',
      audioUnsupported: '이 녹음은 지원되는 AES-128-CBC 오디오 스트림을 제공하지 않습니다.',
      audioFetchFailed: '오디오 스트림을 다운로드하지 못했습니다.',
    },
    ja: {
      appName: 'Teams 会議トランスクリプトエクスポーター',
      dockTitle: 'Teams 出力',
      transcript: '文字起こし',
      transcriptWaiting: '文字起こしパネルを開くと準備します',
      speakers: '話者 {count}名',
      formatLabel: '形式',
      splitLabel: '分割',
      splitSingle: 'まとめて出力',
      splitSpeaker: '話者ごと',
      configToggle: '設定を開閉',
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
      audio: '音声',
      audioTitle: '録音の音声をダウンロード',
      audioReady: '音声の準備完了',
      audioWaiting: '再生または再読み込みして取得',
      audioDownloading: '音声をダウンロード中… {done} / {total}',
      audioConverting: 'WAV に変換中…',
      audioExported: '音声をエクスポートしました',
      audioParallel: '並列',
      audioStream: 'ストリーム',
      audioSegments: '{count}片',
      audioManifestMissing: '録画を一度再生または再読み込みして音声マニフェストを読み込んでから、もう一度お試しください。',
      audioUnsupported: 'この録画には対応している AES-128-CBC 音声ストリームがありません。',
      audioFetchFailed: '音声ストリームをダウンロードできませんでした。',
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
    audio: null,
    partialExport: null,
    pageFetch: null,
    exportFormats: ['txt'],
    splitBySpeaker: false,
    audioFormat: 'm4a',
    audioConcurrency: 6,
    openConfig: '',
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
  function pageAudioKey(doc = document) {
    const url = new URL(doc.location.href);
    const id = url.searchParams.get('id') || url.searchParams.get('UniqueId') || url.searchParams.get('uniqueId') || '';
    return `${url.hostname}${url.pathname}?${id}`;
  }
  function syncContext() {
    const context = pageContext();
    if (state.context !== context) {
      state.prepared = null;
      const audioChanged = Boolean(state.audio && state.audio.key !== pageAudioKey());
      if (audioChanged) state.audio = null;
      if (state.context.split('\n')[0] !== document.location.href) state.streamSeen = false;
      if (state.ui) {
        state.ui.scrollButton.hidden = true;
        if (state.ui.status.dataset.state !== 'error') setStatus(state.ui, '');
        if (audioChanged) setAudioStatus(state.ui, '');
        syncAudioUi(state.ui, /\/stream\.aspx$/i.test(document.location.pathname));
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
  function downloadBlob(filename, blob) {
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = filename; link.style.display = 'none'; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function xmlUnescape(value) {
    return String(value || '').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => {
      const k = e.toLowerCase();
      if (!k.startsWith('#')) return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[k] || m;
      const code = k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      return Number.isFinite(code) && code <= 0x10FFFF ? String.fromCodePoint(code) : m;
    });
  }
  function xmlAttr(attrs, name) { const m = String(attrs || '').match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`, 'i')); return m ? xmlUnescape(m[1]) : ''; }
  function parseAudioManifest(xmlText) {
    const xml = String(xmlText || ''), bad = () => new Error(t('audioUnsupported'));
    const base = xml.match(/<BaseURL>\s*([^<]+?)\s*<\/BaseURL>/i);
    const set = [...xml.matchAll(/<AdaptationSet\b([^>]*)>([\s\S]*?)<\/AdaptationSet>/gi)].find(([, a]) => /contentType="audio"/i.test(a) || /mimeType="audio\//i.test(a));
    if (!set) throw bad();
    const body = set[2], scope = '(?:[a-z\\d]+:)?';
    const encrypted = new RegExp(`<${scope}(?:ContentProtection|SegmentEncryption)\\b`, 'i').test(body);
    let keyUriTemplate = '', ivHex = '';
    if (encrypted) {
      if (!/aes128-cbc/i.test(body.match(new RegExp(`<${scope}SegmentEncryption\\b[^>]*schemeIdUri="([^"]+)"`, 'i'))?.[1] || '')) throw bad();
      const cp = body.match(new RegExp(`<${scope}CryptoPeriod\\b([^>]*)\\/?>`, 'i'))?.[1] || '';
      keyUriTemplate = xmlAttr(cp, 'keyUriTemplate'); ivHex = xmlAttr(cp, 'IV').replace(/^0x/i, '');
      if (!keyUriTemplate || !/^[0-9a-f]{32}$/i.test(ivHex)) throw bad();
    }
    const tpl = body.match(new RegExp(`<${scope}SegmentTemplate\\b([^>]*)\\/?>`, 'i'))?.[1] || '';
    const timescale = Number(xmlAttr(tpl, 'timescale')) || 1, initialization = xmlAttr(tpl, 'initialization'), media = xmlAttr(tpl, 'media');
    if (!initialization || !media) throw bad();
    const rep = body.match(/<Representation\b([^>]*)\/?>/i)?.[1] || '', representationId = xmlAttr(rep, 'id'), bandwidth = xmlAttr(rep, 'bandwidth'), segments = [];
    const sampleRate = Number(xmlAttr(rep, 'audioSamplingRate')) || 0;
    const codecs = xmlAttr(rep, 'codecs') || xmlAttr(set[1], 'codecs') || '';
    let totalTicks = 0;
    const tl = body.match(/<SegmentTimeline\b[^>]*>([\s\S]*?)<\/SegmentTimeline>/i);
    if (tl) {
      let time = 0, number = 1;
      for (const [, attrs] of tl[1].matchAll(/<S\b([^>]*)\/?>/gi)) {
        const d = Number(xmlAttr(attrs, 'd')), tAttr = xmlAttr(attrs, 't'), rAttr = xmlAttr(attrs, 'r'), r = rAttr === '' ? 0 : Number(rAttr);
        if (!Number.isSafeInteger(d) || d <= 0 || !Number.isSafeInteger(r) || r < 0 || r > 100000) throw bad();
        if (tAttr !== '') time = Number(tAttr);
        for (let i = 0; i <= r; i++) { segments.push({ time, number }); time += d; totalTicks += d; number++; }
      }
    } else {
      const d = Number(xmlAttr(tpl, 'duration')), ms = parseIsoDuration(xml.match(/mediaPresentationDuration="([^"]+)"/i)?.[1]);
      if (!Number.isSafeInteger(d) || d <= 0 || ms === null) throw bad();
      const count = Math.max(1, Math.ceil(Math.round((ms * timescale) / 1000) / d));
      for (let i = 0; i < count; i++) segments.push({ time: i * d, number: i + 1 });
      totalTicks = count * d;
    }
    if (!segments.length) throw bad();
    const durationMs = parseIsoDuration(xml.match(/mediaPresentationDuration="([^"]+)"/i)?.[1]) ?? Math.round((totalTicks / timescale) * 1000);
    return { baseUrl: base ? xmlUnescape(base[1]) : '', encrypted, keyUriTemplate, ivHex, timescale, initialization, media, representationId, bandwidth, sampleRate, codecs, durationMs, segments };
  }
  function encodeWav(audioBuffer) {
    const channels = audioBuffer.numberOfChannels || 1;
    const sampleRate = audioBuffer.sampleRate || 16000;
    const length = audioBuffer.length;
    const dataSize = length * channels * 2;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);
    const write = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    write(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); write(8, 'WAVE');
    write(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, channels, true); view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * channels * 2, true); view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true);
    write(36, 'data'); view.setUint32(40, dataSize, true);
    const tracks = Array.from({ length: channels }, (_, c) => audioBuffer.getChannelData(c));
    let offset = 44;
    for (let i = 0; i < length; i++) {
      for (let c = 0; c < channels; c++) {
        const sample = Math.max(-1, Math.min(1, tracks[c][i]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }
    return new Blob([buffer], { type: 'audio/wav' });
  }
  async function transcodeToWav(chunks) {
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (typeof Ctx !== 'function') throw new Error(t('audioUnsupported'));
    const total = chunks.reduce((sum, part) => sum + part.byteLength, 0);
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const part of chunks) { merged.set(part, offset); offset += part.byteLength; }
    const ctx = new Ctx();
    try {
      const decoded = await ctx.decodeAudioData(merged.buffer);
      return encodeWav(decoded);
    } finally {
      try { await ctx.close?.(); } catch (_) { /* ignore */ }
    }
  }
  function audioTemplateUrl(template, manifest, values = {}) {
    return new URL(String(template).replaceAll('$RepresentationID$', manifest.representationId || '').replaceAll('$Bandwidth$', manifest.bandwidth || '').replaceAll('$Number$', values.number === undefined ? '' : String(values.number)).replaceAll('$Time$', values.time === undefined ? '0' : String(values.time)), manifest.baseUrl || document.location.href).toString();
  }
  async function importAudioKey(keyBytes) {
    const subtle = globalThis.crypto?.subtle; if (!subtle) throw new Error(t('audioUnsupported'));
    return subtle.importKey('raw', keyBytes, { name: 'AES-CBC' }, false, ['decrypt']);
  }
  async function decryptAudioSegment(encrypted, cryptoKey, iv) {
    const subtle = globalThis.crypto?.subtle; if (!subtle) throw new Error(t('audioUnsupported'));
    try { return new Uint8Array(await subtle.decrypt({ name: 'AES-CBC', iv }, cryptoKey, encrypted)); } catch (_) { throw new Error(t('audioUnsupported')); }
  }
  function readHeaderValue(headers, name) {
    if (!headers) return '';
    const lower = String(name).toLowerCase();
    if (typeof headers.get === 'function') return headers.get(name) || headers.get(lower) || '';
    if (Array.isArray(headers)) { const hit = headers.find((p) => String(p?.[0] || '').toLowerCase() === lower); return hit ? String(hit[1] || '') : ''; }
    if (typeof headers === 'object') { const key = Object.keys(headers).find((k) => k.toLowerCase() === lower); return key ? String(headers[key] || '') : ''; }
    return '';
  }
  function recordAudioManifest(requestUrl, headers, text) {
    if (!/<MPD[\s>]/i.test(String(text || ''))) return false;
    const key = pageAudioKey(), token = readHeaderValue(headers, 'X-SPOPacToken');
    const prevToken = state.audio?.key === key ? state.audio.token : '';
    let supported = false, meta = null;
    try {
      const parsed = parseAudioManifest(text);
      supported = true;
      meta = { durationMs: parsed.durationMs, sampleRate: parsed.sampleRate, codecs: parsed.codecs, segments: parsed.segments.length, encrypted: parsed.encrypted };
    } catch (_) { /* keep raw MPD for explicit unsupported message */ }
    state.audio = { key, token: token || prevToken, mpd: String(text), supported, meta };
    scheduleInstall(); return true;
  }
  async function inspectAudioManifestResponse(requestUrl, headers, response) {
    const ct = response.headers?.get('content-type') || '';
    if (!/videomanifest/i.test(requestUrl || '') && !/application\/dash\+xml/i.test(ct)) return;
    if (!response.text) return;
    try { recordAudioManifest(requestUrl, headers, await response.text()); } catch (_) { /* ignore */ }
  }
  function parseRetryDelay(response, fallback, maxMs = Infinity) {
    const raw = response.headers?.get('Retry-After');
    const sec = raw == null ? NaN : Number(raw);
    const delay = Number.isFinite(sec) ? sec * 1000 : Date.parse(raw) - Date.now();
    return Number.isFinite(delay) ? Math.min(maxMs, Math.max(fallback, delay)) : fallback;
  }
  async function fetchAudioBytes(url, options, signal, attempts = 5) {
    let failure;
    for (let attempt = 0; attempt < attempts; attempt++) {
      if (signal?.aborted) throw cancelledError();
      const controller = new AbortController(), abort = () => controller.abort(signal.reason || cancelledError());
      signal?.addEventListener('abort', abort, { once: true }); if (signal?.aborted) abort();
      let timer; let retryDelay = 500 * (2 ** attempt);
      try {
        timer = setTimeout(() => controller.abort(new Error(t('fetchFailed'))), 45000);
        const response = await state.pageFetch(url, { ...options, signal: controller.signal });
        if (!response.ok) {
          retryDelay = parseRetryDelay(response, retryDelay, 30000);
          const error = new Error([401, 403].includes(response.status) ? t('audioManifestMissing') : t('audioFetchFailed'));
          error.status = response.status;
          error.retryable = [408, 429, 500, 502, 503, 504].includes(response.status);
          if (response.body?.cancel) Promise.resolve(response.body.cancel()).catch(() => {});
          throw error;
        }
        return new Uint8Array(await response.arrayBuffer());
      } catch (error) {
        if (signal?.aborted) throw cancelledError();
        if (error?.name === 'AbortError' && controller.signal.reason?.name === 'AbortError') throw cancelledError();
        failure = error; if (error.retryable === false) throw error;
      } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
      if (attempt < attempts - 1) await abortableDelay(retryDelay, signal);
    }
    throw failure || new Error(t('audioFetchFailed'));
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
          retryDelay = parseRetryDelay(response, retryDelay);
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

  function formatDuration(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return '';
    const full = formatTimestamp(ms);
    return ms >= 3600000 ? full : full.slice(3);
  }
  function countSpeakers(entries) {
    const names = new Set();
    for (const entry of entries || []) {
      if (entry.kind !== 'event' && entry.speaker) names.add(entry.speaker);
    }
    return names.size;
  }
  function setStatus(ui, text, variant = 'idle') {
    if (!ui) return;
    ui.status.textContent = text;
    ui.status.dataset.state = text ? variant : 'idle';
    ui.transcriptRow.dataset.state = text ? variant : 'idle';
  }
  function setAudioStatus(ui, text, variant = 'idle', auto = false) {
    if (!ui) return;
    ui.audioStatus.textContent = text;
    ui.audioStatus.dataset.state = text ? variant : 'idle';
    ui.audioStatus.dataset.auto = auto ? 'true' : 'false';
    ui.audioRow.dataset.state = text ? variant : 'idle';
  }
  function setProgress(ui, count, total, target = 'transcript') {
    if (!ui) return;
    if (!ui.busy) {
      ui.progress.hidden = ui.audioProgress.hidden = true;
      ui.progressFill.style.width = ui.audioProgressFill.style.width = '0%';
      ui.progress.dataset.mode = ui.audioProgress.dataset.mode = 'determinate';
      ui.panel.style.setProperty('--pct', '0%');
      return;
    }
    const bar = target === 'audio' ? ui.audioProgress : ui.progress;
    const fill = target === 'audio' ? ui.audioProgressFill : ui.progressFill;
    bar.hidden = false;
    if (total && total > 0) {
      const percent = Math.min(100, Math.max(4, Math.round((count / total) * 100)));
      bar.dataset.mode = 'determinate';
      fill.style.width = `${percent}%`;
      ui.panel.style.setProperty('--pct', `${percent}%`);
    } else {
      bar.dataset.mode = 'indeterminate';
      fill.style.width = '40%';
      ui.panel.style.setProperty('--pct', '24%');
    }
  }
  function acquireWakeLock() {
    let lock; let finished = false;
    // A delayed or rejected Wake Lock request must never block export or cancellation.
    Promise.resolve().then(() => globalThis.navigator?.wakeLock?.request?.('screen')).then(async (granted) => {
      if (finished) { try { await granted?.release(); } catch (_) { /* optional browser feature */ } }
      else lock = granted;
    }).catch(() => {});
    return async () => { finished = true; try { await lock?.release(); } catch (_) { /* optional browser feature */ } };
  }
  function setBusy(ui, task = '') {
    const busy = Boolean(task);
    ui.busy = busy;
    ui.panel.dataset.busy = busy ? 'true' : 'false';
    ui.panel.dataset.task = task;
    ui.exportButton.disabled = ui.audioButton.disabled = ui.partialButton.disabled = ui.scrollButton.disabled = busy;
    [...ui.formatButtons, ...ui.splitButtons, ...ui.audioFormatButtons, ...ui.audioConcurrencyButtons].forEach((b) => { b.disabled = busy; });
    ui.cancelButton.hidden = task !== 'transcript';
    ui.audioCancelButton.hidden = task !== 'audio';
    ui.exportLabel.textContent = task === 'transcript' ? t('exporting') : t('export');
  }
  function syncAudioUi(ui, streamPage) {
    if (!ui) return;
    const hasAudio = Boolean(streamPage || state.audio);
    const ready = Boolean(state.audio && state.audio.key === pageAudioKey() && state.audio.supported !== false);
    ui.audioRow.hidden = !hasAudio;
    ui.audioButton.hidden = !hasAudio;
    ui.audioRow.dataset.ready = ready ? 'true' : 'false';
    ui.audioButton.dataset.ready = ready ? 'true' : 'false';
    ui.panel.dataset.audioReady = ready ? 'true' : 'false';
    setTip(ui.audioButton, ready ? `${t('audioTitle')} · ${t('audioReady')}` : t('audioTitle'));
    const meta = ready ? state.audio.meta : null;
    if (meta) {
      const parts = [
        /mp4a/i.test(meta.codecs) ? 'AAC' : (meta.codecs || 'Audio'),
        meta.sampleRate ? `${Math.round(meta.sampleRate / 100) / 10} kHz` : '',
        meta.segments ? t('audioSegments', { count: meta.segments }) : '',
        meta.encrypted ? 'AES-128-CBC' : '',
      ].filter(Boolean);
      ui.audioSpec.textContent = parts.join(' · ');
      ui.audioSpecRow.hidden = !parts.length;
      if (!ui.busy && (!ui.audioStatus.textContent || ui.audioStatus.dataset.auto === 'true')) {
        const dur = formatDuration(meta.durationMs);
        const summary = [t('audioReady'), dur, meta.segments ? t('audioSegments', { count: meta.segments }) : ''].filter(Boolean).join(' · ');
        setAudioStatus(ui, summary, 'success', true);
      }
    } else {
      ui.audioSpecRow.hidden = true;
      ui.audioSpec.textContent = '';
      if (!ui.busy && ui.audioStatus.dataset.auto === 'true') setAudioStatus(ui, '');
    }
  }

  function buildExportFiles(result, formats, basename, unknownSpeaker, splitBySpeaker = false) {
    const exportedAt = new Date().toISOString();
    const makeGroup = (entries, name, speaker) => formats.map((format) => {
      if (format === 'vtt') return { format, filename: `${name}.vtt`, content: makeVtt(entries, unknownSpeaker), mimeType: 'text/vtt' };
      if (format === 'json') {
        return {
          format,
          filename: `${name}.json`,
          content: JSON.stringify({
            title: globalThis.document?.title || '', exportedAt, source: result.source,
            ...(speaker ? { speaker } : {}),
            ...(result.partial ? { partial: true } : {}),
            complete: result.complete, expectedCount: result.expectedCount,
            count: entries.length, entries,
          }, null, 2),
          mimeType: 'application/json',
        };
      }
      return { format, filename: `${name}.txt`, content: makeTxt(entries, unknownSpeaker), mimeType: 'text/plain' };
    });
    if (!splitBySpeaker) return makeGroup(result.entries, basename, '');
    const bySpeaker = new Map();
    for (const entry of result.entries) {
      if (entry.kind === 'event') continue;
      const name = entry.speaker || unknownSpeaker;
      if (!bySpeaker.has(name)) bySpeaker.set(name, []);
      bySpeaker.get(name).push(entry);
    }
    if (!bySpeaker.size) return makeGroup(result.entries, basename, '');
    const used = new Map(); const files = [];
    for (const [speaker, entries] of bySpeaker.entries()) {
      const baseSlug = sanitizeFilename(speaker).slice(0, 40) || 'speaker';
      const seen = (used.get(baseSlug) || 0) + 1;
      used.set(baseSlug, seen);
      files.push(...makeGroup(entries, `${basename}-${seen > 1 ? `${baseSlug}-${seen}` : baseSlug}`, speaker));
    }
    return files;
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
      const files = buildExportFiles(pending.result, normalizeExportFormats(state.exportFormats), basename, t('unknownSpeaker'), state.splitBySpeaker);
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
    setBusy(ui, 'transcript');
    state.controller = new AbortController();
    setProgress(ui, 0, 0, 'transcript');
    const releaseWakeLock = acquireWakeLock();
    try {
      setStatus(ui, t('collecting', { count: 0 }), 'busy');
      const result = await loadEntries((count, total) => {
        setStatus(ui, document.hidden ? t('backgroundCollection') : t('collecting', { count: `${count}${total ? ` / ${total}` : ''}` }), document.hidden ? 'warn' : 'busy');
        setProgress(ui, count, total, 'transcript');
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
      const files = buildExportFiles(result, formats, basename, unknown, state.splitBySpeaker);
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
      const tags = [];
      if (formats.length > 1) tags.push(formats.map((f) => f.toUpperCase()).join(', '));
      if (state.splitBySpeaker) tags.push(t('speakers', { count: countSpeakers(result.entries) || 1 }));
      const suffix = tags.length ? ` (${tags.join(' · ')})` : '';
      setStatus(ui, `${t(result.complete ? 'verified' : 'unverified', { count })}${suffix}`, result.complete ? 'success' : 'warn');
    } catch (error) {
      if (error?.partialResult && !state.controller.signal.aborted && pageContext() === context) {
        state.partialExport = { context, result: error.partialResult }; ui.partialButton.hidden = false;
      }
      // Do not log native payloads or signed URLs to the console.
      setStatus(ui, t('exportFailed', { message: error?.message || String(error) }), 'error');
    } finally {
      await releaseWakeLock();
      setBusy(ui, '');
      setProgress(ui, 0, 0, 'transcript');
      state.controller = null;
    }
  }

  async function exportAudio() {
    const ui = ensureUi(); if (!ui || ui.busy) return;
    syncContext();
    const audioKey = pageAudioKey(), userCtrl = new AbortController(), runCtrl = new AbortController();
    const onAbort = () => runCtrl.abort(cancelledError());
    userCtrl.signal.addEventListener('abort', onAbort, { once: true });
    setBusy(ui, 'audio'); state.controller = userCtrl; setProgress(ui, 0, 0, 'audio');
    const releaseWakeLock = acquireWakeLock();
    try {
      const signal = runCtrl.signal, captured = state.audio?.key === audioKey ? state.audio : null;
      if (!captured) throw new Error(t('audioManifestMissing'));
      const manifest = parseAudioManifest(captured.mpd), total = manifest.segments.length;
      const format = AUDIO_FORMATS.includes(state.audioFormat) ? state.audioFormat : 'm4a';
      const concurrency = AUDIO_CONCURRENCIES.includes(state.audioConcurrency) ? state.audioConcurrency : 6;
      setAudioStatus(ui, t('audioDownloading', { done: 0, total }), 'busy');
      let cryptoKey = null, iv = null;
      if (manifest.encrypted) {
        const keyBytes = await fetchAudioBytes(manifest.keyUriTemplate, { headers: captured.token ? { 'X-SPOPacToken': captured.token } : {}, credentials: 'omit' }, signal);
        if (keyBytes.length !== 16) throw new Error(t('audioUnsupported'));
        cryptoKey = await importAudioKey(keyBytes);
        iv = new Uint8Array(manifest.ivHex.match(/../g).map((p) => parseInt(p, 16)));
      }
      const decodePart = async (raw) => {
        const plain = cryptoKey ? await decryptAudioSegment(raw, cryptoKey, iv) : raw;
        if (!['ftyp', 'styp', 'moov', 'sidx', 'moof', 'mdat', 'free', 'skip', 'prft', 'emsg'].includes(String.fromCharCode(plain[4], plain[5], plain[6], plain[7]))) throw new Error(t('audioUnsupported'));
        return plain;
      };
      const initPlain = await decodePart(await fetchAudioBytes(audioTemplateUrl(manifest.initialization, manifest), { credentials: 'include' }, signal));
      const parts = new Array(total); let next = 0, done = 0;
      const worker = async () => {
        while (!signal.aborted) {
          const index = next++; if (index >= total) break;
          parts[index] = await decodePart(await fetchAudioBytes(audioTemplateUrl(manifest.media, manifest, manifest.segments[index]), { credentials: 'include' }, signal));
          if (!signal.aborted && (++done === total || done % 4 === 0)) {
            setAudioStatus(ui, `${t('audioDownloading', { done, total })} (${Math.round((done / total) * 100)}%)`, 'busy');
            setProgress(ui, done, total, 'audio');
          }
        }
        if (signal.aborted) throw userCtrl.signal.aborted ? cancelledError() : (signal.reason || cancelledError());
      };
      await Promise.all(Array.from({ length: Math.min(concurrency, total) }, worker));
      if (userCtrl.signal.aborted) throw cancelledError();
      if (pageAudioKey() !== audioKey) throw new Error(t('switched'));
      const base = `${meetingTitle().replace(/\.mp4$/i, '')}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
      if (format === 'wav') {
        setAudioStatus(ui, t('audioConverting'), 'busy');
        const wavBlob = await transcodeToWav([initPlain, ...parts]);
        if (userCtrl.signal.aborted) throw cancelledError();
        downloadBlob(`${base}.wav`, wavBlob);
      } else {
        downloadBlob(`${base}.m4a`, new Blob([initPlain, ...parts], { type: 'audio/mp4' }));
      }
      setAudioStatus(ui, `${t('audioExported')} (${format.toUpperCase()})`, 'success');
    } catch (error) {
      runCtrl.abort(error);
      setAudioStatus(ui, t('exportFailed', { message: error?.message || String(error) }), 'error');
    } finally {
      runCtrl.abort(); userCtrl.signal.removeEventListener('abort', onAbort);
      await releaseWakeLock(); setBusy(ui, ''); setProgress(ui, 0, 0, 'audio'); state.controller = null;
    }
  }

  function detectPageTheme() {
    try {
      const bg = globalThis.getComputedStyle?.(document.body)?.backgroundColor || '';
      const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (match && (match[4] === undefined || Number(match[4]) > 0.2)) {
        return (0.299 * Number(match[1]) + 0.587 * Number(match[2]) + 0.114 * Number(match[3])) / 255 > 0.55 ? 'light' : 'dark';
      }
      if (globalThis.matchMedia?.('(prefers-color-scheme: light)')?.matches) return 'light';
    } catch (_) { /* ignore computed style errors */ }
    return 'dark';
  }

  function syncConfigUi(ui) {
    if (!ui) return;
    const formats = normalizeExportFormats(state.exportFormats);
    const active = new Set(formats);
    ui.formatButtons.forEach((b) => { b.setAttribute('aria-pressed', active.has(b.dataset.format) ? 'true' : 'false'); });
    ui.splitButtons.forEach((b) => { b.setAttribute('aria-pressed', (b.dataset.split === 'speaker') === state.splitBySpeaker ? 'true' : 'false'); });
    ui.audioFormatButtons.forEach((b) => { b.setAttribute('aria-pressed', b.dataset.audioFormat === state.audioFormat ? 'true' : 'false'); });
    ui.audioConcurrencyButtons.forEach((b) => { b.setAttribute('aria-pressed', Number(b.dataset.concurrency) === state.audioConcurrency ? 'true' : 'false'); });
    const fmtText = formats.map((f) => f.toUpperCase()).join('+');
    ui.transcriptBadge.textContent = state.splitBySpeaker ? `${fmtText} · ${t('splitSpeaker')}` : fmtText;
    ui.audioBadge.textContent = state.audioFormat.toUpperCase();
    const tOpen = state.openConfig === 'transcript';
    const aOpen = state.openConfig === 'audio';
    ui.transcriptDrawer.hidden = !tOpen;
    ui.transcriptRow.dataset.open = tOpen ? 'true' : 'false';
    ui.transcriptToggle.setAttribute('aria-expanded', tOpen ? 'true' : 'false');
    ui.audioDrawer.hidden = !aOpen;
    ui.audioRow.dataset.open = aOpen ? 'true' : 'false';
    ui.audioToggle.setAttribute('aria-expanded', aOpen ? 'true' : 'false');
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

  function setTip(el, text) { el.title = text; el.setAttribute('aria-label', text); }
  function updateUiText() {
    const ui = state.ui; if (!ui) return;
    ui.dockTitle.textContent = t('dockTitle');
    ui.transcriptName.textContent = t('transcript');
    ui.audioName.textContent = t('audio');
    ui.status.dataset.placeholder = t('transcriptWaiting');
    ui.audioStatus.dataset.placeholder = t('audioWaiting');
    ui.formatLabel.textContent = t('formatLabel');
    ui.splitLabel.textContent = t('splitLabel');
    ui.splitButtons[0].textContent = t('splitSingle');
    ui.splitButtons[1].textContent = t('splitSpeaker');
    ui.audioFormatLabel.textContent = t('formatLabel');
    ui.audioParallelLabel.textContent = t('audioParallel');
    ui.audioStreamLabel.textContent = t('audioStream');
    ui.exportLabel.textContent = ui.panel.dataset.task === 'transcript' ? t('exporting') : t('export');
    setTip(ui.exportButton, t('exportTitle'));
    ui.audioLabel.textContent = t('audio');
    syncAudioUi(ui, /\/stream\.aspx$/i.test(document.location.pathname));
    ui.cancelButton.textContent = t('cancel');
    ui.audioCancelButton.textContent = t('cancel');
    ui.partialButton.textContent = t('exportPartial');
    ui.scrollButton.textContent = t('scrollAction');
    setTip(ui.formatGroup, t('formatTitle'));
    setTip(ui.transcriptToggle, `${t('transcript')} · ${t('configToggle')}`);
    setTip(ui.audioToggle, `${t('audio')} · ${t('configToggle')}`);
    setTip(ui.dragHandle, t('dragTitle'));
    setTip(ui.collapseButton, t('collapseTitle'));
    setTip(ui.expandButton, t('expandTitle'));
    ui.panel.setAttribute('aria-label', t('appName'));
    syncConfigUi(ui);
  }

  function applyCollapsedState(ui) {
    if (!ui) return;
    ui.panel.dataset.collapsed = state.collapsed ? 'true' : 'false';
    ui.dock.hidden = state.collapsed;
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
          --brand: #5b5fc7; --brand-hover: #4f52b2; --brand-active: #444791; --brand-glow: rgba(91, 95, 199, 0.34);
          --audio: #3ecf9c; --audio-bg: rgba(62, 207, 156, 0.13); --audio-border: rgba(62, 207, 156, 0.36);
          --bg: rgba(28, 28, 32, 0.92); --bg-drawer: rgba(255, 255, 255, 0.04);
          --bg-control: rgba(255, 255, 255, 0.075); --bg-hover: rgba(255, 255, 255, 0.13);
          --border: rgba(255, 255, 255, 0.11); --specular: rgba(255, 255, 255, 0.14);
          --text: #f5f5f7; --text-muted: #9e9eab;
          --shadow: 0 12px 32px rgba(0, 0, 0, 0.40), 0 2px 6px rgba(0, 0, 0, 0.24);
          --ok: #3ecf9c; --warn: #f5c542; --err: #f4717a;
          position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; display: flex; flex-direction: column;
          width: min(344px, calc(100vw - 24px)); border: 1px solid var(--border); border-radius: 14px; background: var(--bg);
          backdrop-filter: blur(20px) saturate(150%); -webkit-backdrop-filter: blur(20px) saturate(150%);
          box-shadow: var(--shadow), inset 0 1px 0 var(--specular); color: var(--text); overflow: hidden;
          font: 500 13px/1.3 "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .panel[data-theme="light"] {
          --audio: #0a6c53; --audio-bg: rgba(14, 122, 95, 0.09); --audio-border: rgba(14, 122, 95, 0.30);
          --bg: rgba(252, 252, 254, 0.95); --bg-drawer: rgba(0, 0, 0, 0.028);
          --bg-control: rgba(0, 0, 0, 0.045); --bg-hover: rgba(0, 0, 0, 0.085);
          --border: rgba(0, 0, 0, 0.095); --specular: rgba(255, 255, 255, 0.92);
          --text: #1f1f24; --text-muted: #61616b;
          --shadow: 0 12px 32px rgba(0, 0, 0, 0.13), 0 2px 6px rgba(0, 0, 0, 0.07);
          --ok: #107c10; --warn: #9a6000; --err: #c50f1f;
        }
        .panel[data-collapsed="true"] {
          width: auto; border-radius: 999px; padding: 0; background: var(--brand); border-color: rgba(255, 255, 255, 0.22);
          overflow: visible; box-shadow: 0 6px 20px var(--brand-glow), 0 2px 6px rgba(0, 0, 0, 0.22);
        }
        .panel[data-collapsed="true"][data-busy="true"] {
          padding: 3px; border-color: transparent;
          background: conic-gradient(var(--ring, #a6aafa) var(--pct, 24%), rgba(255, 255, 255, 0.22) 0);
        }
        .panel[data-collapsed="true"][data-task="audio"] { --ring: #3ecf9c; }
        .panel[data-collapsed="true"][data-busy="true"] .expand { width: 34px; height: 34px; background: var(--brand); }
        .panel[data-collapsed="true"][data-task="audio"] .expand { background: #145a46; }
        .panel[data-collapsed="true"][data-audio-ready="true"][data-busy="false"]::after {
          content: ""; position: absolute; top: 0; right: 0; width: 9px; height: 9px; border-radius: 999px;
          background: var(--audio); box-shadow: 0 0 0 2px var(--bg); pointer-events: none;
        }
        .dock { display: flex; flex-direction: column; }
        .head { display: flex; align-items: center; gap: 4px; padding: 4px 6px 4px 6px; border-bottom: 1px solid var(--border); }
        .drag-handle {
          flex: 1 1 auto; min-width: 0; height: 26px; padding: 0 6px; gap: 7px; border-radius: 7px;
          display: inline-flex; align-items: center; justify-content: flex-start;
          background: transparent; color: var(--text-muted); cursor: grab; touch-action: none; user-select: none;
        }
        .drag-handle:hover, .collapse:hover { background: var(--bg-hover); color: var(--text); }
        .dock-title { font-size: 11.5px; font-weight: 600; letter-spacing: 0.01em; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .panel[data-dragging="true"] { transition: none !important; user-select: none; }
        .panel[data-dragging="true"] .drag-handle, .panel[data-dragging="true"] .expand { cursor: grabbing; }
        .row { display: flex; flex-direction: column; position: relative; }
        .row + .row { border-top: 1px solid var(--border); }
        .row-main { display: flex; align-items: center; gap: 8px; padding: 8px 10px 4px 8px; }
        .row-toggle {
          flex: 1 1 auto; min-width: 0; height: 30px; padding: 0 6px; gap: 6px; border-radius: 8px;
          display: inline-flex; align-items: center; justify-content: flex-start; background: transparent; color: var(--text); text-align: left;
        }
        .row-toggle:hover { background: var(--bg-hover); }
        .chev { flex: 0 0 auto; color: var(--text-muted); transition: transform 140ms ease; }
        .row[data-open="true"] .chev { transform: rotate(90deg); color: var(--text); }
        .dot { width: 7px; height: 7px; border-radius: 999px; flex: 0 0 auto; border: 1.5px solid var(--text-muted); opacity: 0.55; box-sizing: border-box; }
        .transcript-row[data-ready="true"] .dot, .transcript-row[data-state="success"] .dot { border-color: var(--ok); background: var(--ok); opacity: 1; }
        .audio-row[data-ready="true"] .dot, .audio-row[data-state="success"] .dot { border-color: var(--audio); background: var(--audio); opacity: 1; }
        .row[data-state="warn"] .dot { border-color: var(--warn); background: var(--warn); opacity: 1; }
        .row[data-state="error"] .dot { border-color: var(--err); background: var(--err); opacity: 1; }
        .row-name { font-size: 13px; font-weight: 600; white-space: nowrap; }
        .row-badge {
          font-size: 10.5px; font-weight: 600; padding: 1px 6px; border-radius: 5px;
          background: var(--bg-control); color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 158px;
        }
        .row-sub { display: flex; align-items: center; gap: 8px; padding: 0 10px 8px 26px; min-height: 18px; }
        .status, .audio-status {
          flex: 1 1 auto; min-width: 0; font-size: 11.5px; font-weight: 400; line-height: 1.4;
          font-variant-numeric: tabular-nums; color: var(--text-muted);
        }
        .status:empty::before, .audio-status:empty::before { content: attr(data-placeholder); color: var(--text-muted); opacity: 0.78; }
        .status[data-state="busy"], .audio-status[data-state="busy"] { color: var(--text); }
        .status[data-state="success"], .audio-status[data-state="success"] { color: var(--ok); }
        .status[data-state="warn"], .audio-status[data-state="warn"] { color: var(--warn); }
        .status[data-state="error"], .audio-status[data-state="error"] { color: var(--err); }
        .drawer { display: flex; flex-direction: column; gap: 7px; margin: 2px 10px 8px; padding: 8px 10px; border-radius: 9px; background: var(--bg-drawer); border: 1px solid var(--border); }
        .cfg-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 26px; }
        .cfg-label { font-size: 11.5px; color: var(--text-muted); white-space: nowrap; }
        .cfg-value { font-size: 11px; color: var(--text-muted); font-variant-numeric: tabular-nums; text-align: right; }
        button {
          height: 30px; border: 1px solid transparent; border-radius: 8px; color: var(--text); font: inherit; cursor: pointer;
          transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease, transform 80ms ease, opacity 120ms ease;
        }
        button:focus-visible { outline: 2px solid var(--brand); outline-offset: 1px; }
        .format-group, .seg-group {
          display: inline-flex; align-items: center; gap: 2px; padding: 2px; box-sizing: border-box;
          border: 1px solid var(--border); border-radius: 7px; background: var(--bg-control);
        }
        .format-option, .seg-option {
          height: 22px; padding: 0 7px; border-radius: 5px; background: transparent; color: var(--text-muted);
          font-size: 11px; font-weight: 600; white-space: nowrap;
        }
        .format-option { letter-spacing: 0.02em; text-transform: uppercase; }
        .format-option:hover:not(:disabled), .seg-option:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
        .format-option[aria-pressed="true"], .seg-option[aria-pressed="true"] { background: rgba(91, 95, 199, 0.30); border-color: rgba(139, 143, 247, 0.45); color: #fff; }
        .panel[data-theme="light"] .format-option[aria-pressed="true"],
        .panel[data-theme="light"] .seg-option[aria-pressed="true"] { background: rgba(91, 95, 199, 0.14); border-color: rgba(91, 95, 199, 0.36); color: var(--brand); }
        .panel .audio-row .seg-option[aria-pressed="true"] { background: var(--audio-bg); border-color: var(--audio-border); color: var(--audio); }
        .format-option:disabled, .seg-option:disabled, .collection-action:disabled, .export:disabled, .audio:disabled { opacity: 0.5; cursor: not-allowed; }
        .export, .audio, .collapse, .expand { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; }
        .export, .audio { gap: 5px; font-size: 12px; font-weight: 600; white-space: nowrap; min-width: 72px; padding: 0 11px; }
        .export { background: var(--brand); color: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18); }
        .export:hover:not(:disabled) { background: var(--brand-hover); }
        .export:active:not(:disabled) { background: var(--brand-active); transform: scale(0.98); }
        .audio { background: var(--bg-control); border: 1px dashed var(--border); color: var(--text-muted); }
        .audio[data-ready="true"], .panel[data-task="audio"] .audio:disabled { border-style: solid; background: var(--audio-bg); border-color: var(--audio-border); color: var(--audio); }
        .audio:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
        .audio[data-ready="true"]:hover:not(:disabled) { filter: brightness(1.06); }
        .audio:active:not(:disabled) { transform: scale(0.98); }
        .audio-icon, .download-icon { display: inline-flex; align-items: center; }
        .spinner { display: none; width: 13px; height: 13px; box-sizing: border-box; border: 1.8px solid currentColor; border-right-color: transparent; border-radius: 999px; }
        .panel[data-task="transcript"] .export:disabled { cursor: wait; opacity: 0.88; }
        .panel[data-task="audio"] .audio:disabled { cursor: wait; opacity: 0.94; }
        .panel[data-task="transcript"] .export .spinner, .panel[data-task="audio"] .audio .spinner { display: inline-block; animation: spin 0.85s linear infinite; }
        .panel[data-task="transcript"] .export .download-icon, .panel[data-task="audio"] .audio .audio-icon { display: none; }
        .collection-action { margin: 0 10px 8px; padding: 5px 10px; height: auto; min-height: 28px; background: var(--bg-control); border-color: var(--border); white-space: normal; font-size: 11.5px; font-weight: 600; color: var(--warn); }
        .collection-action:hover:not(:disabled), .cancel:hover, .audio-cancel:hover { background: var(--bg-hover); }
        .collapse { width: 26px; height: 26px; padding: 0; border-radius: 7px; background: transparent; color: var(--text-muted); }
        .expand { width: 40px; height: 40px; padding: 0; border-radius: 999px; background: transparent; color: #fff; touch-action: none; user-select: none; }
        .expand:hover { background: rgba(255, 255, 255, 0.12); }
        .progress { height: 3px; width: 100%; background: var(--bg-control); overflow: hidden; }
        .progress-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #5b5fc7 0%, #8b8ff7 100%); transition: width 160ms ease-out; }
        .audio-progress-fill { background: linear-gradient(90deg, var(--audio) 0%, #6ee7b7 100%); }
        .progress[data-mode="indeterminate"] .progress-fill { animation: slide 1.2s ease-in-out infinite; }
        .cancel, .audio-cancel {
          flex: 0 0 auto; height: 22px; padding: 0 8px; border-radius: 6px;
          background: var(--bg-control); border-color: var(--border); color: var(--err); font-size: 11px; font-weight: 600; white-space: nowrap;
        }
        [hidden] { display: none !important; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(260%); } }
        @media (max-width: 520px) { .panel { right: 10px; bottom: 10px; } }
        @media (prefers-reduced-motion: reduce) { .panel, button, .progress-fill, .spinner, .chev { animation: none !important; transition: none !important; } }
        @media (prefers-reduced-motion: no-preference) {
          .panel { animation: enter 180ms cubic-bezier(0.16, 1, 0.3, 1); }
          @keyframes enter { from { opacity: 0; transform: translateY(8px) scale(0.98); } }
        }
      </style>
      <div class="panel" role="toolbar" data-theme="${theme}" data-busy="false" data-task="" data-audio-ready="false" data-transcript-ready="false" data-collapsed="false" data-dragging="false">
        <div class="dock">
          <div class="head">
            <button class="drag-handle" type="button">
              <svg width="10" height="14" viewBox="0 0 10 14" fill="none" aria-hidden="true">
                <circle cx="2.75" cy="2.5" r="1.15" fill="currentColor"/><circle cx="7.25" cy="2.5" r="1.15" fill="currentColor"/>
                <circle cx="2.75" cy="7" r="1.15" fill="currentColor"/><circle cx="7.25" cy="7" r="1.15" fill="currentColor"/>
                <circle cx="2.75" cy="11.5" r="1.15" fill="currentColor"/><circle cx="7.25" cy="11.5" r="1.15" fill="currentColor"/>
              </svg>
              <span class="dock-title"></span>
            </button>
            <button class="collapse" type="button" aria-expanded="true">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </button>
          </div>
          <section class="row transcript-row" data-open="false" data-ready="false" data-state="idle">
            <div class="row-main">
              <button class="row-toggle transcript-toggle" type="button" aria-expanded="false">
                <svg class="chev" width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true"><path d="M3.25 2L6.75 5L3.25 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span class="dot" aria-hidden="true"></span>
                <span class="row-name transcript-name"></span>
                <span class="row-badge transcript-badge"></span>
              </button>
              <button class="export" type="button">
                <span class="download-icon" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M8 2.25v7.5m0 0L5.25 7M8 9.75L10.75 7M3 12.75h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                <span class="spinner" aria-hidden="true"></span>
                <span class="export-label"></span>
              </button>
            </div>
            <div class="row-sub">
              <div class="status" role="status" aria-live="polite" data-state="idle"></div>
              <button class="cancel" type="button" hidden></button>
            </div>
            <div class="drawer transcript-drawer" hidden>
              <div class="cfg-row">
                <span class="cfg-label format-label"></span>
                <div class="format-group" role="group">
                  <button class="format-option" type="button" data-format="txt" aria-pressed="false">TXT</button>
                  <button class="format-option" type="button" data-format="vtt" aria-pressed="false">VTT</button>
                  <button class="format-option" type="button" data-format="json" aria-pressed="false">JSON</button>
                </div>
              </div>
              <div class="cfg-row">
                <span class="cfg-label split-label"></span>
                <div class="seg-group split-group" role="group">
                  <button class="seg-option split-option" type="button" data-split="single" aria-pressed="true"></button>
                  <button class="seg-option split-option" type="button" data-split="speaker" aria-pressed="false"></button>
                </div>
              </div>
            </div>
            <button class="collection-action partial-export" type="button" hidden></button>
            <button class="collection-action scroll-export" type="button" hidden></button>
            <div class="progress" hidden data-mode="determinate"><div class="progress-fill"></div></div>
          </section>
          <section class="row audio-row" data-open="false" data-ready="false" data-state="idle" hidden>
            <div class="row-main">
              <button class="row-toggle audio-toggle" type="button" aria-expanded="false">
                <svg class="chev" width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true"><path d="M3.25 2L6.75 5L3.25 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span class="dot" aria-hidden="true"></span>
                <span class="row-name audio-name"></span>
                <span class="row-badge audio-badge"></span>
              </button>
              <button class="audio" type="button" data-ready="false" hidden>
                <span class="audio-icon" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M2.5 6.5v3M5.5 4v8M8.5 2.5v11M11.5 5v6M14 7v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                <span class="spinner" aria-hidden="true"></span>
                <span class="audio-label"></span>
              </button>
            </div>
            <div class="row-sub">
              <div class="audio-status" role="status" aria-live="polite" data-state="idle"></div>
              <button class="audio-cancel" type="button" hidden></button>
            </div>
            <div class="drawer audio-drawer" hidden>
              <div class="cfg-row">
                <span class="cfg-label audio-format-label"></span>
                <div class="seg-group audio-format-group" role="group">
                  <button class="seg-option audio-format-option" type="button" data-audio-format="m4a" aria-pressed="true">M4A</button>
                  <button class="seg-option audio-format-option" type="button" data-audio-format="wav" aria-pressed="false">WAV</button>
                </div>
              </div>
              <div class="cfg-row">
                <span class="cfg-label audio-parallel-label"></span>
                <div class="seg-group audio-concurrency-group" role="group">
                  <button class="seg-option audio-concurrency-option" type="button" data-concurrency="4" aria-pressed="false">4</button>
                  <button class="seg-option audio-concurrency-option" type="button" data-concurrency="6" aria-pressed="true">6</button>
                  <button class="seg-option audio-concurrency-option" type="button" data-concurrency="8" aria-pressed="false">8</button>
                </div>
              </div>
              <div class="cfg-row audio-spec-row" hidden>
                <span class="cfg-label audio-stream-label"></span>
                <span class="cfg-value audio-spec"></span>
              </div>
            </div>
            <div class="progress audio-progress" hidden data-mode="determinate"><div class="progress-fill audio-progress-fill"></div></div>
          </section>
        </div>
        <button class="expand" type="button" hidden aria-expanded="false">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.5 3A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17h9a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 14.5 3h-9ZM6.5 7h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1 0-1.5Zm0 3h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1 0-1.5Zm0 3h4.5a.75.75 0 0 1 0 1.5H6.5a.75.75 0 0 1 0-1.5Z" fill="currentColor"/></svg>
        </button>
      </div>`;
    const q = (s) => shadow.querySelector(s);
    const ui = state.ui = {
      host, shadow, panel: q('.panel'), dock: q('.dock'), dockTitle: q('.dock-title'),
      dragHandle: q('.drag-handle'), collapseButton: q('.collapse'), expandButton: q('.expand'),
      transcriptRow: q('.transcript-row'), transcriptToggle: q('.transcript-toggle'), transcriptName: q('.transcript-name'),
      transcriptBadge: q('.transcript-badge'), transcriptDrawer: q('.transcript-drawer'),
      formatLabel: q('.format-label'), formatGroup: q('.format-group'), formatButtons: [...shadow.querySelectorAll('.format-option')],
      splitLabel: q('.split-label'), splitButtons: [...shadow.querySelectorAll('.split-option')],
      exportButton: q('.export'), exportLabel: q('.export-label'), cancelButton: q('.cancel'),
      partialButton: q('.partial-export'), scrollButton: q('.scroll-export'),
      progress: q('.progress'), progressFill: q('.progress-fill'), status: q('.status'),
      audioRow: q('.audio-row'), audioToggle: q('.audio-toggle'), audioName: q('.audio-name'),
      audioBadge: q('.audio-badge'), audioDrawer: q('.audio-drawer'),
      audioFormatLabel: q('.audio-format-label'), audioFormatButtons: [...shadow.querySelectorAll('.audio-format-option')],
      audioParallelLabel: q('.audio-parallel-label'), audioConcurrencyButtons: [...shadow.querySelectorAll('.audio-concurrency-option')],
      audioStreamLabel: q('.audio-stream-label'), audioSpecRow: q('.audio-spec-row'), audioSpec: q('.audio-spec'),
      audioButton: q('.audio'), audioLabel: q('.audio-label'), audioCancelButton: q('.audio-cancel'),
      audioProgress: q('.audio-progress'), audioProgressFill: q('.audio-progress-fill'), audioStatus: q('.audio-status'),
      busy: false,
    };

    const toggleConfig = (name) => {
      state.openConfig = state.openConfig === name ? '' : name;
      syncConfigUi(ui);
      clampPanelPosition(ui);
    };
    ui.transcriptToggle.addEventListener('click', () => toggleConfig('transcript'));
    ui.audioToggle.addEventListener('click', () => toggleConfig('audio'));
    ui.cancelButton.addEventListener('click', () => state.controller?.abort());
    ui.audioCancelButton.addEventListener('click', () => state.controller?.abort());
    ui.exportButton.addEventListener('click', () => exportTranscript());
    ui.audioButton.addEventListener('click', exportAudio);
    ui.scrollButton.addEventListener('click', () => exportTranscript(true));
    ui.partialButton.addEventListener('click', exportPartialTranscript);
    ui.formatButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const format = button.dataset.format;
        if (!EXPORT_FORMATS.includes(format)) return;
        const current = normalizeExportFormats(state.exportFormats);
        const exists = current.includes(format);
        if (exists && current.length <= 1) return;
        state.exportFormats = normalizeExportFormats(exists ? current.filter((item) => item !== format) : [...current, format]);
        writeSetting('exportFormats', state.exportFormats);
        syncConfigUi(ui);
      });
    });
    ui.splitButtons.forEach((button) => {
      button.addEventListener('click', () => {
        state.splitBySpeaker = button.dataset.split === 'speaker';
        writeSetting('splitBySpeaker', state.splitBySpeaker);
        syncConfigUi(ui);
      });
    });
    ui.audioFormatButtons.forEach((button) => {
      button.addEventListener('click', () => {
        if (!AUDIO_FORMATS.includes(button.dataset.audioFormat)) return;
        state.audioFormat = button.dataset.audioFormat;
        writeSetting('audioFormat', state.audioFormat);
        syncConfigUi(ui);
      });
    });
    ui.audioConcurrencyButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const value = Number(button.dataset.concurrency);
        if (!AUDIO_CONCURRENCIES.includes(value)) return;
        state.audioConcurrency = value;
        writeSetting('audioConcurrency', state.audioConcurrency);
        syncConfigUi(ui);
      });
    });
    ui.collapseButton.addEventListener('click', () => { state.collapsed = true; applyCollapsedState(ui); });
    ui.expandButton.addEventListener('click', () => { state.collapsed = false; applyCollapsedState(ui); });
    attachDrag(ui.dragHandle, ui);
    attachDrag(ui.expandButton, ui, { suppressClickOnDrag: true });
    if (!globalThis.window?.__teamsTranscriptExporterResizeBound) {
      globalThis.window?.addEventListener('resize', () => clampPanelPosition(state.ui));
      if (globalThis.window) globalThis.window.__teamsTranscriptExporterResizeBound = true;
    }

    updateUiText();
    applyCollapsedState(ui);
    return ui;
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
        if (/videomanifest/i.test(requestUrl)) {
          const reqHeaders = args[1]?.headers || (typeof request === 'object' ? request?.headers : null);
          try { inspectAudioManifestResponse(requestUrl, reqHeaders, response.clone()).catch(() => {}); } catch (_) { /* preserve the page response */ }
        }
        return response;
      };
      pageWindow.__teamsTranscriptExporterFetchPatched = true;
    }
    const xhrPrototype = pageWindow?.XMLHttpRequest?.prototype;
    if (xhrPrototype && !xhrPrototype.__teamsTranscriptExporterPatched) {
      const originalOpen = xhrPrototype.open; const originalSend = xhrPrototype.send;
      const originalSetRequestHeader = xhrPrototype.setRequestHeader;
      if (typeof originalSetRequestHeader === 'function') {
        xhrPrototype.setRequestHeader = function (name, value) {
          if (!this.__teamsTranscriptExporterHeaders) this.__teamsTranscriptExporterHeaders = {};
          this.__teamsTranscriptExporterHeaders[String(name || '')] = String(value || '');
          return originalSetRequestHeader.call(this, name, value);
        };
      }
      xhrPrototype.open = function (method, url, ...args) {
        this.__teamsTranscriptExporterUrl = String(url || '');
        this.__teamsTranscriptExporterContext = syncContext();
        return originalOpen.call(this, method, url, ...args);
      };
      xhrPrototype.send = function (...args) {
        this.addEventListener('load', () => {
          const requestUrl = this.__teamsTranscriptExporterUrl || '';
          if (/videomanifest/i.test(requestUrl)) {
            try { recordAudioManifest(requestUrl, this.__teamsTranscriptExporterHeaders, this.responseText); } catch (_) { /* unrelated media response */ }
          }
          if (!/transcript|caption|\/media\b/i.test(requestUrl)) return;
          try {
            const contentType = this.responseType === 'json' ? '' : this.getResponseHeader?.('content-type') || '';
            if (contentType && !/json|vtt|text\/plain/i.test(contentType)) return;
            const payload = this.responseType === 'json' ? this.response
              : parseTranscriptText(this.responseText, contentType);
            inspectTranscriptPayload(payload, this.__teamsTranscriptExporterContext, requestUrl);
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
    const streamPage = /\/stream\.aspx$/i.test(document.location.pathname);
    if (!state.transcriptUrl && !state.nativePayload && !scroller && !state.ui && !streamPage) return;
    const ui = ensureUi(); if (!ui) return;
    ui.panel.dataset.theme = detectPageTheme();
    syncAudioUi(ui, streamPage);
    if (localPanelOnly()) {
      state.nativePayload = null; state.nativePayloadUrl = ''; state.transcriptUrl = '';
      if (!readablePanel(scroller)) {
        const hadPrepared = Boolean(state.prepared);
        state.prepared = null; clearPartialExport(); ui.scrollButton.hidden = true;
        ui.panel.dataset.transcriptReady = ui.transcriptRow.dataset.ready = 'false';
        if (!ui.busy && (hadPrepared || !ui.status.textContent)) setStatus(ui, t('noTranscript'), 'warn');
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
      ui.panel.dataset.transcriptReady = ui.transcriptRow.dataset.ready = 'true';
      if (previous?.result !== prepared) {
        const speakers = countSpeakers(prepared.entries);
        const readyText = speakers ? `${t('ready', { count: prepared.expectedCount })} · ${t('speakers', { count: speakers })}` : t('ready', { count: prepared.expectedCount });
        setStatus(ui, readyText, 'success');
      }
    } else if (previous) {
      ui.panel.dataset.transcriptReady = ui.transcriptRow.dataset.ready = 'false';
      setStatus(ui, '');
    }
  }
  function scheduleInstall() {
    if (state.installTimer) return;
    state.installTimer = setTimeout(() => { state.installTimer = 0; install(); }, 250);
  }
  function bootstrap() {
    const savedFormats = readSetting('exportFormats', null);
    const legacyFormat = savedFormats === null ? readSetting('exportFormat', 'txt') : null;
    state.exportFormats = normalizeExportFormats(savedFormats ?? legacyFormat);
    state.splitBySpeaker = Boolean(readSetting('splitBySpeaker', false));
    const savedAudioFormat = readSetting('audioFormat', 'm4a');
    state.audioFormat = AUDIO_FORMATS.includes(savedAudioFormat) ? savedAudioFormat : 'm4a';
    const savedConcurrency = Number(readSetting('audioConcurrency', 6));
    state.audioConcurrency = AUDIO_CONCURRENCIES.includes(savedConcurrency) ? savedConcurrency : 6;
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
    parseAudioManifest, audioTemplateUrl, importAudioKey, decryptAudioSegment, readHeaderValue, pageAudioKey,
    countSpeakers, buildExportFiles, encodeWav,
  };
});
