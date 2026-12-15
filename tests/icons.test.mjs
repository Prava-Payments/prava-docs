import { readFile, readdir, access } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { css } from '../scripts/build-icons.mjs';

const root = new URL('../', import.meta.url);
const map = JSON.parse(await readFile(new URL('icons/map.json', root), 'utf8'));
const redrawn = (await readdir(new URL('icons/lucide/', root))).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));

async function sources(dir = root, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir);
    if (entry.isDirectory()) await sources(url, out);
    else if (entry.name.endsWith('.mdx') || entry.name === 'docs.json') out.push(await readFile(url, 'utf8'));
  }
  return out;
}
const text = (await sources()).join('\n');
const used = (name) => new RegExp(`icon(=|:\\s*)["']${name}["']|"icon":\\s*"${name}"`).test(text);

test('every mapped icon points at an existing drawing', async () => {
  for (const [name, file] of Object.entries(map)) {
    await assert.doesNotReject(access(new URL(`icons/${file}.svg`, root)), `${name} -> icons/${file}.svg`);
  }
});

test('every overridden Lucide name is still used by a page or docs.json', () => {
  for (const name of [...Object.keys(map), ...redrawn]) assert.ok(used(name), `${name} is not used anywhere`);
});

test('no Lucide name is both mapped and redrawn', () => {
  for (const name of redrawn) assert.equal(name in map, false, name);
});

test('icons.css is up to date with the map', async () => {
  assert.equal(await readFile(new URL('icons.css', root), 'utf8'), css, 'run: node scripts/build-icons.mjs');
});
