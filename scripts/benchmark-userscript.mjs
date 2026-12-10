import assert from 'node:assert/strict';
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';

const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
const exporter = require('../teams-transcript-export.user.js');

const BUDGETS = {
  rawBytesMax: 100 * 1024,
  gzipBytesMax: 30 * 1024,
  compileMsMax: 50,
  bootstrapMsMax: 100,
  export2kMsMax: 250,
  heapDeltaMbMax: 45,
};

const source = await readFile(new URL('../teams-transcript-export.user.js', import.meta.url), 'utf8');
const rawBytes = Buffer.byteLength(source, 'utf8');
const gzipBytes = gzipSync(source, { level: 9 }).length;

// 1. V8 parse/compile time (median of 5 runs)
const compileSamples = [];
for (let i = 0; i < 5; i++) {
  const start = performance.now();
  new vm.Script(source, { filename: 'teams-transcript-export.user.js' });
  compileSamples.push(performance.now() - start);
}
compileSamples.sort((a, b) => a - b);
const compileMs = compileSamples[Math.floor(compileSamples.length / 2)];

// 2. Bootstrap + UI mount time (median of 5 fresh JSDOM instances after 1 warmup)
function measureBootstrap() {
  const dom = new JSDOM(
    '<title>Benchmark Meeting</title><div id="scrollToTargetTargetedFocusZone"><div role="group" aria-label="Ada 00:01"><span data-transcript-copy-field="text" data-transcript-entry-id="b/1" aria-posinset="1" aria-setsize="1">Hello</span></div></div>',
    { url: 'https://example.sharepoint.com/personal/test/_layouts/15/stream.aspx?id=bench', runScripts: 'outside-only' }
  );
  try {
    const bootStart = performance.now();
    dom.window.eval(source);
    const elapsedMs = performance.now() - bootStart;
    const uiMounted = Boolean(dom.window.document.getElementById('teams-transcript-exporter-host')?.shadowRoot);
    assert.ok(uiMounted, 'Expected Shadow DOM UI to mount during benchmark');
    return elapsedMs;
  } finally {
    dom.window.close();
  }
}

// Prime JSDOM's lazy-loaded internals (including Shadow DOM style parsing).
measureBootstrap();
const bootstrapSamples = [];
for (let i = 0; i < 5; i++) {
  bootstrapSamples.push(measureBootstrap());
}
bootstrapSamples.sort((a, b) => a - b);
const bootstrapMs = bootstrapSamples[Math.floor(bootstrapSamples.length / 2)];

// 3. Throughput & heap footprint on 2,000 transcript entries
const payload = {
  entries: Array.from({ length: 2000 }, (_, i) => ({
    speakerDisplayName: `Speaker ${(i % 8) + 1}`,
    text: `Utterance number ${i + 1} discussing roadmap milestones and delivery timelines.`,
    startOffset: `PT${i * 3}S`,
    endOffset: `PT${i * 3 + 2.5}S`,
  })),
};

const heapBefore = process.memoryUsage().heapUsed;
const exportStart = performance.now();
const normalized = exporter.normalizeNativeTranscript(payload);
const txt = exporter.makeTxt(normalized);
const vtt = exporter.makeVtt(normalized);
const json = JSON.stringify({ count: normalized.length, entries: normalized });
const export2kMs = performance.now() - exportStart;
const heapDeltaMb = Math.max(0, (process.memoryUsage().heapUsed - heapBefore) / (1024 * 1024));

assert.equal(normalized.length, 2000);
assert.ok(txt.length > 0 && vtt.startsWith('WEBVTT') && json.length > 0);

const metrics = [
  { name: 'Bundle size (raw)', value: `${(rawBytes / 1024).toFixed(1)} KB`, budget: `< ${(BUDGETS.rawBytesMax / 1024).toFixed(0)} KB`, ok: rawBytes <= BUDGETS.rawBytesMax },
  { name: 'Bundle size (gzip)', value: `${(gzipBytes / 1024).toFixed(1)} KB`, budget: `< ${(BUDGETS.gzipBytesMax / 1024).toFixed(0)} KB`, ok: gzipBytes <= BUDGETS.gzipBytesMax },
  { name: 'V8 compile time (median)', value: `${compileMs.toFixed(2)} ms`, budget: `< ${BUDGETS.compileMsMax} ms`, ok: compileMs <= BUDGETS.compileMsMax },
  { name: 'Bootstrap + UI mount (median)', value: `${bootstrapMs.toFixed(2)} ms`, budget: `< ${BUDGETS.bootstrapMsMax} ms`, ok: bootstrapMs <= BUDGETS.bootstrapMsMax },
  { name: '2,000-entry export (TXT+VTT+JSON)', value: `${export2kMs.toFixed(2)} ms`, budget: `< ${BUDGETS.export2kMsMax} ms`, ok: export2kMs <= BUDGETS.export2kMsMax },
  { name: 'Heap delta (2,000 entries)', value: `${heapDeltaMb.toFixed(2)} MB`, budget: `< ${BUDGETS.heapDeltaMbMax} MB`, ok: heapDeltaMb <= BUDGETS.heapDeltaMbMax },
];

const table = [
  '### Performance & Resource Budget',
  '',
  '| Metric | Measured | Budget | Status |',
  '| --- | ---: | ---: | :---: |',
  ...metrics.map((m) => `| ${m.name} | \`${m.value}\` | ${m.budget} | ${m.ok ? '✅ PASS' : '❌ FAIL'} |`),
  '',
].join('\n');

console.log(table);

if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `${table}\n`);
}
if (process.env.BENCH_REPORT_PATH) {
  await writeFile(process.env.BENCH_REPORT_PATH, `${table}\n`, 'utf8');
}

const failed = metrics.filter((m) => !m.ok);
assert.equal(failed.length, 0, `Performance budget exceeded: ${failed.map((f) => `${f.name} (${f.value})`).join(', ')}`);
