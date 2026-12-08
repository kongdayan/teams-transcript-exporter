const test = require('node:test');
const assert = require('node:assert/strict');
const exporter = require('../teams-transcript-export.user.js');

test('all 6 languages are auto-detected and unsupported locales fall back to English', () => {
  assert.equal(exporter.detectLanguage('', ['es-ES', 'pt-BR']), 'en');
  assert.equal(exporter.detectLanguage('zh-CN', ['en-US']), 'zh-CN');
  assert.equal(exporter.detectLanguage('', ['fr-FR', 'en-US']), 'fr');
  assert.equal(exporter.detectLanguage('de-DE', ['en-US']), 'de');
  assert.equal(exporter.detectLanguage('', ['ko-KR']), 'ko');
  assert.equal(exporter.detectLanguage('ja', ['en-US']), 'ja');
  assert.equal(exporter.resolveLanguage('en', 'zh-CN', ['zh-CN']), 'en');
  assert.equal(exporter.resolveLanguage('fr', 'zh-CN', ['zh-CN']), 'fr');
  assert.equal(exporter.resolveLanguage('auto', '', ['zh-Hans-CN']), 'zh-CN');
});

test('Teams time formats are normalized across locales', () => {
  assert.equal(exporter.parseIsoDuration('PT1H2M3.5S'), 3723500);
  assert.equal(exporter.parseTimeMs('01:02:03.500'), 3723500);
  assert.equal(exporter.parseTimeMs('2 minutes 4 seconds'), 124000);
  assert.equal(exporter.parseTimeMs('2 分钟 4 秒'), 124000);
  assert.equal(exporter.parseTimeMs('1 heure 2 minutes 4 secondes'), 3724000);
  assert.equal(exporter.parseTimeMs('2 Minuten 4 Sekunden'), 124000);
  assert.equal(exporter.parseTimeMs('1시간 2분 4초'), 3724000);
  assert.equal(exporter.parseTimeMs('1時間 2分 4秒'), 3724000);
  assert.equal(exporter.extractTimeLabel('2 分钟 4 秒 | Ada'), '2 分钟 4 秒');
  assert.equal(exporter.extractTimeLabel('Ada 2 Minuten 4 Sekunden'), '2 Minuten 4 Sekunden');
  assert.equal(exporter.formatTimestamp(3723500, true), '01:02:03.500');
  assert.equal(exporter.parseIsoDuration('PT'), null);
  assert.equal(exporter.extractTimeLabel('Gupta 02:03'), '02:03');
  assert.equal(exporter.parseTimeMs('123:45.500'), 7425500);
  assert.equal(exporter.parseTimeMs('00:99'), null);
});

test('a transcript URL is found without assuming one payload nesting shape', () => {
  const payload = { value: [{ media: { transcripts: [{ temporaryDownloadUrl: 'https://example.invalid/transcript?id=1' }] } }] };
  assert.equal(exporter.findTranscriptUrl(payload), 'https://example.invalid/transcript?id=1&format=json');
});

test('media download URLs are not mistaken for transcripts', () => {
  assert.equal(exporter.findTranscriptUrl({ media: { temporaryDownloadUrl: 'https://example.invalid/video.mp4' } }), '');
  assert.equal(exporter.findTranscriptUrl({ transcript: { downloadUrl: 'http://example.invalid/data' } }), '');
  assert.equal(exporter.findTranscriptUrl({ transcriptContentUrl: 'https://example.invalid/content' }), 'https://example.invalid/content?format=json');
});

test('VTT escapes literal markup and refuses missing timestamps', () => {
  const vtt = exporter.makeVtt([{ text: 'A < B & C', speaker: 'Ada > Lin', startMs: 0, endMs: 1000 }]);
  assert.match(vtt, /<v Ada &gt; Lin>A &lt; B &amp; C/);
  assert.throws(() => exporter.makeVtt([{ text: 'Untimed', startMs: null }]), /timestamp/i);
  assert.equal((exporter.makeVtt([
    { kind: 'event', text: 'Meeting event', startMs: null },
    { kind: 'speech', text: 'Hello', startMs: 1000, endMs: 2000 },
  ]).match(/ --> /g) || []).length, 1);
});

test('native Teams entries become a stable export model', () => {
  const payload = {
    media: {
      transcript: {
        entries: [
          { speakerDisplayName: 'Ada', text: 'Hello', startOffset: 'PT3S', endOffset: 'PT5S' },
          { speaker: { displayName: 'Lin' }, content: '你好', startOffset: 'PT5S' },
        ],
      },
    },
  };
  const entries = exporter.normalizeNativeTranscript(payload);
  assert.deepEqual(entries.map(({ speaker, text, startMs, endMs }) => ({ speaker, text, startMs, endMs })), [
    { speaker: 'Ada', text: 'Hello', startMs: 3000, endMs: 5000 },
    { speaker: 'Lin', text: '你好', startMs: 5000, endMs: 10000 },
  ]);
  assert.equal(exporter.makeTxt(entries), '[00:00:03 | Ada] Hello\n[00:00:05 | Lin] 你好');
  assert.match(exporter.makeVtt(entries), /^WEBVTT\n\n1\n00:00:03\.000 --> 00:00:05\.000\n<v Ada>Hello/m);
});

test('filenames are safe across desktop operating systems', () => {
  assert.equal(exporter.sanitizeFilename(' Q3: Review / Teams? '), 'Q3- Review - Teams-');
  assert.equal(exporter.sanitizeFilename(''), 'teams-transcript');
});

test('export format selection supports multi-select with canonical ordering and fallback', () => {
  assert.deepEqual(exporter.normalizeExportFormats(['json', 'txt']), ['txt', 'json']);
  assert.deepEqual(exporter.normalizeExportFormats(['json', 'vtt', 'txt', 'json']), ['txt', 'vtt', 'json']);
  assert.deepEqual(exporter.normalizeExportFormats('vtt'), ['vtt']);
  assert.deepEqual(exporter.normalizeExportFormats([]), ['txt']);
  assert.deepEqual(exporter.normalizeExportFormats(['unknown']), ['txt']);
});
