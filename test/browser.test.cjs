const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const source = readFileSync(require.resolve('../teams-transcript-export.user.js'), 'utf8');

function fakeClock(win) {
  let now = 0; let id = 0; const timers = new Map();
  win.setTimeout = (callback, ms = 0) => { timers.set(++id, { callback, at: now + ms }); return id; };
  win.clearTimeout = (key) => timers.delete(key);
  win.Date.now = () => now;
  return {
    get now() { return now; },
    pending: () => [...timers.values()].map((timer) => timer.at - now),
    async advance(ms) {
      const end = now + ms;
      await new Promise(setImmediate);
      while (true) {
        const next = [...timers.entries()].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        now = next[1].at; timers.delete(next[0]); next[1].callback();
        await new Promise(setImmediate);
      }
      now = end; await new Promise(setImmediate);
    },
  };
}

function browser({ lang = '', navigatorLanguages = ['en-US'], savedFormats = null, legacyFormat = 'json', virtualTime = false, beforeEval = () => {} } = {}) {
  const dom = new JSDOM(`<html lang="${lang}"><head><title>Test meeting</title></head><body><div id="scrollToTargetTargetedFocusZone"><div role="group" aria-label="Ada 00:01"><span data-transcript-copy-field="text" data-transcript-entry-id="fixture/1" aria-posinset="1" aria-setsize="1">Hello</span></div></div></body></html>`, {
    url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=fixture', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const win = dom.window;
  const clock = virtualTime ? fakeClock(win) : null;
  win.TextDecoder = TextDecoder;
  Object.defineProperty(win.navigator, 'languages', { value: navigatorLanguages, configurable: true });
  Object.defineProperty(win.navigator, 'language', { value: navigatorLanguages[0] || '', configurable: true });
  const scroller = win.document.getElementById('scrollToTargetTargetedFocusZone');
  Object.defineProperties(scroller, { clientHeight: { value: 200 }, scrollHeight: { value: 100 } });
  const blobs = []; const downloads = []; const saved = new Map();
  win.Blob = Blob;
  win.URL.createObjectURL = (blob) => { blobs.push(blob); return 'blob:fixture'; };
  win.URL.revokeObjectURL = () => {};
  win.HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
  win.GM_getValue = (key, fallback) => {
    if (key === 'exportFormats' && savedFormats !== null) return savedFormats;
    if (key === 'exportFormat' && legacyFormat !== null) return legacyFormat;
    return fallback;
  };
  win.GM_setValue = (key, value) => { saved.set(key, JSON.parse(JSON.stringify(value))); };
  let payload; let fetchCount = 0; let nativeResponse;
  win.fetch = async (url, options) => {
    fetchCount++;
    if (String(url) !== '/transcript' && nativeResponse) return nativeResponse(url, options);
    if (String(url).includes('/expired')) return new Response('', { status: 403 });
    return Response.json(payload);
  };
  beforeEval(win);
  win.eval(source);
  const shadow = win.document.getElementById('teams-transcript-exporter-host').shadowRoot;
  return {
    win, shadow, blobs, downloads, saved, clock,
    setNativeResponse: (response) => { nativeResponse = response; },
    getFetchCount: () => fetchCount,
    async capture(value) { payload = value; await win.fetch('/transcript'); await new Promise(setImmediate); },
  };
}

async function exportJson(b, elapsed = 0) {
  b.shadow.querySelector('.export').click();
  if (b.clock) await b.clock.advance(elapsed);
  else for (let i = 0; i < 100 && b.shadow.querySelector('.export').disabled; i++) await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(b.shadow.querySelector('.export').disabled, false);
  assert.equal(b.blobs.length, 1);
  return JSON.parse(await b.blobs[0].text());
}

test('toolbar exports verified native JSON, with no raw API payload', async (t) => {
  const b = browser(); t.after(() => b.win.close());
  await b.capture({ privateMetadata: 'must not export', entries: [{ speakerDisplayName: 'Ada', text: 'Hello', startOffset: 'PT1S' }] });
  const result = await exportJson(b);
  assert.equal(result.source, 'native');
  assert.equal(result.complete, true);
  assert.equal(result.count, 1);
  assert.equal(result.expectedCount, 1);
  assert.equal(result.privateMetadata, undefined);
  assert.equal(b.shadow.querySelector('.cancel').hidden, true);
  assert.match(b.shadow.querySelector('.status').textContent, /verified/);
});

test('expired native URL falls back to verified DOM JSON', async (t) => {
  const b = browser(); t.after(() => b.win.close());
  await b.capture({ transcripts: [{ temporaryDownloadUrl: 'https://example.invalid/expired' }] });
  const result = await exportJson(b);
  assert.equal(result.source, 'dom');
  assert.equal(result.complete, true);
  assert.equal(result.entries[0].text, 'Hello');
  assert.equal(b.getFetchCount(), 2, '403 must not be retried');
});

const nativePayload = { entries: [{ speakerDisplayName: 'Ada', text: 'Hello', startOffset: 'PT1S' }] };
const metadataPayload = { transcripts: [{ temporaryDownloadUrl: 'https://example.invalid/transcript-data' }] };

test('slow streamed JSON uses a fresh inactivity budget per chunk and cleans up timers', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  await b.capture(metadataPayload);
  b.win.document.querySelector('[data-transcript-copy-field="text"]').textContent = 'Hello 你好';
  const bytes = new TextEncoder().encode(JSON.stringify({ entries: [{ ...nativePayload.entries[0], text: 'Hello 你好' }] }));
  // Include a split UTF-8 character to exercise incremental decoding.
  const split = bytes.indexOf(228) + 1;
  const chunks = [bytes.slice(0, 20), bytes.slice(20, split), bytes.slice(split)];
  let released = 0; let cancelled = 0; let requestSignal;
  b.setNativeResponse((url, { signal }) => {
    requestSignal = signal;
    return new Promise((resolve) => b.win.setTimeout(() => resolve({
      ok: true,
      body: { getReader: () => ({
        read: () => new Promise((next) => b.win.setTimeout(() => next(chunks.length ? { value: chunks.shift(), done: false } : { done: true }), 15000)),
        releaseLock: () => released++, cancel: () => cancelled++,
      }) },
    }), 20000));
  });
  const result = await exportJson(b, 80000);
  assert.equal(result.source, 'native');
  assert.equal(result.entries[0].text, 'Hello 你好');
  assert.equal(b.getFetchCount(), 2);
  assert.equal(requestSignal.aborted, false);
  assert.equal(released, 1); assert.equal(cancelled, 0);
  assert.ok(b.clock.pending().every((delay) => [250, 30000].includes(delay)), 'only UI scheduling and download URL cleanup may remain');
});

test('503 honors Retry-After before retrying successfully', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  await b.capture(metadataPayload);
  const calls = [];
  b.setNativeResponse(() => {
    calls.push(b.clock.now);
    return calls.length === 1 ? new Response('', { status: 503, headers: { 'Retry-After': '3' } }) : Response.json(nativePayload);
  });
  const result = await exportJson(b, 3000);
  assert.equal(result.source, 'native');
  assert.deepEqual(calls, [0, 3000]);
});

