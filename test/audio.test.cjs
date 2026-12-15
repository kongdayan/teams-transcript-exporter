const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const exporter = require('../teams-transcript-export.user.js');

const source = readFileSync(require.resolve('../teams-transcript-export.user.js'), 'utf8');
const KEY = Buffer.from('00112233445566778899aabbccddeeff', 'hex');
const IV_HEX = 'ffeeddccbbaa99887766554433221100';
const IV = Buffer.from(IV_HEX, 'hex');

function encrypt(plain) {
  const cipher = crypto.createCipheriv('aes-128-cbc', KEY, IV);
  return Buffer.concat([cipher.update(plain), cipher.final()]);
}

function makeManifest({ scheme = 'urn:mpeg:dash:sea:aes128-cbc:2013', segments = '<S d="96000" r="1" /><S d="48000" />' } = {}) {
  return `<MPD type="static" mediaPresentationDuration="PT0H0M18S" xmlns:sea="urn:mpeg:dash:schema:sea:2012" xmlns="urn:mpeg:DASH:schema:MPD:2011">
  <BaseURL>https://example.sharepoint.com/base/</BaseURL>
  <Period>
    <AdaptationSet id="0" contentType="audio" mimeType="audio/mp4" codecs="mp4a.40.2">
      <ContentProtection schemeIdUri="urn:mpeg:dash:sea:2012">
        <sea:SegmentEncryption schemeIdUri="${scheme}" />
        <sea:CryptoPeriod keyUriTemplate="https://media.example.invalid/transform/VideoProtectionKey?kid=test&amp;extra=1" IV="0x${IV_HEX}" />
      </ContentProtection>
      <SegmentTemplate timescale="16000" initialization="oneDrive.transcode?part=initsegment&amp;track=audio&amp;quality=$RepresentationID$" media="oneDrive.transcode?part=mediasegment&amp;track=audio&amp;quality=$RepresentationID$&amp;segmentTime=$Time$">
        <SegmentTimeline>${segments}</SegmentTimeline>
      </SegmentTemplate>
      <Representation id="audcopy" audioSamplingRate="16000" bandwidth="192000" codecs="mp4a.40.2" />
    </AdaptationSet>
    <AdaptationSet id="1" contentType="video" mimeType="video/mp4">
      <SegmentTemplate timescale="16000" initialization="video.init" media="video.$Number$" />
    </AdaptationSet>
  </Period>
</MPD>`;
}

test('audio manifest parsing extracts audio encryption, key template, IV and timed segments', () => {
  const manifest = exporter.parseAudioManifest(makeManifest());
  assert.equal(manifest.baseUrl, 'https://example.sharepoint.com/base/');
  assert.equal(manifest.ivHex, IV_HEX);
  assert.equal(manifest.keyUriTemplate, 'https://media.example.invalid/transform/VideoProtectionKey?kid=test&extra=1');
  assert.equal(manifest.representationId, 'audcopy');
  assert.deepEqual(manifest.segments, [
    { time: 0, number: 1 },
    { time: 96000, number: 2 },
    { time: 192000, number: 3 },
  ]);
  assert.equal(exporter.audioTemplateUrl(manifest.initialization, manifest), 'https://example.sharepoint.com/base/oneDrive.transcode?part=initsegment&track=audio&quality=audcopy');
  assert.equal(exporter.audioTemplateUrl(manifest.media, manifest, manifest.segments[1]), 'https://example.sharepoint.com/base/oneDrive.transcode?part=mediasegment&track=audio&quality=audcopy&segmentTime=96000');
});

test('audio manifest parsing rejects unsupported encryption or missing audio', () => {
  assert.throws(() => exporter.parseAudioManifest(makeManifest({ scheme: 'urn:mpeg:dash:sea:aes128-ctr:2013' })), /AES-128-CBC/);
  assert.throws(() => exporter.parseAudioManifest('<MPD><Period></Period></MPD>'), /AES-128-CBC/);
});

test('AES-128-CBC segment decryption uses WebCrypto and strips PKCS#7 padding', async () => {
  const plain = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypiso6'), Buffer.from('payload-data')]);
  const encrypted = encrypt(plain);
  const key = await exporter.importAudioKey(KEY);
  const decrypted = await exporter.decryptAudioSegment(new Uint8Array(encrypted), key, new Uint8Array(IV));
  assert.deepEqual(Buffer.from(decrypted), plain);
  await assert.rejects(exporter.decryptAudioSegment(new Uint8Array(encrypted).fill(0, 0, 16), key, new Uint8Array(IV)), /AES-128-CBC/);
});

