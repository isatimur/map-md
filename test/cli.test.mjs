// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/map-md/scripts/map-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'map-md.mjs');
const ENGINE = path.join(root, 'skills', 'map-md', 'scripts', 'map-md.mjs');
const example = path.join(root, 'examples', 'sunday-walk.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'map-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const tiny = { title: 'T', stops: [{ name: 'A', x: 20, y: 30 }, { name: 'B', x: 70, y: 60 }] };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /not a navigation map/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label));
  const kinds = JSON.parse(run(['kinds', '--json']).stdout);
  assert.ok(kinds.some((k) => k.id === 'cafe'));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  const bad = run(['validate', write('bad.json', { title: '', stops: [], theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4 problems/);
  const mixed = run(['validate', write('mixed.json', { title: 'T', stops: [{ name: 'A', x: 1, y: 2 }, { name: 'B', lat: 1, lon: 2 }] })]);
  assert.equal(mixed.status, 1);
  assert.match(mixed.stderr, /same kind of position/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(tiny))]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('render writes the HTML file; theme and paper flags apply', () => {
  const out = path.join(tmp, 'out', 'map.html');
  const r = run(['render', example, '--theme', 'blueprint', '--paper', 'letter', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme blueprint, paper US Letter/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /theme-blueprint/);
  assert.match(html, /@page\{size:279.4mm 215.9mm/);
  const portrait = path.join(tmp, 'portrait.html');
  assert.equal(run(['render', example, '--orientation', 'portrait', '--out', portrait]).status, 0);
  assert.match(fs.readFileSync(portrait, 'utf8'), /@page\{size:210mm 297mm/);
});

test('render defaults the output next to the input file', () => {
  const input = write('walk.json', tiny);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'walk.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('the leaflet has two sides', () => {
  const out = path.join(tmp, 'leaflet.html');
  const r = run(['render', example, '--paper', 'leaflet', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /two sides/);
  const html = fs.readFileSync(out, 'utf8');
  assert.equal((html.match(/<section class="sheet/g) || []).length, 2);
  assert.match(html, /data-side="outside"/);
  assert.match(html, /data-side="inside"/);
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'sage,ink', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 2);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
