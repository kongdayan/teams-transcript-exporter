const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const source = readFileSync(require.resolve('../teams-transcript-export.user.js'), 'utf8');

function browser() {
  const dom = new JSDOM('<title>Test meeting</title><div id="scrollToTargetTargetedFocusZone"><div role="group" aria-label="Ada 00:01"><span data-transcript-copy-field="text" data-transcript-entry-id="fixture/1" aria-posinset="1" aria-setsize="1">Hello</span></div></div>', {
    url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=fixture', runScripts: 'outside-only',
  });
  const win = dom.window;
  const scroller = win.document.getElementById('scrollToTargetTargetedFocusZone');
  Object.defineProperties(scroller, { clientHeight: { value: 200 }, scrollHeight: { value: 100 } });
  const blobs = []; const downloads = [];
  win.Blob = Blob;
  win.URL.createObjectURL = (blob) => { blobs.push(blob); return 'blob:fixture'; };
  win.URL.revokeObjectURL = () => {};
  win.HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
  win.GM_getValue = (key, fallback) => key === 'exportFormat' ? 'json' : fallback;
  let payload;
  win.fetch = async (url) => {
    if (String(url).includes('/expired')) return new Response('', { status: 403 });
    return Response.json(payload);
  };
  win.eval(source);
  const shadow = win.document.getElementById('teams-transcript-exporter-host').shadowRoot;
  return { win, shadow, blobs, downloads, async capture(value) { payload = value; await win.fetch('/transcript'); await new Promise(setImmediate); } };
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
  assert.equal(b.shadow.querySelector('.format').disabled, false);
  assert.match(b.shadow.querySelector('.status').textContent, /cancelled/);
});

test('Fluent toolbar switches languages and toggles collapsed pill mode', (t) => {
  const b = browser(); t.after(() => b.win.close());
  const langSelect = b.shadow.querySelector('.language');
  const exportLabel = b.shadow.querySelector('.export-label');
  const panel = b.shadow.querySelector('.panel');
  const collapseBtn = b.shadow.querySelector('.collapse');
  const expandBtn = b.shadow.querySelector('.expand');

  for (const [locale, expected] of [
    ['zh-CN', '导出'],
    ['fr', 'Exporter'],
    ['de', 'Exportieren'],
    ['ko', '내보내기'],
    ['ja', 'エクスポート'],
    ['en', 'Export'],
  ]) {
    langSelect.value = locale;
    langSelect.dispatchEvent(new b.win.Event('change'));
    assert.equal(exportLabel.textContent, expected);
  }

  collapseBtn.click();
  assert.equal(panel.dataset.collapsed, 'true');
  assert.equal(expandBtn.hidden, false);
  expandBtn.click();
  assert.equal(panel.dataset.collapsed, 'false');
  assert.equal(expandBtn.hidden, true);
});