test('toolbar audio export captures the manifest, fetches the key, decrypts and downloads one m4a', async (t) => {
  const initPlain = Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('ftypiso6'), Buffer.from('init')]);
  const segPlains = [
    Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('moofseg1'), Buffer.from('a')]),
    Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('moofseg2'), Buffer.from('bb')]),
    Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('moofseg3'), Buffer.from('ccc')]),
  ];
  const dom = new JSDOM('<html lang="en"><head><title>Test Recording.mp4</title></head><body></body></html>', {
    url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=fixture', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const win = dom.window; t.after(() => win.close());
  Object.defineProperty(win, 'crypto', { value: globalThis.crypto, configurable: true });
  Object.defineProperty(win.navigator, 'languages', { value: ['en-US'], configurable: true });
  Object.defineProperty(win.navigator, 'language', { value: 'en-US', configurable: true });
  win.Blob = Blob; win.TextDecoder = TextDecoder;
  const blobs = []; const downloads = []; const calls = [];
  win.URL.createObjectURL = (blob) => { blobs.push(blob); return 'blob:fixture'; };
  win.URL.revokeObjectURL = () => {};
  win.HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
  win.GM_getValue = (key, fallback) => fallback;
  win.GM_setValue = () => {};
  const manifest = makeManifest();
  win.fetch = async (url, options = {}) => {
    const target = String(url);
    calls.push({ target, options });
    if (target.includes('videomanifest')) return new Response(manifest, { status: 200, headers: { 'content-type': 'application/dash+xml' } });
    if (target.includes('VideoProtectionKey')) {
      if (exporter.readHeaderValue(options.headers, 'X-SPOPacToken') !== 'tok') return new Response('', { status: 401 });
      return new Response(KEY, { status: 200 });
    }
    if (target.includes('part=initsegment')) return new Response(encrypt(initPlain), { status: 200 });
    if (target.includes('part=mediasegment')) {
      const time = Number(new URL(target).searchParams.get('segmentTime'));
      const index = time / 96000;
      return new Response(encrypt(segPlains[index]), { status: 200 });
    }
    return new Response('', { status: 404 });
  };
  win.eval(source);
  const shadow = win.document.getElementById('teams-transcript-exporter-host').shadowRoot;
  const panel = shadow.querySelector('.panel');
  const audioRow = shadow.querySelector('.audio-row');
  const audioButton = shadow.querySelector('.audio');
  const audioStatus = shadow.querySelector('.audio-status');
  assert.equal(audioRow.hidden, false, 'audio row should be visible on a Stream page');
  assert.equal(audioButton.hidden, false, 'audio button should be visible on a Stream page');
  assert.equal(audioButton.dataset.ready, 'false');

  // Simulate the page fetching the DASH manifest; the hooks should capture token and MPD.
  await win.fetch('https://media.example.invalid/transform/videomanifest?format=dash', { headers: { 'X-SPOPacToken': 'tok' } });
  await new Promise((resolve) => setTimeout(resolve, 400));
  assert.equal(audioButton.dataset.ready, 'true');
  assert.equal(panel.dataset.audioReady, 'true');
  assert.match(audioStatus.textContent, /Audio ready/i);
  assert.match(shadow.querySelector('.audio-spec').textContent, /AAC.*16 kHz.*3 segs.*AES-128-CBC/);

  audioButton.click();
  assert.equal(panel.dataset.task, 'audio');
  assert.equal(shadow.querySelector('.export').disabled, true);
  assert.equal(shadow.querySelector('.audio-cancel').hidden, false);
  assert.equal(shadow.querySelector('.cancel').hidden, true);
  for (let i = 0; i < 200 && audioButton.disabled; i++) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(audioButton.disabled, false);
  assert.equal(panel.dataset.task, '');
  assert.equal(downloads.length, 1);
  assert.match(downloads[0], /^Test Recording-\d{4}-.*\.m4a$/);
  const blob = blobs[0];
  assert.equal(blob.type, 'audio/mp4');
  const resultBytes = Buffer.from(await blob.arrayBuffer());
  assert.deepEqual(resultBytes, Buffer.concat([initPlain, ...segPlains]));
  const keyCall = calls.find((call) => call.target.includes('VideoProtectionKey'));
  assert.equal(keyCall.options.credentials, 'omit');
  assert.equal(exporter.readHeaderValue(keyCall.options.headers, 'X-SPOPacToken'), 'tok');
  const segmentCalls = calls.filter((call) => call.target.includes('part=mediasegment'));
  assert.equal(segmentCalls.length, 3);
  assert.ok(segmentCalls.every((call) => call.options.credentials === 'include'));
  assert.match(shadow.querySelector('.audio-status').textContent, /Audio exported/);
});

