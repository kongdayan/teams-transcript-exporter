const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const source = readFileSync(require.resolve('../teams-transcript-export.user.js'), 'utf8');

function browser({ lang = '', navigatorLanguages = ['en-US'], savedFormats = null, legacyFormat = 'json' } = {}) {
  const dom = new JSDOM(`<html lang="${lang}"><head><title>Test meeting</title></head><body><div id="scrollToTargetTargetedFocusZone"><div role="group" aria-label="Ada 00:01"><span data-transcript-copy-field="text" data-transcript-entry-id="fixture/1" aria-posinset="1" aria-setsize="1">Hello</span></div></div></body></html>`, {
    url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=fixture', runScripts: 'outside-only',
  });
  const win = dom.window;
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
  let payload; let fetchCount = 0;
  win.fetch = async (url) => {
    fetchCount++;
    if (String(url).includes('/expired')) return new Response('', { status: 403 });
    return Response.json(payload);
  };
  win.eval(source);
  const shadow = win.document.getElementById('teams-transcript-exporter-host').shadowRoot;
  return {
    win, shadow, blobs, downloads, saved,
    getFetchCount: () => fetchCount,
    async capture(value) { payload = value; await win.fetch('/transcript'); await new Promise(setImmediate); },
  };
}

async function exportJson(b) {
  b.shadow.querySelector('.export').click();
  for (let i = 0; i < 100 && b.shadow.querySelector('.export').disabled; i++) await new Promise((resolve) => setTimeout(resolve, 10));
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

