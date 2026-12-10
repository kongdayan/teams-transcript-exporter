const assert = require('node:assert/strict');
const { test } = require('node:test');

const load = import('../scripts/prepare-release.mjs');
const header = (version) => `// ==UserScript==\n// @version ${version}\n// ==/UserScript==\n`;
const fixture = () => ({
  tag: 'v2.4.0',
  packageVersion: '2.4.0',
  userscript: header('2.4.0'),
  metadata: header('2.4.0'),
  changelog: '# Changelog\n\n## 2.4.0 - 2026-12-10\n\n- New release.\n\n### Details\n\n- More details.\n\n## 2.3.0 - 2026-12-08\n\n- Old release.\n',
});

test('release notes include only the requested section, preserving subheadings', async () => {
  const { prepareRelease } = await load;
  assert.equal(prepareRelease(fixture()), '- New release.\n\n### Details\n\n- More details.\n');
});

test('release notes support an undated last section and CRLF', async () => {
  const { prepareRelease } = await load;
  assert.equal(prepareRelease({ ...fixture(), changelog: '## 2.4.0\r\n\r\n- Last release.\r\n' }), '- Last release.\n');
});

test('release validation rejects malformed tags and each mismatched version', async () => {
  const { prepareRelease } = await load;
  for (const tag of ['2.4.0', 'v2.4', 'v2.4.0/extra']) {
    assert.throws(() => prepareRelease({ ...fixture(), tag }), /Release tag/);
  }
  for (const override of [
    { packageVersion: '2.3.0' },
    { userscript: header('2.3.0') },
    { metadata: header('2.3.0') },
  ]) {
    assert.throws(() => prepareRelease({ ...fixture(), ...override }), /versions must match/);
  }
});

test('release validation requires exactly one version inside each metadata header', async () => {
  const { prepareRelease } = await load;
  for (const source of ['// @version 2.4.0\n', header('2.4.0\n// @version 2.4.0')]) {
    for (const file of ['userscript', 'metadata']) {
      assert.throws(() => prepareRelease({ ...fixture(), [file]: source }), /exactly one @version/);
    }
  }
});

test('release validation rejects missing, empty, duplicate, and prefix-only changelog sections', async () => {
  const { prepareRelease } = await load;
  for (const changelog of [
    '## 2.3.0\n\n- Old release.\n',
    '## 2.4.0\n\n## 2.3.0\n\n- Old release.\n',
    '## 2.4.0\n\n- First.\n\n## 2.4.0 - 2026-12-10\n\n- Duplicate.\n',
    '## 2.4.00\n\n- Wrong version.\n',
  ]) {
    assert.throws(() => prepareRelease({ ...fixture(), changelog }), /CHANGELOG.md/);
  }
});
