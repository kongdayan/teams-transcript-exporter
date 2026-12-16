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
  const BUNDLE_RESOURCES = ['transcript', 'audio'];
  const HISTORY_LIMIT = 300;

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
      bundle: 'One-Click Export',
      bundleTitle: 'Export selected items together',
      bundleExporting: 'Exporting bundle…',
      bundleDone: 'All exported',
      bundleReexport: 'Click to re-export',
      bundleSelectHint: 'Select items above to export',
      bundleSelectTitle: 'Include in one-click export',
      bundleSkipped: 'Skipped unready: {items}',
      bundleNothingReady: 'Open the transcript or play the recording first.',
      exportedBadge: 'Exported',
      video: 'Video',
      autoLabel: 'Auto',
      autoTitle: 'Auto-detect unexported meetings',
      autoPrompt: 'Not exported yet: {items}',
      autoNow: 'Export now',
      dismiss: 'Skip',
      history: 'History',
      historyBack: 'Back',
      historySearch: 'Filter meetings…',
      historyEmpty: 'No export history yet.',
      historyClear: 'Clear',
      historyClearConfirm: 'Confirm?',
      historyCurrent: 'Current',
      historyDelete: 'Remove record',
      markManual: 'Already downloaded? Mark as manual',
      manualBadge: 'Manual',
      bundleManualDone: 'Marked as manual',
      modeScript: 'Script',
      modeManual: 'Manual',
      modeMixed: 'Mixed',
      historyOpenPage: 'Table view',
      historyCopy: 'Copy',
      historyCopyAi: 'Copy for AI',
      historyCopied: 'Copied',
      historyExportTxt: 'Export TXT',
      historyExportCsv: 'Export CSV',
      filterAll: 'All',
      colMeeting: 'Meeting',
      colTime: 'Exported At',
      colMode: 'Mode',
      pageSubtitle: 'Local export ledger · Copy Markdown table for AI or export TXT / CSV',
      statTotal: 'Meetings',
      statManual: 'Manual',
      themeToggle: 'Theme',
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
      bundle: '一键导出',
      bundleTitle: '按勾选方案一键导出上方所选项目',
      bundleExporting: '正在一键导出…',
      bundleDone: '本场已全部导出',
      bundleReexport: '点击重新导出',
      bundleSelectHint: '请先勾选上方要导出的项目',
      bundleSelectTitle: '纳入一键导出',
      bundleSkipped: '未就绪已跳过：{items}',
      bundleNothingReady: '请先打开文字记录面板或播放录音加载音频。',
      exportedBadge: '已导出',
      video: '视频',
      autoLabel: '自动',
      autoTitle: '自动检测未导出会议',
      autoPrompt: '尚未导出：{items}',
      autoNow: '立即一键导出',
      dismiss: '忽略',
      history: '导出记录',
      historyBack: '返回',
      historySearch: '搜索已导出会议…',
      historyEmpty: '暂无导出记录。',
      historyClear: '清空',
      historyClearConfirm: '确认清空?',
      historyCurrent: '当前',
      historyDelete: '删除此记录',
      markManual: '已自行下载？标记为手动完成',
      manualBadge: '手动完成',
      bundleManualDone: '已标记为手动完成',
      modeScript: '脚本',
      modeManual: '手动',
      modeMixed: '混合',
      historyOpenPage: '完整表格页',
      historyCopy: '复制',
      historyCopyAi: '一键复制 (AI)',
      historyCopied: '已复制',
      historyExportTxt: '导出 TXT',
      historyExportCsv: '导出 CSV',
      filterAll: '全部',
      colMeeting: '会议标题',
      colTime: '导出时间',
      colMode: '方式',
      pageSubtitle: '本地导出台账 · 一键复制 Markdown 表格给 AI 或导出 TXT / CSV',
      statTotal: '已记录会议',
      statManual: '手动标记',
      themeToggle: '切换主题',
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
      bundle: 'Export en un clic',
      bundleTitle: 'Exporter ensemble les éléments cochés',
      bundleExporting: 'Export groupé…',
      bundleDone: 'Tout exporté',
      bundleReexport: 'Cliquer pour réexporter',
      bundleSelectHint: 'Sélectionnez au moins un élément',
      bundleSelectTitle: 'Inclure dans l’export groupé',
      bundleSkipped: 'Non prêt ignoré : {items}',
      bundleNothingReady: 'Ouvrez la transcription ou lancez la lecture.',
      exportedBadge: 'Exporté',
      video: 'Vidéo',
      autoLabel: 'Auto',
      autoTitle: 'Détection auto des réunions non exportées',
      autoPrompt: 'Non exporté : {items}',
      autoNow: 'Exporter maintenant',
      dismiss: 'Ignorer',
      history: 'Historique',
      historyBack: 'Retour',
      historySearch: 'Filtrer les réunions…',
      historyEmpty: 'Aucun historique.',
      historyClear: 'Effacer',
      historyClearConfirm: 'Confirmer ?',
      historyCurrent: 'Actuelle',
      historyDelete: 'Supprimer',
      markManual: 'Déjà téléchargé ? Marquer manuel',
      manualBadge: 'Manuel',
      bundleManualDone: 'Marqué manuellement',
      modeScript: 'Script',
      modeManual: 'Manuel',
      modeMixed: 'Mixte',
      historyOpenPage: 'Vue tableau',
      historyCopy: 'Copier',
      historyCopyAi: 'Copier pour IA',
      historyCopied: 'Copié',
      historyExportTxt: 'Exporter TXT',
      historyExportCsv: 'Exporter CSV',
      filterAll: 'Tout',
      colMeeting: 'Réunion',
      colTime: 'Exporté le',
      colMode: 'Mode',
      pageSubtitle: 'Journal local · Copier le tableau pour IA ou exporter en TXT / CSV',
      statTotal: 'Réunions',
      statManual: 'Manuels',
      themeToggle: 'Thème',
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
      bundle: 'Kombi-Export',
      bundleTitle: 'Ausgewählte Elemente zusammen exportieren',
      bundleExporting: 'Kombi-Export…',
      bundleDone: 'Alles exportiert',
      bundleReexport: 'Erneut exportieren',
      bundleSelectHint: 'Oben Elemente auswählen',
      bundleSelectTitle: 'In Kombi-Export einschließen',
      bundleSkipped: 'Nicht bereit übersprungen: {items}',
      bundleNothingReady: 'Öffnen Sie das Transkript oder starten Sie die Aufnahme.',
      exportedBadge: 'Exportiert',
      video: 'Video',
      autoLabel: 'Auto',
      autoTitle: 'Nicht exportierte Besprechungen automatisch erkennen',
      autoPrompt: 'Noch nicht exportiert: {items}',
      autoNow: 'Jetzt exportieren',
      dismiss: 'Später',
      history: 'Verlauf',
      historyBack: 'Zurück',
      historySearch: 'Besprechungen filtern…',
      historyEmpty: 'Noch kein Verlauf.',
      historyClear: 'Leeren',
      historyClearConfirm: 'Sicher?',
      historyCurrent: 'Aktuell',
      historyDelete: 'Eintrag löschen',
      markManual: 'Bereits geladen? Als manuell markieren',
      manualBadge: 'Manuell',
      bundleManualDone: 'Manuell markiert',
      modeScript: 'Skript',
      modeManual: 'Manuell',
      modeMixed: 'Gemischt',
      historyOpenPage: 'Tabellenseite',
      historyCopy: 'Kopieren',
      historyCopyAi: 'Für KI kopieren',
      historyCopied: 'Kopiert',
      historyExportTxt: 'TXT exportieren',
      historyExportCsv: 'CSV exportieren',
      filterAll: 'Alle',
      colMeeting: 'Besprechung',
      colTime: 'Exportiert am',
      colMode: 'Modus',
      pageSubtitle: 'Lokales Protokoll · Tabelle für KI kopieren oder als TXT / CSV exportieren',
      statTotal: 'Besprechungen',
      statManual: 'Manuell',
      themeToggle: 'Design',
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
      bundle: '원클릭 내보내기',
      bundleTitle: '선택한 항목을 한 번에 내보내기',
      bundleExporting: '일괄 내보내는 중…',
      bundleDone: '모두 내보냄',
      bundleReexport: '다시 내보내기',
      bundleSelectHint: '위 항목을 선택해 주세요',
      bundleSelectTitle: '원클릭 내보내기에 포함',
      bundleSkipped: '미준비 건너뜀: {items}',
      bundleNothingReady: '먼저 대본을 열거나 녹음을 재생해 주세요.',
      exportedBadge: '내보냄',
      video: '동영상',
      autoLabel: '자동',
      autoTitle: '미내보내기 회의 자동 감지',
      autoPrompt: '미내보내기: {items}',
      autoNow: '지금 일괄 내보내기',
      dismiss: '무시',
      history: '내보내기 기록',
      historyBack: '뒤로',
      historySearch: '회의 검색…',
      historyEmpty: '내보내기 기록이 없습니다.',
      historyClear: '비우기',
      historyClearConfirm: '확인?',
      historyCurrent: '현재',
      historyDelete: '기록 삭제',
      markManual: '이미 다운로드함? 수동 완료 표시',
      manualBadge: '수동',
      bundleManualDone: '수동 완료로 표시됨',
      modeScript: '스크립트',
      modeManual: '수동',
      modeMixed: '혼합',
      historyOpenPage: '전체 표 보기',
      historyCopy: '복사',
      historyCopyAi: 'AI용 복사',
      historyCopied: '복사됨',
      historyExportTxt: 'TXT 내보내기',
      historyExportCsv: 'CSV 내보내기',
      filterAll: '전체',
      colMeeting: '회의 제목',
      colTime: '내보낸 시간',
      colMode: '방식',
      pageSubtitle: '로컬 내보내기 기록 · AI용 마크다운 복사 및 TXT / CSV 내보내기',
      statTotal: '기록된 회의',
      statManual: '수동 표시',
      themeToggle: '테마',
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
      bundle: '一括出力',
      bundleTitle: '選択した項目をまとめて出力',
      bundleExporting: '一括出力中…',
      bundleDone: 'すべて出力済み',
      bundleReexport: '再出力',
      bundleSelectHint: '上の項目を選択してください',
      bundleSelectTitle: '一括出力に含める',
      bundleSkipped: '未準備のためスキップ: {items}',
      bundleNothingReady: '先に文字起こしを開くか録画を再生してください。',
      exportedBadge: '出力済',
      video: '動画',
      autoLabel: '自動',
      autoTitle: '未出力の会議を自動検知',
      autoPrompt: '未出力: {items}',
      autoNow: '今すぐ一括出力',
      dismiss: '無視',
      history: '出力履歴',
      historyBack: '戻る',
      historySearch: '会議を検索…',
      historyEmpty: '出力履歴はまだありません。',
      historyClear: '消去',
      historyClearConfirm: '確認?',
      historyCurrent: '現在',
      historyDelete: '履歴を削除',
      markManual: 'すでに保存済み？手動完了にする',
      manualBadge: '手動',
      bundleManualDone: '手動出力済み',
      modeScript: 'スクリプト',
      modeManual: '手動',
      modeMixed: '混在',
      historyOpenPage: '一覧ページ',
      historyCopy: 'コピー',
      historyCopyAi: 'AI用にコピー',
      historyCopied: 'コピー済',
      historyExportTxt: 'TXT 出力',
      historyExportCsv: 'CSV 出力',
      filterAll: 'すべて',
      colMeeting: '会議名',
      colTime: '出力日時',
      colMode: '方式',
      pageSubtitle: 'ローカル出力台帳 · AI 用 Markdown コピーや TXT / CSV 出力に対応',
      statTotal: '記録会議',
      statManual: '手動マーク',
      themeToggle: 'テーマ',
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
    bundleResources: ['transcript', 'audio'],
    autoExport: true,
    history: {},
    historyOpen: false,
    historyQuery: '',
    clearConfirm: false,
    dismissedPrompts: new Set(),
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
  function normalizeBundleResources(value) {
    const list = Array.isArray(value) ? value : (typeof value === 'string' ? [value] : []);
    const normalized = BUNDLE_RESOURCES.filter((item) => list.includes(item));
    return normalized.length ? normalized : [...BUNDLE_RESOURCES];
  }
  function normalizeHistory(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const entries = Object.entries(raw).filter(([k, v]) => typeof k === 'string' && k && v && typeof v === 'object')
      .sort((a, b) => String(b[1].updatedAt || '').localeCompare(String(a[1].updatedAt || '')))
      .slice(0, HISTORY_LIMIT);
    return Object.fromEntries(entries);
  }
  function normalizeTitleKey(raw) {
    const cleaned = cleanText(raw).replace(/\.mp4$/i, '').replace(/\s+[|–—-]\s+Microsoft Teams.*$/i, '').toLowerCase();
    return cleaned && !/^microsoft teams$|^teams-transcript$/.test(cleaned) ? cleaned : '';
  }
  function meetingRecordKey(doc = document) {
    const href = doc?.location?.href || '';
    try {
      const url = new URL(href);
      const id = url.searchParams.get('id') || url.searchParams.get('UniqueId') || url.searchParams.get('uniqueId') || '';
      if (/\/(?:stream|xplatplugins)\.aspx$/i.test(url.pathname) || id) return `stream:${url.hostname}${url.pathname}?${id}`;
      const thread = href.match(/19:meeting_[a-zA-Z0-9_-]+@thread\.v2/i)?.[0] || url.searchParams.get('meetingId') || url.searchParams.get('threadId') || '';
      if (thread) return `teams:${thread}`;
      const titleKey = normalizeTitleKey(doc?.title);
      return `teams:${url.hostname}${url.pathname}#${titleKey || 'unknown'}`;
    } catch (_) {
      return `teams:${normalizeTitleKey(doc?.title) || 'unknown'}`;
    }
  }
  function findHistoryRecord(history, key, title = '') {
    if (!history || typeof history !== 'object') return null;
    if (key && history[key]) return history[key];
    const norm = normalizeTitleKey(title);
    if (!norm || norm.length < 4) return null;
    let best = null;
    for (const item of Object.values(history)) {
      if (item && normalizeTitleKey(item.title || item.normTitle) === norm) {
        if (!best || String(item.updatedAt || '') > String(best.updatedAt || '')) best = item;
      }
    }
    return best;
  }
  function formatHistoryTime(iso, full = false) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    const mdhm = `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    return full ? `${d.getFullYear()}-${mdhm}` : mdhm;
  }
  function recordMode(item) {
    const res = item?.resources || {};
    const doneList = ['transcript', 'audio', 'video'].map((k) => res[k]).filter((r) => r?.done);
    if (!doneList.length) return '';
    if (doneList.every((r) => r.manual)) return 'manual';
    if (doneList.some((r) => r.manual)) return 'mixed';
    return 'script';
  }
  function recordMeetingExport(kind, meta = {}) {
    const key = meetingRecordKey();
    const title = meetingTitle().replace(/\.mp4$/i, '');
    const latest = normalizeHistory(readSetting('exportHistory', state.history));
    const existing = findHistoryRecord(latest, key, title);
    const targetKey = existing?.key || key;
    const now = new Date().toISOString();
    const prevRes = existing?.resources || {};
    latest[targetKey] = {
      key: targetKey,
      title: title || existing?.title || 'Meeting',
      normTitle: normalizeTitleKey(title || existing?.title),
      updatedAt: now,
      resources: {
        transcript: prevRes.transcript || { done: false },
        audio: prevRes.audio || { done: false },
        video: prevRes.video || { done: false },
        [kind]: { done: true, manual: false, at: now, ...meta },
      },
    };
    state.history = normalizeHistory(latest);
    writeSetting('exportHistory', state.history);
    if (state.ui) {
      syncBundleUi(state.ui);
      if (state.historyOpen) renderHistoryList(state.ui);
    }
    return state.history[targetKey];
  }
  function markMeetingManual(kinds = ['transcript', 'audio', 'video']) {
    const key = meetingRecordKey();
    const title = meetingTitle().replace(/\.mp4$/i, '');
    const latest = normalizeHistory(readSetting('exportHistory', state.history));
    const existing = findHistoryRecord(latest, key, title);
    const targetKey = existing?.key || key;
    const now = new Date().toISOString();
    const prevRes = existing?.resources || {};
    const nextRes = {};
    for (const k of ['transcript', 'audio', 'video']) {
      if (prevRes[k]?.done) nextRes[k] = prevRes[k];
      else if (kinds.includes(k)) nextRes[k] = { done: true, manual: true, at: now };
      else nextRes[k] = { done: false };
    }
    latest[targetKey] = {
      key: targetKey,
      title: title || existing?.title || 'Meeting',
      normTitle: normalizeTitleKey(title || existing?.title),
      updatedAt: now,
      resources: nextRes,
    };
    state.history = normalizeHistory(latest);
    writeSetting('exportHistory', state.history);
    if (state.ui) {
      syncBundleUi(state.ui);
      if (state.historyOpen) renderHistoryList(state.ui);
    }
    return state.history[targetKey];
  }
  function modeLabel(mode) {
    if (mode === 'manual') return t('modeManual');
    if (mode === 'mixed') return t('modeMixed');
    if (mode === 'script') return t('modeScript');
    return '—';
  }
  function formatResourceCell(entry, kind) {
    if (!entry?.done) return '—';
    if (entry.manual) return `✓ ${t('modeManual')}`;
    if (kind === 'transcript') {
      const fmts = Array.isArray(entry.formats) && entry.formats.length ? entry.formats.map((f) => String(f).toUpperCase()).join('+') : '';
      const cnt = entry.count ? `(${entry.count})` : '';
      return ['✓', fmts || t('exportedBadge'), cnt].filter(Boolean).join(' ');
    }
    if (kind === 'audio') {
      const fmt = entry.format ? String(entry.format).toUpperCase() : '';
      const dur = entry.durationMs ? `(${formatDuration(entry.durationMs)})` : '';
      return ['✓', fmt || t('exportedBadge'), dur].filter(Boolean).join(' ');
    }
    return `✓ ${t('exportedBadge')}`;
  }
  function sortedHistoryItems(history = state.history, { query = '', mode = 'all' } = {}) {
    const q = cleanText(query).toLowerCase();
    return Object.values(history || {})
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      .filter((item) => {
        if (q && !String(item.title || '').toLowerCase().includes(q)) return false;
        if (mode === 'manual') { const m = recordMode(item); return m === 'manual' || m === 'mixed'; }
        if (mode === 'script') { const m = recordMode(item); return m === 'script' || m === 'mixed'; }
        return true;
      });
  }
  function buildHistoryTxt(items) {
    const list = Array.isArray(items) ? items : [];
    const esc = (v) => String(v || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const lines = [
      `# ${t('dockTitle')} · ${t('history')} (${list.length})`,
      `${t('colTime')}: ${formatHistoryTime(new Date().toISOString(), true)}`,
      '',
      `| # | ${t('colMeeting')} | ${t('colTime')} | ${t('transcript')} | ${t('audio')} | ${t('video')} | ${t('colMode')} |`,
      '| --- | --- | --- | --- | --- | --- | --- |',
    ];
    list.forEach((item, index) => {
      const res = item.resources || {};
      lines.push(`| ${index + 1} | ${esc(item.title || 'Meeting')} | ${formatHistoryTime(item.updatedAt, true) || '—'} | ${esc(formatResourceCell(res.transcript, 'transcript'))} | ${esc(formatResourceCell(res.audio, 'audio'))} | ${esc(formatResourceCell(res.video, 'video'))} | ${esc(modeLabel(recordMode(item)))} |`);
    });
    return `${lines.join('\n')}\n`;
  }
  function escapeCsvCell(value) {
    let text = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[,"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }
  function buildHistoryCsv(items) {
    const list = Array.isArray(items) ? items : [];
    const header = ['#', t('colMeeting'), t('colTime'), t('transcript'), t('audio'), t('video'), t('colMode')];
    const rows = [header.map(escapeCsvCell).join(',')];
    list.forEach((item, index) => {
      const res = item.resources || {};
      rows.push([
        index + 1,
        item.title || 'Meeting',
        formatHistoryTime(item.updatedAt, true),
        formatResourceCell(res.transcript, 'transcript'),
        formatResourceCell(res.audio, 'audio'),
        formatResourceCell(res.video, 'video'),
        modeLabel(recordMode(item)),
      ].map(escapeCsvCell).join(','));
    });
    return `${rows.join('\n')}\n`;
  }
  async function copyPlainText(text, targetWin = globalThis.window) {
    try {
      if (targetWin?.navigator?.clipboard?.writeText) {
        await targetWin.navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) { /* fall back to textarea copy */ }
    try {
      const doc = targetWin?.document || document;
      const area = doc.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      doc.body.appendChild(area);
      area.select();
      const ok = Boolean(doc.execCommand?.('copy'));
      area.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }
  function exportHistoryFile(format, items, targetDoc = document) {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'csv') downloadFile(`teams-export-history-${stamp}.csv`, buildHistoryCsv(items), 'text/csv', targetDoc);
    else downloadFile(`teams-export-history-${stamp}.txt`, buildHistoryTxt(items), 'text/plain', targetDoc);
  }
  function deleteHistoryRecord(key) {
    const latest = normalizeHistory(readSetting('exportHistory', state.history));
    delete latest[key];
    state.history = latest;
    writeSetting('exportHistory', state.history);
    if (state.ui) {
      syncBundleUi(state.ui);
      if (state.historyOpen) renderHistoryList(state.ui);
    }
  }
  function clearExportHistory() {
    state.history = {};
    state.clearConfirm = false;
    writeSetting('exportHistory', {});
    if (state.ui) {
      syncBundleUi(state.ui);
      renderHistoryList(state.ui);
    }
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
        setBundleStatus(state.ui, '');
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
  function downloadFile(filename, content, mimeType, targetDoc = document) {
    const parts = mimeType === 'application/json' || String(content).startsWith('\uFEFF') ? [content] : ['\uFEFF', content];
    const win = targetDoc?.defaultView || globalThis;
    const BlobCtor = win.Blob || Blob;
    const UrlApi = win.URL || URL;
    const url = UrlApi.createObjectURL(new BlobCtor(parts, { type: `${mimeType};charset=utf-8` }));
    const link = targetDoc.createElement('a'); link.href = url; link.download = filename; link.style.display = 'none';
    targetDoc.body.appendChild(link); link.click(); link.remove(); setTimeout(() => UrlApi.revokeObjectURL(url), 30000);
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
  function setBundleStatus(ui, text, variant = 'idle') {
    if (!ui) return;
    ui.bundleStatus.textContent = text;
    ui.bundleStatus.dataset.state = text ? variant : 'idle';
    if (ui.panel.dataset.task === 'bundle') {
      ui.bundleStatusRow.hidden = true;
      if (text) ui.bundlePlanSummary.textContent = text;
    } else {
      ui.bundleStatusRow.hidden = !text;
    }
  }
  function setProgress(ui, count, total, target = 'transcript') {
    if (!ui) return;
    if (!ui.busy) {
      ui.progress.hidden = ui.audioProgress.hidden = ui.bundleProgress.hidden = true;
      ui.progressFill.style.width = ui.audioProgressFill.style.width = ui.bundleProgressFill.style.width = '0%';
      ui.progress.dataset.mode = ui.audioProgress.dataset.mode = ui.bundleProgress.dataset.mode = 'determinate';
      ui.panel.style.setProperty('--pct', '0%');
      return;
    }
    const bar = target === 'audio' ? ui.audioProgress : target === 'bundle' ? ui.bundleProgress : ui.progress;
    const fill = target === 'audio' ? ui.audioProgressFill : target === 'bundle' ? ui.bundleProgressFill : ui.progressFill;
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
    ui.exportButton.disabled = ui.audioButton.disabled = ui.bundleButton.disabled = ui.partialButton.disabled = ui.scrollButton.disabled = busy;
    ui.autoToggle.disabled = ui.markManualButton.disabled = busy;
    [...ui.rowSelectButtons, ...ui.formatButtons, ...ui.splitButtons, ...ui.audioFormatButtons, ...ui.audioConcurrencyButtons].forEach((b) => { b.disabled = busy; });
    ui.cancelButton.hidden = task !== 'transcript';
    ui.audioCancelButton.hidden = task !== 'audio';
    ui.bundleCancelButton.hidden = task !== 'bundle';
    ui.exportLabel.textContent = task === 'transcript' ? t('exporting') : t('export');
    if (task === 'bundle') {
      ui.bundleLabel.textContent = t('bundleExporting');
      ui.bundleStatusRow.hidden = true;
    }
    if (busy) {
      ui.bundlePrompt.hidden = true;
      ui.bundleFooter.dataset.prompt = 'false';
    }
  }
  function transcriptIsReady() {
    return Boolean(state.prepared || state.nativePayload || state.transcriptUrl);
  }
  function audioIsReady() {
    return Boolean(state.audio && state.audio.key === pageAudioKey() && state.audio.supported !== false);
  }
  function formatBundleSummary(resources) {
    const parts = [];
    if (resources.includes('transcript')) {
      const fmts = normalizeExportFormats(state.exportFormats).map((f) => f.toUpperCase()).join('+');
      const desc = state.splitBySpeaker ? `${fmts} · ${t('splitSpeaker')}` : fmts;
      parts.push(`${t('transcript')} (${desc})`);
    }
    if (resources.includes('audio')) {
      parts.push(`${t('audio')} (${state.audioFormat.toUpperCase()})`);
    }
    return parts.join(' + ');
  }
  function syncBundleUi(ui) {
    if (!ui) return;
    const key = meetingRecordKey();
    const record = findHistoryRecord(state.history, key, meetingTitle());
    const res = record?.resources || {};
    const marks = { transcript: Boolean(res.transcript?.done), audio: Boolean(res.audio?.done), video: Boolean(res.video?.done) };
    const tManual = Boolean(res.transcript?.done && res.transcript?.manual);
    const aManual = Boolean(res.audio?.done && res.audio?.manual);
    ui.transcriptRow.dataset.exported = marks.transcript ? 'true' : 'false';
    ui.transcriptDone.hidden = !marks.transcript;
    ui.transcriptDone.dataset.manual = tManual ? 'true' : 'false';
    ui.transcriptDone.textContent = `✓ ${tManual ? t('manualBadge') : t('exportedBadge')}`;
    ui.audioRow.dataset.exported = marks.audio ? 'true' : 'false';
    ui.audioDone.hidden = !marks.audio;
    ui.audioDone.dataset.manual = aManual ? 'true' : 'false';
    ui.audioDone.textContent = `✓ ${aManual ? t('manualBadge') : t('exportedBadge')}`;

    const selected = normalizeBundleResources(state.bundleResources);
    const hasAudio = !ui.audioRow.hidden;
    const visibleSelected = selected.filter((k) => k === 'transcript' || hasAudio);
    const allSelectedDone = Boolean(visibleSelected.length && visibleSelected.every((k) => marks[k]));
    const allSelectedManual = Boolean(allSelectedDone && visibleSelected.every((k) => res[k]?.manual));
    const count = Object.keys(state.history || {}).length;
    ui.historyCount.textContent = count ? String(count) : '';
    ui.historyCount.hidden = !count;

    const missingReady = [];
    if (visibleSelected.includes('transcript') && transcriptIsReady() && !marks.transcript) missingReady.push('transcript');
    if (visibleSelected.includes('audio') && audioIsReady() && !marks.audio) missingReady.push('audio');
    const shouldPrompt = Boolean(state.autoExport && !ui.busy && missingReady.length && !state.dismissedPrompts.has(key));
    ui.bundlePrompt.hidden = !shouldPrompt;
    ui.bundleFooter.dataset.prompt = shouldPrompt ? 'true' : 'false';
    ui.bundleFooter.dataset.done = allSelectedDone ? 'true' : 'false';
    ui.bundleFooter.dataset.manual = allSelectedManual ? 'true' : 'false';
    ui.panel.dataset.prompt = shouldPrompt ? 'true' : 'false';
    ui.markManualButton.hidden = Boolean(ui.busy || allSelectedDone);
    if (shouldPrompt) {
      const names = missingReady.map((k) => (k === 'transcript' ? t('transcript') : t('audio'))).join(' · ');
      ui.bundlePromptText.textContent = t('autoPrompt', { items: names });
    }
    if (!ui.busy) {
      ui.bundleButton.disabled = !visibleSelected.length;
      if (!visibleSelected.length) {
        ui.bundleLabel.textContent = t('bundle');
        ui.bundlePlanSummary.textContent = t('bundleSelectHint');
      } else if (shouldPrompt) {
        ui.bundleLabel.textContent = t('autoNow');
        ui.bundlePlanSummary.textContent = formatBundleSummary(missingReady);
      } else if (allSelectedDone) {
        ui.bundleLabel.textContent = allSelectedManual ? t('bundleManualDone') : t('bundleDone');
        ui.bundlePlanSummary.textContent = `${formatBundleSummary(visibleSelected)} · ${t('bundleReexport')}`;
      } else {
        ui.bundleLabel.textContent = t('bundle');
        ui.bundlePlanSummary.textContent = formatBundleSummary(visibleSelected);
      }
    }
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
    syncBundleUi(ui);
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
  async function runTranscriptExport(ui, signal, allowScroll = false, progressTarget = 'transcript') {
    const formats = normalizeExportFormats(state.exportFormats); const context = syncContext();
    setStatus(ui, t('collecting', { count: 0 }), 'busy');
    const result = await loadEntries((count, total) => {
      setStatus(ui, document.hidden ? t('backgroundCollection') : t('collecting', { count: `${count}${total ? ` / ${total}` : ''}` }), document.hidden ? 'warn' : 'busy');
      setProgress(ui, count, total, progressTarget);
    }, signal, (hidden) => {
      if (hidden) setStatus(ui, t('backgroundCollection'), 'warn');
      else setStatus(ui, t('collecting', { count: '…' }), 'busy');
    }, allowScroll);
    if (signal.aborted) throw new Error(t('cancelled'));
    if (pageContext() !== context) throw new Error(t('switched'));
    if (!result) {
      ui.scrollButton.hidden = false; setStatus(ui, t('scrollHint'), 'warn'); return null;
    }
    if (!result.entries.length) throw new Error(t('noTranscript'));
    const basename = `${meetingTitle()}-${new Date().toISOString().replace(/[:.]/g, '-')}${result.complete ? '' : '-unverified'}`;
    const unknown = t('unknownSpeaker');
    const files = buildExportFiles(result, formats, basename, unknown, state.splitBySpeaker);
    for (let i = 0; i < files.length; i++) {
      if (i > 0) await abortableDelay(120, signal);
      if (signal.aborted) throw cancelledError();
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
    recordMeetingExport('transcript', { formats, split: state.splitBySpeaker, count });
    return { count, formats };
  }

  async function exportTranscript(allowScroll = false) {
    const ui = ensureUi(); if (!ui || ui.busy) return;
    const context = syncContext();
    clearPartialExport();
    ui.scrollButton.hidden = true;
    setBusy(ui, 'transcript');
    state.controller = new AbortController();
    setProgress(ui, 0, 0, 'transcript');
    const releaseWakeLock = acquireWakeLock();
    try {
      await runTranscriptExport(ui, state.controller.signal, allowScroll, 'transcript');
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
      syncBundleUi(ui);
    }
  }

  async function runAudioExport(ui, userSignal, progressTarget = 'audio') {
    const audioKey = pageAudioKey(), runCtrl = new AbortController();
    const onAbort = () => runCtrl.abort(cancelledError());
    userSignal.addEventListener('abort', onAbort, { once: true });
    if (userSignal.aborted) onAbort();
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
            setProgress(ui, done, total, progressTarget);
            if (progressTarget === 'bundle') setBundleStatus(ui, `${t('audioDownloading', { done, total })} (${Math.round((done / total) * 100)}%)`, 'busy');
          }
        }
        if (signal.aborted) throw userSignal.aborted ? cancelledError() : (signal.reason || cancelledError());
      };
      await Promise.all(Array.from({ length: Math.min(concurrency, total) }, worker));
      if (userSignal.aborted) throw cancelledError();
      if (pageAudioKey() !== audioKey) throw new Error(t('switched'));
      const base = `${meetingTitle().replace(/\.mp4$/i, '')}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
      if (format === 'wav') {
        setAudioStatus(ui, t('audioConverting'), 'busy');
        if (progressTarget === 'bundle') setBundleStatus(ui, t('audioConverting'), 'busy');
        const wavBlob = await transcodeToWav([initPlain, ...parts]);
        if (userSignal.aborted) throw cancelledError();
        downloadBlob(`${base}.wav`, wavBlob);
      } else {
        downloadBlob(`${base}.m4a`, new Blob([initPlain, ...parts], { type: 'audio/mp4' }));
      }
      setAudioStatus(ui, `${t('audioExported')} (${format.toUpperCase()})`, 'success');
      recordMeetingExport('audio', { format, durationMs: manifest.durationMs });
      return { format, durationMs: manifest.durationMs };
    } catch (error) {
      runCtrl.abort(error);
      throw error;
    } finally {
      runCtrl.abort(); userSignal.removeEventListener('abort', onAbort);
    }
  }

  async function exportAudio() {
    const ui = ensureUi(); if (!ui || ui.busy) return;
    syncContext();
    const userCtrl = new AbortController();
    setBusy(ui, 'audio'); state.controller = userCtrl; setProgress(ui, 0, 0, 'audio');
    const releaseWakeLock = acquireWakeLock();
    try {
      await runAudioExport(ui, userCtrl.signal, 'audio');
    } catch (error) {
      setAudioStatus(ui, t('exportFailed', { message: error?.message || String(error) }), 'error');
    } finally {
      await releaseWakeLock(); setBusy(ui, ''); setProgress(ui, 0, 0, 'audio'); state.controller = null;
      syncBundleUi(ui);
    }
  }

  async function exportBundle({ onlyMissing = false } = {}) {
    const ui = ensureUi(); if (!ui || ui.busy) return;
    syncContext();
    setBundleStatus(ui, '');
    const key = meetingRecordKey();
    const record = findHistoryRecord(state.history, key, meetingTitle());
    const res = record?.resources || {};
    const selected = normalizeBundleResources(state.bundleResources);
    const hasAudio = !ui.audioRow.hidden;
    const visibleSelected = selected.filter((k) => k === 'transcript' || hasAudio);
    const wanted = onlyMissing ? visibleSelected.filter((k) => !res[k]?.done) : visibleSelected;
    const scroller = findScroller(document);
    const canTranscript = transcriptIsReady() || (!localPanelOnly() && Boolean(scroller)) || readablePanel(scroller);
    const canAudio = hasAudio && audioIsReady();
    const plan = []; const skipped = [];
    if (wanted.includes('transcript')) { if (canTranscript) plan.push('transcript'); else skipped.push(t('transcript')); }
    if (wanted.includes('audio')) { if (canAudio) plan.push('audio'); else skipped.push(t('audio')); }
    if (!plan.length) { setBundleStatus(ui, t('bundleNothingReady'), 'warn'); return; }

    clearPartialExport();
    ui.scrollButton.hidden = true;
    const userCtrl = new AbortController();
    setBusy(ui, 'bundle'); state.controller = userCtrl; setProgress(ui, 0, 0, 'bundle');
    setBundleStatus(ui, formatBundleSummary(plan), 'busy');
    const releaseWakeLock = acquireWakeLock();
    let exportedCount = 0;
    try {
      for (let i = 0; i < plan.length; i++) {
        if (i > 0) await abortableDelay(180, userCtrl.signal);
        if (userCtrl.signal.aborted) throw cancelledError();
        if (plan[i] === 'transcript') {
          setBundleStatus(ui, `${t('transcript')}…`, 'busy');
          const r = await runTranscriptExport(ui, userCtrl.signal, false, 'bundle');
          if (r) exportedCount++;
          else skipped.push(t('transcript'));
        } else if (plan[i] === 'audio') {
          setBundleStatus(ui, `${t('audio')}…`, 'busy');
          await runAudioExport(ui, userCtrl.signal, 'bundle');
          exportedCount++;
        }
      }
      if (!exportedCount) setBundleStatus(ui, t('bundleNothingReady'), 'warn');
      else if (skipped.length) setBundleStatus(ui, `${t('bundleDone')} · ${t('bundleSkipped', { items: skipped.join(', ') })}`, 'warn');
      else setBundleStatus(ui, '');
    } catch (error) {
      setBundleStatus(ui, t('exportFailed', { message: error?.message || String(error) }), 'error');
    } finally {
      await releaseWakeLock(); setBusy(ui, ''); setProgress(ui, 0, 0, 'bundle'); state.controller = null;
      ui.bundleStatusRow.hidden = !ui.bundleStatus.textContent;
      syncBundleUi(ui);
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
    const bundleSet = new Set(normalizeBundleResources(state.bundleResources));
    const tSel = bundleSet.has('transcript');
    const aSel = bundleSet.has('audio');
    ui.transcriptRow.dataset.selected = tSel ? 'true' : 'false';
    ui.audioRow.dataset.selected = aSel ? 'true' : 'false';
    ui.rowSelectButtons.forEach((b) => { b.setAttribute('aria-pressed', bundleSet.has(b.dataset.res) ? 'true' : 'false'); });
    ui.autoToggle.dataset.active = state.autoExport ? 'true' : 'false';
    ui.autoToggle.setAttribute('aria-pressed', state.autoExport ? 'true' : 'false');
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
    syncBundleUi(ui);
  }

  function renderHistoryList(ui) {
    if (!ui) return;
    const list = ui.historyList;
    list.textContent = '';
    const currentKey = meetingRecordKey();
    const currentRec = findHistoryRecord(state.history, currentKey, meetingTitle());
    const allCount = Object.keys(state.history || {}).length;
    const items = sortedHistoryItems(state.history, { query: state.historyQuery });
    ui.historyClear.hidden = !allCount;
    ui.historyClear.textContent = state.clearConfirm ? t('historyClearConfirm') : t('historyClear');
    ui.historyClear.dataset.confirm = state.clearConfirm ? 'true' : 'false';
    ui.historyCopyButton.disabled = ui.historyTxtButton.disabled = ui.historyCsvButton.disabled = !items.length;
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'hist-empty';
      empty.textContent = t('historyEmpty');
      list.appendChild(empty);
      return;
    }
    for (const item of items) {
      const card = document.createElement('div');
      card.className = 'hist-item';
      const isCurrent = Boolean(currentRec && currentRec.key === item.key);
      if (isCurrent) card.dataset.current = 'true';
      const top = document.createElement('div');
      top.className = 'hist-top';
      const titleEl = document.createElement('span');
      titleEl.className = 'hist-title';
      titleEl.textContent = item.title || 'Meeting';
      titleEl.title = titleEl.textContent;
      top.appendChild(titleEl);
      const mode = recordMode(item);
      if (mode === 'manual' || mode === 'mixed') {
        const badge = document.createElement('span');
        badge.className = 'hist-mode';
        badge.dataset.mode = mode;
        badge.textContent = modeLabel(mode);
        top.appendChild(badge);
      }
      if (isCurrent) {
        const cur = document.createElement('span');
        cur.className = 'hist-cur';
        cur.textContent = t('historyCurrent');
        top.appendChild(cur);
      }
      const del = document.createElement('button');
      del.className = 'hist-del';
      del.type = 'button';
      del.textContent = '×';
      setTip(del, t('historyDelete'));
      del.addEventListener('click', () => deleteHistoryRecord(item.key));
      top.appendChild(del);
      const bot = document.createElement('div');
      bot.className = 'hist-bot';
      const time = document.createElement('span');
      time.className = 'hist-time';
      time.textContent = formatHistoryTime(item.updatedAt);
      bot.appendChild(time);
      const chips = document.createElement('span');
      chips.className = 'hist-chips';
      const res = item.resources || {};
      for (const [k, label] of [['transcript', t('transcript')], ['audio', t('audio')], ['video', t('video')]]) {
        const done = Boolean(res[k]?.done);
        const chip = document.createElement('span');
        chip.className = 'res-chip';
        chip.dataset.done = done ? 'true' : 'false';
        if (done && res[k]?.manual) chip.dataset.manual = 'true';
        chip.textContent = `${done ? '✓' : '○'} ${label}`;
        chips.appendChild(chip);
      }
      bot.appendChild(chips);
      card.append(top, bot);
      list.appendChild(card);
    }
  }

  function renderHistoryPageDocument(doc, targetWin = doc?.defaultView || globalThis.window) {
    if (!doc) return null;
    state.history = normalizeHistory(readSetting('exportHistory', state.history));
    let theme = detectPageTheme();
    let query = '';
    let modeFilter = 'all';
    doc.title = `${t('dockTitle')} · ${t('history')}`;
    if (doc.head) doc.head.textContent = '';
    if (doc.body) doc.body.textContent = '';
    const meta = doc.createElement('meta');
    meta.setAttribute('charset', 'utf-8');
    const style = doc.createElement('style');
    style.textContent = `
      :root {
        --bg: #f4f6fb; --surface: #ffffff; --surface-alt: #f8f9fc; --border: rgba(15, 23, 42, 0.10);
        --text: #181a24; --muted: #5d6475; --brand: #5b5fc7; --brand-hover: #4c50b5;
        --ok: #0a6c53; --ok-bg: rgba(14, 122, 95, 0.10); --ok-bd: rgba(14, 122, 95, 0.28);
        --man: #9a5b00; --man-bg: rgba(245, 158, 11, 0.12); --man-bd: rgba(217, 119, 6, 0.30);
        --mix: #4c50b8; --mix-bg: rgba(91, 95, 199, 0.11); --mix-bd: rgba(91, 95, 199, 0.30);
        --hover: rgba(91, 95, 199, 0.045); --cur: rgba(91, 95, 199, 0.075);
        --shadow: 0 1px 3px rgba(15, 23, 42, 0.05), 0 8px 24px rgba(15, 23, 42, 0.05);
      }
      [data-theme="dark"] {
        --bg: #111218; --surface: #191b24; --surface-alt: #20232f; --border: rgba(255, 255, 255, 0.10);
        --text: #f3f4f8; --muted: #98a0b3; --brand: #6c70df; --brand-hover: #7c80ea;
        --ok: #3ecf9c; --ok-bg: rgba(62, 207, 156, 0.13); --ok-bd: rgba(62, 207, 156, 0.34);
        --man: #f5c542; --man-bg: rgba(245, 197, 66, 0.13); --man-bd: rgba(245, 197, 66, 0.34);
        --mix: #c7cafc; --mix-bg: rgba(91, 95, 199, 0.22); --mix-bd: rgba(139, 143, 247, 0.40);
        --hover: rgba(255, 255, 255, 0.035); --cur: rgba(91, 95, 199, 0.13);
        --shadow: 0 2px 6px rgba(0, 0, 0, 0.28), 0 14px 32px rgba(0, 0, 0, 0.26);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0; min-height: 100vh; background: var(--bg); color: var(--text);
        font: 500 14px/1.5 "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .wrap { max-width: 1080px; margin: 0 auto; padding: 28px 24px 48px; display: flex; flex-direction: column; gap: 18px; }
      .top { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
      .brand-box { display: flex; align-items: center; gap: 12px; }
      .logo {
        width: 38px; height: 38px; border-radius: 11px; background: linear-gradient(135deg, #6468d8 0%, #4b4fb6 100%);
        color: #fff; display: inline-flex; align-items: center; justify-content: center; font-weight: 700; font-size: 16px;
        box-shadow: 0 4px 14px rgba(91, 95, 199, 0.32); flex: 0 0 auto;
      }
      h1 { margin: 0; font-size: 21px; font-weight: 700; letter-spacing: -0.015em; }
      .sub { margin: 2px 0 0; font-size: 13px; color: var(--muted); }
      .stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
      .stat {
        background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px;
        box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 4px;
      }
      .stat-label { font-size: 12px; color: var(--muted); font-weight: 600; }
      .stat-val { font-size: 26px; font-weight: 700; line-height: 1.15; font-variant-numeric: tabular-nums; }
      .stat-val[data-tone="ok"] { color: var(--ok); }
      .stat-val[data-tone="man"] { color: var(--man); }
      .card {
        background: var(--surface); border: 1px solid var(--border); border-radius: 14px;
        box-shadow: var(--shadow); overflow: hidden; display: flex; flex-direction: column;
      }
      .toolbar {
        display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
        padding: 14px 16px; border-bottom: 1px solid var(--border); background: var(--surface-alt);
      }
      .tool-left, .tool-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .search {
        height: 34px; min-width: 220px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--border);
        background: var(--surface); color: var(--text); font: inherit; font-size: 13px;
      }
      .search:focus { outline: 2px solid var(--brand); outline-offset: 0; }
      .seg {
        display: inline-flex; padding: 2px; gap: 2px; border-radius: 8px;
        border: 1px solid var(--border); background: var(--surface);
      }
      .btn {
        height: 34px; padding: 0 13px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface);
        color: var(--text); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap;
        transition: background-color 120ms ease, border-color 120ms ease, filter 120ms ease;
      }
      .btn:hover:not(:disabled) { background: var(--hover); }
      .btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .btn-seg { height: 28px; padding: 0 10px; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--muted); font-size: 12.5px; }
      .btn-seg[aria-pressed="true"] { background: var(--mix-bg); border-color: var(--mix-bd); color: var(--mix); }
      .btn-primary { background: var(--brand); border-color: transparent; color: #fff; box-shadow: 0 2px 8px rgba(91, 95, 199, 0.28); }
      .btn-primary:hover:not(:disabled) { background: var(--brand-hover); }
      .btn-primary[data-copied="true"] { background: var(--ok); }
      .table-wrap { width: 100%; overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; text-align: left; }
      th {
        padding: 11px 14px; font-size: 12px; font-weight: 600; color: var(--muted); white-space: nowrap;
        border-bottom: 1px solid var(--border); background: var(--surface-alt);
      }
      td { padding: 12px 14px; font-size: 13.5px; border-bottom: 1px solid var(--border); vertical-align: middle; }
      tbody tr:last-child td { border-bottom: none; }
      tbody tr:hover { background: var(--hover); }
      tbody tr[data-current="true"] { background: var(--cur); }
      .num { width: 46px; color: var(--muted); font-variant-numeric: tabular-nums; font-size: 12.5px; }
      .title-cell { font-weight: 600; max-width: 340px; }
      .title-row { display: flex; align-items: center; gap: 7px; }
      .time-cell { white-space: nowrap; color: var(--muted); font-variant-numeric: tabular-nums; font-size: 13px; }
      .pill {
        display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 6px;
        font-size: 12px; font-weight: 600; white-space: nowrap; border: 1px solid transparent;
      }
      .pill[data-kind="script"] { background: var(--ok-bg); border-color: var(--ok-bd); color: var(--ok); }
      .pill[data-kind="manual"] { background: var(--man-bg); border-color: var(--man-bd); color: var(--man); }
      .pill[data-kind="mixed"] { background: var(--mix-bg); border-color: var(--mix-bd); color: var(--mix); }
      .pill[data-kind="cur"] { background: var(--mix-bg); border-color: var(--mix-bd); color: var(--mix); font-size: 11px; padding: 1px 6px; }
      .muted { color: var(--muted); opacity: 0.65; }
      .del-btn {
        width: 26px; height: 26px; padding: 0; border-radius: 6px; border: 1px solid transparent;
        background: transparent; color: var(--muted); font-size: 16px; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .del-btn:hover { background: rgba(239, 68, 68, 0.12); color: #dc2626; }
      .empty { padding: 48px 16px; text-align: center; color: var(--muted); font-size: 14px; }
      @media (max-width: 720px) { .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } .search { min-width: 0; flex: 1 1 160px; } }
    `;
    doc.head.append(meta, style);
    doc.documentElement.dataset.theme = theme;

    const el = (tag, cls, text = '') => {
      const node = doc.createElement(tag);
      if (cls) node.className = cls;
      if (text) node.textContent = text;
      return node;
    };

    const wrap = el('div', 'wrap');
    const top = el('header', 'top');
    const brandBox = el('div', 'brand-box');
    const logo = el('div', 'logo', 'T');
    const titles = el('div');
    titles.append(el('h1', '', `${t('dockTitle')} · ${t('history')}`), el('p', 'sub', t('pageSubtitle')));
    brandBox.append(logo, titles);
    const themeBtn = el('button', 'btn theme-btn', t('themeToggle'));
    themeBtn.type = 'button';
    themeBtn.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      doc.documentElement.dataset.theme = theme;
    });
    top.append(brandBox, themeBtn);

    const stats = el('section', 'stats');
    const statEls = {};
    for (const [key, label, tone] of [
      ['total', t('statTotal'), ''], ['transcript', t('transcript'), 'ok'],
      ['audio', t('audio'), 'ok'], ['manual', t('statManual'), 'man'],
    ]) {
      const box = el('div', 'stat');
      const val = el('div', 'stat-val', '0');
      if (tone) val.dataset.tone = tone;
      box.append(el('div', 'stat-label', label), val);
      stats.appendChild(box);
      statEls[key] = val;
    }

    const card = el('section', 'card');
    const toolbar = el('div', 'toolbar');
    const left = el('div', 'tool-left');
    const search = el('input', 'search');
    search.type = 'search';
    search.placeholder = t('historySearch');
    const seg = el('div', 'seg');
    const filterButtons = [
      ['all', t('filterAll')], ['script', t('modeScript')], ['manual', t('modeManual')],
    ].map(([val, label]) => {
      const b = el('button', 'btn btn-seg', label);
      b.type = 'button';
      b.dataset.filter = val;
      b.setAttribute('aria-pressed', val === 'all' ? 'true' : 'false');
      seg.appendChild(b);
      return b;
    });
    left.append(search, seg);

    const right = el('div', 'tool-right');
    const copyBtn = el('button', 'btn btn-primary page-copy', t('historyCopyAi'));
    copyBtn.type = 'button';
    const txtBtn = el('button', 'btn page-txt', t('historyExportTxt'));
    txtBtn.type = 'button';
    const csvBtn = el('button', 'btn page-csv', t('historyExportCsv'));
    csvBtn.type = 'button';
    right.append(copyBtn, txtBtn, csvBtn);
    toolbar.append(left, right);

    const tableWrap = el('div', 'table-wrap');
    const table = el('table');
    const thead = el('thead');
    const headRow = el('tr');
    for (const col of ['#', t('colMeeting'), t('colTime'), t('transcript'), t('audio'), t('video'), t('colMode'), '']) {
      headRow.appendChild(el('th', '', col));
    }
    thead.appendChild(headRow);
    const tbody = el('tbody');
    table.append(thead, tbody);
    tableWrap.appendChild(table);
    card.append(toolbar, tableWrap);
    wrap.append(top, stats, card);
    doc.body.appendChild(wrap);

    const renderTable = () => {
      state.history = normalizeHistory(readSetting('exportHistory', state.history));
      const all = sortedHistoryItems(state.history);
      statEls.total.textContent = String(all.length);
      statEls.transcript.textContent = String(all.filter((i) => i.resources?.transcript?.done).length);
      statEls.audio.textContent = String(all.filter((i) => i.resources?.audio?.done).length);
      statEls.manual.textContent = String(all.filter((i) => { const m = recordMode(i); return m === 'manual' || m === 'mixed'; }).length);

      const items = sortedHistoryItems(state.history, { query, mode: modeFilter });
      copyBtn.disabled = txtBtn.disabled = csvBtn.disabled = !items.length;
      tbody.textContent = '';
      if (!items.length) {
        const tr = el('tr');
        const td = el('td', 'empty', t('historyEmpty'));
        td.colSpan = 8;
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
      }
      const curRec = findHistoryRecord(state.history, meetingRecordKey(), meetingTitle());
      items.forEach((item, idx) => {
        const tr = el('tr');
        const isCurrent = Boolean(curRec && curRec.key === item.key);
        if (isCurrent) tr.dataset.current = 'true';
        tr.appendChild(el('td', 'num', String(idx + 1)));
        const titleTd = el('td', 'title-cell');
        const titleRow = el('div', 'title-row');
        titleRow.appendChild(el('span', '', item.title || 'Meeting'));
        if (isCurrent) {
          const curPill = el('span', 'pill', t('historyCurrent'));
          curPill.dataset.kind = 'cur';
          titleRow.appendChild(curPill);
        }
        titleTd.appendChild(titleRow);
        tr.appendChild(titleTd);
        tr.appendChild(el('td', 'time-cell', formatHistoryTime(item.updatedAt, true) || '—'));
        const res = item.resources || {};
        for (const kind of ['transcript', 'audio', 'video']) {
          const td = el('td');
          const entry = res[kind];
          if (entry?.done) {
            const pill = el('span', 'pill', formatResourceCell(entry, kind));
            pill.dataset.kind = entry.manual ? 'manual' : 'script';
            td.appendChild(pill);
          } else {
            td.appendChild(el('span', 'muted', '—'));
          }
          tr.appendChild(td);
        }
        const modeTd = el('td');
        const m = recordMode(item);
        if (m) {
          const pill = el('span', 'pill', modeLabel(m));
          pill.dataset.kind = m;
          modeTd.appendChild(pill);
        } else {
          modeTd.appendChild(el('span', 'muted', '—'));
        }
        tr.appendChild(modeTd);
        const actTd = el('td');
        const del = el('button', 'del-btn', '×');
        del.type = 'button';
        setTip(del, t('historyDelete'));
        del.addEventListener('click', () => { deleteHistoryRecord(item.key); renderTable(); });
        actTd.appendChild(del);
        tr.appendChild(actTd);
        tbody.appendChild(tr);
      });
    };

    search.addEventListener('input', () => { query = search.value; renderTable(); });
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        modeFilter = btn.dataset.filter;
        filterButtons.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        renderTable();
      });
    });
    copyBtn.addEventListener('click', async () => {
      const items = sortedHistoryItems(state.history, { query, mode: modeFilter });
      if (!items.length) return;
      const ok = await copyPlainText(buildHistoryTxt(items), targetWin);
      if (ok) {
        copyBtn.dataset.copied = 'true';
        copyBtn.textContent = `✓ ${t('historyCopied')}`;
        setTimeout(() => { copyBtn.dataset.copied = 'false'; copyBtn.textContent = t('historyCopyAi'); }, 1800);
      }
    });
    txtBtn.addEventListener('click', () => exportHistoryFile('txt', sortedHistoryItems(state.history, { query, mode: modeFilter }), doc));
    csvBtn.addEventListener('click', () => exportHistoryFile('csv', sortedHistoryItems(state.history, { query, mode: modeFilter }), doc));

    renderTable();
    return { renderTable };
  }

  function openHistoryPage() {
    const popup = globalThis.window?.open?.('', '_blank');
    if (popup?.document) {
      renderHistoryPageDocument(popup.document, popup);
      popup.focus?.();
      return popup;
    }
    exportHistoryFile('txt', sortedHistoryItems(state.history));
    return null;
  }

  function syncHistoryView(ui) {
    if (!ui) return;
    ui.rowsView.hidden = state.historyOpen;
    ui.historyView.hidden = !state.historyOpen;
    ui.historyToggle.dataset.active = state.historyOpen ? 'true' : 'false';
    ui.historyToggle.setAttribute('aria-pressed', state.historyOpen ? 'true' : 'false');
    ui.dockTitle.textContent = state.historyOpen ? t('history') : t('dockTitle');
    if (state.historyOpen) {
      state.history = normalizeHistory(readSetting('exportHistory', state.history));
      renderHistoryList(ui);
    } else {
      state.clearConfirm = false;
    }
    clampPanelPosition(ui);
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
    ui.dockTitle.textContent = state.historyOpen ? t('history') : t('dockTitle');
    ui.autoToggleLabel.textContent = t('autoLabel');
    setTip(ui.autoToggle, t('autoTitle'));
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
    setTip(ui.bundleButton, t('bundleTitle'));
    ui.bundlePromptSkip.textContent = t('dismiss');
    ui.markManualButton.textContent = `✓ ${t('markManual')}`;
    syncAudioUi(ui, /\/stream\.aspx$/i.test(document.location.pathname));
    ui.cancelButton.textContent = t('cancel');
    ui.audioCancelButton.textContent = t('cancel');
    ui.bundleCancelButton.textContent = t('cancel');
    ui.partialButton.textContent = t('exportPartial');
    ui.scrollButton.textContent = t('scrollAction');
    ui.historySearch.placeholder = t('historySearch');
    ui.historyOpenButton.textContent = `↗ ${t('historyOpenPage')}`;
    ui.historyCopyButton.textContent = t('historyCopy');
    ui.historyTxtButton.textContent = 'TXT';
    ui.historyCsvButton.textContent = 'CSV';
    setTip(ui.historyCopyButton, t('historyCopyAi'));
    setTip(ui.historyTxtButton, t('historyExportTxt'));
    setTip(ui.historyCsvButton, t('historyExportCsv'));
    setTip(ui.historyToggle, state.historyOpen ? t('historyBack') : t('history'));
    setTip(ui.formatGroup, t('formatTitle'));
    setTip(ui.transcriptToggle, `${t('transcript')} · ${t('configToggle')}`);
    setTip(ui.audioToggle, `${t('audio')} · ${t('configToggle')}`);
    ui.rowSelectButtons.forEach((b) => {
      const name = b.dataset.res === 'transcript' ? t('transcript') : t('audio');
      setTip(b, `${name} · ${t('bundleSelectTitle')}`);
    });
    setTip(ui.dragHandle, t('dragTitle'));
    setTip(ui.collapseButton, t('collapseTitle'));
    setTip(ui.expandButton, t('expandTitle'));
    ui.panel.setAttribute('aria-label', t('appName'));
    syncConfigUi(ui);
    if (state.historyOpen) renderHistoryList(ui);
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
          --sec-brand-bg: rgba(91, 95, 199, 0.17); --sec-brand-border: rgba(139, 143, 247, 0.34); --sec-brand-text: #c9ccff;
          --row-sel-bg: rgba(91, 95, 199, 0.085); --footer-bg: rgba(255, 255, 255, 0.032);
          --audio: #3ecf9c; --audio-bg: rgba(62, 207, 156, 0.13); --audio-border: rgba(62, 207, 156, 0.36);
          --bg: rgba(28, 28, 32, 0.92); --bg-drawer: rgba(255, 255, 255, 0.04);
          --bg-control: rgba(255, 255, 255, 0.075); --bg-hover: rgba(255, 255, 255, 0.13);
          --border: rgba(255, 255, 255, 0.11); --specular: rgba(255, 255, 255, 0.14);
          --text: #f5f5f7; --text-muted: #9e9eab;
          --shadow: 0 12px 32px rgba(0, 0, 0, 0.40), 0 2px 6px rgba(0, 0, 0, 0.24);
          --ok: #3ecf9c; --warn: #f5c542; --err: #f4717a;
          position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; display: flex; flex-direction: column;
          width: min(364px, calc(100vw - 24px)); border: 1px solid var(--border); border-radius: 14px; background: var(--bg);
          backdrop-filter: blur(20px) saturate(150%); -webkit-backdrop-filter: blur(20px) saturate(150%);
          box-shadow: var(--shadow), inset 0 1px 0 var(--specular); color: var(--text); overflow: hidden;
          font: 500 13px/1.35 "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .panel[data-theme="light"] {
          --sec-brand-bg: rgba(91, 95, 199, 0.10); --sec-brand-border: rgba(91, 95, 199, 0.28); --sec-brand-text: #4c50b8;
          --row-sel-bg: rgba(91, 95, 199, 0.055); --footer-bg: rgba(91, 95, 199, 0.025);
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
        .panel[data-collapsed="true"][data-audio-ready="true"][data-busy="false"]::after,
        .panel[data-collapsed="true"][data-prompt="true"][data-busy="false"]::after {
          content: ""; position: absolute; top: 0; right: 0; width: 9px; height: 9px; border-radius: 999px;
          background: var(--audio); box-shadow: 0 0 0 2px var(--bg); pointer-events: none;
        }
        .panel[data-collapsed="true"][data-prompt="true"][data-busy="false"]::after { background: #f59e0b; }
        .dock { display: flex; flex-direction: column; }
        .head { display: flex; align-items: center; gap: 4px; padding: 5px 6px; border-bottom: 1px solid var(--border); }
        .auto-toggle {
          display: inline-flex; align-items: center; justify-content: center; gap: 5px; flex: 0 0 auto;
          height: 26px; padding: 0 8px; border-radius: 7px; background: transparent; color: var(--text-muted);
          font-size: 11.5px; font-weight: 600; white-space: nowrap;
        }
        .auto-toggle:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
        .auto-toggle[data-active="true"] { background: var(--sec-brand-bg); color: var(--sec-brand-text); }
        .auto-toggle:disabled { opacity: 0.5; cursor: not-allowed; }
        .auto-dot { width: 6px; height: 6px; border-radius: 999px; border: 1.5px solid currentColor; box-sizing: border-box; opacity: 0.7; }
        .auto-toggle[data-active="true"] .auto-dot { background: var(--ok); border-color: var(--ok); opacity: 1; }
        .history-toggle {
          display: inline-flex; align-items: center; justify-content: center; gap: 4px; flex: 0 0 auto;
          height: 26px; padding: 0 7px; border-radius: 7px; background: transparent; color: var(--text-muted); font-size: 11.5px; font-weight: 600;
        }
        .history-toggle:hover, .history-toggle[data-active="true"] { background: var(--bg-hover); color: var(--text); }
        .history-count { font-variant-numeric: tabular-nums; }
        .drag-handle {
          flex: 1 1 auto; min-width: 0; height: 26px; padding: 0 6px; gap: 7px; border-radius: 7px;
          display: inline-flex; align-items: center; justify-content: flex-start;
          background: transparent; color: var(--text-muted); cursor: grab; touch-action: none; user-select: none;
        }
        .drag-handle:hover, .collapse:hover { background: var(--bg-hover); color: var(--text); }
        .dock-title { font-size: 12px; font-weight: 600; letter-spacing: 0.01em; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .panel[data-dragging="true"] { transition: none !important; user-select: none; }
        .panel[data-dragging="true"] .drag-handle, .panel[data-dragging="true"] .expand { cursor: grabbing; }
        .row {
          display: flex; flex-direction: column; position: relative;
          transition: background-color 140ms ease, box-shadow 140ms ease;
        }
        .row + .row { border-top: 1px solid var(--border); }
        .row[data-selected="true"] { background: var(--row-sel-bg); box-shadow: inset 3px 0 0 var(--brand); }
        .row[data-selected="false"] .row-toggle, .row[data-selected="false"] .row-sub { opacity: 0.45; filter: saturate(0.2); }
        .row[data-selected="false"]:hover .row-toggle, .row[data-selected="false"]:hover .row-sub { opacity: 0.78; filter: saturate(0.6); }
        .row[data-selected="false"] .export, .row[data-selected="false"] .audio { opacity: 0.68; }
        .row[data-selected="false"] .export:hover:not(:disabled), .row[data-selected="false"] .audio:hover:not(:disabled) { opacity: 1; }
        .row-main { display: flex; align-items: center; gap: 6px; padding: 9px 10px 4px 10px; }
        .row-select {
          width: 20px; height: 20px; padding: 0; border-radius: 999px; flex: 0 0 auto;
          display: inline-flex; align-items: center; justify-content: center;
          background: transparent; border: 1.5px solid var(--text-muted); color: transparent; opacity: 0.68;
        }
        .row-select:hover:not(:disabled) { border-color: var(--brand); opacity: 1; background: rgba(91, 95, 199, 0.12); }
        .row-select[aria-pressed="true"] {
          background: var(--brand); border-color: var(--brand); color: #fff; opacity: 1;
          box-shadow: 0 1px 4px rgba(91, 95, 199, 0.35);
        }
        .row-select:disabled { opacity: 0.62; cursor: not-allowed; }
        .row-toggle {
          flex: 1 1 auto; min-width: 0; height: 28px; padding: 0 6px; gap: 6px; border-radius: 7px;
          display: inline-flex; align-items: center; justify-content: flex-start; background: transparent; color: var(--text); text-align: left;
          transition: background-color 120ms ease, opacity 140ms ease, filter 140ms ease;
        }
        .row-toggle:hover { background: var(--bg-hover); }
        .chev { flex: 0 0 auto; color: var(--text-muted); transition: transform 140ms ease; }
        .row[data-open="true"] .chev { transform: rotate(90deg); color: var(--text); }
        .row-name { font-size: 13.5px; font-weight: 600; white-space: nowrap; }
        .row-badge {
          font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: 5px;
          background: var(--bg-control); color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 120px;
        }
        .done-pill {
          font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: 5px; flex: 0 0 auto;
          background: var(--audio-bg); border: 1px solid var(--audio-border); color: var(--audio); white-space: nowrap;
        }
        .done-pill[data-manual="true"] {
          background: rgba(245, 158, 11, 0.14); border-color: rgba(217, 119, 6, 0.34); color: var(--warn);
        }
        .row-sub {
          display: flex; align-items: center; gap: 7px; padding: 0 10px 9px 42px; min-height: 20px;
          transition: opacity 140ms ease, filter 140ms ease;
        }
        .status-dot { width: 7px; height: 7px; border-radius: 999px; flex: 0 0 auto; border: 1.5px solid var(--text-muted); opacity: 0.55; box-sizing: border-box; }
        .transcript-row[data-ready="true"] .status-dot, .transcript-row[data-state="success"] .status-dot { border-color: var(--ok); background: var(--ok); opacity: 1; }
        .audio-row[data-ready="true"] .status-dot, .audio-row[data-state="success"] .status-dot { border-color: var(--audio); background: var(--audio); opacity: 1; }
        .row[data-state="warn"] .status-dot { border-color: var(--warn); background: var(--warn); opacity: 1; }
        .row[data-state="error"] .status-dot { border-color: var(--err); background: var(--err); opacity: 1; }
        .status, .audio-status {
          flex: 1 1 auto; min-width: 0; font-size: 12.5px; font-weight: 400; line-height: 1.45;
          font-variant-numeric: tabular-nums; color: var(--text-muted);
        }
        .status:empty::before, .audio-status:empty::before { content: attr(data-placeholder); color: var(--text-muted); opacity: 0.8; }
        .status[data-state="busy"], .audio-status[data-state="busy"] { color: var(--text); }
        .status[data-state="success"], .audio-status[data-state="success"] { color: var(--ok); }
        .status[data-state="warn"], .audio-status[data-state="warn"] { color: var(--warn); }
        .status[data-state="error"], .audio-status[data-state="error"] { color: var(--err); }
        .drawer { display: flex; flex-direction: column; gap: 7px; margin: 0 10px 9px; padding: 8px 10px; border-radius: 9px; background: var(--bg-drawer); border: 1px solid var(--border); }
        .cfg-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 26px; }
        .cfg-label { font-size: 12px; color: var(--text-muted); white-space: nowrap; }
        .cfg-value { font-size: 11.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; text-align: right; }
        .bundle-footer {
          display: flex; flex-direction: column; position: relative; border-top: 1px solid var(--border);
          background: var(--footer-bg); padding: 10px; gap: 8px;
        }
        .bundle-footer[data-prompt="true"] {
          background: rgba(91, 95, 199, 0.11); border-top-color: rgba(91, 95, 199, 0.34);
        }
        .bundle-prompt { display: flex; align-items: center; gap: 7px; padding: 0 2px; }
        .bundle-prompt-dot {
          width: 8px; height: 8px; border-radius: 999px; flex: 0 0 auto; background: #f59e0b;
          box-shadow: 0 0 0 2.5px rgba(245, 158, 11, 0.22);
        }
        .bundle-prompt-text { flex: 1 1 auto; min-width: 0; font-size: 13px; font-weight: 600; line-height: 1.4; color: var(--text); }
        .prompt-skip {
          flex: 0 0 auto; height: 24px; padding: 0 8px; border-radius: 6px; background: var(--bg-control);
          border-color: var(--border); color: var(--text-muted); font-size: 12px; font-weight: 600; white-space: nowrap;
        }
        .prompt-skip:hover { background: var(--bg-hover); color: var(--text); }
        .bundle-action-row { display: flex; align-items: stretch; gap: 8px; }
        .bundle-export {
          flex: 1 1 auto; min-width: 0; height: auto; min-height: 48px; padding: 8px 14px; border-radius: 10px;
          display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
          background: linear-gradient(180deg, #6266d4 0%, #5256bd 100%); border-color: rgba(255, 255, 255, 0.14);
          color: #fff; box-shadow: 0 3px 12px rgba(91, 95, 199, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.18);
        }
        .bundle-export:hover:not(:disabled) { filter: brightness(1.06); }
        .bundle-export:active:not(:disabled) { transform: scale(0.985); }
        .bundle-export:disabled { opacity: 0.55; cursor: not-allowed; box-shadow: none; }
        .bundle-footer[data-done="true"][data-prompt="false"] .bundle-export:not(:disabled) {
          background: var(--audio-bg); border-color: var(--audio-border); color: var(--audio); box-shadow: none;
        }
        .bundle-footer[data-done="true"][data-manual="true"][data-prompt="false"] .bundle-export:not(:disabled) {
          background: rgba(245, 158, 11, 0.13); border-color: rgba(217, 119, 6, 0.34); color: var(--warn);
        }
        .bundle-footer[data-done="true"][data-prompt="false"] .bundle-export .bundle-icon { display: none; }
        .bundle-footer[data-done="true"][data-prompt="false"] .bundle-export .bundle-check-icon { display: inline-flex; }
        .bundle-footer[data-done="true"][data-prompt="false"] .bundle-plan-summary { color: var(--text-muted); opacity: 0.95; }
        .panel[data-task="bundle"] .bundle-export:disabled {
          cursor: wait; opacity: 0.95; background: linear-gradient(180deg, #6266d4 0%, #5256bd 100%); color: #fff;
        }
        .panel[data-task="bundle"] .bundle-export .spinner { display: inline-block; animation: spin 0.85s linear infinite; }
        .panel[data-task="bundle"] .bundle-export .bundle-icon,
        .panel[data-task="bundle"] .bundle-export .bundle-check-icon { display: none; }
        .bundle-btn-top { display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-size: 13.5px; font-weight: 600; line-height: 1.25; }
        .bundle-icon { display: inline-flex; align-items: center; }
        .bundle-check-icon { display: none; align-items: center; }
        .bundle-plan-summary {
          font-size: 12px; font-weight: 500; line-height: 1.3; opacity: 0.88; max-width: 100%;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums;
        }
        .bundle-cancel {
          flex: 0 0 auto; height: auto; min-height: 48px; padding: 0 12px; border-radius: 10px;
          background: var(--bg-control); border-color: var(--border); color: var(--err); font-size: 12.5px; font-weight: 600; white-space: nowrap;
        }
        .bundle-cancel:hover { background: var(--bg-hover); }
        .mark-manual {
          width: 100%; height: 28px; padding: 0 10px; border-radius: 7px; background: transparent;
          border-color: var(--border); color: var(--text-muted); font-size: 12px; font-weight: 600;
          display: inline-flex; align-items: center; justify-content: center;
        }
        .mark-manual:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
        .mark-manual:disabled { opacity: 0.45; cursor: not-allowed; }
        .bundle-status-row { display: flex; align-items: center; padding: 0 2px; }
        .bundle-status { flex: 1 1 auto; min-width: 0; font-size: 12.5px; font-weight: 500; line-height: 1.45; font-variant-numeric: tabular-nums; color: var(--text-muted); }
        .bundle-status[data-state="busy"] { color: var(--text); }
        .bundle-status[data-state="success"] { color: var(--ok); }
        .bundle-status[data-state="warn"] { color: var(--warn); }
        .bundle-status[data-state="error"] { color: var(--err); }
        .bundle-footer .bundle-progress { margin: 2px -10px -10px; width: calc(100% + 20px); }
        .res-chip {
          font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: 5px;
          background: var(--bg-control); border: 1px solid var(--border); color: var(--text-muted); white-space: nowrap;
        }
        .res-chip[data-done="true"] { background: var(--audio-bg); border-color: var(--audio-border); color: var(--audio); }
        .res-chip[data-done="true"][data-manual="true"] { background: rgba(245, 158, 11, 0.14); border-color: rgba(217, 119, 6, 0.34); color: var(--warn); }
        .history-view { display: flex; flex-direction: column; }
        .hist-bar { display: flex; align-items: center; gap: 6px; padding: 8px 10px 6px; }
        .hist-tools { display: flex; align-items: center; gap: 5px; padding: 0 10px 8px; border-bottom: 1px solid var(--border); }
        .hist-tool {
          height: 26px; padding: 0 9px; border-radius: 6px; background: var(--bg-control); border-color: var(--border);
          color: var(--text-muted); font-size: 11.5px; font-weight: 600; white-space: nowrap;
        }
        .hist-tool:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
        .hist-tool:disabled { opacity: 0.45; cursor: not-allowed; }
        .hist-open-page { flex: 1 1 auto; background: var(--sec-brand-bg); border-color: var(--sec-brand-border); color: var(--sec-brand-text); }
        .hist-copy[data-copied="true"] { background: var(--audio-bg); border-color: var(--audio-border); color: var(--audio); }
        .hist-mode { font-size: 10.5px; font-weight: 600; padding: 1px 5px; border-radius: 4px; background: rgba(245, 158, 11, 0.16); color: var(--warn); white-space: nowrap; }
        .hist-search {
          flex: 1 1 auto; min-width: 0; height: 28px; padding: 0 9px; border-radius: 7px; box-sizing: border-box;
          border: 1px solid var(--border); background: var(--bg-control); color: var(--text); font: inherit; font-size: 12.5px;
        }
        .hist-search:focus { outline: 2px solid var(--brand); outline-offset: 0; }
        .hist-clear { height: 28px; padding: 0 9px; border-radius: 7px; background: var(--bg-control); border-color: var(--border); color: var(--text-muted); font-size: 11.5px; font-weight: 600; white-space: nowrap; }
        .hist-clear:hover { background: var(--bg-hover); color: var(--text); }
        .hist-clear[data-confirm="true"] { color: var(--err); border-color: var(--err); }
        .hist-list { display: flex; flex-direction: column; max-height: 260px; overflow-y: auto; }
        .hist-empty { padding: 24px 12px; text-align: center; font-size: 12.5px; color: var(--text-muted); }
        .hist-item { display: flex; flex-direction: column; gap: 6px; padding: 9px 10px; border-bottom: 1px solid var(--border); }
        .hist-item:last-child { border-bottom: none; }
        .hist-item[data-current="true"] { background: var(--row-sel-bg); }
        .hist-top { display: flex; align-items: center; gap: 6px; }
        .hist-title { flex: 1 1 auto; min-width: 0; font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .hist-cur { font-size: 10.5px; font-weight: 600; padding: 1px 5px; border-radius: 4px; background: var(--sec-brand-bg); color: var(--sec-brand-text); white-space: nowrap; }
        .hist-del { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; padding: 0; border-radius: 5px; background: transparent; color: var(--text-muted); font-size: 14px; line-height: 1; flex: 0 0 auto; }
        .hist-del:hover { background: var(--bg-hover); color: var(--err); }
        .hist-bot { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
        .hist-time { font-size: 11px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
        .hist-chips { display: inline-flex; align-items: center; gap: 4px; }
        button {
          height: 28px; border: 1px solid transparent; border-radius: 8px; color: var(--text); font: inherit; cursor: pointer;
          transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease, transform 80ms ease, opacity 120ms ease, filter 120ms ease;
        }
        button:focus-visible { outline: 2px solid var(--brand); outline-offset: 1px; }
        .format-group, .seg-group {
          display: inline-flex; align-items: center; gap: 2px; padding: 2px; box-sizing: border-box;
          border: 1px solid var(--border); border-radius: 7px; background: var(--bg-control);
        }
        .format-option, .seg-option {
          height: 23px; padding: 0 8px; border-radius: 5px; background: transparent; color: var(--text-muted);
          font-size: 11.5px; font-weight: 600; white-space: nowrap;
        }
        .format-option { letter-spacing: 0.02em; text-transform: uppercase; }
        .format-option:hover:not(:disabled), .seg-option:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
        .format-option[aria-pressed="true"], .seg-option[aria-pressed="true"] { background: rgba(91, 95, 199, 0.30); border-color: rgba(139, 143, 247, 0.45); color: #fff; }
        .panel[data-theme="light"] .format-option[aria-pressed="true"],
        .panel[data-theme="light"] .seg-option[aria-pressed="true"] { background: rgba(91, 95, 199, 0.14); border-color: rgba(91, 95, 199, 0.36); color: var(--brand); }
        .panel .audio-row .seg-option[aria-pressed="true"] { background: var(--audio-bg); border-color: var(--audio-border); color: var(--audio); }
        .format-option:disabled, .seg-option:disabled, .collection-action:disabled, .export:disabled, .audio:disabled { opacity: 0.5; cursor: not-allowed; }
        .export, .audio, .collapse, .expand { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; }
        .export, .audio { gap: 4px; font-size: 12px; font-weight: 600; white-space: nowrap; min-width: 62px; padding: 0 9px; }
        .export { background: var(--sec-brand-bg); border-color: var(--sec-brand-border); color: var(--sec-brand-text); }
        .export:hover:not(:disabled) { filter: brightness(1.08); }
        .export:active:not(:disabled) { transform: scale(0.98); }
        .audio { background: var(--bg-control); border: 1px dashed var(--border); color: var(--text-muted); }
        .audio[data-ready="true"], .panel[data-task="audio"] .audio:disabled { border-style: solid; background: var(--audio-bg); border-color: var(--audio-border); color: var(--audio); }
        .audio:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
        .audio[data-ready="true"]:hover:not(:disabled) { filter: brightness(1.06); }
        .audio:active:not(:disabled) { transform: scale(0.98); }
        .audio-icon, .download-icon { display: inline-flex; align-items: center; }
        .spinner { display: none; width: 13px; height: 13px; box-sizing: border-box; border: 1.8px solid currentColor; border-right-color: transparent; border-radius: 999px; }
        .panel[data-task="transcript"] .export:disabled { cursor: wait; opacity: 0.92; }
        .panel[data-task="audio"] .audio:disabled { cursor: wait; opacity: 0.94; }
        .panel[data-task="transcript"] .export .spinner, .panel[data-task="audio"] .audio .spinner { display: inline-block; animation: spin 0.85s linear infinite; }
        .panel[data-task="transcript"] .export .download-icon, .panel[data-task="audio"] .audio .audio-icon { display: none; }
        .collection-action { margin: 0 10px 8px; padding: 6px 10px; height: auto; min-height: 28px; background: var(--bg-control); border-color: var(--border); white-space: normal; font-size: 12px; font-weight: 600; color: var(--warn); }
        .collection-action:hover:not(:disabled), .cancel:hover, .audio-cancel:hover { background: var(--bg-hover); }
        .collapse { width: 26px; height: 26px; padding: 0; border-radius: 7px; background: transparent; color: var(--text-muted); }
        .expand { width: 40px; height: 40px; padding: 0; border-radius: 999px; background: transparent; color: #fff; touch-action: none; user-select: none; }
        .expand:hover { background: rgba(255, 255, 255, 0.12); }
        .progress { height: 3px; width: 100%; background: var(--bg-control); overflow: hidden; }
        .progress-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #5b5fc7 0%, #8b8ff7 100%); transition: width 160ms ease-out; }
        .audio-progress-fill { background: linear-gradient(90deg, var(--audio) 0%, #6ee7b7 100%); }
        .progress[data-mode="indeterminate"] .progress-fill { animation: slide 1.2s ease-in-out infinite; }
        .cancel, .audio-cancel {
          flex: 0 0 auto; height: 24px; padding: 0 8px; border-radius: 6px;
          background: var(--bg-control); border-color: var(--border); color: var(--err); font-size: 11.5px; font-weight: 600; white-space: nowrap;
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
      <div class="panel" role="toolbar" data-theme="${theme}" data-busy="false" data-task="" data-audio-ready="false" data-transcript-ready="false" data-prompt="false" data-collapsed="false" data-dragging="false">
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
            <button class="auto-toggle" type="button" aria-pressed="true" data-active="true">
              <span class="auto-dot" aria-hidden="true"></span>
              <span class="auto-toggle-label"></span>
            </button>
            <button class="history-toggle" type="button" aria-pressed="false" data-active="false">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.75" stroke="currentColor" stroke-width="1.4"/><path d="M8 4.75V8l2.25 1.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span class="history-count" hidden></span>
            </button>
            <button class="collapse" type="button" aria-expanded="true">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </button>
          </div>
          <div class="rows-view">
          <section class="row transcript-row" data-open="false" data-ready="false" data-state="idle" data-selected="true" data-exported="false">
            <div class="row-main">
              <button class="row-select" type="button" data-res="transcript" aria-pressed="true">
                <svg class="check-icon" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6.2L5 8.7L9.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <button class="row-toggle transcript-toggle" type="button" aria-expanded="false">
                <svg class="chev" width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true"><path d="M3.25 2L6.75 5L3.25 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span class="row-name transcript-name"></span>
                <span class="row-badge transcript-badge"></span>
                <span class="done-pill transcript-done" hidden></span>
              </button>
              <button class="export" type="button">
                <span class="download-icon" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M8 2.25v7.5m0 0L5.25 7M8 9.75L10.75 7M3 12.75h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                <span class="spinner" aria-hidden="true"></span>
                <span class="export-label"></span>
              </button>
            </div>
            <div class="row-sub">
              <span class="status-dot" aria-hidden="true"></span>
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
          <section class="row audio-row" data-open="false" data-ready="false" data-state="idle" data-selected="true" data-exported="false" hidden>
            <div class="row-main">
              <button class="row-select" type="button" data-res="audio" aria-pressed="true">
                <svg class="check-icon" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6.2L5 8.7L9.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <button class="row-toggle audio-toggle" type="button" aria-expanded="false">
                <svg class="chev" width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true"><path d="M3.25 2L6.75 5L3.25 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span class="row-name audio-name"></span>
                <span class="row-badge audio-badge"></span>
                <span class="done-pill audio-done" hidden></span>
              </button>
              <button class="audio" type="button" data-ready="false" hidden>
                <span class="audio-icon" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M2.5 6.5v3M5.5 4v8M8.5 2.5v11M11.5 5v6M14 7v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                <span class="spinner" aria-hidden="true"></span>
                <span class="audio-label"></span>
              </button>
            </div>
            <div class="row-sub">
              <span class="status-dot" aria-hidden="true"></span>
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
          <section class="bundle-footer" data-done="false" data-prompt="false">
            <div class="bundle-prompt" hidden>
              <span class="bundle-prompt-dot" aria-hidden="true"></span>
              <span class="bundle-prompt-text"></span>
              <button class="prompt-skip" type="button"></button>
            </div>
            <div class="bundle-action-row">
              <button class="bundle-export" type="button">
                <span class="bundle-btn-top">
                  <span class="bundle-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8.8 1.75L3.5 9h4l-.8 5.25L12.5 7h-4l.3-5.25Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg></span>
                  <span class="bundle-check-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5L6.5 11.5L12.5 4.75" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                  <span class="spinner" aria-hidden="true"></span>
                  <span class="bundle-label"></span>
                </span>
                <span class="bundle-plan-summary"></span>
              </button>
              <button class="bundle-cancel" type="button" hidden></button>
            </div>
            <button class="mark-manual" type="button"></button>
            <div class="bundle-status-row" hidden>
              <div class="bundle-status" role="status" aria-live="polite" data-state="idle"></div>
            </div>
            <div class="progress bundle-progress" hidden data-mode="determinate"><div class="progress-fill bundle-progress-fill"></div></div>
          </section>
          </div>
          <div class="history-view" hidden>
            <div class="hist-bar">
              <input class="hist-search" type="search" />
              <button class="hist-clear" type="button" data-confirm="false" hidden></button>
            </div>
            <div class="hist-tools">
              <button class="hist-tool hist-open-page" type="button"></button>
              <button class="hist-tool hist-copy" type="button"></button>
              <button class="hist-tool hist-txt" type="button"></button>
              <button class="hist-tool hist-csv" type="button"></button>
            </div>
            <div class="hist-list"></div>
          </div>
        </div>
        <button class="expand" type="button" hidden aria-expanded="false">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.5 3A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17h9a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 14.5 3h-9ZM6.5 7h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1 0-1.5Zm0 3h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1 0-1.5Zm0 3h4.5a.75.75 0 0 1 0 1.5H6.5a.75.75 0 0 1 0-1.5Z" fill="currentColor"/></svg>
        </button>
      </div>`;
    const q = (s) => shadow.querySelector(s);
    const ui = state.ui = {
      host, shadow, panel: q('.panel'), dock: q('.dock'), dockTitle: q('.dock-title'),
      dragHandle: q('.drag-handle'), collapseButton: q('.collapse'), expandButton: q('.expand'),
      autoToggle: q('.auto-toggle'), autoToggleLabel: q('.auto-toggle-label'),
      historyToggle: q('.history-toggle'), historyCount: q('.history-count'),
      rowsView: q('.rows-view'), historyView: q('.history-view'),
      historySearch: q('.hist-search'), historyClear: q('.hist-clear'), historyList: q('.hist-list'),
      historyOpenButton: q('.hist-open-page'), historyCopyButton: q('.hist-copy'),
      historyTxtButton: q('.hist-txt'), historyCsvButton: q('.hist-csv'),
      rowSelectButtons: [...shadow.querySelectorAll('.row-select')],
      transcriptRow: q('.transcript-row'), transcriptToggle: q('.transcript-toggle'), transcriptName: q('.transcript-name'),
      transcriptBadge: q('.transcript-badge'), transcriptDone: q('.transcript-done'), transcriptDrawer: q('.transcript-drawer'),
      formatLabel: q('.format-label'), formatGroup: q('.format-group'), formatButtons: [...shadow.querySelectorAll('.format-option')],
      splitLabel: q('.split-label'), splitButtons: [...shadow.querySelectorAll('.split-option')],
      exportButton: q('.export'), exportLabel: q('.export-label'), cancelButton: q('.cancel'),
      partialButton: q('.partial-export'), scrollButton: q('.scroll-export'),
      progress: q('.progress'), progressFill: q('.progress-fill'), status: q('.status'),
      audioRow: q('.audio-row'), audioToggle: q('.audio-toggle'), audioName: q('.audio-name'),
      audioBadge: q('.audio-badge'), audioDone: q('.audio-done'), audioDrawer: q('.audio-drawer'),
      audioFormatLabel: q('.audio-format-label'), audioFormatButtons: [...shadow.querySelectorAll('.audio-format-option')],
      audioParallelLabel: q('.audio-parallel-label'), audioConcurrencyButtons: [...shadow.querySelectorAll('.audio-concurrency-option')],
      audioStreamLabel: q('.audio-stream-label'), audioSpecRow: q('.audio-spec-row'), audioSpec: q('.audio-spec'),
      audioButton: q('.audio'), audioLabel: q('.audio-label'), audioCancelButton: q('.audio-cancel'),
      audioProgress: q('.audio-progress'), audioProgressFill: q('.audio-progress-fill'), audioStatus: q('.audio-status'),
      bundleFooter: q('.bundle-footer'), bundleButton: q('.bundle-export'), bundleLabel: q('.bundle-label'),
      bundlePlanSummary: q('.bundle-plan-summary'), bundleCancelButton: q('.bundle-cancel'),
      markManualButton: q('.mark-manual'),
      bundleStatusRow: q('.bundle-status-row'), bundleStatus: q('.bundle-status'),
      bundlePrompt: q('.bundle-prompt'), bundlePromptText: q('.bundle-prompt-text'), bundlePromptSkip: q('.prompt-skip'),
      bundleProgress: q('.bundle-progress'), bundleProgressFill: q('.bundle-progress-fill'),
      busy: false,
    };

    const toggleConfig = (name) => {
      state.openConfig = state.openConfig === name ? '' : name;
      syncConfigUi(ui);
      clampPanelPosition(ui);
    };
    ui.transcriptToggle.addEventListener('click', () => toggleConfig('transcript'));
    ui.audioToggle.addEventListener('click', () => toggleConfig('audio'));
    ui.autoToggle.addEventListener('click', () => {
      state.autoExport = !state.autoExport;
      writeSetting('autoExport', state.autoExport);
      syncConfigUi(ui);
    });
    ui.historyToggle.addEventListener('click', () => {
      state.historyOpen = !state.historyOpen;
      syncHistoryView(ui);
      setTip(ui.historyToggle, state.historyOpen ? t('historyBack') : t('history'));
    });
    ui.historySearch.addEventListener('input', () => {
      state.historyQuery = ui.historySearch.value;
      renderHistoryList(ui);
    });
    ui.historyClear.addEventListener('click', () => {
      if (!state.clearConfirm) { state.clearConfirm = true; renderHistoryList(ui); return; }
      clearExportHistory();
    });
    ui.historyOpenButton.addEventListener('click', openHistoryPage);
    ui.historyCopyButton.addEventListener('click', async () => {
      const items = sortedHistoryItems(state.history, { query: state.historyQuery });
      if (!items.length) return;
      if (await copyPlainText(buildHistoryTxt(items), globalThis.window)) {
        ui.historyCopyButton.dataset.copied = 'true';
        ui.historyCopyButton.textContent = `✓ ${t('historyCopied')}`;
        setTimeout(() => { ui.historyCopyButton.dataset.copied = 'false'; ui.historyCopyButton.textContent = t('historyCopy'); }, 1600);
      }
    });
    ui.historyTxtButton.addEventListener('click', () => exportHistoryFile('txt', sortedHistoryItems(state.history, { query: state.historyQuery })));
    ui.historyCsvButton.addEventListener('click', () => exportHistoryFile('csv', sortedHistoryItems(state.history, { query: state.historyQuery })));
    ui.markManualButton.addEventListener('click', () => {
      if (ui.busy) return;
      markMeetingManual();
    });
    ui.cancelButton.addEventListener('click', () => state.controller?.abort());
    ui.audioCancelButton.addEventListener('click', () => state.controller?.abort());
    ui.bundleCancelButton.addEventListener('click', () => state.controller?.abort());
    ui.exportButton.addEventListener('click', () => exportTranscript());
    ui.audioButton.addEventListener('click', exportAudio);
    ui.bundleButton.addEventListener('click', () => exportBundle({ onlyMissing: ui.bundleFooter.dataset.prompt === 'true' }));
    ui.bundlePromptSkip.addEventListener('click', () => {
      state.dismissedPrompts.add(meetingRecordKey());
      syncBundleUi(ui);
    });
    ui.scrollButton.addEventListener('click', () => exportTranscript(true));
    ui.partialButton.addEventListener('click', exportPartialTranscript);
    ui.rowSelectButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const res = button.dataset.res;
        if (!BUNDLE_RESOURCES.includes(res)) return;
        const current = normalizeBundleResources(state.bundleResources);
        const exists = current.includes(res);
        if (exists && current.length <= 1) return;
        state.bundleResources = normalizeBundleResources(exists ? current.filter((item) => item !== res) : [...current, res]);
        writeSetting('bundleResources', state.bundleResources);
        syncConfigUi(ui);
      });
    });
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
        syncBundleUi(ui);
        return;
      }
    }
    if (ui.busy) return;
    const previous = state.prepared;
    if (previous && previous.scroller === scroller && !state.streamDirty) {
      syncBundleUi(ui);
      return;
    }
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
    syncBundleUi(ui);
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
    state.bundleResources = normalizeBundleResources(readSetting('bundleResources', BUNDLE_RESOURCES));
    const savedAuto = readSetting('autoExport', true);
    state.autoExport = savedAuto === undefined || savedAuto === null ? true : Boolean(savedAuto);
    state.history = normalizeHistory(readSetting('exportHistory', {}));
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
    countSpeakers, buildExportFiles, encodeWav, normalizeBundleResources, meetingRecordKey, findHistoryRecord,
    recordMode, buildHistoryTxt, buildHistoryCsv, renderHistoryPageDocument,
  };
});
