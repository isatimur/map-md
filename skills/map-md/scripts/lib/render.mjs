// Render a map document to one self-contained HTML file.
// The output is print-ready: @page matches the paper, the map is one inline SVG
// in millimetres, and a small inline script shrinks the stop list until it fits
// (data-fit="ok" on <html>).

import { esc, langDir } from './text.mjs';
import { PAPERS, DEFAULT_PAPER, ORIENTATIONS, sheet } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { layoutMap } from './layout.mjs';
import { drawMap, iconSvg } from './draw.mjs';

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .3 0 0 0 0 .2 0 0 0 .55 -.14'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const FALLBACK = '"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP","Noto Sans"';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#dcdcd4;min-height:100vh;display:flex;flex-wrap:wrap;gap:32px;justify-content:center;align-items:flex-start;padding:32px 16px}
.sheet{position:relative;flex:none;width:var(--w);height:var(--h);overflow:hidden;padding:calc(var(--k)*8mm);display:flex;gap:calc(var(--k)*6mm);
  background-color:var(--paper);color:var(--ink);font-family:var(--f-body),${FALLBACK},sans-serif;font-size:calc(var(--k)*9.2pt);line-height:1.36;
  box-shadow:0 1px 2px rgba(0,0,0,.1),0 16px 40px rgba(0,0,0,.16);break-after:page;break-inside:avoid}