test('transient HTTP failures and internal AbortError retry; authorization failures fall back immediately', async (t) => {
  for (const status of [408, 429, 500, 502, 504, 'AbortError', 401, 403, 404]) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close());
    await b.capture(metadataPayload);
    let calls = 0;
    b.setNativeResponse(() => {
      if (++calls > 1) return Response.json(nativePayload);
      if (status === 'AbortError') { const error = new Error('Aborted internally'); error.name = status; throw error; }
      return new Response('', { status });
    });
    const retryable = ![401, 403, 404].includes(status);
    const result = await exportJson(b, retryable ? 1000 : 360);
    assert.equal(result.source, retryable ? 'native' : 'dom', String(status));
    assert.equal(calls, retryable ? 2 : 1, String(status));
  }
});

test('TTFB timeout retries even when the fetch mock ignores abort', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  await b.capture(metadataPayload);
  const calls = []; const signals = [];
  b.setNativeResponse((url, { signal }) => {
    calls.push(b.clock.now); signals.push(signal);
    return calls.length === 1 ? new Promise(() => {}) : Response.json(nativePayload);
  });
  const result = await exportJson(b, 46000);
  assert.equal(result.source, 'native');
  assert.deepEqual(calls, [0, 46000]);
  assert.equal(signals[0].aborted, true);
  assert.equal(signals[1].aborted, false);
});

test('non-streaming JSON has a longer body budget and retries a stalled body', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  await b.capture(metadataPayload);
  const calls = [];
  b.setNativeResponse(() => {
    calls.push(b.clock.now);
    return { ok: true, json: () => calls.length === 1 ? new Promise(() => {})
      : new Promise((resolve) => b.win.setTimeout(() => resolve(nativePayload), 59000)) };
  });
  const result = await exportJson(b, 120000);
  assert.equal(result.source, 'native');
  assert.deepEqual(calls, [0, 61000]);
});

test('stream inactivity timeout cancels and releases the reader before retry', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  await b.capture(metadataPayload);
  let calls = 0; let cancelled = 0; let released = 0;
  b.setNativeResponse(() => ++calls === 1 ? { ok: true, body: { getReader: () => ({
    read: () => new Promise(() => {}), cancel: () => cancelled++, releaseLock: () => released++,
  }) } } : Response.json(nativePayload));
  const result = await exportJson(b, 21000);
  assert.equal(result.source, 'native');
  assert.equal(calls, 2); assert.equal(cancelled, 1); assert.equal(released, 1);
});

test('retry attempts are bounded and use exponential backoff before DOM fallback', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  await b.capture(metadataPayload);
  const calls = [];
  b.setNativeResponse(() => { calls.push(b.clock.now); throw new TypeError('Network failure'); });
  const result = await exportJson(b, 7360);
  assert.equal(result.source, 'dom');
  assert.deepEqual(calls, [0, 1000, 3000, 7000]);
});

test('user cancellation interrupts headers, body reads and retry backoff immediately', async (t) => {
  for (const stage of ['headers', 'stream', 'json', 'backoff']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close());
    await b.capture(metadataPayload);
    let calls = 0; let requestSignal; let released = 0; let cancelled = 0;
    b.setNativeResponse((url, { signal }) => {
      calls++; requestSignal = signal;
      if (stage === 'backoff') return new Response('', { status: 503 });
      if (stage === 'json') return { ok: true, json: () => new Promise(() => {}) };
      if (stage === 'stream') return { ok: true, body: { getReader: () => ({
        read: () => new Promise(() => {}), cancel: () => cancelled++, releaseLock: () => released++,
      }) } };
      return new Promise(() => {});
    });
    b.shadow.querySelector('.export').click(); await b.clock.advance(0);
    b.shadow.querySelector('.cancel').click(); await b.clock.advance(0);
    assert.equal(b.shadow.querySelector('.export').disabled, false, stage);
    assert.equal(b.blobs.length, 0); assert.equal(calls, 1);
    assert.match(b.shadow.querySelector('.status').textContent, /cancelled/);
    if (stage !== 'backoff') assert.equal(requestSignal.aborted, true);
    if (stage === 'stream') { assert.equal(cancelled, 1); assert.equal(released, 1); }
    assert.ok(b.clock.pending().every((delay) => delay === 250), 'request and backoff timers must be cleared');
    await b.clock.advance(100000); assert.equal(calls, 1);
  }
});

test('later metadata and smaller native payloads preserve the more complete cache', async (t) => {
  const b = browser(); t.after(() => b.win.close());
  b.win.document.querySelector('[aria-setsize]').setAttribute('aria-setsize', '2');
  await b.capture({ entries: [...nativePayload.entries, { text: 'Second entry', startOffset: 'PT2S' }] });
  await b.capture({ entries: [{ ...nativePayload.entries[0], text: 'Wrong fragment' }, { text: '   ' }, { text: '' }] });
  await b.capture(metadataPayload);
  const result = await exportJson(b);
  assert.equal(result.source, 'native');
  assert.equal(result.count, 2);
  assert.equal(result.entries[0].text, 'Hello');
  assert.equal(b.getFetchCount(), 3, 'metadata must not invalidate the cached payload');
});

