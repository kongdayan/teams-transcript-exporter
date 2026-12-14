const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const exporter = require('../teams-transcript-export.user.js');

function fixture({ total = 8, exposeTotal = true, missing = [], grouped = false } = {}) {
  const dom = new JSDOM('<input id="transcriptSearchBox"><div id="scrollToTargetTargetedFocusZone" style="scroll-behavior:smooth"></div>', { pretendToBeVisual: true, url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=fixture' });
  const doc = dom.window.document;
  const scroller = doc.getElementById('scrollToTargetTargetedFocusZone');
  Object.defineProperties(scroller, { clientHeight: { value: 200 }, scrollHeight: { value: total * 100, configurable: true } });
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

test('long transcripts keep progressing past 180 seconds under the dynamic safety budget', async (t) => {
  const f = fixture({ total: 2000 }); t.after(() => f.doc.defaultView.close());
  const { timeoutMs, ...options } = f.options;
  let lastCount = 0;
  const result = await exporter.collectTranscriptFromDom(f.doc, (count) => {
    assert.ok(count >= lastCount); lastCount = count;
  }, options);
  assert.ok(options.now() > 180000);
  assert.equal(result.complete, true);
  assert.equal(result.entries.length, 2000);
  assert.equal(f.scroller.scrollTop, 100);
});

test('a scroller that cannot advance stops at the stall timeout and restores style', async (t) => {
  const f = fixture(); t.after(() => f.doc.defaultView.close());
  const { timeoutMs, ...options } = f.options;
  Object.defineProperty(f.scroller, 'scrollTop', { get: () => 100, set: () => {} });
  let firstProgress;
  await assert.rejects(exporter.collectTranscriptFromDom(f.doc, () => { firstProgress ??= options.now(); }, options), /3 \/ 8/);
  assert.equal(options.now() - firstProgress, 30000);
  assert.equal(f.scroller.style.scrollBehavior, 'smooth');
});

test('an explicit total timeout stops even continuously progressing collection', async (t) => {
  const f = fixture({ total: 200 }); t.after(() => f.doc.defaultView.close());
  await assert.rejects(exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, timeoutMs: 1000 }), /\/ 200/);
  assert.equal(f.options.now(), 1000);
  assert.equal(f.scroller.scrollTop, 100);
});

test('targeted gap-fill repairs a small middle gap without restarting a full scan', async (t) => {
  const missing = [99, 100, 101];
  const f = fixture({ total: 200, missing }); t.after(() => f.doc.defaultView.close());
  const wait = f.options.wait; const waits = []; let resets = 0; let targetStarted;
  f.scroller.addEventListener('scroll', () => { if (f.scroller.scrollTop === 0) resets++; });
  const result = await exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, timeoutMs: 100000, wait: async (ms) => {
    waits.push(ms);
    if (ms === 700) { targetStarted = f.options.now(); missing.length = 0; f.render(); }
    await wait(ms);
  } });
  assert.equal(result.complete, true);
  assert.equal(result.entries.length, 200);
  assert.equal(resets, 1, 'targeted middle-gap repair must not return to the top');
  assert.ok(waits.includes(350));
  assert.ok(!waits.includes(400) && !waits.includes(800), 'no second full scan is needed');
  assert.ok(f.options.now() - targetStarted < 4000, 'targeted repair should finish promptly');
});

