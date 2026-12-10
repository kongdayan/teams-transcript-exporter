import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function prepareRelease({ tag, packageVersion, userscript, metadata, changelog }) {
  assert.match(tag, /^v\d+\.\d+\.\d+$/, 'Release tag must be v<major>.<minor>.<patch>');
  const version = tag.slice(1);
  assert.equal(packageVersion, version, 'Tag and package.json versions must match');
  for (const [name, source] of [['userscript', userscript], ['metadata', metadata]]) {
    const header = source.match(/^\/\/ ==UserScript==\r?\n([\s\S]*?)^\/\/ ==\/UserScript==/m)?.[1] || '';
    const versions = [...header.matchAll(/^\/\/ @version[ \t]+(\S+)[ \t]*\r?$/gm)];
    assert.equal(versions.length, 1, `${name} must contain exactly one @version in its header`);
    assert.equal(versions[0][1], version, `Tag and ${name} versions must match`);
  }

  const headings = [...changelog.matchAll(/^##[ \t]+([^\r\n]+)\r?$/gm)];
  const matches = headings.filter((heading) => {
    const title = heading[1].trim();
    return title === version || title.startsWith(`${version} - `);
  });
  assert.equal(matches.length, 1, `CHANGELOG.md must contain exactly one ## ${version} section`);
  const heading = matches[0];
  const next = headings[headings.indexOf(heading) + 1];
  const notes = changelog.slice(heading.index + heading[0].length, next?.index).trim();
  assert.ok(notes, `CHANGELOG.md section for ${version} must not be empty`);
  return `${notes}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [tag, outputPath] = process.argv.slice(2);
  assert.ok(tag && outputPath, 'Usage: node scripts/prepare-release.mjs <tag> <notes-output-path>');
  const [pkg, userscript, metadata, changelog] = await Promise.all(
    ['package.json', 'teams-transcript-export.user.js', 'teams-transcript-export.meta.js', 'CHANGELOG.md']
      .map((file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8'))
  );
  const notes = prepareRelease({ tag, packageVersion: JSON.parse(pkg).version, userscript, metadata, changelog });
  await writeFile(outputPath, notes, 'utf8');
  console.log(`Release ${tag}: versions and changelog validated; notes written to ${outputPath}`);
}