test('equally complete native updates can refresh the cache', async (t) => {
  const b = browser(); t.after(() => b.win.close());
  await b.capture(nativePayload);
  await b.capture({ entries: [{ ...nativePayload.entries[0], endOffset: 'PT3S' }] });
  const result = await exportJson(b);
  assert.equal(result.source, 'native');
  assert.equal(result.entries[0].endMs, 3000);
});

test('native millisecond offsets match DOM timestamps rounded to seconds', async (t) => {
  const b = browser(); t.after(() => b.win.close());
  await b.capture({ entries: [{ speakerDisplayName: 'Ada', text: 'Hello', startOffset: 1450 }] });
  const result = await exportJson(b);
  assert.equal(result.source, 'native');
  assert.equal(result.entries[0].startMs, 1450);
});

test('navigation invalidates old native cache before exporting', async (t) => {
  const b = browser(); t.after(() => b.win.close());
  await b.capture({ entries: [{ speakerDisplayName: 'Ada', text: 'Hello', startOffset: 'PT1S' }] });
  b.win.history.replaceState({}, '', '?id=other');
  const result = await exportJson(b);
  assert.equal(result.source, 'dom');
});

test('toolbar cancellation produces no download and restores controls', async (t) => {
  const b = browser(); t.after(() => b.win.close());
  b.shadow.querySelector('.export').click();
  assert.equal(b.shadow.querySelector('.cancel').hidden, false);
  b.shadow.querySelector('.cancel').click();
  for (let i = 0; i < 100 && b.shadow.querySelector('.export').disabled; i++) await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(b.blobs.length, 0);
  assert.equal(b.shadow.querySelector('.export').disabled, false);
  assert.equal([...b.shadow.querySelectorAll('.format-option')].every((btn) => !btn.disabled), true);
  assert.match(b.shadow.querySelector('.status').textContent, /cancelled/);
});

test('toolbar auto-adapts to browser language with no manual language selector', (t) => {
  for (const [navigatorLanguages, expected] of [
    [['zh-CN'], '导出'],
    [['fr-FR'], 'Exporter'],
    [['de-DE'], 'Exportieren'],
    [['ko-KR'], '내보내기'],
    [['ja-JP'], 'エクスポート'],
    [['en-US'], 'Export'],
  ]) {
    const b = browser({ navigatorLanguages }); t.after(() => b.win.close());
    assert.equal(b.shadow.querySelector('.language'), null);
    assert.equal(b.shadow.querySelector('.export-label').textContent, expected);
  }
});

test('multi-select formats collect once and generate multiple files', async (t) => {
  const b = browser({ savedFormats: ['txt'], legacyFormat: null }); t.after(() => b.win.close());
  await b.capture({ transcripts: [{ temporaryDownloadUrl: 'https://example.invalid/transcript-data' }] });
  const fetchesBefore = b.getFetchCount();

  const txtBtn = b.shadow.querySelector('.format-option[data-format="txt"]');
  const jsonBtn = b.shadow.querySelector('.format-option[data-format="json"]');
  assert.equal(txtBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(jsonBtn.getAttribute('aria-pressed'), 'false');

  // Cannot deselect the last remaining format
  txtBtn.click();
  assert.equal(txtBtn.getAttribute('aria-pressed'), 'true');

  // Enable JSON alongside TXT
  jsonBtn.click();
  assert.equal(jsonBtn.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(b.saved.get('exportFormats'), ['txt', 'json']);

  await b.capture({ entries: [{ speakerDisplayName: 'Ada', text: 'Hello', startOffset: 'PT1S' }] });
  b.shadow.querySelector('.export').click();
  for (let i = 0; i < 100 && b.shadow.querySelector('.export').disabled; i++) await new Promise((resolve) => setTimeout(resolve, 10));

  assert.equal(b.shadow.querySelector('.export').disabled, false);
  assert.equal(b.downloads.length, 2);
  assert.match(b.downloads[0], /\.txt$/);
  assert.match(b.downloads[1], /\.json$/);
  assert.equal(b.getFetchCount(), fetchesBefore + 1);
  assert.match(await b.blobs[0].text(), /\[00:00:01 \| Ada\] Hello/);
  const json = JSON.parse(await b.blobs[1].text());
  assert.equal(json.count, 1);
  assert.match(b.shadow.querySelector('.status').textContent, /TXT, JSON/);
});

test('drag handle moves the toolbar and collapsed pill drags without expanding', (t) => {
  const b = browser(); t.after(() => b.win.close());
  const panel = b.shadow.querySelector('.panel');
  const dragHandle = b.shadow.querySelector('.drag-handle');
  const collapseBtn = b.shadow.querySelector('.collapse');
  const expandBtn = b.shadow.querySelector('.expand');

  panel.getBoundingClientRect = () => ({ left: 500, top: 400, width: 260, height: 44, right: 760, bottom: 444 });
  dragHandle.dispatchEvent(new b.win.MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 510, clientY: 410 }));
  b.win.dispatchEvent(new b.win.MouseEvent('pointermove', { bubbles: true, clientX: 410, clientY: 310 }));
  assert.equal(panel.dataset.dragging, 'true');
  b.win.dispatchEvent(new b.win.MouseEvent('pointerup', { bubbles: true }));
  assert.equal(panel.dataset.dragging, 'false');
  assert.equal(panel.style.left, '400px');
  assert.equal(panel.style.top, '300px');
  assert.deepEqual(b.saved.get('panelPosition'), { left: 400, top: 300 });

  collapseBtn.click();
  assert.equal(panel.dataset.collapsed, 'true');
  assert.equal(expandBtn.hidden, false);

  // Dragging the collapsed pill moves it without expanding
  panel.getBoundingClientRect = () => ({ left: 400, top: 300, width: 40, height: 40, right: 440, bottom: 340 });
  expandBtn.dispatchEvent(new b.win.MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 420, clientY: 320 }));
  b.win.dispatchEvent(new b.win.MouseEvent('pointermove', { bubbles: true, clientX: 320, clientY: 220 }));
  b.win.dispatchEvent(new b.win.MouseEvent('pointerup', { bubbles: true }));
  expandBtn.click();
  assert.equal(panel.dataset.collapsed, 'true');
  assert.equal(panel.style.left, '300px');
  assert.equal(panel.style.top, '200px');

  // Normal click expands it
  expandBtn.click();
  assert.equal(panel.dataset.collapsed, 'false');
  assert.equal(expandBtn.hidden, true);
});

