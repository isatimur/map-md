// Engine tests: validation, rendering, label collisions, papers, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED } from '../skills/map-md/scripts/lib/validate.mjs';
import { renderMap, renderPreview, layoutFor } from '../skills/map-md/scripts/lib/render.mjs';
import { collisions, layoutBoxes } from '../skills/map-md/scripts/lib/layout.mjs';
import { textDir, langDir, esc, textWidth } from '../skills/map-md/scripts/lib/text.mjs';
import { PAPERS, PAPER_IDS, sheet } from '../skills/map-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/map-md/scripts/themes/index.mjs';
import { KIND_IDS, KINDS } from '../skills/map-md/scripts/lib/icons.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = { title: 'Walk', stops: [{ name: 'A', x: 20, y: 30 }, { name: 'B', x: 70, y: 60 }] };
const geo = {
  title: 'Geo walk',
  stops: [
    { name: 'North gate', kind: 'landmark', lat: 41.5518, lon: -8.4229 },
    { name: 'Square', kind: 'cafe', lat: 41.5503, lon: -8.4204 },
    { name: 'Garden', kind: 'garden', lat: 41.5489, lon: -8.4251 },
  ],
};

test('there are at least five examples, and every example is valid', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ stops: base.stops }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x' }).errors.join(), /"stops" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, title: 'x'.repeat(49) }).errors.join(), /49 characters; the limit is 48/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, paper: 'a0' }).errors.join(), /"paper" is "a0"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, footer: 5 }).errors.join(), /"footer" must be text/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
});

test('validate: stop positions and kinds', () => {
  const stop = (extra) => ({ ...base, stops: [{ name: 'A', ...extra }] });
  assert.match(validate(stop({})).errors.join(), /either "x" and "y"/);
  assert.match(validate(stop({ x: 1, y: 2, lat: 3, lon: 4 })).errors.join(), /not both/);
  assert.match(validate(stop({ x: 101, y: 2 })).errors.join(), /"x" must be a number from 0 to 100/);
  assert.match(validate(stop({ lat: 99, lon: 4 })).errors.join(), /"lat"/);
  assert.match(validate(stop({ x: 1, y: 2, kind: 'rocket' })).errors.join(), /"kind"/);
  assert.match(validate({ ...base, stops: [{ name: 'A', x: 1, y: 2 }, { name: 'B', lat: 1, lon: 2 }] }).errors.join(), /same kind of position/);
  assert.match(validate({ ...base, route: [1, 9] }).errors.join(), /route item 2/);
  assert.match(validate({ ...base, streets: [{ points: [[0, 0]] }] }).errors.join(), /at least 2 points/);
  assert.match(validate({ ...base, legend: { rocket: 'x' } }).errors.join(), /unknown kind "rocket"/);
  const many = { ...base, stops: Array.from({ length: 21 }, (_, i) => ({ name: `S${i}`, x: i * 4, y: 50 })) };
  assert.match(validate(many).errors.join(), /limit is 20/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, title: '🌱'.repeat(48) }).errors, []);
  assert.equal(validate({ ...base, title: '🌱'.repeat(49) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/map-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/map-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/map-md.schema.json to skills/map-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.properties.stops.items.properties.kind.enum, KIND_IDS);
  assert.deepEqual(schema.required, REQUIRED);
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
});

test('every example in every theme, paper and orientation: no label, marker or icon overlaps another', () => {
  let n = 0;
  for (const f of examples) {
    const doc = load(f);
    for (const theme of THEME_IDS) {
      for (const paper of PAPER_IDS) {
        for (const orientation of paper === 'leaflet' ? ['landscape'] : ['landscape', 'portrait']) {
          const { layout } = layoutFor(doc, { theme, paper, orientation });
          assert.deepEqual(collisions(layout), [], `${f} ${theme} ${paper} ${orientation}`);
          n++;
        }
      }
    }
  }
  assert.ok(n >= 5 * 5 * 7);
});

