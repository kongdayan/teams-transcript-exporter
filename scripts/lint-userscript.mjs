import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function collectFiles() {
  const files = [path.join(root, 'teams-transcript-export.user.js')];
  for (const dir of ['scripts', 'test']) {
    const entries = await readdir(path.join(root, dir));
    for (const entry of entries) {
      if (/\.(?:c?js|mjs)$/.test(entry)) files.push(path.join(root, dir, entry));
    }
  }
  return files;
}

const errors = [];
const files = await collectFiles();

for (const file of files) {
  const rel = path.relative(root, file);
  const content = await readFile(file, 'utf8');
  const isUserscript = rel === 'teams-transcript-export.user.js';

  if (content.includes('\r\n')) errors.push(`${rel}: must use LF line endings`);
  if (!content.endsWith('\n')) errors.push(`${rel}: must end with a trailing newline`);

  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    const lineNo = idx + 1;
    if (/[ \t]+$/.test(line)) errors.push(`${rel}:${lineNo}: trailing whitespace`);
    if (/^\t/.test(line)) errors.push(`${rel}:${lineNo}: use spaces instead of tabs`);
    if (/^\s*debugger\b/.test(line)) errors.push(`${rel}:${lineNo}: debugger statement is not allowed`);
    if (isUserscript && /^\s*var\s+/.test(line)) errors.push(`${rel}:${lineNo}: use const/let instead of var`);
    if (isUserscript && /\bconsole\.log\s*\(/.test(line)) errors.push(`${rel}:${lineNo}: avoid console.log in userscript`);
    if (isUserscript && /\b(?:alert|confirm|prompt)\s*\(/.test(line)) errors.push(`${rel}:${lineNo}: blocking browser dialogs are not allowed`);
    if (isUserscript && /\bdocument\.write\s*\(/.test(line)) errors.push(`${rel}:${lineNo}: document.write is not allowed`);
  });
}

// Verify i18n dictionary key parity across all supported locales
const userScript = await readFile(path.join(root, 'teams-transcript-export.user.js'), 'utf8');
const messagesBlock = userScript.match(/const messages = \{([\s\S]*?)\n  \};/)?.[1];
assert.ok(messagesBlock, 'Could not locate messages dictionary in userscript');

const localeBlocks = [...messagesBlock.matchAll(/^\s+(?:'([^']+)'|([a-zA-Z]+)):\s*\{([\s\S]*?)^\s+\},/gm)];
assert.ok(localeBlocks.length >= 6, `Expected at least 6 locales, found ${localeBlocks.length}`);

const keySets = new Map();
for (const match of localeBlocks) {
  const locale = match[1] || match[2];
  const keys = [...match[3].matchAll(/^\s+([a-zA-Z0-9_]+):/gm)].map((m) => m[1]).sort();
  keySets.set(locale, keys);
}

const enKeys = keySets.get('en');
assert.ok(enKeys && enKeys.length > 0, 'Missing en locale keys');
for (const [locale, keys] of keySets.entries()) {
  const missing = enKeys.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !enKeys.includes(k));
  if (missing.length) errors.push(`i18n[${locale}]: missing keys: ${missing.join(', ')}`);
  if (extra.length) errors.push(`i18n[${locale}]: unexpected keys: ${extra.join(', ')}`);
}

if (errors.length) {
  console.error('Lint check failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(`Lint passed for ${files.length} files and ${keySets.size} locales (${enKeys.length} keys each).`);