test('audio export explains when the manifest has not been captured yet', async (t) => {
  const dom = new JSDOM('<html lang="en"><head><title>Test Recording.mp4</title></head><body></body></html>', {
    url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=fixture', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const win = dom.window; t.after(() => win.close());
  Object.defineProperty(win, 'crypto', { value: globalThis.crypto, configurable: true });
  Object.defineProperty(win.navigator, 'languages', { value: ['en-US'], configurable: true });
  Object.defineProperty(win.navigator, 'language', { value: 'en-US', configurable: true });
  win.GM_getValue = (key, fallback) => fallback; win.GM_setValue = () => {};
  win.fetch = async () => new Response('', { status: 404 });
  win.eval(source);
  const shadow = win.document.getElementById('teams-transcript-exporter-host').shadowRoot;
  shadow.querySelector('.audio').click();
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.match(shadow.querySelector('.audio-status').textContent, /audio manifest is ready/i);
});

test('unencrypted DASH audio manifest parses and exports without VideoProtectionKey', async (t) => {
  const plainMpd = `<MPD type="static" mediaPresentationDuration="PT0H0M12S">
    <BaseURL>https://example.sharepoint.com/base/</BaseURL>
    <Period><AdaptationSet id="0" contentType="audio" mimeType="audio/mp4">
      <SegmentTemplate timescale="16000" initialization="audio.init" media="audio.$Time$">
        <SegmentTimeline><S d="96000" r="1" /></SegmentTimeline>
      </SegmentTemplate>
      <Representation id="audcopy" />
    </AdaptationSet></Period>
  </MPD>`;
  const parsed = exporter.parseAudioManifest(plainMpd);
  assert.equal(parsed.encrypted, false);
  assert.equal(parsed.segments.length, 2);

  const initPlain = Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('ftypiso6'), Buffer.from('init')]);
  const seg0 = Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('moofseg0'), Buffer.from('1')]);
  const seg1 = Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('moofseg1'), Buffer.from('2')]);
  const dom = new JSDOM('<html lang="en"><head><title>Open Recording.mp4</title></head><body></body></html>', {
    url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=open', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const win = dom.window; t.after(() => win.close());
  Object.defineProperty(win.navigator, 'languages', { value: ['en-US'], configurable: true });
  win.Blob = Blob; win.TextDecoder = TextDecoder;
  const blobs = []; const downloads = [];
  win.URL.createObjectURL = (blob) => { blobs.push(blob); return 'blob:open'; };
  win.URL.revokeObjectURL = () => {};
  win.HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
  win.GM_getValue = (key, fallback) => fallback; win.GM_setValue = () => {};
  win.fetch = async (input) => {
    const target = typeof input === 'string' ? input : input.url;
    if (target.includes('videomanifest')) return new Response(plainMpd, { status: 200, headers: { 'content-type': 'application/dash+xml' } });
    if (target.endsWith('audio.init')) return new Response(initPlain, { status: 200 });
    if (target.endsWith('audio.0')) return new Response(seg0, { status: 200 });
    if (target.endsWith('audio.96000')) return new Response(seg1, { status: 200 });
    return new Response('', { status: 404 });
  };
  win.eval(source);
  const shadow = win.document.getElementById('teams-transcript-exporter-host').shadowRoot;
  await win.fetch(new Request('https://media.example.invalid/transform/videomanifest?format=dash'));
  await new Promise((resolve) => setTimeout(resolve, 350));
  shadow.querySelector('.audio').click();
  for (let i = 0; i < 100 && shadow.querySelector('.audio').disabled; i++) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(downloads.length, 1);
  assert.deepEqual(Buffer.from(await blobs[0].arrayBuffer()), Buffer.concat([initPlain, seg0, seg1]));
});

