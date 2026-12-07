import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

const script = await readFile(new URL('../teams-transcript-export.user.js', import.meta.url), 'utf8');
const metadata = script.match(/^\/\/ ==UserScript==[\s\S]*?^\/\/ ==\/UserScript==/m)?.[0];
assert.ok(metadata, 'Userscript metadata is missing');
const target = new URL('../teams-transcript-export.meta.js', import.meta.url);
const expected = `${metadata}\n`;
if (process.argv.includes('--check')) {
  assert.equal(await readFile(target, 'utf8'), expected, 'Run npm run sync:metadata after changing userscript metadata');
  console.log('Update metadata matches the userscript.');
} else {
  await writeFile(target, expected);
  console.log('Updated teams-transcript-export.meta.js.');
}