const vttPayload = '\uFEFF  WEBVTT\r\n\r\n00:01.000 --> 00:02.000\r\n<v Ada>Hello</v>\r\n';
const pageTwoUrl = 'https://example.sharepoint.com/transcript?page=2';
const secondEntry = { speakerDisplayName: 'Lin', text: 'Second', startOffset: 'PT3S' };
const setExpected = (b, count) => b.win.document.querySelector('[data-transcript-copy-field="text"]').setAttribute('aria-setsize', String(count));
async function settleExport(b, elapsed = 30000) {
  await b.clock.advance(elapsed);
  assert.equal(b.shadow.querySelector('.export').disabled, false);
}
async function captureResponse(b, response) {
  b.setNativeResponse(() => response);
  await b.win.fetch('/captions'); await new Promise(setImmediate);
}

test('native VTT active fetch supports streaming, text-only responses and header sniffing', async (t) => {
  for (const mode of ['stream', 'text', 'sniff']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close());
    await b.capture(metadataPayload);
    b.setNativeResponse(() => mode === 'text'
      ? { ok: true, headers: new Headers({ 'content-type': 'text/vtt' }), text: async () => vttPayload }
      : new Response(vttPayload, { headers: { 'content-type': mode === 'sniff' ? 'application/octet-stream' : 'text/vtt; charset=utf-8' } }));
    const result = await exportJson(b);
    assert.equal(result.source, 'native', mode); assert.equal(result.complete, true);
    assert.equal(result.entries[0].speaker, 'Ada'); assert.equal(result.entries[0].endMs, 2000);
    assert.equal(b.getFetchCount(), 2);
  }
});

test('passive fetch intercepts VTT by header or signature and preserves a larger cache', async (t) => {
  for (const contentType of ['text/vtt', 'text/plain', '']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close());
    await captureResponse(b, new Response(vttPayload, { headers: { 'content-type': contentType } }));
    const result = await exportJson(b);
    assert.equal(result.source, 'native'); assert.equal(result.entries[0].text, 'Hello');
  }
  const b = browser({ virtualTime: true }); t.after(() => b.win.close()); setExpected(b, 2);
  await b.capture({ entries: [...nativePayload.entries, secondEntry] });
  await captureResponse(b, new Response(vttPayload, { headers: { 'content-type': 'text/vtt' } }));
  assert.equal((await exportJson(b)).count, 2);
});

test('passive fetch skips binary media without reading and safely cancels the clone', async (t) => {
  for (const contentType of ['video/mp4', 'audio/mpeg', 'application/octet-stream', 'image/png']) {
    for (const mode of ['text', 'json']) {
      const b = browser({ virtualTime: true }); t.after(() => b.win.close());
      let reads = 0; let cancellations = 0;
      const clone = {
        headers: new Headers({ 'content-type': contentType }),
        json: async () => { reads++; return nativePayload; },
      };
      if (mode === 'text') clone.text = async () => { reads++; return JSON.stringify(nativePayload); };
      if (contentType !== 'image/png') clone.body = { cancel: () => {
        cancellations++;
        if (contentType === 'audio/mpeg') throw new Error('Stream already locked');
        if (contentType === 'application/octet-stream') return Promise.reject(new Error('Stream already closed'));
        // A tee branch can remain pending until the page consumes its response.
        return new Promise(() => {});
      } };
      const response = { clone: () => clone };
      b.setNativeResponse(() => response);
      assert.equal(await b.win.fetch('/media'), response, 'the page must receive the original response');
      await new Promise(setImmediate);
      assert.equal(reads, 0, `${contentType}/${mode}: binary data must not be decoded`);
      assert.equal(cancellations, contentType === 'image/png' ? 0 : 1);
    }
  }
});

test('XHR skips binary media before accessing responseText', (t) => {
  let reads = 0;
  const b = browser({ beforeEval: (win) => {
    win.XMLHttpRequest = class extends win.EventTarget {
      open() {}
      send() { this.dispatchEvent(new win.Event('load')); }
      get responseText() { reads++; return JSON.stringify(nativePayload); }
      getResponseHeader() { return this.contentType; }
    };
  } }); t.after(() => b.win.close());
  for (const contentType of ['video/mp4', 'audio/mpeg', 'application/octet-stream', 'image/png']) {
    const xhr = new b.win.XMLHttpRequest();
    xhr.responseType = ''; xhr.contentType = contentType;
    xhr.open('GET', '/media'); xhr.send();
    assert.equal(reads, 0, contentType);
  }
});

test('XHR intercepts VTT by header and signature, as well as JSON responseType', async (t) => {
  for (const mode of ['vtt', 'sniff', 'no-header', 'json']) {
    let xhr;
    const b = browser({ virtualTime: true, beforeEval: (win) => {
      win.XMLHttpRequest = class extends win.EventTarget {
        open() {}
        send() {
          this.responseType = mode === 'json' ? 'json' : '';
          this.response = nativePayload; this.responseText = vttPayload;
          this.dispatchEvent(new win.Event('load'));
        }
        getResponseHeader() { return mode === 'vtt' ? 'text/vtt' : mode === 'no-header' ? null : mode === 'json' ? 'application/octet-stream' : 'text/plain'; }
      };
    } }); t.after(() => b.win.close());
    xhr = new b.win.XMLHttpRequest(); xhr.open('GET', '/transcript'); xhr.send();
    const result = await exportJson(b);
    assert.equal(result.source, 'native', mode); assert.equal(result.entries[0].text, 'Hello');
  }
});