test('audio export captures Request headers, aborts sibling workers on 401 and preserves exported status', async (t) => {
  const initPlain = Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('ftypiso6'), Buffer.from('init')]);
  const dom = new JSDOM('<html lang="en"><head><title>Auth Recording.mp4</title></head><body><button id="downloadTranscript" aria-disabled="true"></button></body></html>', {
    url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=auth', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const win = dom.window; t.after(() => win.close());
  Object.defineProperty(win, 'crypto', { value: globalThis.crypto, configurable: true });
  Object.defineProperty(win.navigator, 'languages', { value: ['en-US'], configurable: true });
  win.Blob = Blob; win.TextDecoder = TextDecoder;
  win.GM_getValue = (key, fallback) => fallback; win.GM_setValue = () => {};
  const manifest = makeManifest({ segments: '<S d="96000" r="9" />' });
  let abortedSiblings = 0;
  win.fetch = async (input, options = {}) => {
    const target = typeof input === 'string' ? input : input.url;
    if (target.includes('videomanifest')) return new Response(manifest, { status: 200, headers: { 'content-type': 'application/dash+xml' } });
    if (target.includes('VideoProtectionKey')) {
      return exporter.readHeaderValue(options.headers, 'X-SPOPacToken') === 'req-tok'
        ? new Response(KEY, { status: 200 }) : new Response('', { status: 401 });
    }
    if (target.includes('part=initsegment')) return new Response(encrypt(initPlain), { status: 200 });
    if (target.includes('segmentTime=0')) return new Response('', { status: 401 });
    return new Promise((_, reject) => {
      options.signal?.addEventListener('abort', () => { abortedSiblings++; reject(Object.assign(new Error('aborted'), { name: 'AbortError' })); }, { once: true });
    });
  };
  win.eval(source);
  const shadow = win.document.getElementById('teams-transcript-exporter-host').shadowRoot;
  await win.fetch(new Request('https://media.example.invalid/transform/videomanifest?format=dash', { headers: { 'X-SPOPacToken': 'req-tok' } }));
  await new Promise((resolve) => setTimeout(resolve, 350));
  shadow.querySelector('.audio').click();
  for (let i = 0; i < 100 && shadow.querySelector('.audio').disabled; i++) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.ok(abortedSiblings >= 1, 'sibling workers must abort when one segment fails');
  assert.match(shadow.querySelector('.audio-status').textContent, /audio manifest is ready/i);
});

