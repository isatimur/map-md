// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and paper;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderMap, renderPreview } from '../skills/map-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/map-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/map-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</text><script>alert(1)</script>',
  '&lt;script&gt; already escaped &amp; stays text',
];

/** Build a document with the attack text in every field that takes text. */
const docWith = (t) => ({
  title: t,
  subtitle: t,
  footer: t,
  scale: t,
  listTitle: t,
  legend: { cafe: t },
  stops: [{ name: t, note: t, kind: 'cafe', x: 25, y: 30 }, { name: t, note: t, kind: 'park', x: 70, y: 65 }],
  streets: [{ name: t, kind: 'main', points: [[0, 45], [100, 45]] }],
  rivers: [{ name: t, points: [[0, 85], [100, 90]] }],
  parks: [{ name: t, points: [[40, 8], [60, 8], [60, 20], [40, 20]] }],
  labels: [{ text: t, x: 50, y: 50 }],
});

/** The only <script> in a page is the fit script; no tag carries an on* handler. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b)\b/i, `${label}: injected tag`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    for (const [, name, value] of tag.matchAll(/\s([a-z:-]+)="([^"]*)"/gi)) {
      if (/^(href|src|xlink:href|action)$/i.test(name)) assert.doesNotMatch(value, /^\s*javascript:/i, `${label}: javascript: URL in ${name}`);
    }
  }
}

test('attack strings in every field, theme and paper are escaped', () => {
  for (const attack of ATTACKS) {
    for (const theme of THEME_IDS) {
      for (const paper of PAPER_IDS) assertSafe(renderMap(docWith(attack), { theme, paper, webfonts: false }), `${theme}/${paper}: ${attack}`);
    }
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderMap({ ...docWith('x'), lang: 'en" onload="alert(1)' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview escapes too', () => {
  assertSafe(renderPreview(docWith(ATTACKS[1]), { webfonts: false }), 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261211;
  const CASES = 200;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const t = text(10);
    const doc = { ...docWith(t), title: text(8), stops: docWith(t).stops.map((s) => ({ ...s, name: text(6), note: text(12) })) };
    const theme = THEME_IDS[i % THEME_IDS.length];
    const paper = PAPER_IDS[i % PAPER_IDS.length];
    try {
      assertSafe(renderMap(doc, { theme, paper, webfonts: false }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