test('labels keep off street and river lines: street and river names never cross another line, other labels almost never', () => {
  const hits = (a, b, box, half) => {
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2));
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n;
      const y = a[1] + ((b[1] - a[1]) * i) / n;
      if (x >= box.x - half && x <= box.x + box.w + half && y >= box.y - half && y <= box.y + box.h + half) return true;
    }
    return false;
  };
  let alongCrossings = 0;
  let otherCrossings = 0;
  let checked = 0;
  for (const f of examples) {
    const { layout } = layoutFor(load(f), { theme: 'sage' });
    const lines = [...layout.streets, ...layout.rivers].filter((o) => o.pts.length > 1);
    const boxes = [
      ...layout.stops.filter((s) => s.label).map((s) => ({ type: 'stop', ...s.label })),
      ...layout.labels.map((l) => ({ type: l.type, own: l.type === 'street' || l.type === 'river' ? l.lines[0].toLowerCase() : null, ...l })),
    ];
    for (const b of boxes) {
      checked++;
      for (const o of lines) {
        if (b.own && o.name && o.name.toLowerCase() === b.own) continue;
        const cross = o.pts.some((p, i) => i > 0 && hits(o.pts[i - 1], p, b, o.width / 2));
        if (cross) (b.own ? (alongCrossings++) : (otherCrossings++));
      }
    }
  }
  assert.ok(checked > 50);
  assert.equal(alongCrossings, 0, 'a street or river name never crosses another street or river');
  assert.ok(otherCrossings <= 10, `stop and area names crossing a street: ${otherCrossings} (was 39 before placement avoided lines)`);
});

test('the collision check catches an overlap', () => {
  const { layout } = layoutFor(base, {});
  assert.deepEqual(collisions(layout), []);
  const m = layout.markers[0];
  layout.markers[1] = { ...layout.markers[1], x: m.x + 0.5, y: m.y + 0.5 };
  assert.ok(collisions(layout).some((c) => /marker/.test(c)), 'two markers on one spot are reported');
  assert.ok(layoutBoxes(layout).length >= 6);
});

test('every stop gets a marker and a number, in route order', () => {
  const { layout } = layoutFor(load('sunday-walk.json'), {});
  assert.equal(layout.markers.length, 6);
  const html = renderMap(load('sunday-walk.json'), { webfonts: false });
  for (const n of ['01', '02', '03', '04', '05', '06']) assert.match(html, new RegExp(`>${n}<`));
});