test('active and passive JSON pagination merge pages, infer boundary timing and cache the complete chain', async (t) => {
  for (const [mode, key] of [['active', '@odata.nextLink'], ['passive', 'nextLink'], ['passive', 'nextPageUrl'], ['passive', 'nextPage'], ['passive', 'next']]) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close()); setExpected(b, 3);
    const pageOne = { data: { ...nativePayload, [key]: pageTwoUrl } };
    if (mode === 'active') await b.capture(metadataPayload);
    else await b.capture(pageOne);
    const calls = [];
    b.setNativeResponse((url) => {
      calls.push(url);
      if (String(url).includes('transcript-data')) return Response.json(pageOne);
      if (url === pageTwoUrl) return Response.json({ entries: [secondEntry], nextLink: 'https://example.sharepoint.com/transcript?page=3' });
      return Response.json({ entries: [{ text: 'Third', startOffset: 'PT6S' }] });
    });
    const result = await exportJson(b);
    assert.equal(result.source, 'native', `${mode}/${key}`); assert.equal(result.complete, true);
    assert.deepEqual(result.entries.map((entry) => entry.index), [0, 1, 2]);
    assert.deepEqual(result.entries.map((entry) => entry.endMs), [3000, 6000, 11000]);
    assert.equal(calls.length, mode === 'active' ? 3 : 2);
    const callCount = calls.length;
    b.blobs.length = 0;
    assert.equal((await exportJson(b)).source, 'native');
    assert.equal(calls.length, callCount, 'the completed cache must not request pages again');
    assert.equal(b.shadow.querySelector('.progress-fill').style.width, '0%');
  }
});

test('pagination loop, unsafe destinations and excessive chains fall back without duplicate native entries', async (t) => {
  for (const mode of ['self', 'cycle', 'limit', 'insecure', 'foreign', 'spoof', 'credentials', 'port']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close());
    const destinations = {
      self: 'https://example.sharepoint.com/transcript', cycle: pageTwoUrl, limit: pageTwoUrl,
      insecure: 'http://example.sharepoint.com/transcript', foreign: 'https://untrusted.invalid/transcript',
      spoof: 'https://sharepoint.com.attacker.invalid/transcript', credentials: 'https://user@example.sharepoint.com/transcript',
      port: 'https://example.sharepoint.com:444/transcript',
    };
    await b.capture({ ...nativePayload, nextLink: destinations[mode] });
    let calls = 0;
    b.setNativeResponse(() => {
      calls++;
      return Response.json({ entries: [secondEntry], nextLink: mode === 'limit'
        ? `https://example.sharepoint.com/transcript?page=${calls + 2}` : pageTwoUrl });
    });
    const result = await exportJson(b, 360);
    assert.equal(result.source, 'dom', mode); assert.equal(result.count, 1);
    assert.equal(calls, mode === 'limit' ? 49 : mode === 'cycle' ? 1 : 0, mode);
  }
});

test('pagination permits the original request host and trusted Microsoft hosts', async (t) => {
  for (const destination of ['https://example.invalid/transcript?page=2', 'https://graph.microsoft.com/transcript', 'https://tenant.sharepoint.cn/transcript']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close()); setExpected(b, 2);
    await b.capture(metadataPayload);
    const calls = [];
    b.setNativeResponse((url) => {
      calls.push(url);
      return Response.json(calls.length === 1 ? { ...nativePayload, nextLink: destination } : { entries: [secondEntry] });
    });
    assert.equal((await exportJson(b)).source, 'native'); assert.equal(calls[1], destination);
  }
});

test('pagination page failure falls back, retries transient failures and supports immediate cancellation', async (t) => {
  for (const mode of ['403', 'retry', 'cancel', 'switch']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close());
    if (mode === 'retry') setExpected(b, 2);
    await b.capture({ ...nativePayload, nextLink: pageTwoUrl });
    let calls = 0; let signal;
    b.setNativeResponse((url, options) => {
      calls++; signal = options.signal;
      if (mode === 'cancel' || mode === 'switch') return new Promise(() => {});
      if (mode === '403') return new Response('', { status: 403 });
      return calls === 1 ? new Response('', { status: 503 }) : Response.json({ entries: [secondEntry] });
    });
    if (mode === 'cancel' || mode === 'switch') {
      b.shadow.querySelector('.export').click(); await b.clock.advance(0);
      if (mode === 'cancel') b.shadow.querySelector('.cancel').click();
      else { b.win.document.title = 'Different meeting'; b.shadow.querySelector('.cancel').click(); }
      await settleExport(b, 0);
      assert.equal(signal.aborted, true); assert.equal(b.blobs.length, 0);
      assert.equal(b.shadow.querySelector('.partial-export').hidden, true);
    } else {
      const result = await exportJson(b, mode === 'retry' ? 1000 : 360);
      assert.equal(result.source, mode === 'retry' ? 'native' : 'dom');
      assert.equal(calls, mode === 'retry' ? 2 : 1);
    }
  }
});

test('Wake Lock is requested and released on success, failure and cancellation', async (t) => {
  for (const mode of ['success', 'failure', 'cancel']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close());
    let requested = 0; let released = 0;
    Object.defineProperty(b.win.navigator, 'wakeLock', { value: { request: async (type) => {
      assert.equal(type, 'screen'); requested++; return { release: async () => released++ };
    } } });
    if (mode === 'success') await b.capture(nativePayload);
    if (mode === 'failure') {
      const input = b.win.document.createElement('input'); input.id = 'transcriptSearchBox'; input.value = 'filter'; b.win.document.body.append(input);
    }
    b.shadow.querySelector('.export').click();
    if (mode === 'cancel') b.shadow.querySelector('.cancel').click();
    await settleExport(b, 0);
    assert.equal(requested, 1, mode); assert.equal(released, 1, mode);
    assert.equal(b.blobs.length, mode === 'success' ? 1 : 0);
  }
});

test('Wake Lock errors are silent and a lock granted after export still gets released', async (t) => {
  for (const mode of ['request-error', 'release-error', 'late']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close());
    let resolveLock; let released = 0;
    Object.defineProperty(b.win.navigator, 'wakeLock', { value: { request: () => {
      if (mode === 'request-error') throw new Error('Not supported');
      if (mode === 'late') return new Promise((resolve) => { resolveLock = resolve; });
      return Promise.resolve({ release: () => { released++; throw new Error('Released already'); } });
    } } });
    await b.capture(nativePayload);
    assert.equal((await exportJson(b)).source, 'native');
    if (mode === 'late') { resolveLock({ release: async () => released++ }); await b.clock.advance(0); }
    assert.equal(released, mode === 'request-error' ? 0 : 1);
    assert.equal(b.shadow.querySelector('.status').dataset.state, 'success');
  }
});

