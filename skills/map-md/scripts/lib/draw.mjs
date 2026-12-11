// Draw one laid-out map as an SVG string. Every user string goes through esc().
// Shapes are drawn from the user's points only; the hand-drawn look comes from
// a small seeded wobble, so the same document always gives the same drawing.

import { esc } from './text.mjs';
import { rng, hash, f, sketch, smoothPath } from './geometry.mjs';
import { KINDS, icon } from './icons.mjs';

const deg = (rad) => f((rad * 180) / Math.PI);

/** Lines of text centred in a box. */
function boxText(cls, b, extra = '') {
  const cx = b.x + b.w / 2;
  const y0 = b.y + (b.h - b.lines.length * b.size * 1.22) / 2 + b.size * 0.93;
  const spans = b.lines.map((l, i) => `<tspan x="${f(cx)}" y="${f(y0 + i * b.size * 1.22)}">${esc(l)}</tspan>`).join('');
  return `<text class="lb ${cls}" data-w="${f(b.w)}" text-anchor="middle" font-size="${f(b.size)}"${extra}>${spans}</text>`;
}

function underline(style, x, y, w, k, rand, rtl) {
  const x0 = rtl ? x - w : x;
  switch (style) {
    case 'swoosh': {
      const pts = [[x0 - 1 * k, y + 0.6 * k], [x0 + w * 0.3, y - 0.3 * k], [x0 + w * 0.68, y + 0.2 * k], [x0 + w + 2 * k, y - 0.9 * k]];
      const back = pts.map((p, i) => [p[0] + (i === 3 ? -w * 0.2 : 2 * k), p[1] + 1.3 * k]);
      return `<path class="t-swoosh" d="${smoothPath(pts)}" stroke-width="${f(1.5 * k)}"/><path class="t-swoosh" d="${smoothPath(back)}" stroke-width="${f(0.8 * k)}" opacity=".75"/>`;
    }
    case 'double':
      return `<path class="t-rule" d="M${f(x0)} ${f(y)}h${f(w)}" stroke-width="${f(0.55 * k)}"/><path class="t-rule" d="M${f(x0)} ${f(y + 1.2 * k)}h${f(w)}" stroke-width="${f(0.2 * k)}"/>`;
    case 'wave': {
      const n = Math.max(4, Math.round(w / (5 * k)));
      const pts = Array.from({ length: n + 1 }, (_, i) => [x0 + (w * i) / n, y + (i % 2 ? 1.1 : -0.3) * k]);
      return `<path class="t-swoosh" d="${smoothPath(pts)}" stroke-width="${f(1.3 * k)}"/>`;
    }
    case 'ticks': {
      let d = `M${f(x0)} ${f(y)}h${f(w)}`;
      for (let t = 0; t <= w; t += 4 * k) d += `M${f(x0 + t)} ${f(y)}v${f(1.4 * k)}`;
      return `<path class="t-rule" d="${d}" stroke-width="${f(0.3 * k)}"/>`;
    }
    default:
      return `<path class="t-bar" d="M${f(x0)} ${f(y)}h${f(Math.min(w, 26 * k))}" stroke-width="${f(1.6 * k)}"/>`;
  }
}

function compassRose(c, style, k) {
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  const R = c.w * 0.36;
  const s = R * 0.2;
  const star = (len, wid) => `M0 ${f(-len)}L${f(wid)} 0L0 ${f(len)}L${f(-wid)} 0Z`;
  let body;
  if (style === 'arrow') {
    body = `<circle class="c-ring" r="${f(R * 0.86)}" stroke-width="${f(0.3 * k)}"/><path class="c-dark" d="M0 ${f(-R)}L${f(R * 0.34)} ${f(R * 0.5)}L0 ${f(R * 0.22)}L${f(-R * 0.34)} ${f(R * 0.5)}Z"/>`;
  } else {
    body = `${style === 'rose' ? `<circle class="c-ring" r="${f(R * 0.62)}" stroke-width="${f(0.25 * k)}"/><path class="c-light" transform="rotate(45)" d="${star(R * 0.62, s * 0.9)}"/>` : ''}<path class="c-light" d="M${f(-R * 0.86)} 0L0 ${f(-s)}L${f(R * 0.86)} 0L0 ${f(s)}Z"/><path class="c-light" d="${star(R, s)}"/><path class="c-dark" d="M0 ${f(-R)}L${f(s)} 0H0Z"/><path class="c-dark" d="M0 ${f(R)}L${f(-s)} 0H0Z"/><path class="c-dark" d="M${f(R * 0.86)} 0L0 ${f(s)}V0Z"/><path class="c-dark" d="M${f(-R * 0.86)} 0L0 ${f(-s)}V0Z"/>`;
  }
  const fs = c.w * 0.17;
  const letters = style === 'arrow'
    ? `<text class="c-n" font-size="${f(fs * 1.1)}" text-anchor="middle" y="${f(-R - fs * 0.25)}">N</text>`
    : `<text class="c-n" font-size="${f(fs)}" text-anchor="middle" y="${f(-R - fs * 0.22)}">N</text><text class="c-n" font-size="${f(fs * 0.86)}" text-anchor="middle" y="${f(R + fs * 0.95)}">S</text><text class="c-n" font-size="${f(fs * 0.86)}" text-anchor="middle" x="${f(R + fs * 0.42)}" y="${f(fs * 0.32)}">E</text><text class="c-n" font-size="${f(fs * 0.86)}" text-anchor="middle" x="${f(-R - fs * 0.5)}" y="${f(fs * 0.32)}">W</text>`;
  return `<g class="compass" transform="translate(${f(cx)} ${f(cy)}) rotate(${f(c.north)})" stroke-width="${f(0.28 * k)}">${body}${letters}</g>`;
}