test('transcript export disables audio button and non-Stream pages hide audio row', async (t) => {
  const dom = new JSDOM('<html lang="en"><head><title>Teams Meeting</title></head><body><div id="scrollToTargetTargetedFocusZone"><div role="group" aria-label="Ada 00:01"><span data-transcript-copy-field="text" data-transcript-entry-id="t/1" aria-posinset="1" aria-setsize="1">Hi</span></div></div></body></html>', {
    url: 'https://teams.microsoft.com/v2/', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const win = dom.window; t.after(() => win.close());
  Object.defineProperty(win.navigator, 'languages', { value: ['en-US'], configurable: true });
  win.Blob = Blob; win.TextDecoder = TextDecoder;
  win.GM_getValue = (key, fallback) => fallback; win.GM_setValue = () => {};
  win.fetch = async () => new Response('', { status: 404 });
  win.eval(source);
  const shadow = win.document.getElementById('teams-transcript-exporter-host').shadowRoot;
  assert.equal(shadow.querySelector('.audio-row').hidden, true);
  assert.equal(shadow.querySelector('.audio').hidden, true);
  shadow.querySelector('.export').click();
  assert.equal(shadow.querySelector('.panel').dataset.task, 'transcript');
  assert.equal(shadow.querySelector('.audio').disabled, true);
  shadow.querySelector('.cancel').click();
  for (let i = 0; i < 100 && shadow.querySelector('.export').disabled; i++) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(shadow.querySelector('.audio').disabled, false);
  assert.equal(shadow.querySelector('.panel').dataset.task, '');
});

test('expandable config drawers toggle cleanly, split transcript by speaker, and encode WAV PCM', async (t) => {
  const entries = [
    { index: 0, speaker: 'Alice', text: 'Welcome', startMs: 1000, endMs: 3000, time: '00:00:01', kind: 'speech' },
    { index: 1, speaker: 'Bob', text: 'Thanks', startMs: 4000, endMs: 6000, time: '00:00:04', kind: 'speech' },
    { index: 2, speaker: 'Alice', text: 'Agenda', startMs: 7000, endMs: 9000, time: '00:00:07', kind: 'speech' },
    { index: 3, speaker: 'Alice', text: 'Stopped', startMs: 10000, endMs: 10000, time: '00:00:10', kind: 'event' },
  ];
  assert.equal(exporter.countSpeakers(entries), 2);
  const splitFiles = exporter.buildExportFiles({ entries, source: 'memory', complete: true, expectedCount: 4 }, ['txt', 'json'], 'meeting', 'Unknown', true);
  assert.equal(splitFiles.length, 4);
  assert.deepEqual(splitFiles.map((f) => f.filename), ['meeting-Alice.txt', 'meeting-Alice.json', 'meeting-Bob.txt', 'meeting-Bob.json']);
  assert.equal(JSON.parse(splitFiles[1].content).speaker, 'Alice');
  assert.equal(JSON.parse(splitFiles[1].content).count, 2);
  assert.equal(JSON.parse(splitFiles[3].content).speaker, 'Bob');
  assert.equal(JSON.parse(splitFiles[3].content).count, 1);

  const wav = exporter.encodeWav({ numberOfChannels: 1, sampleRate: 16000, length: 4, getChannelData: () => new Float32Array([0, 0.5, -0.5, 1]) });
  const wavBuf = Buffer.from(await wav.arrayBuffer());
  assert.equal(wav.type, 'audio/wav');
  assert.equal(wavBuf.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(wavBuf.subarray(8, 12).toString('ascii'), 'WAVE');
  assert.equal(wavBuf.length, 44 + 8);
  assert.equal(wavBuf.readInt16LE(44), 0);
  assert.equal(wavBuf.readInt16LE(50), 32767);

  const dom = new JSDOM('<html lang="en"><head><title>Drawer Test</title></head><body></body></html>', {
    url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=drawer', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const win = dom.window; t.after(() => win.close());
  Object.defineProperty(win.navigator, 'languages', { value: ['en-US'], configurable: true });
  const saved = new Map();
  win.GM_getValue = (k, fallback) => fallback;
  win.GM_setValue = (k, v) => saved.set(k, v);
  win.fetch = async () => new Response('', { status: 404 });
  win.eval(source);
  const shadow = win.document.getElementById('teams-transcript-exporter-host').shadowRoot;
  assert.equal(shadow.querySelector('.transcript-drawer').hidden, true);
  assert.equal(shadow.querySelector('.audio-drawer').hidden, true);
  shadow.querySelector('.transcript-toggle').click();
  assert.equal(shadow.querySelector('.transcript-drawer').hidden, false);
  assert.equal(shadow.querySelector('.audio-drawer').hidden, true);
  shadow.querySelector('.split-option[data-split="speaker"]').click();
  assert.equal(saved.get('splitBySpeaker'), true);
  assert.match(shadow.querySelector('.transcript-badge').textContent, /By speaker/);
  shadow.querySelector('.audio-toggle').click();
  assert.equal(shadow.querySelector('.transcript-drawer').hidden, true);
  assert.equal(shadow.querySelector('.audio-drawer').hidden, false);
  shadow.querySelector('.audio-format-option[data-audio-format="wav"]').click();
  shadow.querySelector('.audio-concurrency-option[data-concurrency="8"]').click();
  assert.equal(saved.get('audioFormat'), 'wav');
  assert.equal(saved.get('audioConcurrency'), 8);
  assert.equal(shadow.querySelector('.audio-badge').textContent, 'WAV');
});

test('one-click bundle exports transcript + audio, records history, and auto-detect stays silent after download', async (t) => {
  const initPlain = Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('ftypiso6'), Buffer.from('init')]);
  const segPlains = [
    Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('moofseg1'), Buffer.from('a')]),
    Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('moofseg2'), Buffer.from('bb')]),
    Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('moofseg3'), Buffer.from('ccc')]),
  ];
  const entries = [
    { entryId: 'b/1', type: 'Text', speakerDisplayName: 'Ada', text: 'Kickoff', timestamp: 'PT1S', endTime: 'PT3S' },
    { entryId: 'b/2', type: 'Text', speakerDisplayName: 'Lin', text: 'Agreed', timestamp: 'PT4S', endTime: 'PT6S' },
  ];
  const storage = new Map();

  function mountRecording(url) {
    const dom = new JSDOM('<html lang="en"><head><title>Weekly Sync.mp4</title></head><body><div id="scrollToTargetTargetedFocusZone"><div role="group" aria-label="Ada 00:01"><span data-transcript-copy-field="text" data-transcript-entry-id="b/1" aria-posinset="1" aria-setsize="2">Kickoff</span></div></div></body></html>', {
      url, runScripts: 'outside-only', pretendToBeVisual: true,
    });
    const win = dom.window; t.after(() => win.close());
    Object.defineProperty(win, 'crypto', { value: globalThis.crypto, configurable: true });
    Object.defineProperty(win.navigator, 'languages', { value: ['en-US'], configurable: true });
    win.Blob = Blob; win.TextDecoder = TextDecoder;
    const scroller = win.document.getElementById('scrollToTargetTargetedFocusZone');
    Object.defineProperties(scroller, { clientHeight: { value: 200 }, scrollHeight: { value: 100 } });
    const row = scroller.querySelector('[data-transcript-copy-field="text"]');
    row.__reactFiber$b = { return: { memoizedProps: { items: entries } } };
    const downloads = [];
    win.URL.createObjectURL = () => 'blob:bundle';
    win.URL.revokeObjectURL = () => {};
    win.HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
    win.GM_getValue = (k, fallback) => (storage.has(k) ? JSON.parse(JSON.stringify(storage.get(k))) : fallback);
    win.GM_setValue = (k, v) => storage.set(k, JSON.parse(JSON.stringify(v)));
    const manifest = makeManifest();
    win.fetch = async (input, options = {}) => {
      const target = typeof input === 'string' ? input : input.url;
      if (target.includes('videomanifest')) return new Response(manifest, { status: 200, headers: { 'content-type': 'application/dash+xml' } });
      if (target.includes('VideoProtectionKey')) return new Response(KEY, { status: 200 });
      if (target.includes('part=initsegment')) return new Response(encrypt(initPlain), { status: 200 });
      if (target.includes('part=mediasegment')) {
        const index = Number(new URL(target).searchParams.get('segmentTime')) / 96000;
        return new Response(encrypt(segPlains[index]), { status: 200 });
      }
      return new Response('', { status: 404 });
    };
    win.eval(source);
    return { win, shadow: win.document.getElementById('teams-transcript-exporter-host').shadowRoot, downloads };
  }

  // First visit: unexported meeting triggers auto-prompt once both resources are ready.
  const first = mountRecording('https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=sync1&referrerScenario=a');
  await first.win.fetch('https://media.example.invalid/transform/videomanifest?format=dash', { headers: { 'X-SPOPacToken': 'tok' } });
  await new Promise((resolve) => setTimeout(resolve, 350));
  assert.equal(first.shadow.querySelector('.bundle-prompt').hidden, false);
  assert.match(first.shadow.querySelector('.bundle-prompt-text').textContent, /Transcript.*Audio/);
  assert.equal(first.shadow.querySelector('.transcript-row').dataset.selected, 'true');
  assert.equal(first.shadow.querySelector('.audio-row').dataset.selected, 'true');
  assert.match(first.shadow.querySelector('.bundle-plan-summary').textContent, /Transcript \(TXT\) \+ Audio \(M4A\)/);

  // Toggling an upper row's selection dims it and updates the full-width CTA summary immediately.
  first.shadow.querySelector('.row-select[data-res="audio"]').click();
  assert.equal(first.shadow.querySelector('.audio-row').dataset.selected, 'false');
  assert.equal(first.shadow.querySelector('.bundle-plan-summary').textContent, 'Transcript (TXT)');
  first.shadow.querySelector('.row-select[data-res="audio"]').click();
  assert.equal(first.shadow.querySelector('.audio-row').dataset.selected, 'true');
  assert.match(first.shadow.querySelector('.bundle-plan-summary').textContent, /Transcript \(TXT\) \+ Audio \(M4A\)/);

  // Click full-width primary CTA button: downloads TXT + M4A together, marks rows exported, records history.
  first.shadow.querySelector('.bundle-export').click();
  for (let i = 0; i < 200 && first.shadow.querySelector('.bundle-export').disabled; i++) await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(first.downloads.length, 2);
  assert.match(first.downloads[0], /\.txt$/);
  assert.match(first.downloads[1], /\.m4a$/);
  assert.equal(first.shadow.querySelector('.transcript-row').dataset.exported, 'true');
  assert.equal(first.shadow.querySelector('.audio-row').dataset.exported, 'true');
  assert.equal(first.shadow.querySelector('.transcript-done').hidden, false);
  assert.equal(first.shadow.querySelector('.audio-done').hidden, false);
  assert.equal(first.shadow.querySelector('.bundle-footer').dataset.done, 'true');
  assert.equal(first.shadow.querySelector('.bundle-prompt').hidden, true);
  assert.equal(first.shadow.querySelector('.history-count').textContent, '1');

  // Revisit with different referrerScenario: already exported -> completely silent!
  const second = mountRecording('https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=sync1&referrerScenario=b');
  await second.win.fetch('https://media.example.invalid/transform/videomanifest?format=dash', { headers: { 'X-SPOPacToken': 'tok' } });
  await new Promise((resolve) => setTimeout(resolve, 350));
  assert.equal(second.shadow.querySelector('.bundle-prompt').hidden, true, 'already-exported meeting must remain silent');
  assert.equal(second.shadow.querySelector('.bundle-footer').dataset.done, 'true');
  assert.equal(second.shadow.querySelector('.transcript-done').hidden, false);
  assert.equal(second.shadow.querySelector('.audio-done').hidden, false);

  // History view lists the meeting with transcript/audio/video checkmarks, supports search and delete.
  second.shadow.querySelector('.history-toggle').click();
  assert.equal(second.shadow.querySelector('.history-view').hidden, false);
  assert.equal(second.shadow.querySelectorAll('.hist-item').length, 1);
  assert.match(second.shadow.querySelector('.hist-title').textContent, /Weekly Sync/);
  const histChips = [...second.shadow.querySelectorAll('.hist-item .res-chip')];
  assert.deepEqual(histChips.map((c) => c.dataset.done), ['true', 'true', 'false']);
  second.shadow.querySelector('.hist-search').value = 'nonexistent';
  second.shadow.querySelector('.hist-search').dispatchEvent(new second.win.Event('input', { bubbles: true }));
  assert.equal(second.shadow.querySelectorAll('.hist-item').length, 0);
  second.shadow.querySelector('.hist-search').value = 'Weekly';
  second.shadow.querySelector('.hist-search').dispatchEvent(new second.win.Event('input', { bubbles: true }));
  assert.equal(second.shadow.querySelectorAll('.hist-item').length, 1);
  second.shadow.querySelector('.hist-del').click();
  assert.equal(second.shadow.querySelectorAll('.hist-item').length, 0);
  second.shadow.querySelector('.history-toggle').click();
  assert.equal(second.shadow.querySelector('.bundle-prompt').hidden, false, 'deleting history re-enables auto-prompt');

  // Dismissing skips prompt for the current session; top-bar auto toggle persists off state.
  second.shadow.querySelector('.prompt-skip').click();
  assert.equal(second.shadow.querySelector('.bundle-prompt').hidden, true);
  second.shadow.querySelector('.auto-toggle').click();
  assert.equal(second.shadow.querySelector('.auto-toggle').dataset.active, 'false');
  assert.equal(storage.get('autoExport'), false);
});