async function incompleteExport(b) {
  setExpected(b, 2);
  b.shadow.querySelector('.export').click();
  await settleExport(b);
  assert.equal(b.blobs.length, 0);
  assert.equal(b.shadow.querySelector('.partial-export').hidden, false);
}

test('incomplete DOM export offers an explicit partial export using the current formats then clears it', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  assert.equal(b.shadow.querySelector('.partial-export').hidden, true);
  await incompleteExport(b);
  b.shadow.querySelector('.format-option[data-format="txt"]').click();
  b.shadow.querySelector('.partial-export').click(); await b.clock.advance(0);
  assert.equal(b.blobs.length, 2);
  assert.ok(b.downloads.every((name) => /-partial\.(txt|json)$/.test(name)));
  const result = JSON.parse(await b.blobs[1].text());
  assert.equal(result.partial, true); assert.equal(result.complete, false);
  assert.equal(result.count, 1); assert.equal(result.expectedCount, 2);
  assert.match(b.shadow.querySelector('.status').textContent, /1 \/ 2.*incomplete/);
  assert.equal(b.shadow.querySelector('.status').dataset.state, 'warn');
  assert.equal(b.shadow.querySelector('.partial-export').hidden, true);
  b.shadow.querySelector('.partial-export').click(); assert.equal(b.blobs.length, 2);
});

test('partial export is cleared on a new export or meeting switch and rejects a stale click', async (t) => {
  for (const change of ['new', 'title', 'route']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close()); await incompleteExport(b);
    if (change === 'new') {
      b.shadow.querySelector('.export').click();
      assert.equal(b.shadow.querySelector('.partial-export').hidden, true);
      b.shadow.querySelector('.cancel').click(); await settleExport(b, 0);
    } else if (change === 'title') {
      b.win.document.title = 'Other meeting'; await b.clock.advance(250);
      assert.equal(b.shadow.querySelector('.partial-export').hidden, true);
    } else {
      b.win.history.replaceState({}, '', '?id=other');
      b.shadow.querySelector('.partial-export').click(); await b.clock.advance(0);
      assert.match(b.shadow.querySelector('.status').textContent, /changed/);
    }
    assert.equal(b.shadow.querySelector('.partial-export').hidden, true); assert.equal(b.blobs.length, 0);
  }
});

test('cancel, search, playing video, unstable entries and meeting switches never offer partial export', async (t) => {
  for (const change of ['cancel', 'search', 'video', 'unstable', 'switch']) {
    const b = browser({ virtualTime: true }); t.after(() => b.win.close()); setExpected(b, 2);
    b.shadow.querySelector('.export').click(); await b.clock.advance(360);
    if (change === 'cancel') b.shadow.querySelector('.cancel').click();
    if (change === 'search') {
      const input = b.win.document.createElement('input'); input.id = 'transcriptSearchBox'; input.value = 'filtered'; b.win.document.body.append(input);
    }
    if (change === 'video') {
      const video = b.win.document.createElement('video'); Object.defineProperty(video, 'paused', { value: false }); b.win.document.body.append(video);
    }
    if (change === 'switch') b.win.document.title = 'Another meeting';
    if (change === 'unstable') {
      const node = b.win.document.querySelector('[data-transcript-copy-field="text"]');
      node.removeAttribute('data-transcript-entry-id'); node.removeAttribute('aria-posinset');
    }
    await settleExport(b, 200);
    assert.equal(b.shadow.querySelector('.partial-export').hidden, true, change); assert.equal(b.blobs.length, 0);
  }
});

test('background collection status is localized and foreground collection resumes', async (t) => {
  const b = browser({ virtualTime: true, navigatorLanguages: ['zh-CN'] }); t.after(() => b.win.close());
  b.shadow.querySelector('.export').click(); await b.clock.advance(0);
  Object.defineProperty(b.win.document, 'hidden', { value: true, configurable: true });
  b.win.document.dispatchEvent(new b.win.Event('visibilitychange'));
  assert.match(b.shadow.querySelector('.status').textContent, /切回/);
  assert.equal(b.shadow.querySelector('.status').dataset.state, 'warn');
  Object.defineProperty(b.win.document, 'hidden', { value: false });
  b.win.document.dispatchEvent(new b.win.Event('visibilitychange'));
  await settleExport(b, 360); assert.equal(b.blobs.length, 1);
});
test('pagination reports merged counts while waiting for later pages and permits an empty terminal page', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close()); setExpected(b, 2);
  await b.capture({ ...nativePayload, nextLink: pageTwoUrl });
  let resolveSecond; let resolveLast;
  b.setNativeResponse((url) => url === pageTwoUrl
    ? new Promise((resolve) => { resolveSecond = resolve; })
    : new Promise((resolve) => { resolveLast = resolve; }));
  b.shadow.querySelector('.export').click(); await b.clock.advance(0);
  assert.match(b.shadow.querySelector('.status').textContent, /1 \/ 2/);
  assert.equal(b.shadow.querySelector('.progress-fill').style.width, '50%');
  resolveSecond(Response.json({ entries: [secondEntry], nextLink: 'https://example.sharepoint.com/transcript?page=3' }));
  await b.clock.advance(0);
  assert.match(b.shadow.querySelector('.status').textContent, /2 \/ 2/);
  assert.equal(b.shadow.querySelector('.progress-fill').style.width, '100%');
  resolveLast(Response.json({ entries: [] })); await settleExport(b, 0);
  const result = JSON.parse(await b.blobs[0].text());
  assert.equal(result.source, 'native'); assert.equal(result.count, 2);
});

test('switching meetings during pagination rejects the result and never caches it in the new meeting', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  await b.capture({ ...nativePayload, nextLink: pageTwoUrl });
  let resolvePage;
  b.setNativeResponse(() => new Promise((resolve) => { resolvePage = resolve; }));
  b.shadow.querySelector('.export').click(); await b.clock.advance(0);
  b.win.document.title = 'Next meeting';
  resolvePage(Response.json({ entries: [secondEntry] })); await settleExport(b, 250);
  assert.match(b.shadow.querySelector('.status').textContent, /changed/);
  assert.equal(b.shadow.querySelector('.partial-export').hidden, true); assert.equal(b.blobs.length, 0);
  const calls = b.getFetchCount();
  const result = await exportJson(b, 360);
  assert.equal(result.source, 'dom'); assert.equal(b.getFetchCount(), calls);
});