test('bottom waits allow a lazy-loaded batch to arrive after five rounds', async (t) => {
  const f = fixture({ total: 30 }); t.after(() => f.doc.defaultView.close());
  let loaded = 12; let bottomWaits = 0; let resets = 0; const delays = [];
  Object.defineProperty(f.scroller, 'scrollHeight', { get: () => loaded * 100 });
  f.scroller.addEventListener('scroll', () => { if (f.scroller.scrollTop === 0) resets++; });
  const wait = f.options.wait;
  const result = await exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, wait: async (ms) => {
    delays.push(ms);
    if (loaded === 12 && f.scroller.scrollTop >= 1000 && ++bottomWaits === 6) loaded = 30;
    await wait(ms);
  } });
  assert.equal(result.complete, true);
  assert.equal(result.entries.length, 30);
  assert.equal(resets, 1);
  assert.ok(delays.includes(540), 'late bottom rounds should wait longer');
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
  assert.equal(exporter.nativeMatchesDom([{ text: 'Current', speaker: 'Ada', startMs: 1450 }], visible), true);
  assert.equal(exporter.nativeMatchesDom([{ text: 'Current', speaker: 'Ada', startMs: 2000 }], visible), true);
  assert.equal(exporter.nativeMatchesDom([{ text: 'Current', speaker: 'Ada', startMs: 2001 }], visible), false);
  assert.equal(exporter.nativeMatchesDom([{ text: 'Current', speaker: 'Other', startMs: 1450 }], visible), false);
  assert.equal(exporter.nativeMatchesDom([{ text: 'Current', speaker: 'Ada', startMs: null }], visible), false);
});
test('hidden time does not consume the default budget or stall budget and visibility listener is removed', async (t) => {
  const f = fixture(); t.after(() => f.doc.defaultView.close());
  const { timeoutMs, ...options } = f.options;
  let hidden = false; let waits = 0; let adds = 0; let removes = 0; const changes = [];
  Object.defineProperty(f.doc, 'hidden', { get: () => hidden });
  const add = f.doc.addEventListener.bind(f.doc); const remove = f.doc.removeEventListener.bind(f.doc);
  f.doc.addEventListener = (type, ...args) => { if (type === 'visibilitychange') adds++; return add(type, ...args); };
  f.doc.removeEventListener = (type, ...args) => { if (type === 'visibilitychange') removes++; return remove(type, ...args); };
  const result = await exporter.collectTranscriptFromDom(f.doc, null, { ...options, stallTimeoutMs: 1000,
    onVisibilityChange: (value) => changes.push(value), wait: async (ms) => {
      if (++waits === 2) {
        hidden = true; f.doc.dispatchEvent(new f.doc.defaultView.Event('visibilitychange'));
        await options.wait(700000);
      } else if (waits === 3) {
        hidden = false; f.doc.dispatchEvent(new f.doc.defaultView.Event('visibilitychange'));
      }
      await options.wait(ms);
    },
  });
  assert.equal(result.complete, true);
  assert.equal(result.entries.length, 8);
  assert.deepEqual(changes, [false, true, false]);
  assert.equal(adds, 1); assert.equal(removes, 1);
});

test('explicit total timeout still expires while hidden and returns sorted partial data', async (t) => {
  const f = fixture({ total: 30 }); t.after(() => f.doc.defaultView.close());
  let waits = 0;
  await assert.rejects(exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, timeoutMs: 1000, wait: async (ms) => {
    if (++waits === 2) {
      Object.defineProperty(f.doc, 'hidden', { value: true });
      f.doc.dispatchEvent(new f.doc.defaultView.Event('visibilitychange'));
      await f.options.wait(2000);
    }
    await f.options.wait(ms);
  } }), (error) => {
    const partial = error.partialResult;
    assert.ok(partial); assert.equal(partial.partial, true); assert.equal(partial.complete, false);
    assert.equal(partial.source, 'dom'); assert.equal(partial.expectedCount, 30);
    assert.ok(partial.entries.length > 0 && partial.entries.length < 30);
    assert.deepEqual(partial.entries.map((entry) => entry.index), partial.entries.map((_, index) => index));
    assert.deepEqual(partial.entries.map((entry) => entry.position), [...partial.entries.map((entry) => entry.position)].sort((a, b) => a - b));
    return true;
  });
});

test('missing entries retain a sorted partial result with recomputed end timestamps', async (t) => {
  const f = fixture({ missing: [3] }); t.after(() => f.doc.defaultView.close());
  await assert.rejects(exporter.collectTranscriptFromDom(f.doc, null, f.options), (error) => {
    const result = error.partialResult;
    assert.equal(result.partial, true); assert.equal(result.complete, false); assert.equal(result.expectedCount, 8);
    assert.deepEqual(result.entries.map((entry) => entry.position), [1, 2, 3, 5, 6, 7, 8]);
    assert.deepEqual(result.entries.map((entry) => entry.index), [0, 1, 2, 3, 4, 5, 6]);
    assert.equal(result.entries[0].endMs, result.entries[1].startMs);
    assert.equal(result.entries.at(-1).endMs, result.entries.at(-1).startMs + 5000);
    return true;
  });
});