test('mark as manual silences auto-export and standalone history table page copies and exports TXT/CSV', async (t) => {
  // Direct unit checks for Markdown TXT & formula-safe CSV serialization.
  const sampleItems = [
    {
      key: 'stream:a?1', title: 'Q4 | Plan, "Final"', updatedAt: '2026-12-15T10:00:00.000Z',
      resources: { transcript: { done: true, formats: ['txt', 'json'], count: 42 }, audio: { done: true, format: 'm4a', durationMs: 65000 }, video: { done: false } },
    },
    {
      key: 'stream:a?2', title: '=CMD|calc', updatedAt: '2026-12-14T09:00:00.000Z',
      resources: { transcript: { done: true, manual: true }, audio: { done: true, manual: true }, video: { done: true, manual: true } },
    },
  ];
  assert.equal(exporter.recordMode(sampleItems[0]), 'script');
  assert.equal(exporter.recordMode(sampleItems[1]), 'manual');
  const md = exporter.buildHistoryTxt(sampleItems);
  assert.match(md, /Q4 \\\| Plan, "Final"/);
  assert.match(md, /✓ TXT\+JSON \(42\)/);
  assert.match(md, /✓ M4A \(01:05\)/);
  const csv = exporter.buildHistoryCsv(sampleItems);
  assert.match(csv, /"Q4 \| Plan, ""Final"""/);
  assert.match(csv, /'=CMD\|calc/);

  const storage = new Map([[
    'exportHistory',
    {
      'stream:example.sharepoint.com/personal/test/_layouts/15/stream.aspx?prev1': {
        key: 'stream:example.sharepoint.com/personal/test/_layouts/15/stream.aspx?prev1',
        title: 'Sprint Review',
        normTitle: 'sprint review',
        updatedAt: '2026-12-14T08:00:00.000Z',
        resources: {
          transcript: { done: true, manual: false, formats: ['txt'], count: 12 },
          audio: { done: true, manual: false, format: 'm4a', durationMs: 90000 },
          video: { done: false },
        },
      },
    },
  ]]);

  function mountPage(url, title) {
    const dom = new JSDOM(`<html lang="en"><head><title>${title}</title></head><body><div id="scrollToTargetTargetedFocusZone"><div role="group" aria-label="Ada 00:01"><span data-transcript-copy-field="text" data-transcript-entry-id="m/1" aria-posinset="1" aria-setsize="1">Legacy talk</span></div></div></body></html>`, {
      url, runScripts: 'outside-only', pretendToBeVisual: true,
    });
    const win = dom.window; t.after(() => win.close());
    Object.defineProperty(win.navigator, 'languages', { value: ['en-US'], configurable: true });
    win.Blob = Blob;
    const scroller = win.document.getElementById('scrollToTargetTargetedFocusZone');
    Object.defineProperties(scroller, { clientHeight: { value: 200 }, scrollHeight: { value: 100 } });
    const row = scroller.querySelector('[data-transcript-copy-field="text"]');
    row.__reactFiber$m = { return: { memoizedProps: { items: [{ entryId: 'm/1', type: 'Text', speakerDisplayName: 'Ada', text: 'Legacy talk', timestamp: 'PT1S', endTime: 'PT3S' }] } } };
    win.GM_getValue = (k, fallback) => (storage.has(k) ? JSON.parse(JSON.stringify(storage.get(k))) : fallback);
    win.GM_setValue = (k, v) => storage.set(k, JSON.parse(JSON.stringify(v)));
    win.eval(source);
    return { win, shadow: win.document.getElementById('teams-transcript-exporter-host').shadowRoot };
  }

  // First visit to legacy meeting: prompt shows + mark-manual button is visible.
  const first = mountPage('https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=legacy1&referrerScenario=a', 'Legacy All-Hands.mp4');
  await new Promise((resolve) => setTimeout(resolve, 320));
  assert.equal(first.shadow.querySelector('.bundle-prompt').hidden, false);
  assert.equal(first.shadow.querySelector('.mark-manual').hidden, false);

  // Mark as manual: silences prompt immediately, shows manual pill, hides mark-manual button.
  first.shadow.querySelector('.mark-manual').click();
  assert.equal(first.shadow.querySelector('.bundle-prompt').hidden, true);
  assert.equal(first.shadow.querySelector('.mark-manual').hidden, true);
  assert.equal(first.shadow.querySelector('.bundle-footer').dataset.done, 'true');
  assert.equal(first.shadow.querySelector('.bundle-footer').dataset.manual, 'true');
  assert.equal(first.shadow.querySelector('.transcript-done').dataset.manual, 'true');

  // Revisit same legacy meeting: completely silent!
  const second = mountPage('https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=legacy1&referrerScenario=b', 'Legacy All-Hands.mp4');
  await new Promise((resolve) => setTimeout(resolve, 320));
  assert.equal(second.shadow.querySelector('.bundle-prompt').hidden, true, 'manually marked meeting must stay silent');
  assert.equal(second.shadow.querySelector('.mark-manual').hidden, true);

  // Open standalone history table page in a mock popup tab.
  const popupDom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'https://example.sharepoint.com/', pretendToBeVisual: true });
  t.after(() => popupDom.window.close());
  const copied = [];
  const popupDownloads = [];
  const popupBlobs = [];
  popupDom.window.Blob = Blob;
  popupDom.window.focus = () => {};
  popupDom.window.URL.createObjectURL = (blob) => { popupBlobs.push(blob); return `blob:hist-${popupBlobs.length}`; };
  popupDom.window.URL.revokeObjectURL = () => {};
  popupDom.window.HTMLAnchorElement.prototype.click = function () { popupDownloads.push(this.download); };
  Object.defineProperty(popupDom.window.navigator, 'clipboard', {
    value: { writeText: async (text) => { copied.push(text); } },
    configurable: true,
  });
  second.win.open = () => popupDom.window;

  second.shadow.querySelector('.history-toggle').click();
  assert.ok(second.shadow.querySelector('.hist-mode'), 'history card shows manual badge');
  second.shadow.querySelector('.hist-open-page').click();

  const pdoc = popupDom.window.document;
  assert.equal(pdoc.querySelectorAll('tbody tr').length, 2);
  const statVals = [...pdoc.querySelectorAll('.stat-val')].map((n) => n.textContent);
  assert.deepEqual(statVals, ['2', '2', '2', '1']);

  // Filter to Manual only, copy for AI, then export TXT & CSV.
  pdoc.querySelector('.btn-seg[data-filter="manual"]').click();
  assert.equal(pdoc.querySelectorAll('tbody tr').length, 1);
  assert.match(pdoc.querySelector('tbody tr').textContent, /Legacy All-Hands/);

  pdoc.querySelector('.btn-seg[data-filter="all"]').click();
  assert.equal(pdoc.querySelectorAll('tbody tr').length, 2);

  pdoc.querySelector('.page-copy').click();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(copied.length, 1);
  assert.match(copied[0], /\| # \| Meeting \|/);
  assert.match(copied[0], /Legacy All-Hands.*Manual/);
  assert.match(copied[0], /Sprint Review.*TXT \(12\)/);

  pdoc.querySelector('.page-txt').click();
  pdoc.querySelector('.page-csv').click();
  assert.equal(popupDownloads.length, 2);
  assert.match(popupDownloads[0], /^teams-export-history-.*\.txt$/);
  assert.match(popupDownloads[1], /^teams-export-history-.*\.csv$/);
  const csvBytes = [...new Uint8Array(await popupBlobs[1].arrayBuffer()).slice(0, 6)];
  assert.deepEqual(csvBytes.slice(0, 3), [0xef, 0xbb, 0xbf], 'CSV download includes UTF-8 BOM for Excel');
  assert.notDeepEqual(csvBytes.slice(3, 6), [0xef, 0xbb, 0xbf], 'CSV download must not double BOM');

  // Deleting a row in the table page syncs back to GM_setValue storage.
  pdoc.querySelector('.del-btn').click();
  assert.equal(pdoc.querySelectorAll('tbody tr').length, 1);
  assert.equal(Object.keys(storage.get('exportHistory')).length, 1);
});