test('delayed passive VTT response from a previous meeting cannot populate the new cache', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  let resolveResponse;
  b.setNativeResponse(() => new Promise((resolve) => { resolveResponse = resolve; }));
  const pending = b.win.fetch('/captions');
  b.win.document.title = 'Other meeting';
  resolveResponse(new Response(vttPayload, { headers: { 'content-type': 'text/vtt' } }));
  await pending; await b.clock.advance(250);
  assert.equal((await exportJson(b, 360)).source, 'dom');
});

test('partial VTT is explicitly incomplete and format validation preserves the option for a retry', async (t) => {
  const b = browser({ virtualTime: true }); t.after(() => b.win.close());
  // An untimed event is safe in TXT/JSON, but timed speech is required for VTT.
  b.win.document.querySelector('[role="group"]').setAttribute('aria-label', 'Ada');
  await incompleteExport(b);
  b.shadow.querySelector('.format-option[data-format="vtt"]').click();
  b.shadow.querySelector('.partial-export').click();
  assert.equal(b.blobs.length, 0, 'validate all formats before downloading any file');
  assert.match(b.shadow.querySelector('.status').textContent, /timestamp/);
  assert.equal(b.shadow.querySelector('.partial-export').hidden, false);
  b.shadow.querySelector('.format-option[data-format="vtt"]').click();
  b.shadow.querySelector('.partial-export').click();
  assert.equal(b.blobs.length, 1); assert.match(b.downloads[0], /-partial\.json$/);
  assert.equal(b.shadow.querySelector('.partial-export').hidden, true);

  const timed = browser({ virtualTime: true, savedFormats: ['vtt'] }); t.after(() => timed.win.close());
  await incompleteExport(timed); timed.shadow.querySelector('.partial-export').click();
  assert.match(timed.downloads[0], /-partial\.vtt$/);
  assert.match(await timed.blobs[0].text(), /WEBVTT/);
  assert.match(timed.shadow.querySelector('.status').textContent, /1 \/ 2.*incomplete/);
});

function streamFixture(t, { blocked = false, savedFormats = ['json'], mount = true } = {}) {
  const entries = [
    { entryId: 'fixture/1', type: 'Text', speakerDisplayName: 'Ada', text: 'Hello', timestamp: 'PT1S', endTime: 'PT1S' },
    { entryId: 'fixture/2', type: 'Text', speakerDisplayName: 'Ada', text: 'Hello', timestamp: 'PT2S', endTime: 'PT3S' },
    { entryId: 'fixture/3', type: 'StopEvent', speakerDisplayName: 'Ada', text: '', timestamp: 'PT4S' },
  ];
  const props = { items: entries };
  let root, command, row, search, scrolls = 0;
  function attach() {
    row.setAttribute('aria-setsize', '3');
    row.__reactFiber$fixture = { return: { memoizedProps: props } };
    root.append(row.parentElement);
  }
  const b = browser({ savedFormats, virtualTime: true, beforeEval(win) {
    const doc = win.document;
    root = doc.querySelector('#scrollToTargetTargetedFocusZone');
    row = root.querySelector('[data-transcript-copy-field]');
    root.addEventListener('scroll', () => scrolls++);
    command = doc.createElement('button'); command.id = 'downloadTranscript';
    command.setAttribute('aria-disabled', String(blocked));
    search = doc.createElement('input'); search.id = 'transcriptSearchBox';
    doc.body.prepend(command, search);
    if (mount) attach();
  } });
  t.after(() => b.win.close());
  return { ...b, entries, props, root, row, command, search, attach, scrolls: () => scrolls };
}

test('Stream prepares in the background and exports all rows during playback without scroll, requests or storage', async (t) => {
  const b = streamFixture(t, { mount: false });
  const video = b.win.document.createElement('video');
  Object.defineProperty(video, 'paused', { value: false });
  b.win.document.body.append(video);
  b.attach(); await b.clock.advance(250);
  assert.match(b.shadow.querySelector('.status').textContent, /Ready.*3/);
  assert.equal(b.downloads.length, 0);
  assert.equal(b.saved.size, 0, 'background preparation must not write storage');
  const result = await exportJson(b);
  assert.equal(result.source, 'memory'); assert.equal(result.count, 3); assert.equal(result.complete, true);
  assert.deepEqual(result.entries.map(e => e.text), ['Hello', 'Hello', 'Transcription stopped']);
  assert.deepEqual(result.entries.map(e => e.position), [1, 2, 3]);
  assert.equal(result.entries[2].kind, 'event');
  assert.equal(result.entries[0].endMs, 1000);
  assert.equal(JSON.parse(Buffer.from(await b.blobs[0].arrayBuffer()).toString('utf8')).count, 3);
  assert.equal(b.scrolls(), 0); assert.equal(b.getFetchCount(), 0);
  assert.deepEqual([...b.saved.keys()], ['exportHistory']);
  assert.doesNotMatch(JSON.stringify(b.saved.get('exportHistory')), /Hello|Transcription stopped/);
});

test('memory exports three formats, skips events in VTT and preserves repeated speech', async (t) => {
  const b = streamFixture(t, { savedFormats: ['txt', 'vtt', 'json'] });
  b.shadow.querySelector('.export').click(); await b.clock.advance(240);
  assert.equal(b.blobs.length, 3);
  assert.match(await b.blobs[0].text(), /Transcription stopped/);
  const vtt = await b.blobs[1].text();
  assert.equal(vtt.match(/ --> /g).length, 2);
  assert.doesNotMatch(vtt, /Transcription stopped/);
  assert.match(vtt, /00:00:01.000 --> 00:00:01.001/);
  assert.equal(b.scrolls(), 0);
});

test('memory export rechecks in-place edits to unmounted rows and React replacements', async (t) => {
  const b = streamFixture(t);
  b.entries[1].text = 'Edited';
  assert.equal((await exportJson(b)).entries[1].text, 'Edited');
  b.props.items = b.entries.map((e, i) => i === 1 ? { ...e, text: 'Updated' } : e);
  b.shadow.querySelector('.export').click(); await b.clock.advance(0);
  assert.equal(JSON.parse(await b.blobs[1].text()).entries[1].text, 'Updated');
  assert.equal(b.scrolls(), 0);
});

