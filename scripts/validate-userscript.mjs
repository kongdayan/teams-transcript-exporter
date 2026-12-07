import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../teams-transcript-export.user.js', import.meta.url), 'utf8');
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const metadata = source.match(/\/\/ ==UserScript==([\s\S]*?)\/\/ ==\/UserScript==/)?.[1] || '';

assert.ok(metadata, 'Userscript metadata block is missing');
for (const key of ['@name', '@namespace', '@version', '@description', '@author', '@license', '@match', '@run-at']) {
  assert.match(metadata, new RegExp(`^// ${key.replace('@', '\\@')}\\s+`, 'm'), `Missing ${key}`);
}
assert.match(metadata, /^\/\/ @name\s+Teams Transcript Exporter$/m, 'The default name must be English');
for (const locale of ['zh-CN', 'fr', 'de', 'ko', 'ja']) {
  assert.match(metadata, new RegExp(`^// @name:${locale}\\s+.+$`, 'm'), `Missing localized @name:${locale}`);
  assert.match(metadata, new RegExp(`^// @description:${locale}\\s+.+$`, 'm'), `Missing localized @description:${locale}`);
}
assert.match(metadata, /^\/\/ @author\s+wild goose$/m, 'The published author must be wild goose');
assert.match(metadata, /^\/\/ @license\s+MIT$/m, 'The published license must be MIT');
assert.match(metadata, /^\/\/ @run-at\s+document-start$/m, 'Network discovery must start at document-start');
assert.equal(metadata.match(/^\/\/ @version\s+(\S+)$/m)?.[1], pkg.version, 'Package and userscript versions must match');
const updateBase = 'https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export';
assert.equal(metadata.match(/^\/\/ @updateURL\s+(\S+)$/m)?.[1], `${updateBase}.meta.js`, 'Updates must use the stable main metadata URL');
assert.equal(metadata.match(/^\/\/ @downloadURL\s+(\S+)$/m)?.[1], `${updateBase}.user.js`, 'Downloads must use the stable main userscript URL');
for (const domain of ['com', 'us', 'de', 'cn']) {
  assert.ok(metadata.includes(`https://*.sharepoint.${domain}/*/stream.aspx*`), `Missing Stream match for ${domain}`);
}
assert.doesNotMatch(metadata, /@match\s+\*:\/\/\*/, 'Matches must not target unrelated sites');
assert.doesNotMatch(source, /\beval\s*\(|new Function\s*\(/, 'Dynamic code execution is not allowed');
assert.ok(Buffer.byteLength(source) < 2 * 1024 * 1024, 'Greasy Fork limits scripts to 2 MB');

console.log('Userscript metadata and policy checks passed.');
