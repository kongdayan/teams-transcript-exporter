import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = await readFile(path.join(root, 'teams-transcript-export.user.js'), 'utf8');
const metadataMatch = source.match(/\/\/ ==UserScript==([\s\S]*?)\/\/ ==\/UserScript==/);
assert.ok(metadataMatch, 'Userscript metadata block is missing');
const metadata = metadataMatch[1];
const body = source.slice(metadataMatch[0].length);

const ALLOWED_GRANTS = new Set(['GM_getValue', 'GM_setValue', 'unsafeWindow']);
const FORBIDDEN_DIRECTIVES = ['@require', '@resource', '@connect', '@include'];
const ALLOWED_MATCH_PATTERNS = [
  /^https:\/\/teams\.microsoft\.com\/\*$/,
  /^https:\/\/teams\.cloud\.microsoft\/\*$/,
  /^https:\/\/\*\.teams\.microsoft\.(?:com|us)\/\*$/,
  /^https:\/\/\*\.sharepoint\.(?:com|us|de|cn)\/\*\/(?:stream|xplatplugins)\.aspx\*$/,
];

const grants = [...metadata.matchAll(/^\/\/ @grant\s+(\S+)$/gm)].map((m) => m[1]);
assert.ok(grants.length > 0, 'Expected explicit @grant declarations');
for (const grant of grants) {
  assert.ok(ALLOWED_GRANTS.has(grant), `Disallowed @grant permission: ${grant}`);
}

for (const directive of FORBIDDEN_DIRECTIVES) {
  assert.doesNotMatch(metadata, new RegExp(`^// ${directive}\\b`, 'm'), `Forbidden directive found: ${directive}`);
}

const matches = [...metadata.matchAll(/^\/\/ @match\s+(\S+)$/gm)].map((m) => m[1]);
assert.ok(matches.length > 0, 'Expected at least one @match rule');
for (const pattern of matches) {
  assert.ok(
    ALLOWED_MATCH_PATTERNS.some((re) => re.test(pattern)),
    `Disallowed or overly broad @match pattern: ${pattern}`
  );
}

// Ensure the executable script body contains no hardcoded external endpoints
const bodyUrls = [...body.matchAll(/https?:\/\/[^\s'"`<>)]+/gi)].map((m) => m[0]);
assert.equal(bodyUrls.length, 0, `Unexpected hardcoded external URLs in script body: ${bodyUrls.join(', ')}`);

// Ensure no personal name leaks into public project artifacts
const publicFiles = [
  'teams-transcript-export.user.js',
  'teams-transcript-export.meta.js',
  'package.json',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'docs/greasyfork-listing.md',
  'docs/greasyfork/en.md',
  'docs/greasyfork/zh-CN.md',
  'docs/greasyfork/fr.md',
  'docs/greasyfork/de.md',
  'docs/greasyfork/ko.md',
  'docs/greasyfork/ja.md',
];
for (const rel of publicFiles) {
  const text = await readFile(path.join(root, rel), 'utf8');
  assert.doesNotMatch(text, /wenyan\s*kong/i, `Personal name found in ${rel}; use "wild goose" instead`);
}

console.log(`Permission & privacy audit passed (${grants.length} grants, ${matches.length} scoped matches, 0 external URLs).`);
