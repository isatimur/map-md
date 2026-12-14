// Lay out one map: project the user's points, then place the title, legend,
// compass, route, markers, icons and labels. Everything is in millimetres with
// the origin at the top left of the map.
//
// The rule this file keeps: a label never overlaps another label, a route
// marker, an icon, the title, the legend or the compass. A label with no free
// place is left off the map and reported as a warning; the stop list still names it.

import { rng, hash, dist, densify, pointAt, distToLine, inside, centroid, overlaps, grow, pointIn, turnedBox, length } from './geometry.mjs';
import { textWidth, twoLines } from './text.mjs';
import { KINDS } from './icons.mjs';

const STREET_WIDTH = { main: 4.6, street: 3.1, lane: 1.9, path: 0 };
const NICE_METRES = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
const NICE_FEET = [20, 50, 100, 200, 500, 1000, 1320, 2640, 5280, 10560, 26400, 52800, 105600, 264000];

export const isGeo = (doc) => Array.isArray(doc.stops) && doc.stops.length > 0 && doc.stops[0].lat !== undefined;

/** Build the function that turns a user point into map millimetres. */
function projection(doc, content) {
  if (!isGeo(doc)) {
    return {
      stop: (s) => [content.x + (s.x / 100) * content.w, content.y + (s.y / 100) * content.h],
      point: (p) => [content.x + (p[0] / 100) * content.w, content.y + (p[1] / 100) * content.h],
      metresPerMm: null,
    };
  }
  const lats = doc.stops.map((s) => s.lat);
  const lons = doc.stops.map((s) => s.lon);
  const lat0 = (Math.min(...lats) + Math.max(...lats)) / 2;
  const lon0 = (Math.min(...lons) + Math.max(...lons)) / 2;
  const cos = Math.max(0.05, Math.cos((lat0 * Math.PI) / 180));
  // Degrees of latitude: never zoom in closer than about 150 m across.
  const spanY = Math.max(Math.max(...lats) - Math.min(...lats), 0.0014);
  const spanX = Math.max((Math.max(...lons) - Math.min(...lons)) * cos, 0.0014);
  const scale = Math.min(content.w / spanX, content.h / spanY);
  const cx = content.x + content.w / 2;
  const cy = content.y + content.h / 2;
  const at = (lat, lon) => [cx + (lon - lon0) * cos * scale, cy - (lat - lat0) * scale];
  return { stop: (s) => at(s.lat, s.lon), point: (p) => at(p[0], p[1]), metresPerMm: 111320 / scale };
}

function scaleBar(metresPerMm, k, imperial) {
  const want = 34 * k * metresPerMm;
  if (imperial) {
    const feet = [...NICE_FEET].reverse().find((n) => n <= want * 3.28084) || NICE_FEET[0];
    const miles = feet / 5280;
    const text = feet < 1320 ? `${feet} ft` : miles === 0.25 ? '¼ mile' : miles === 0.5 ? '½ mile' : miles === 1 ? '1 mile' : `${miles} miles`;
    return { text, mm: feet / 3.28084 / metresPerMm };
  }
  const metres = [...NICE_METRES].reverse().find((n) => n <= want) || NICE_METRES[0];
  return { text: metres >= 1000 ? `${metres / 1000} km` : `${metres} m`, mm: metres / metresPerMm };
}

/**
 * @param {object} doc    a validated map document
 * @param {object} opts   W, H: map size in mm; k: drawing scale; theme; rtl
 * @returns the full layout, with `warnings` for anything left off the map
 */
