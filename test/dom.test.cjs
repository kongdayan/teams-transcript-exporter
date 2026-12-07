const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const exporter = require('../teams-transcript-export.user.js');

function fixture({ total = 8, exposeTotal = true, missing = [], grouped = false } = {}) {
  const dom = new JSDOM('<input id="transcriptSearchBox"><div id="scrollToTargetTargetedFocusZone" style="scroll-behavior:smooth"></div>', { url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=fixture' });
  const doc = dom.window.document;
  const scroller = doc.getElementById('scrollToTargetTargetedFocusZone');
  Object.defineProperties(scroller, { clientHeight: { value: 200 }, scrollHeight: { value: total * 100 } });
  let clock = 0;
  const render = () => {
    const start = Math.floor(scroller.scrollTop / 100);
    const rows = Array.from({ length: Math.min(3, total - start) }, (_, offset) => start + offset)
      .filter((index) => !missing.includes(index))
      .map((index) => `<div role="group" aria-label="Ada 2 分钟 4 秒"><span data-transcript-copy-field="text" role="listitem" id="sub-entry-${index}" data-transcript-entry-id="fixture/${index}" aria-posinset="${index + 1}" ${exposeTotal ? `aria-setsize="${total}"` : ''}>Repeated speech</span></div>`).join('');
    scroller.innerHTML = grouped ? rows.replaceAll('</div><div role="group" aria-label="Ada 2 分钟 4 秒">', '') : rows;
  };
  scroller.scrollTop = 100;
  scroller.addEventListener('scroll', render);
  render();
  return { doc, scroller, render, options: { wait: async (ms) => { clock += ms; }, now: () => clock, timeoutMs: 30000 } };
}

test('Stream selectors read every utterance in one group, including hidden repeated headers', () => {
  const { doc, scroller } = fixture({ grouped: true });
  const entries = exporter.parseVisibleEntries(doc, scroller);
  assert.equal(entries.length, 3);
  assert.deepEqual(entries.map((x) => x.speaker), ['Ada', 'Ada', 'Ada']);
  assert.equal(entries[0].startMs, 124000);
  assert.deepEqual(entries.map((x) => x.position), [2, 3, 4]);
});

test('virtual scrolling preserves identical repeated speech, checks all positions and restores scrolling', async () => {
  const { doc, scroller, options } = fixture();
  const result = await exporter.collectTranscriptFromDom(doc, null, options);
  assert.equal(result.complete, true);
  assert.equal(result.expectedCount, 8);
  assert.equal(result.entries.length, 8);
  assert.deepEqual(result.entries.map((x) => x.position), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(scroller.scrollTop, 100);
  assert.equal(scroller.style.scrollBehavior, 'smooth');
});

test('a missing middle utterance fails instead of exporting a partial list', async () => {
  const { doc, scroller, options } = fixture({ missing: [3] });
  await assert.rejects(exporter.collectTranscriptFromDom(doc, null, options), /7 \/ 8/);
  assert.equal(scroller.scrollTop, 100);
  assert.equal(scroller.style.scrollBehavior, 'smooth');
});

test('a slower second pass fills delayed virtual-list holes', async () => {
  const f = fixture({ missing: [3] });
  const wait = f.options.wait;
  let resets = 0;
  f.scroller.addEventListener('scroll', () => {
    if (f.scroller.scrollTop === 0 && ++resets >= 2) {
      const group = f.doc.createElement('div');
      group.setAttribute('role', 'group');
      group.innerHTML = '<span data-transcript-copy-field="text" data-transcript-entry-id="fixture/3" aria-posinset="4" aria-setsize="8">Repeated speech</span>';
      f.scroller.appendChild(group);
    }
  });
  const result = await exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, wait });
  assert.equal(result.complete, true);
  assert.equal(result.entries.length, 8);
});

test('unknown total remains explicitly unverified after reaching the bottom', async () => {
  const { doc, options } = fixture({ exposeTotal: false });
  const result = await exporter.collectTranscriptFromDom(doc, null, options);
  assert.equal(result.complete, false);
  assert.equal(result.expectedCount, null);
  assert.equal(result.entries.length, 8);
});

test('matching count alone cannot certify completeness', () => {
  assert.equal(exporter.checkCompleteness([{ position: 1 }, { position: 3 }], 2), false);
  assert.equal(exporter.checkCompleteness([{ position: 1 }, { position: 1 }], 2), false);
  assert.equal(exporter.checkCompleteness([{ position: 1 }, { position: 2 }], 2), true);
});

test('meeting event rows are preserved in TXT/JSON and identified separately from speech', () => {
  const { doc, scroller } = fixture();
  scroller.innerHTML = '<div role="group" aria-label=" "><div role="listitem" id="sub-entry-0" aria-posinset="1" aria-setsize="1"><p class="eventSpeakerName-438">Meeting event</p></div></div>';
  const entries = exporter.parseVisibleEntries(doc, scroller);
  assert.equal(entries[0].kind, 'event');
  assert.equal(entries[0].startMs, null);
  assert.equal(entries[0].position, 1);
});

test('search is checked outside the scroller and playing video prevents collection', async () => {
  const f = fixture();
  f.doc.getElementById('transcriptSearchBox').value = 'filtered';
  await assert.rejects(exporter.collectTranscriptFromDom(f.doc, null, f.options), /search/i);
  f.doc.getElementById('transcriptSearchBox').value = '';
  const video = f.doc.createElement('video');
  Object.defineProperty(video, 'paused', { value: false });
  f.doc.body.appendChild(video);
  await assert.rejects(exporter.collectTranscriptFromDom(f.doc, null, f.options), /pause/i);
});

test('cancellation and meeting switches stop collection and restore style', async () => {
  for (const change of ['cancel', 'route', 'title', 'panel']) {
    const f = fixture();
    const controller = new AbortController();
    const wait = f.options.wait;
    await assert.rejects(exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, signal: controller.signal, wait: async (ms) => {
      await wait(ms);
      if (change === 'cancel') controller.abort();
      if (change === 'route') f.doc.defaultView.history.replaceState({}, '', '?id=other');
      if (change === 'title') f.doc.title = 'Other meeting';
      if (change === 'panel') f.scroller.remove();
    } }), /cancelled|changed/i);
    assert.equal(f.scroller.style.scrollBehavior, 'smooth');
  }
});

test('same-route replacement entries cannot mix two meetings', async () => {
  const f = fixture();
  const wait = f.options.wait;
  let waits = 0;
  await assert.rejects(exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, wait: async (ms) => {
    await wait(ms);
    if (++waits > 1) f.scroller.querySelectorAll('[data-transcript-entry-id]').forEach((node) => node.setAttribute('data-transcript-entry-id', `other/${node.id}`));
  } }), /changed/i);
});

test('native response must agree with current visible entries', () => {
  const visible = [{ position: 1, text: 'Current', speaker: 'Ada', startMs: 1000 }];
  assert.equal(exporter.nativeMatchesDom([{ text: 'Old', speaker: 'Ada', startMs: 1000 }], visible), false);
  assert.equal(exporter.nativeMatchesDom([{ text: 'Current', speaker: 'Ada', startMs: 1000 }], visible), true);
});