function tree(t, k) {
  const s = t.size * k;
  if (t.kind < 0.26) {
    return `<g transform="translate(${f(t.x)} ${f(t.y)})"><path class="trunk" d="M0 0v${f(-1.6 * s)}"/><path class="tree2" d="M${f(-2 * s)} ${f(-1.4 * s)}L0 ${f(-4.6 * s)}L${f(2 * s)} ${f(-1.4 * s)}Z"/><path class="tree" d="M${f(-1.5 * s)} ${f(-3.3 * s)}L0 ${f(-6 * s)}L${f(1.5 * s)} ${f(-3.3 * s)}Z"/></g>`;
  }
  const lean = (t.kind - 0.6) * 1.2 * s;
  return `<g transform="translate(${f(t.x)} ${f(t.y)})"><path class="trunk" d="M0 0v${f(-2.2 * s)}"/><ellipse class="tree2" cx="${f(lean + 1.1 * s)}" cy="${f(-3.3 * s)}" rx="${f(1.9 * s)}" ry="${f(1.8 * s)}"/><ellipse class="tree" cx="${f(-0.6 * s)}" cy="${f(-3.9 * s)}" rx="${f(2.3 * s)}" ry="${f(2.2 * s)}"/><path class="leaf" d="M${f(-1.6 * s)} ${f(-4.1 * s)}q${f(0.9 * s)} ${f(-0.9 * s)} ${f(1.8 * s)} 0"/></g>`;
}

/** A small house: a wall, a gable roof, sometimes a chimney. (x, y) is the middle of its foot. */
function house(h, k) {
  const x0 = h.x - h.w / 2;
  const wall = h.h * 0.55;
  const top = h.y - h.h;
  const eave = h.y - wall;
  const chimney = h.chimney ? `<path class="house" d="M${f(x0 + h.w * 0.68)} ${f(top + h.h * 0.26)}v${f(-h.h * 0.2)}h${f(h.w * 0.12)}v${f(h.h * 0.3)}"/>` : '';
  return `<g>${chimney}<path class="house" d="M${f(x0)} ${f(eave)}H${f(x0 + h.w)}V${f(h.y)}H${f(x0)}Z"/><path class="roof${h.roof}" d="M${f(x0 - 0.7 * k)} ${f(eave + 0.2 * k)}L${f(h.x)} ${f(top)}L${f(x0 + h.w + 0.7 * k)} ${f(eave + 0.2 * k)}Z"/><path class="house-door" d="M${f(h.x - 0.55 * k)} ${f(h.y)}v${f(-1.5 * k)}h${f(1.1 * k)}v${f(1.5 * k)}"/></g>`;
}

/**
 * @param {object} L      the layout from layoutMap
 * @param {object} theme  the theme (style knobs)
 * @param {string} id     a unique id prefix for this SVG's defs
 */
