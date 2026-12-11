// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html  every example in every theme
//   site/examples/sunday-walk-leaflet.html  the leaflet of sunday-walk (two sides)
//   site/shots/<theme>.jpg                 sunday-walk in each theme
//   site/shots/ex-<example>.jpg            each example in the theme it names
//   site/shots/leaflet-*.jpg               the two sides of the leaflet
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright and skill-kit; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMap } from '../skills/map-md/scripts/lib/render.mjs';
import { validate } from '../skills/map-md/scripts/lib/validate.mjs';
import { THEME_IDS, DEFAULT_THEME } from '../skills/map-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/map-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
rmSync(shotDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const docs = new Map();
const pages = [];
for (const file of examples) {
  const name = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  docs.set(name, doc);
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderMap(doc, { theme }));
    pages.push({ out, name, theme });
  }
}
const first = 'sunday-walk';
const leafletOut = path.join(exDir, `${first}-leaflet.html`);
writeFileSync(leafletOut, renderMap(docs.get(first), { paper: 'leaflet' }));
pages.push({ out: leafletOut, name: first, theme: 'leaflet' });
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { withBrowser } = await import('skill-kit');
  const shoot = async (page, open, file, target, selector) => {
    await open(file);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: the text does not fit the page`);
    await (await page.$(selector)).screenshot({ path: target, type: 'jpeg', quality: 84 });
    console.log(`shot ${path.relative(root, target)}`);
  };
  await withBrowser(async ({ page, open }) => {
    for (const p of pages.filter((x) => x.name === first && x.theme !== 'leaflet')) {
      await shoot(page, open, p.out, path.join(shotDir, `${p.theme}.jpg`), '.sheet');
    }
    for (const [name, doc] of docs) {
      const file = path.join(exDir, `${name}-${doc.theme || DEFAULT_THEME}.html`);
      await shoot(page, open, file, path.join(shotDir, `ex-${name}.jpg`), '.sheet');
    }
    await open(leafletOut);
    const sides = await page.$$('.sheet');
    if (sides.length !== 2) throw new Error('the leaflet needs two sides');
    await sides[0].screenshot({ path: path.join(shotDir, 'leaflet-outside.jpg'), type: 'jpeg', quality: 84 });
    await sides[1].screenshot({ path: path.join(shotDir, 'leaflet-inside.jpg'), type: 'jpeg', quality: 84 });
    console.log('shot site/shots/leaflet-outside.jpg and leaflet-inside.jpg');
  }, { viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1.6 });
}