test('cancellation, switch, unstable IDs, search and video errors never carry partial data even after progress', async (t) => {
  for (const change of ['cancelled', 'switched', 'unstable', 'search', 'video']) {
    const f = fixture(); t.after(() => f.doc.defaultView.close());
    const controller = new AbortController(); let waits = 0;
    await assert.rejects(exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, signal: controller.signal, wait: async (ms) => {
      await f.options.wait(ms);
      if (++waits !== 2) return;
      if (change === 'cancelled') controller.abort();
      if (change === 'switched') f.doc.title = 'Another meeting';
      if (change === 'unstable') f.scroller.querySelectorAll('span').forEach((node) => {
        node.removeAttribute('id'); node.removeAttribute('data-transcript-entry-id'); node.removeAttribute('aria-posinset');
      });
      if (change === 'search') f.doc.getElementById('transcriptSearchBox').value = 'filtered';
      if (change === 'video') {
        const video = f.doc.createElement('video'); Object.defineProperty(video, 'paused', { value: false }); f.doc.body.append(video);
      }
    } }), (error) => {
      assert.match(error.message, /cancelled|changed|stable|search|pause/i);
      assert.equal(Object.hasOwn(error, 'partialResult'), false, change); return true;
    });
  }
});

test('cancellation interrupts a throttled DOM wait immediately and removes visibility listener', async (t) => {
  const f = fixture(); t.after(() => f.doc.defaultView.close());
  const controller = new AbortController(); let removed = false;
  const remove = f.doc.removeEventListener.bind(f.doc);
  f.doc.removeEventListener = (type, ...args) => { if (type === 'visibilitychange') removed = true; return remove(type, ...args); };
  const pending = exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, signal: controller.signal, wait: () => new Promise(() => {}) });
  controller.abort();
  await assert.rejects(pending, (error) => { assert.equal(error.partialResult, undefined); return /cancelled/.test(error.message); });
  assert.equal(removed, true);
});
test('an incomplete failure without collected entries offers no partial result', async (t) => {
  const f = fixture(); t.after(() => f.doc.defaultView.close());
  await assert.rejects(exporter.collectTranscriptFromDom(f.doc, null, { ...f.options, timeoutMs: 0 }), (error) => {
    assert.match(error.message, /0 \/ \?/); assert.equal(Object.hasOwn(error, 'partialResult'), false); return true;
  });
});

test('hidden waits suspend finite scan passes until visibility returns', async (t) => {
  const f = fixture({ total: 8, missing: [3] }); t.after(() => f.doc.defaultView.close());
  const { timeoutMs, ...options } = f.options; let waits = 0; let hidden = true;
  Object.defineProperty(f.doc, 'hidden', { get: () => hidden });
  const tops = [];
  f.scroller.addEventListener('scroll', () => tops.push(f.scroller.scrollTop));
  const pending = exporter.collectTranscriptFromDom(f.doc, null, { ...options, wait: async () => {
    waits++;
    if (waits <= 20) {
      assert.deepEqual(tops, [0], 'background scanning should stay paused, without exhausting repair attempts');
      await options.wait(60000);
    } else {
      hidden = false; f.doc.dispatchEvent(new f.doc.defaultView.Event('visibilitychange'));
      await options.wait(180);
    }
  } });
  await assert.rejects(pending, (error) => {
    assert.equal(error.partialResult.entries.length, 7); return true;
  });
  assert.ok(options.now() > 1200000);
});

function legacyScroller(t, label) {
  const dom = new JSDOM('<div><div role="group"><div role="listitem" aria-posinset="1" aria-setsize="1">Hello</div></div></div>', { pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const doc = dom.window.document;
  doc.querySelector('[role="group"]').setAttribute('aria-label', label);
  Object.defineProperties(doc.body.firstElementChild, { clientHeight: { value: 100 }, scrollHeight: { value: 200 } });
  return doc;
}

test('legacy ARIA-only transcript rows are discoverable by position and group time', async (t) => {
  const doc = legacyScroller(t, 'Ada 00:04');
  const result = await exporter.collectTranscriptFromDom(doc, null, { wait: async () => {} });
  assert.equal(result.complete, true);
  assert.equal(result.entries[0].speaker, 'Ada');
  assert.equal(result.entries[0].startMs, 4000);
});

test('an unrelated ARIA list with positions but no timing is not a transcript', async (t) => {
  const doc = legacyScroller(t, 'Participants');
  await assert.rejects(exporter.collectTranscriptFromDom(doc, null), /No transcript/);
});