export function drawMap(L, theme, id, title) {
  const { W, H, k, rtl } = L;
  const st = theme.style;
  const rand = rng(hash(title) + 7);
  const wob = st.wobble * k;
  const out = [];
  const frame = sketch([[1.2 * k, 1.2 * k], [W - 1.2 * k, 1.2 * k], [W - 1.2 * k, H - 1.2 * k], [1.2 * k, H - 1.2 * k]], { step: 7 * k, amount: Math.min(wob, 0.4 * k) * 0.45, rand, closed: true });

  out.push(`<defs><clipPath id="${id}-clip"><path d="${frame}"/></clipPath></defs>`);
  out.push(`<path class="ground" d="${frame}"/>`);
  out.push(`<g clip-path="url(#${id}-clip)">`);

  if (st.grid) {
    let d = '';
    for (let x = st.grid * k; x < W; x += st.grid * k) d += `M${f(x)} 0V${f(H)}`;
    for (let y = st.grid * k; y < H; y += st.grid * k) d += `M0 ${f(y)}H${f(W)}`;
    out.push(`<path class="gridline" d="${d}" stroke-width="${f(0.12 * k)}"/>`);
  }

  for (const p of L.parks) {
    if (p.pts.length < 3) continue;
    out.push(`<path class="park" d="${sketch(p.pts, { step: 12 * k, amount: wob * 1.6, rand, closed: true })}"/>`);
    out.push(`<path class="park-edge" d="${sketch(p.pts, { step: 12 * k, amount: wob * 1.8, rand, closed: true })}" stroke-width="${f(0.32 * k)}"/>`);
  }
  for (const p of L.water) {
    if (p.pts.length < 3) continue;
    out.push(`<path class="lake" d="${sketch(p.pts, { step: 12 * k, amount: wob * 1.4, rand, closed: true })}" stroke-width="${f(0.4 * k)}"/>`);
  }
  for (const r of L.ripples) {
    const s = r.size * k;
    out.push(`<path class="ripple" d="M${f(r.x - 2.6 * s)} ${f(r.y)}q${f(1.3 * s)} ${f(-1.3 * s)} ${f(2.6 * s)} 0t${f(2.6 * s)} 0" stroke-width="${f(0.3 * k)}"/>`);
  }
  for (const r of L.rivers) {
    if (r.pts.length < 2) continue;
    const d = sketch(r.pts, { step: 12 * k, amount: wob * 1.5, rand });
    out.push(`<path class="river-edge" d="${d}" stroke-width="${f(r.width + 0.8 * k)}"/><path class="river" d="${d}" stroke-width="${f(r.width)}"/>`);
    if (r.width > 3 * k) out.push(`<path class="river-wave" d="${sketch(r.pts, { step: 7 * k, amount: Math.min(r.width * 0.22, 1.6 * k), rand })}" stroke-width="${f(0.3 * k)}" stroke-dasharray="${f(3.4 * k)} ${f(4.6 * k)}"/>`);
  }

  // Streets: every edge first, then every surface, so crossings join cleanly.
  const roads = L.streets.filter((s) => s.pts.length > 1).map((s) => ({ ...s, d: sketch(s.pts, { step: 14 * k, amount: wob, rand }) }));
  const wideFirst = [...roads].sort((a, b) => a.width - b.width);
  for (const s of wideFirst) if (s.width) out.push(`<path class="road-edge" d="${s.d}" stroke-width="${f(s.width + 0.75 * k)}"/>`);
  for (const s of wideFirst) {
    if (s.width) out.push(`<path class="road" d="${s.d}" stroke-width="${f(s.width)}"/>`);
    else out.push(`<path class="footpath" d="${s.d}" stroke-width="${f(0.42 * k)}" stroke-dasharray="${f(1.5 * k)} ${f(1.3 * k)}"/>`);
  }
  if (st.centreLine) for (const s of roads) if (s.kind === 'main') out.push(`<path class="road-mid" d="${s.d}" stroke-width="${f(0.22 * k)}" stroke-dasharray="${f(2 * k)} ${f(2 * k)}"/>`);

  out.push(`<g stroke-width="${f(0.28 * k)}" class="scenery">${L.houses.map((h) => house(h, k)).join('')}</g>`);
  out.push(`<g stroke-width="${f(0.3 * k)}">${L.trees.map((t) => tree(t, k)).join('')}</g>`);

  if (L.routePts.length > 1) {
    const d = smoothPath(L.routePts);
    const dash = st.route === 'dash' ? `${f(2.6 * k)} ${f(2.2 * k)}` : st.route === 'line' ? 'none' : `0 ${f(2.75 * k)}`;
    out.push(`<path class="route-halo" d="${d}" stroke-width="${f(2.6 * k)}"/><path class="route" d="${d}" stroke-width="${f((st.route === 'dots' ? 1.25 : 0.95) * k)}" stroke-dasharray="${dash}"/>`);
  }
  out.push('</g>');
  out.push(`<path class="frame" d="${frame}" stroke-width="${f(0.45 * k)}"/>`);
  if (st.frame === 'double') {
    out.push(`<rect class="frame" x="${f(3 * k)}" y="${f(3 * k)}" width="${f(W - 6 * k)}" height="${f(H - 6 * k)}" stroke-width="${f(0.18 * k)}"/>`);
  }

  // Icons, then markers, then every name.
  out.push(`<g stroke-width="1.15">${L.stops.filter((s) => s.icon).map((s) => icon(s.kind, s.icon.x, s.icon.y, s.icon.w)).join('')}</g>`);
  for (const l of L.labels) {
    if (l.angle || l.cx !== undefined) {
      const sp = l.spacing ? ` letter-spacing="${f(l.spacing * l.size)}"` : '';
      out.push(`<text class="lb lb-${l.type}" data-w="${f(l.tw)}" text-anchor="middle" font-size="${f(l.size)}"${sp} transform="rotate(${deg(l.angle)} ${f(l.cx)} ${f(l.cy)})" x="${f(l.cx)}" y="${f(l.cy + l.size * 0.34)}">${esc(l.lines[0])}</text>`);
    } else {
      out.push(boxText(`lb-${l.type}`, l, l.spacing ? ` letter-spacing="${f(l.spacing * l.size)}"` : ''));
    }
  }
  for (const s of L.stops) {
    const num = String(s.n).padStart(2, '0');
    const shape = st.marker === 'square'
      ? `<rect class="mk-shape" x="${f(s.x - s.r * 0.92)}" y="${f(s.y - s.r * 0.92)}" width="${f(s.r * 1.84)}" height="${f(s.r * 1.84)}" rx="${f(0.5 * k)}" stroke-width="${f(0.7 * k)}"/>`
      : `<circle class="mk-shape" cx="${f(s.x)}" cy="${f(s.y)}" r="${f(s.r * 0.94)}" stroke-width="${f(0.7 * k)}"/>`;
    out.push(`<g class="mk" data-n="${s.n}">${shape}<text class="mk-n" x="${f(s.x)}" y="${f(s.y + s.r * 0.37)}" text-anchor="middle" font-size="${f(s.r * 1.04)}">${num}</text></g>`);
    if (s.label) out.push(boxText('lb-stop', s.label));
  }

  // Title.
  const T = L.title;
  const tx = rtl ? T.x + T.w - 2 * k : T.x + 2 * k;
  const anchor = rtl ? 'end' : 'start';
  let ty = T.y + T.size * 0.9;
  out.push(`<g class="title">`);
  for (const l of T.lines) {
    out.push(`<text class="t-main" data-w="${f(T.textW)}" x="${f(tx)}" y="${f(ty)}" text-anchor="${anchor}" font-size="${f(T.size)}">${esc(l)}</text>`);
    ty += T.size * 1.06;
  }
  const ruleY = ty - T.size * 0.9 + (st.title === 'bar' ? 1.6 : 0.6) * k;
  out.push(underline(st.title, tx, ruleY, T.textW, k, rand, rtl));
  if (T.subtitle) out.push(`<text class="t-sub" data-w="${f(T.w - 4 * k)}" x="${f(tx)}" y="${f(ruleY + 2.6 * k + T.subSize)}" text-anchor="${anchor}" font-size="${f(T.subSize)}">${esc(T.subtitle)}</text>`);
  out.push('</g>');

  // Legend.
  const G = L.legend;
  const box = sketch([[G.x, G.y], [G.x + G.w, G.y], [G.x + G.w, G.y + G.h], [G.x, G.y + G.h]], { step: 16 * k, amount: wob * 0.7, rand, closed: true });
  out.push(`<g class="legend"><path class="legend-box" d="${box}" stroke-width="${f(0.35 * k)}"${st.legendDash ? ` stroke-dasharray="${f(1.6 * k)} ${f(1.1 * k)}"` : ''}/><g stroke-width="1.5">`);
  G.entries.forEach((e, i) => {
    const col = Math.floor(i / G.rows);
    const row = i % G.rows;
    const x0 = G.x + 2 * k + col * G.colW;
    const y0 = G.y + 2 * k + row * G.rowH;
    const ix = rtl ? x0 + G.colW - G.iconS - 0.5 * k : x0 + 0.5 * k;
    const txp = rtl ? ix - 2.2 * k : ix + G.iconS + 2.2 * k;
    out.push(`${icon(e.kind, ix, y0 + (G.rowH - G.iconS) / 2, G.iconS)}<text class="lg" data-w="${f(G.colW - G.iconS - 2.7 * k)}" x="${f(txp)}" y="${f(y0 + G.rowH / 2 + G.fs * 0.34)}" text-anchor="${rtl ? 'end' : 'start'}" font-size="${f(G.fs)}">${esc(e.label)}</text>`);
  });
  out.push('</g></g>');
  out.push(compassRose(L.compass, st.compass, k));

  return `<svg class="map" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(W)} ${f(H)}" width="${f(W)}mm" height="${f(H)}mm" role="img" aria-label="${esc(title)}">${out.join('')}</svg>`;
}

/** One icon as a small stand-alone SVG, for the stop list and the cover. */
export function iconSvg(kind, cls = 'li-icon') {
  return `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true"><g class="ic" stroke-width="1.5">${(KINDS[kind] || KINDS.other).svg}</g></svg>`;
}