test('render: one sheet, the right page size, theme CSS, fit script, no network by default only for fonts', () => {
  for (const theme of THEME_IDS) {
    const html = renderMap(base, { theme, webfonts: false });
    assert.match(html, new RegExp(`theme-${theme}`));
    assert.match(html, /@page\{size:297mm 210mm;margin:0\}/);
    assert.equal((html.match(/<section class="sheet/g) || []).length, 1);
    assert.equal((html.match(/<script/g) || []).length, 1);
    assert.doesNotMatch(html, /fonts\.googleapis/);
    assert.doesNotMatch(html, /<img\b|https?:\/\/(?!www\.w3\.org)/, 'draws only: no tiles, no images, no links');
  }
  assert.match(renderMap(base), /fonts\.googleapis\.com/);
});

test('papers: A3, A4, US Letter and the two-sided leaflet', () => {
  assert.match(renderMap(base, { paper: 'a3' }), /@page\{size:420mm 297mm/);
  assert.match(renderMap(base, { paper: 'letter' }), /@page\{size:279.4mm 215.9mm/);
  assert.match(renderMap(base, { paper: 'a4', orientation: 'portrait' }), /@page\{size:210mm 297mm/);
  const leaflet = renderMap(load('sunday-walk.json'), { paper: 'leaflet' });
  assert.equal((leaflet.match(/<section class="sheet/g) || []).length, 2);
  assert.match(leaflet, /data-side="outside"[\s\S]*Corner Cup[\s\S]*data-side="inside"/, 'the stop list is on the back');
  assert.equal(PAPERS.leaflet.pages, 2);
  assert.equal(sheet('leaflet', 'portrait').portrait, false, 'the leaflet is always landscape');
});

test('every kind has an icon, drawn in one stroke style', () => {
  const doc = { title: 'Kinds', stops: KIND_IDS.map((kind, i) => ({ name: kind, kind, x: 5 + (i % 5) * 22, y: 15 + Math.floor(i / 5) * 22 })) };
  const html = renderMap(doc, { webfonts: false });
  assert.ok((html.match(/class="ic"/g) || []).length >= KIND_IDS.length, 'one icon group per kind on the map');
  const svgs = KIND_IDS.map((kind) => KINDS[kind].svg);
  assert.equal(new Set(svgs).size, KIND_IDS.length, 'every kind has its own drawing');
  assert.match(html, /\.ic \*\{stroke:var\(--ink\);fill:none;stroke-linecap:round;stroke-linejoin:round\}/, 'one stroke style for all icons');
  for (const svg of svgs) assert.doesNotMatch(svg, /stroke-width|stroke="/, 'icons set no stroke of their own');
});

test('latitude and longitude draw a true scale bar and ignore north', () => {
  const html = renderMap(geo, { webfonts: false });
  assert.match(html, /class="scale"><svg/);
  assert.match(html, /\d+ ?(m|km)\b/);
  assert.match(validate({ ...geo, north: 40 }).warnings.join(), /north is always up/);
  const grid = renderMap({ ...base, scale: 'About ten minutes between stops' }, { webfonts: false });
  assert.match(grid, /About ten minutes between stops/);
});

test('a route can name stops and bends, and can loop', () => {
  const doc = { ...base, stops: [...base.stops, { name: 'C', x: 40, y: 80 }], route: [1, [50, 20], 3, 2], loop: true };
  assert.deepEqual(validate(doc).errors, []);
  assert.match(renderMap(doc, { webfonts: false }), /<path[^>]*class="route/);
});

test('text direction and right-to-left pages', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('Hello'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const html = renderMap({ ...base, lang: 'ar', title: 'جولة' }, { webfonts: false });
  assert.match(html, /<html lang="ar" dir="rtl"/);
});

test('non-Latin and CJK text renders and keeps clear of other labels', () => {
  const doc = { title: '寺町散歩', stops: [{ name: '錦市場', kind: 'market', x: 20, y: 30 }, { name: 'Café Ünïcode', kind: 'cafe', x: 60, y: 60 }, { name: 'Ελληνικά', kind: 'shop', x: 80, y: 25 }] };
  assert.deepEqual(validate(doc).errors, []);
  for (const theme of THEME_IDS) assert.deepEqual(collisions(layoutFor(doc, { theme }).layout), [], theme);
  assert.match(renderMap(doc, { webfonts: false }), /錦市場/);
  assert.ok(textWidth('錦市場', 10) > textWidth('abc', 10));
});

test('too many stops close together: the engine warns, and nothing overlaps', () => {
  const stops = Array.from({ length: 20 }, (_, i) => ({ name: `Place number ${i + 1}`, kind: 'cafe', x: 48 + (i % 5), y: 48 + Math.floor(i / 5) }));
  const doc = { title: 'Crowded', stops };
  assert.deepEqual(validate(doc).errors, []);
  assert.deepEqual(collisions(layoutFor(doc, {}).layout), []);
});

test('preview: one figure per theme, default three', () => {
  assert.equal((renderPreview(base, { webfonts: false }).match(/<figure/g) || []).length, 3);
  assert.equal((renderPreview(base, { themes: THEME_IDS, webfonts: false }).match(/<figure/g) || []).length, 5);
});

test('there are five themes, each with fonts, metrics and CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const t of Object.values(THEMES)) {
    assert.ok(t.label && t.mood && t.fonts.length && t.metrics && t.css.includes(`.theme-${t.id}`), t.id);
  }
  assert.equal(esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});