export function layoutMap(doc, { W, H, k, theme, rtl = false }) {
  const m = theme.metrics;
  const warnings = [];
  const rand = rng(hash(doc.title) ^ 0x9e3779b9);
  const pad = 7 * k;
  const up = (text, on) => (on ? String(text).toUpperCase() : String(text));

  // Legend: one row per kind in use, in order of first appearance.
  const used = [];
  for (const s of doc.stops) if (!used.includes(s.kind || 'other')) used.push(s.kind || 'other');
  const legendFs = 3.5 * k;
  const rowH = 7.4 * k;
  const iconS = 6.4 * k;
  const cols = used.length > 10 ? 3 : used.length > 5 ? 2 : 1;
  const rows = Math.ceil(used.length / cols);
  const entries = used.map((kind) => ({ kind, label: String((doc.legend && doc.legend[kind]) || KINDS[kind].label) }));
  const colW = iconS + 2.2 * k + Math.max(...entries.map((e) => textWidth(e.label, legendFs, m.legendW))) + 2.5 * k;
  const legend = { x: 0, y: pad, w: cols * colW + 4 * k, h: rows * rowH + 4 * k, cols, rows, colW, rowH, iconS, fs: legendFs, entries };
  legend.x = rtl ? pad : W - pad - legend.w;

  // Title: the largest size that fits beside the legend; two lines when it must.
  const compassS = 18 * k;
  const slotW = W - 2 * pad - legend.w - compassS - 14 * k;
  const titleText = up(doc.title, m.titleUpper);
  const wide = (ls, s) => Math.max(...ls.map((l) => textWidth(l, s, m.titleW, m.titleSpacing || 0)));
  let tLines = [titleText];
  let tSize = 15 * k;
  while (tSize > 9 * k && wide(tLines, tSize) > slotW) tSize -= 0.5 * k;
  if (wide(tLines, tSize) > slotW) {
    tLines = twoLines(titleText);
    tSize = 12 * k;
    while (tSize > 4.5 * k && wide(tLines, tSize) > slotW) tSize -= 0.5 * k;
  }
  const tW = Math.min(wide(tLines, tSize), slotW);
  let subSize = 0;
  let subW = 0;
  if (doc.subtitle) {
    subSize = 4.1 * k;
    while (subSize > 2.4 * k && textWidth(doc.subtitle, subSize, m.subW) > slotW) subSize -= 0.2 * k;
    subW = Math.min(textWidth(doc.subtitle, subSize, m.subW), slotW);
  }
  const tH = tLines.length * tSize * 1.06 + 4 * k + (doc.subtitle ? subSize * 1.7 : 0);
  const title = { x: 0, y: pad, w: Math.max(tW, subW) + 4 * k, h: tH, lines: tLines, size: tSize, textW: tW, subtitle: doc.subtitle || '', subSize };
  title.x = rtl ? W - pad - title.w : pad;

  // The stops live below the title band, so they never sit under it.
  const band = pad + Math.max(title.h, legend.h) + 2 * k;
  const content = { x: 15 * k, y: band + 11 * k, w: W - 30 * k, h: H - band - 11 * k - 14 * k };
  const proj = projection(doc, content);

  // Markers. Stops that are too close are pushed apart: this is a drawing, not a survey.
  const r = 3.7 * k;
  const minD = 2 * r + 2.4 * k;
  const pos = doc.stops.map((s) => proj.stop(s));
  const clamp = (p) => {
    p[0] = Math.max(content.x, Math.min(content.x + content.w, p[0]));
    p[1] = Math.max(content.y, Math.min(content.y + content.h, p[1]));
  };
  pos.forEach(clamp);
  for (let round = 0; round < 400; round++) {
    let moved = false;
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const d = dist(pos[i], pos[j]);
        if (d >= minD) continue;
        moved = true;
        const a = d > 0.01 ? Math.atan2(pos[j][1] - pos[i][1], pos[j][0] - pos[i][0]) : rand() * Math.PI * 2;
        const push = (minD - d) / 2 + 0.05;
        pos[i][0] -= Math.cos(a) * push;
        pos[i][1] -= Math.sin(a) * push;
        pos[j][0] += Math.cos(a) * push;
        pos[j][1] += Math.sin(a) * push;
        clamp(pos[i]);
        clamp(pos[j]);
      }
    }
    if (!moved) break;
  }
  const stops = doc.stops.map((s, i) => ({ n: i + 1, x: pos[i][0], y: pos[i][1], kind: s.kind || 'other', name: s.name, note: s.note || '', r, label: null, icon: null }));
  const markerBox = (s) => ({ x: s.x - r, y: s.y - r, w: 2 * r, h: 2 * r });
  const markers = stops.map(markerBox);

  // Compass: a free bottom corner, or the title band when both corners hold a stop.
  const corners = [
    { x: W - pad - compassS, y: H - pad - compassS },
    { x: pad, y: H - pad - compassS },
  ];
  if (rtl) corners.reverse();
  let compass = corners.map((c) => ({ ...c, w: compassS, h: compassS })).find((c) => !markers.some((b) => overlaps(c, b, 2.5 * k)));
  if (!compass) {
    const s = Math.min(compassS, band - pad);
    compass = { x: rtl ? legend.x + legend.w + 5 * k : legend.x - 5 * k - s, y: pad, w: s, h: s };
  }
  compass.north = isGeo(doc) ? 0 : Number(doc.north) || 0;

  // Geometry the user gave, in millimetres.
  const line = (o) => (o.points || []).map(proj.point);
  const streets = (doc.streets || []).map((s) => ({ name: s.name || '', kind: s.kind || 'street', width: STREET_WIDTH[s.kind || 'street'] * k, pts: line(s) }));
  const rivers = (doc.rivers || []).map((s) => ({ name: s.name || '', width: (s.width || 4) * 1.6 * k, pts: line(s) }));
  const parks = (doc.parks || []).map((s) => ({ name: s.name || '', pts: line(s) }));
  const water = (doc.water || []).map((s) => ({ name: s.name || '', pts: line(s) }));

  // Route: through the stops in order, with a soft bend on each leg.
  const order = Array.isArray(doc.route) ? doc.route : stops.map((s) => s.n);
  const ctrl = order.map((item) => (Array.isArray(item) ? { p: proj.point(item), stop: false } : { p: [stops[item - 1].x, stops[item - 1].y], stop: true }));
  if (doc.loop && ctrl.length > 2) ctrl.push({ ...ctrl[0] });
  const routePts = [];
  let side = rand() < 0.5 ? 1 : -1;
  for (let i = 0; i < ctrl.length; i++) {
    routePts.push(ctrl[i].p);
    const next = ctrl[i + 1];
    if (!next || !ctrl[i].stop || !next.stop) continue;
    const a = ctrl[i].p;
    const b = next.p;
    const len = dist(a, b);
    if (len < 16 * k) continue;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const bend = (0.09 + rand() * 0.07) * len * side;
    side = -side;
    const inMap = (p) => [Math.max(4 * k, Math.min(W - 4 * k, p[0])), Math.max(4 * k, Math.min(H - 4 * k, p[1]))];
    if (len > 70 * k) {
      routePts.push(inMap([a[0] + (b[0] - a[0]) / 3 + nx * bend * 0.7, a[1] + (b[1] - a[1]) / 3 + ny * bend * 0.7]));
      routePts.push(inMap([a[0] + ((b[0] - a[0]) * 2) / 3 - nx * bend * 0.7, a[1] + ((b[1] - a[1]) * 2) / 3 - ny * bend * 0.7]));
    } else {
      routePts.push(inMap([(a[0] + b[0]) / 2 + nx * bend, (a[1] + b[1]) / 2 + ny * bend]));
    }
  }
  const routeDots = routePts.length > 1 ? densify(routePts, 2 * k) : [];

  // Placement. `taken` holds every box a later label must stay clear of.
  const furniture = [title, legend, compass];
  const taken = [...furniture.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h })), ...markers];
  const inMap = (b) => b.x >= 2 * k && b.y >= 2 * k && b.x + b.w <= W - 2 * k && b.y + b.h <= H - 2 * k;
  const free = (b, gap, skip) => inMap(b) && !taken.some((o) => o !== skip && overlaps(b, o, gap));
  const onRoute = (b) => routeDots.reduce((n, p) => n + (pointIn(p, b) ? 1 : 0), 0);
  const lineDots = [...streets, ...rivers].flatMap((o) => (o.pts.length > 1 ? densify(o.pts, 2.5 * k) : []));
  const onLines = (b) => lineDots.reduce((n, p) => n + (pointIn(p, b) ? 1 : 0), 0);
  // How many streets and rivers a label box crosses, counting the road's own width.
  // `skip` is the line a label runs along: it sits beside it by design.
  const drawn = [...streets, ...rivers].filter((o) => o.pts.length > 1).map((o) => ({ o, dots: densify(o.pts, 0.7 * k), half: o.width / 2 }));
  const crossed = (b, skip) => drawn.reduce((n, d) => n + (d.o !== skip && d.dots.some((p) => pointIn(p, grow(b, d.half))) ? 1 : 0), 0);
  const CROSS = 6;

  // 1. Stop names, crowded stops first.
  const labelFs = 3.3 * k;
  const crowd = (s) => stops.filter((o) => o !== s && dist([s.x, s.y], [o.x, o.y]) < 34 * k).length;
  for (const s of [...stops].sort((a, b) => crowd(b) - crowd(a) || a.n - b.n)) {
    const text = up(s.name, m.labelUpper);
    const shapes = [[text]];
    if (/\s/.test(text.trim()) && textWidth(text, labelFs, m.labelW) > 24 * k) shapes.unshift(twoLines(text));
    else if (/\s/.test(text.trim())) shapes.push(twoLines(text));
    let best = null;
    for (const lines of shapes) {
      const w = Math.max(...lines.map((l) => textWidth(l, labelFs, m.labelW))) + 1.6 * k;
      const h = lines.length * labelFs * 1.22 + 0.8 * k;
      const g = r + 1.3 * k;
      const d = g * 0.72;
      const spots = [];
      for (const extra of [0, 3 * k]) {
        spots.push([0, g + h / 2 + extra], [g + w / 2 + extra, 0], [-(g + w / 2 + extra), 0], [0, -(g + h / 2 + extra)]);
        spots.push([d + w / 2 + extra, d + h / 2 + extra], [-(d + w / 2 + extra), d + h / 2 + extra], [d + w / 2 + extra, -(d + h / 2 + extra)], [-(d + w / 2 + extra), -(d + h / 2 + extra)]);
      }
      spots.forEach(([dx, dy], rank) => {
        const box = { x: s.x + dx - w / 2, y: s.y + dy - h / 2, w, h };
        if (!free(box, 0.9 * k)) return;
        const cost = rank + onRoute(box) * 3 + onLines(box) * 0.8 + crossed(box) * CROSS + (lines !== shapes[0] ? 2 : 0);
        if (!best || cost < best.cost) best = { cost, box, lines };
      });
      if (best && best.cost < 4) break;
    }
    if (best) {
      s.label = { ...best.box, lines: best.lines, size: labelFs };
      taken.push(best.box);
    } else {
      warnings.push(`stop ${s.n} "${s.name}": no room for its name on the map; the stop list still names it. Move it away from its neighbours to show the name.`);
    }
  }

  // 2. Icons beside the markers. An icon with no free place is left out.
  const v = 16 * k;
  for (const s of stops) {
    const d = v / 2 + r * 0.45;
    const far = v / 2 + r + 0.8 * k;
    const spots = [[-d, -d], [d, -d], [0, -far], [-far, 0], [far, 0], [-d, d], [d, d], [0, far]];
    let best = null;
    spots.forEach(([dx, dy], rank) => {
      const box = { x: s.x + dx - v / 2, y: s.y + dy - v / 2, w: v, h: v };
      if (!free(box, 0.6 * k, markers[s.n - 1])) return;
      const cost = rank + onRoute(box) * 1.5 + onLines(box) * 0.25;
      if (!best || cost < best.cost) best = { cost, box };
    });
    if (best) {
      s.icon = { ...best.box };
      taken.push(best.box);
    }
  }

  // 3. Other names: districts, parks, water, streets, rivers. Each is optional on the map.
  const labels = [];
  const nudges = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -2], [0, 2], [-2, 0], [2, 0]];
  const placeFlat = (type, text, cx, cy, size, spacing, wf) => {
    const lines = textWidth(text, size, wf, spacing) > 40 * k && /\s/.test(text.trim()) ? twoLines(text) : [text];
    const w = Math.max(...lines.map((l) => textWidth(l, size, wf, spacing))) + 1.6 * k;
    const h = lines.length * size * 1.22 + 0.8 * k;
    let best = null;
    nudges.forEach(([nx, ny], rank) => {
      const box = { x: cx + nx * 5 * k - w / 2, y: cy + ny * 4 * k - h / 2, w, h };
      if (!free(box, 0.9 * k)) return;
      const cost = rank * 1.2 + onRoute(box) * 2 + onLines(box) + crossed(box) * CROSS;
      if (!best || cost < best.cost) best = { cost, box };
    });
    if (!best) return false;
    labels.push({ type, lines, size, spacing, angle: 0, ...best.box });
    taken.push(best.box);
    return true;
  };
  for (const a of doc.labels || []) {
    const p = isGeo(doc) ? proj.point([a.lat, a.lon]) : proj.point([a.x, a.y]);
    placeFlat('area', up(a.text, m.areaUpper), p[0], p[1], 3.5 * k, m.areaSpacing * 3.5 * k / (3.5 * k), m.areaW);
  }
  for (const p of parks) if (p.name && p.pts.length > 2) placeFlat('park', up(p.name, m.areaUpper), ...centroid(p.pts), 3.1 * k, m.areaSpacing, m.areaW);
  for (const p of water) if (p.name && p.pts.length > 2) placeFlat('water', up(p.name, m.areaUpper), ...centroid(p.pts), 3.1 * k, m.areaSpacing, m.areaW);
  const along = (type, o, size, offset) => {
    const text = type === 'street' ? up(o.name, m.streetUpper) : o.name;
    const spacing = type === 'street' ? m.streetSpacing : 0.04;
    const w = textWidth(text, size, type === 'street' ? m.streetW : m.labelW, spacing) + 1.4 * k;
    const h = size * 1.25;
    if (length(o.pts) < w * 1.15) return;
    for (const t of [0.5, 0.36, 0.64, 0.24, 0.76, 0.14, 0.86]) {
      const at = pointAt(o.pts, t);
      let angle = at.angle;
      if (angle > Math.PI / 2) angle -= Math.PI;
      if (angle < -Math.PI / 2) angle += Math.PI;
      const cx = at.x + Math.sin(angle) * offset;
      const cy = at.y - Math.cos(angle) * offset;
      const box = turnedBox(cx, cy, w, h, angle);
      if (!free(box, 0.7 * k) || crossed(box, o)) continue;
      labels.push({ type, lines: [text], size, spacing, angle, cx, cy, tw: w, ...box });
      taken.push(box);
      return;
    }
  };
  for (const rv of rivers) if (rv.name) along('river', rv, Math.min(3.2 * k, Math.max(2.4 * k, rv.width * 0.6)), rv.width >= 4.5 * k ? 0 : rv.width / 2 + 2.3 * k);
  for (const st of streets) if (st.name) along('street', st, 2.5 * k, st.width / 2 + 2.1 * k);

  // 4. Trees in the parks and ripples on the water, clear of everything above.
  const clearOfLines = (p, gap) => streets.every((s) => distToLine(p, s.pts) > s.width / 2 + gap) && rivers.every((s) => distToLine(p, s.pts) > s.width / 2 + gap);
  const scatter = (poly, cell, edge, test) => {
    const out = [];
    const xs = poly.map((p) => p[0]);
    const ys = poly.map((p) => p[1]);
    const closed = [...poly, poly[0]];
    const x0 = Math.max(Math.min(...xs), 0);
    const x1 = Math.min(Math.max(...xs), W);
    const y0 = Math.max(Math.min(...ys), 0);
    const y1 = Math.min(Math.max(...ys), H);
    for (let y = y0, row = 0; y < y1; y += cell * 0.8, row++) {
      for (let x = x0 + (row % 2 ? cell / 2 : 0); x < x1; x += cell) {
        const p = [x + (rand() - 0.5) * cell * 0.7, y + (rand() - 0.5) * cell * 0.6];
        const size = 0.8 + rand() * 0.5;
        const kind = rand();
        if (!inside(p, poly) || distToLine(p, closed) < edge) continue;
        if (!test(p)) continue;
        out.push({ x: p[0], y: p[1], size, kind });
      }
    }
    return out.sort((a, b) => a.y - b.y);
  };
  const area = (poly) => Math.abs(poly.reduce((sum, p, i) => sum + p[0] * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * p[1], 0)) / 2;
  const trees = [];
  const treeBox = (p) => ({ x: p[0] - 3 * k, y: p[1] - 6 * k, w: 6 * k, h: 7.5 * k });
  for (const p of parks) {
    if (p.pts.length < 3) continue;
    trees.push(...scatter(p.pts, Math.max(8.5 * k, Math.sqrt(area(p.pts) / 75)), 3 * k, (q) => {
      const b = treeBox(q);
      return b.x > 1 * k && b.y > 1 * k && b.x + b.w < W - k && b.y + b.h < H - k && !taken.some((o) => overlaps(b, o, 1.2 * k)) && clearOfLines(q, 3.2 * k) && (routeDots.length === 0 || distToLine(q, routePts) > 4.5 * k);
    }));
  }
  const ripples = [];
  for (const p of water) {
    if (p.pts.length < 3) continue;
    ripples.push(...scatter(p.pts, 13 * k, 3.5 * k, (q) => {
      const b = { x: q[0] - 3.5 * k, y: q[1] - 1.5 * k, w: 7 * k, h: 3 * k };
      return b.x > k && b.y > k && b.x + b.w < W - k && b.y + b.h < H - k && !taken.some((o) => overlaps(b, o, 1 * k)) && clearOfLines(q, 2.5 * k);
    }));
  }

  // 5. Scenery: small houses and a few street trees fill the blocks, so the map feels lived in.
  // They are decoration, drawn only on open ground and clear of every label, marker and icon.
  const houses = [];
  if (theme.style.houses !== false) {
    const cell = 11.5 * k;
    const onPark = (q) => parks.some((p) => p.pts.length > 2 && inside(q, p.pts));
    const onWater = (q) => water.some((p) => p.pts.length > 2 && inside(q, p.pts));
    const spots = [];
    for (let y = 8 * k, row = 0; y < H - 6 * k; y += cell * 0.82, row++) {
      for (let x = 6 * k + (row % 2 ? cell / 2 : 0); x < W - 6 * k; x += cell) spots.push([x + (rand() - 0.5) * cell * 0.5, y + (rand() - 0.5) * cell * 0.4, rand(), rand()]);
    }
    for (const [x, y, a, b] of spots) {
      const hw = (4.6 + a * 1.8) * k;
      const hh = 4.8 * k;
      const box = { x: x - hw / 2, y: y - hh, w: hw, h: hh + 0.8 * k };
      if (box.x < 2 * k || box.y < 2 * k || box.x + box.w > W - 2 * k || box.y + box.h > H - 2 * k) continue;
      if ([[x, y], [x - hw / 2 - k, y], [x + hw / 2 + k, y], [x, y - hh - k]].some((q) => onPark(q) || onWater(q))) continue;
      if (!clearOfLines([x, y], 3.4 * k)) continue;
      if (!clearOfLines([x - hw / 2, y], 2.4 * k) || !clearOfLines([x + hw / 2, y], 2.4 * k) || !clearOfLines([x, y - hh], 2.4 * k)) continue;
      if (taken.some((o) => overlaps(box, o, 1.6 * k))) continue;
      if (routeDots.length && distToLine([x, y - hh / 2], routePts) < 5 * k) continue;
      if (houses.some((o) => overlaps(box, o.box, 1.4 * k))) continue;
      houses.push({ x, y, w: hw, h: hh, roof: b < 0.62 ? 1 : 2, chimney: a > 0.55, box });
    }
    if (houses.length > 90) houses.length = 90;
  }

  // Scale: a true bar for latitude and longitude, the user's note for a grid.
  let scale;
  if (proj.metresPerMm) scale = { ...scaleBar(proj.metresPerMm, k, doc.units === 'imperial'), note: doc.scale || '' };
  else scale = { text: doc.scale || 'A drawing, not to scale', mm: 0, note: '' };

  return { W, H, k, rtl, band, content, title, legend, compass, stops, markers, streets, rivers, parks, water, routePts, labels, trees, ripples, houses, scale, warnings };
}