.sheet::before{content:"";position:absolute;inset:0;background-image:${GRAIN};opacity:var(--grain,.5);mix-blend-mode:var(--grain-blend,multiply);pointer-events:none}
.sheet>*{position:relative}
.sheet.portrait{flex-direction:column;gap:calc(var(--k)*4mm)}
.mapcol{flex:none;display:flex;flex-direction:column}
.map{display:block;flex:none;overflow:visible}
.map text{direction:ltr;unicode-bidi:plaintext}
.caption{flex:none;height:calc(var(--k)*6.5mm);display:flex;justify-content:space-between;align-items:flex-end;gap:2em;font-size:.76em;color:var(--ink-soft);white-space:nowrap}
.caption .credit{overflow:hidden;text-overflow:ellipsis;min-width:0}
.scale{display:flex;align-items:center;gap:.7em;flex:none}
.scale svg{display:block;overflow:visible}
.scale path{stroke:var(--ink-soft);fill:none}
.panel{flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column}
.panel-head{flex:none;font-family:var(--f-title),${FALLBACK},sans-serif;font-weight:var(--w-title,400);font-size:1.75em;line-height:1.1;color:var(--ink);padding-bottom:.45em;border-bottom:calc(var(--k)*.5mm) solid var(--accent);margin-bottom:.2em;overflow-wrap:anywhere}
.stops{list-style:none;flex:1 1 0;min-height:0;overflow:hidden;font-size:calc(1em*var(--scale,1))}
.stops li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:0 .7em;align-items:start;padding:.55em 0;border-bottom:.25mm dashed var(--rule)}
.stops li:last-child{border-bottom:0}
.num{width:1.95em;height:1.95em;border-radius:var(--num-radius,50%);background:var(--accent);color:var(--marker-ink);display:grid;place-items:center;font-family:var(--f-num),sans-serif;font-weight:700;font-size:.86em;line-height:1;font-variant-numeric:tabular-nums}
.stop-name{font-family:var(--f-label),${FALLBACK},sans-serif;font-weight:var(--w-label,400);font-size:1.22em;line-height:1.15;color:var(--ink);overflow-wrap:anywhere}
.stop-note{color:var(--ink-soft);font-size:.92em;overflow-wrap:anywhere;margin-top:.12em}
.li-icon{width:2.3em;height:2.3em;display:block}
.portrait .stops{display:grid;grid-template-columns:repeat(var(--cols,2),minmax(0,1fr));gap:0 calc(var(--k)*7mm);align-content:start}
.portrait .stops li:last-child{border-bottom:.25mm dashed var(--rule)}
.ic *{stroke:var(--ink);fill:none;stroke-linecap:round;stroke-linejoin:round}
.ic .fa{fill:var(--accent)}.ic .fg{fill:var(--green)}.ic .fw{fill:var(--water)}.ic .fp{fill:var(--light)}.ic .fy{fill:var(--warm)}
.map path,.map rect,.map circle,.map ellipse{fill:none;stroke-linecap:round;stroke-linejoin:round}
.map .ground{fill:var(--ground)}
.map .gridline{stroke:var(--rule)}
.map .park{fill:var(--green);opacity:.62}
.map .park-edge{stroke:var(--green-ink);opacity:.7}
.map .lake{fill:var(--water);stroke:var(--water-ink)}
.map .ripple,.map .river-wave{stroke:var(--water-ink);opacity:.75}
.map .river-edge{stroke:var(--water-ink)}
.map .river{stroke:var(--water)}
.map .road-edge{stroke:var(--road-edge)}
.map .road{stroke:var(--road)}
.map .road-mid{stroke:var(--road-edge)}
.map .footpath{stroke:var(--road-edge)}
.map .trunk{stroke:var(--green-ink)}
.map .house{fill:var(--light);stroke:var(--ink-soft)}
.map .house-door{stroke:var(--ink-soft)}
.map .roof1{fill:var(--accent);stroke:var(--ink-soft);opacity:.9}
.map .roof2{fill:var(--warm);stroke:var(--ink-soft)}
.map .tree{fill:var(--tree);stroke:var(--green-ink)}
.map .tree2{fill:var(--tree2);stroke:var(--green-ink)}
.map .leaf{stroke:var(--green-ink);opacity:.6}
.map .route-halo{stroke:var(--ground);opacity:.55}
.map .route{stroke:var(--accent)}
.map .frame{stroke:var(--frame)}
.map .mk-shape{fill:var(--accent);stroke:var(--ground)}
.map .mk-n{fill:var(--marker-ink);font-family:var(--f-num),sans-serif;font-weight:700;font-variant-numeric:tabular-nums}
.map .lb{fill:var(--ink);stroke:var(--ground);stroke-width:calc(var(--k)*.9px);paint-order:stroke;stroke-linejoin:round;font-family:var(--f-label),${FALLBACK},sans-serif;font-weight:var(--w-label,400)}
.map .lb-area,.map .lb-park,.map .lb-water{font-family:var(--f-area),${FALLBACK},sans-serif;font-weight:var(--w-area,400);font-style:var(--s-area,normal)}
.map .lb-park{fill:var(--green-ink)}
.map .lb-water,.map .lb-river{fill:var(--water-ink);font-style:italic}
.map .lb-street{fill:var(--ink-soft);font-family:var(--f-area),${FALLBACK},sans-serif}
.map .t-main{fill:var(--title);stroke:var(--ground);stroke-width:calc(var(--k)*1.6px);paint-order:stroke;stroke-linejoin:round;font-family:var(--f-title),${FALLBACK},sans-serif;font-weight:var(--w-title,400);font-style:var(--s-title,normal)}
.map .t-sub{fill:var(--ink-soft);stroke:var(--ground);stroke-width:calc(var(--k)*1px);paint-order:stroke;font-family:var(--f-sub),${FALLBACK},sans-serif}
.map .t-swoosh,.map .t-bar{stroke:var(--accent)}
.map .t-rule{stroke:var(--title)}
.map .legend-box{fill:var(--ground);stroke:var(--ink)}
.map .lg{fill:var(--ink);font-family:var(--f-legend),${FALLBACK},sans-serif;font-weight:var(--w-legend,400)}
.map .c-ring{stroke:var(--ink)}
.map .c-light{fill:var(--ground);stroke:var(--ink)}
.map .c-dark{fill:var(--ink);stroke:var(--ink)}
.map .c-n{fill:var(--ink);stroke:var(--ground);stroke-width:calc(var(--k)*.8px);paint-order:stroke;font-family:var(--f-area),serif;font-weight:700}
.sheet.outside{padding:0;gap:0}
.half{flex:none;width:50%;height:100%;padding:calc(var(--k)*11mm);display:flex;flex-direction:column;min-height:0}
.half.back{border-inline-end:.2mm dashed var(--rule)}
.back-foot{flex:none;margin-top:calc(var(--k)*3mm);padding-top:calc(var(--k)*2.5mm);border-top:.25mm solid var(--rule);font-size:.78em;color:var(--ink-soft);display:flex;flex-direction:column;gap:.35em;overflow-wrap:anywhere}
.cover{align-items:center;justify-content:center;text-align:center;gap:calc(var(--k)*5mm)}
.cover-title{font-family:var(--f-title),${FALLBACK},sans-serif;font-weight:var(--w-title,400);font-style:var(--s-title,normal);color:var(--title);line-height:1.02;overflow-wrap:anywhere;max-width:100%;text-transform:var(--t-title,none)}
.cover-rule{width:38%;height:calc(var(--k)*1.4mm);background:var(--accent);border-radius:1mm}
.cover-sub{font-family:var(--f-sub),${FALLBACK},sans-serif;font-size:1.35em;color:var(--ink-soft);max-width:30em;overflow-wrap:anywhere}
.cover-art{display:flex;align-items:flex-end;justify-content:center;gap:calc(var(--k)*2mm);border-bottom:.35mm solid var(--ink);padding:0 calc(var(--k)*4mm)}
.cover-art svg{width:calc(var(--k)*24mm);height:calc(var(--k)*24mm);display:block;margin-bottom:calc(var(--k)*-3.4mm)}
.cover-foot{font-size:.8em;color:var(--ink-soft);overflow-wrap:anywhere;position:absolute;inset-inline:calc(var(--k)*11mm);bottom:calc(var(--k)*11mm)}
.half{position:relative}
.back .stops{font-size:calc(1.2em*var(--scale,1))}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.preview .zoom{zoom:var(--zoom,.4);display:flex;flex-direction:column;gap:24px}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
@media print{
  body{background:none;padding:0;display:block;min-height:0}
  .sheet{box-shadow:none}
  .sheet:last-of-type{break-after:auto}
}`;

// Shrink each stop list in small steps until it fits. Runs again after web
// fonts load and before printing. Sets data-fit on <html> for the checks.
const FIT_SCRIPT = `(function(){function fit(){var bad=0;document.querySelectorAll('.fit').forEach(function(c){var s=1;c.style.setProperty('--scale','1');while(c.scrollHeight>c.clientHeight+1&&s>0.5){s=Math.round((s-0.03)*100)/100;c.style.setProperty('--scale',String(s));}c.setAttribute('data-scale',String(s));if(c.scrollHeight>c.clientHeight+1)bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  if (!PAPERS[id]) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return id;
}

function pickOrientation(value) {
  if (!ORIENTATIONS.includes(value)) throw new Error(`unknown orientation "${value}"; use one of: ${ORIENTATIONS.join(', ')}`);
  return value;
}

const SCRIPTS = [
  [/[\p{Script=Arabic}]/u, 'Noto+Sans+Arabic:wght@400;700'],
  [/[\p{Script=Hebrew}]/u, 'Noto+Sans+Hebrew:wght@400;700'],
  [/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, 'Noto+Sans+JP:wght@400;700'],
  [/[\p{Script=Cyrillic}\p{Script=Greek}]/u, 'Noto+Sans:wght@400;700'],
];

/** Every user string in a document, joined: used to pick fallback fonts. */
function allText(doc) {
  const parts = [doc.title, doc.subtitle, doc.footer, doc.scale, doc.listTitle];
  for (const s of doc.stops || []) parts.push(s.name, s.note);
  for (const key of ['streets', 'rivers', 'parks', 'water']) for (const o of doc[key] || []) parts.push(o.name);
  for (const l of doc.labels || []) parts.push(l.text);
  for (const v of Object.values(doc.legend || {})) parts.push(v);
  return parts.filter(Boolean).join(' ');
}

function fontLink(themes, doc) {
  const text = allText(doc);
  const families = [...new Set([...themes.flatMap((t) => t.fonts || []), ...SCRIPTS.filter(([re]) => re.test(text)).map(([, fam]) => fam)])];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((fam) => `family=${fam}`).join('&amp;')}&amp;display=swap">`;
}

/** The sizes of the map on each kind of sheet, in millimetres. */
export function mapSize(sh, stopCount) {
  const m = 8 * sh.k;
  const caption = 6.5 * sh.k;
  if (sh.leaflet) return { W: sh.w - 2 * m, H: sh.h - 2 * m - caption, cols: 1 };
  if (!sh.portrait) return { W: sh.w - 2 * m - 72 * sh.k, H: sh.h - 2 * m - caption, cols: 1 };
  const cols = stopCount > 12 ? 3 : 2;
  const rows = Math.ceil(stopCount / cols);
  const strip = Math.min(sh.h * 0.34, (15 + rows * 13.5) * sh.k);
  return { W: sh.w - 2 * m, H: sh.h - 2 * m - caption - strip - 4 * sh.k, cols };
}

/** Lay out a document for a paper, an orientation and a theme. Used by render and by validate. */
export function layoutFor(doc, { theme, paper, orientation } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const sh = sheet(pickPaper(paper || doc.paper || DEFAULT_PAPER), pickOrientation(orientation || doc.orientation || 'landscape'));
  const size = mapSize(sh, doc.stops.length);
  const rtl = langDir(doc.lang) === 'rtl';
  return { theme: t, sh, size, rtl, layout: layoutMap(doc, { W: size.W, H: size.H, k: sh.k, theme: t, rtl }) };
}

function scaleNote(scale, k) {
  if (!scale.mm) return `<span class="scale" dir="auto">${esc(scale.text)}</span>`;
  const w = scale.mm;
  const bar = `<svg width="${w.toFixed(2)}mm" height="${(2.4 * k).toFixed(2)}mm" viewBox="0 0 ${w.toFixed(2)} ${(2.4 * k).toFixed(2)}" aria-hidden="true"><path d="M0 0v${(2.2 * k).toFixed(2)}h${w.toFixed(2)}v${(-2.2 * k).toFixed(2)}M${(w / 2).toFixed(2)} ${(2.2 * k).toFixed(2)}v${(-1.2 * k).toFixed(2)}" stroke-width="${(0.3 * k).toFixed(2)}"/></svg>`;
  return `<span class="scale">${bar}<span dir="auto">${esc(scale.text)}${scale.note ? ` · ${esc(scale.note)}` : ''}</span></span>`;
}

function stopList(doc, cols) {
  const items = doc.stops
    .map((s, i) => `<li><span class="num">${String(i + 1).padStart(2, '0')}</span><div><p class="stop-name" dir="auto">${esc(s.name)}</p>${s.note ? `<p class="stop-note" dir="auto">${esc(s.note)}</p>` : ''}</div>${iconSvg(s.kind || 'other')}</li>`)
    .join('');
  return `<ol class="stops fit" style="--cols:${cols}">${items}</ol>`;
}

/** The sheets for one document in one theme: one page, or two for the leaflet. */
function sheets(doc, opts) {
  const { theme, sh, size, rtl, layout } = layoutFor(doc, opts);
  const id = `m-${theme.id}-${sh.id}`;
  const vars = `--w:${sh.w}mm;--h:${sh.h}mm;--k:${sh.k}`;
  const cls = `sheet theme-${theme.id} ${sh.leaflet ? 'leaflet' : sh.portrait ? 'portrait' : 'landscape'}`;
  const dir = rtl ? ' dir="rtl"' : '';
  const svg = drawMap(layout, theme, id, doc.title);
  const caption = `<div class="caption">${scaleNote(layout.scale, sh.k)}${doc.footer ? `<span class="credit" dir="auto">${esc(doc.footer)}</span>` : ''}</div>`;
  const mapcol = `<div class="mapcol">${svg}${caption}</div>`;
  const head = `<h2 class="panel-head" dir="auto">${esc(doc.listTitle || 'The stops')}</h2>`;
  if (!sh.leaflet) {
    return {
      layout,
      html: `<section class="${cls}"${dir} style="${vars}" data-paper="${sh.id}">${mapcol}<aside class="panel">${head}${stopList(doc, size.cols)}</aside></section>`,
    };
  }
  const kinds = [...new Set(doc.stops.map((s) => s.kind || 'other'))].slice(0, 4);
  const titleLen = [...doc.title].length;
  const coverSize = titleLen > 34 ? 2.6 : titleLen > 22 ? 3.3 : titleLen > 12 ? 4.2 : 5.2;
  const back = `<div class="half back panel">${head}${stopList(doc, 1)}<div class="back-foot">${scaleNote(layout.scale, sh.k)}${doc.footer ? `<span dir="auto">${esc(doc.footer)}</span>` : ''}</div></div>`;
  const front = `<div class="half cover"><div class="cover-art">${kinds.map((kd) => iconSvg(kd, 'cover-icon')).join('')}</div><h1 class="cover-title" dir="auto" style="font-size:${coverSize}em">${esc(doc.title)}</h1><div class="cover-rule"></div>${doc.subtitle ? `<p class="cover-sub" dir="auto">${esc(doc.subtitle)}</p>` : ''}${doc.footer ? `<p class="cover-foot" dir="auto">${esc(doc.footer)}</p>` : ''}</div>`;
  return {
    layout,
    html: `<section class="${cls} outside"${dir} style="${vars}" data-paper="${sh.id}" data-side="outside">${back}${front}</section>
<section class="${cls} inside"${dir} style="${vars}" data-paper="${sh.id}" data-side="inside">${mapcol}</section>`,
  };
}

function page({ doc, themes, sh, body, webfonts }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes, doc) : ''}
<style>
@page{size:${sh.w}mm ${sh.h}mm;margin:0}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** Render one print-ready map. Options override the document's theme, paper and orientation. */
export function renderMap(doc, { theme, paper, orientation, webfonts = true } = {}) {
  const made = sheets(doc, { theme, paper, orientation });
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const sh = sheet(paper || doc.paper || DEFAULT_PAPER, orientation || doc.orientation || 'landscape');
  return page({ doc, themes: [t], sh, body: made.html, webfonts });
}

/** What the layout left off the map, as plain sentences. */
export function mapWarnings(doc, opts = {}) {
  return layoutFor(doc, opts).layout.warnings;
}

/** Render the same map in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes, paper, orientation, webfonts = true } = {}) {
  const ids = themes && themes.length ? themes : previewThemes(doc.theme);
  const list = ids.map(pickTheme);
  const sh = sheet(pickPaper(paper || doc.paper || DEFAULT_PAPER), pickOrientation(orientation || doc.orientation || 'landscape'));
  const zoom = Math.min(0.5, 150 / sh.w).toFixed(3);
  const body = list
    .map((t) => `<figure class="preview"><div class="zoom" style="--zoom:${zoom}">${sheets(doc, { theme: t.id, paper, orientation }).html}</div><figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n');
  return page({ doc, themes: list, sh, body, webfonts });
}

/** The three themes a preview shows by default: the document's own, then the next two. */
export function previewThemes(first) {
  const start = Math.max(0, THEME_IDS.indexOf(first || DEFAULT_THEME));
  return [0, 1, 2].map((i) => THEME_IDS[(start + i) % THEME_IDS.length]);
}