test('reject ambiguous, incomplete, stale or malformed memory models without automatic scrolling', async (t) => {
  for (const change of [
    b => b.entries.pop(),
    b => { b.entries[1].entryId = b.entries[0].entryId; },
    b => { b.entries[1].timestamp = 'bad'; },
    b => { b.entries[1].endTime = 'PT1S'; },
    b => { b.entries[1].text = ''; },
    b => { b.entries[1].type = 'Unknown'; },
    b => { b.entries[0].speakerDisplayName = 'Other'; },
    b => { b.row.textContent = 'Other'; },
    b => { b.row.dataset.transcriptEntryId = 'other'; },
    b => { b.props.entries = [...b.entries]; },
    b => { b.row.__reactFiber$fixture.return = b.row.__reactFiber$fixture; },
    b => { b.win.history.pushState({}, '', '?id=another'); },
  ]) {
    const b = streamFixture(t);
    change(b);
    b.shadow.querySelector('.export').click(); await b.clock.advance(0);
    assert.equal(b.downloads.length, 0, String(change));
    assert.equal(b.scrolls(), 0);
    assert.equal(b.shadow.querySelector('.scroll-export').hidden, false, String(change));
  }
});

test('Stream honors explicit scrolling only when requested and retains the native fallback', async (t) => {
  const b = streamFixture(t, { mount: false });
  b.shadow.querySelector('.export').click(); await b.clock.advance(0);
  assert.equal(b.scrolls(), 0);
  b.shadow.querySelector('.scroll-export').click(); await b.clock.advance(360);
  assert.equal(JSON.parse(await b.blobs[0].text()).source, 'dom');
  assert.ok(b.scrolls() > 0);
  const c = streamFixture(t, { mount: false });
  await c.capture(nativePayload);
  assert.equal((await exportJson(c)).source, 'native');
  assert.equal(c.scrolls(), 0);
});

test('a readable panel formats its loaded rows locally even when native file download is unavailable', async (t) => {
  const b = streamFixture(t, { blocked: true });
  const button = b.shadow.querySelector('.export');
  assert.equal(button.disabled, false);
  assert.match(b.shadow.querySelector('.status').textContent, /Ready/);
  const result = await exportJson(b);
  assert.equal(result.source, 'memory');
  assert.equal(result.count, 3);
  assert.equal(b.command.getAttribute('aria-disabled'), 'true');
  assert.equal(b.getFetchCount(), 0);
  assert.equal(b.scrolls(), 0);
});

test('local-only mode never fetches an earlier file URL or follows native pagination', async (t) => {
  for (const payload of [metadataPayload, { ...nativePayload, nextLink: pageTwoUrl }]) {
    const b = streamFixture(t, { mount: false });
    await b.capture(payload);
    b.command.disabled = true;
    const before = b.getFetchCount();
    b.shadow.querySelector('.export').click(); await b.clock.advance(0);
    assert.equal(b.getFetchCount(), before); assert.equal(b.scrolls(), 0);
    assert.equal(b.downloads.length, 0);
    assert.equal(b.shadow.querySelector('.scroll-export').hidden, false);
    b.shadow.querySelector('.scroll-export').click(); await b.clock.advance(360);
    assert.equal(JSON.parse(await b.blobs[0].text()).source, 'dom');
    assert.equal(b.getFetchCount(), before);
  }
});

test('closing the readable panel discards prepared data and does not fetch a file', async (t) => {
  const b = streamFixture(t, { blocked: true });
  b.root.hidden = true;
  b.shadow.querySelector('.export').click(); await b.clock.advance(250);
  assert.equal(b.downloads.length, 0); assert.equal(b.getFetchCount(), 0);
  assert.match(b.shadow.querySelector('.status').textContent, /No transcript/);
});

test('stop pending memory files on cancellation, navigation or model change', async (t) => {
  for (const change of [
    b => b.shadow.querySelector('.cancel').click(),
    b => { b.win.document.title = 'Other meeting'; },
    b => { b.root.hidden = true; },
    b => { b.entries[1].text = 'Changed'; },
    b => { b.root.remove(); },
  ]) {
    const b = streamFixture(t, { savedFormats: ['txt', 'vtt', 'json'] });
    b.shadow.querySelector('.export').click(); await b.clock.advance(40);
    assert.equal(b.downloads.length, 1);
    change(b); await b.clock.advance(250);
    assert.equal(b.downloads.length, 1, String(change));
    assert.equal(b.scrolls(), 0);
  }
});

test('search suspends memory preparation and clearing the filter restores readiness', async (t) => {
  const b = streamFixture(t);
  b.search.value = 'test'; b.search.dispatchEvent(new b.win.Event('input', { bubbles: true }));
  await b.clock.advance(250);
  assert.doesNotMatch(b.shadow.querySelector('.status').textContent, /Ready/);
  b.shadow.querySelector('.export').click(); await b.clock.advance(0);
  assert.equal(b.downloads.length, 0);
  b.search.value = ''; b.search.dispatchEvent(new b.win.Event('input', { bubbles: true }));
  await b.clock.advance(250);
  assert.match(b.shadow.querySelector('.status').textContent, /Ready/);
});

test('Stream prepares a readable side panel without a native file command', async (t) => {
  const b = streamFixture(t);
  b.command.remove();
  b.win.document.body.setAttribute('role', 'complementary');
  b.win.history.pushState({}, '', '?id=next');
  b.props.items = [...b.entries];
  await b.clock.advance(250);
  assert.match(b.shadow.querySelector('.status').textContent, /Ready/);
  assert.equal(b.shadow.querySelector('.export').disabled, false);
  assert.equal((await exportJson(b)).source, 'memory');
});

test('React alternate uses the committed transcript, including edits to nonvisible rows', async (t) => {
  const b = streamFixture(t);
  const propsNode = b.row.__reactFiber$fixture.return;
  const current = {};
  propsNode.return = { stateNode: { current }, alternate: current };
  propsNode.alternate = { memoizedProps: { entries: b.entries.map((e, i) => i === 1 ? { ...e, text: 'Current' } : e) } };
  assert.equal((await exportJson(b)).entries[1].text, 'Current');
});