/** Every box that must stay clear of the others, for tests and checks. */
export function layoutBoxes(layout) {
  const out = [];
  for (const [name, b] of [['title', layout.title], ['legend', layout.legend], ['compass', layout.compass]]) out.push({ type: 'furniture', name, x: b.x, y: b.y, w: b.w, h: b.h });
  layout.stops.forEach((s, i) => {
    out.push({ type: 'marker', name: `marker ${s.n}`, owner: s.n, ...layout.markers[i] });
    if (s.label) out.push({ type: 'label', name: `name of stop ${s.n}`, x: s.label.x, y: s.label.y, w: s.label.w, h: s.label.h });
    if (s.icon) out.push({ type: 'icon', name: `icon of stop ${s.n}`, owner: s.n, ...s.icon });
  });
  for (const l of layout.labels) out.push({ type: 'label', name: `${l.type} "${l.lines.join(' ')}"`, x: l.x, y: l.y, w: l.w, h: l.h });
  return out;
}

/** Pairs of boxes that overlap. An icon may touch its own marker; nothing else may touch. */
export function collisions(layout) {
  const boxes = layoutBoxes(layout);
  const bad = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      if (a.type === 'furniture' && b.type === 'furniture') continue;
      if (a.owner && a.owner === b.owner) continue;
      if (overlaps(a, b, -0.01)) bad.push(`${a.name} overlaps ${b.name}`);
    }
  }
  return bad;
}
