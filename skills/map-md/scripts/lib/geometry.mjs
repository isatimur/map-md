// Geometry helpers: a seeded random source, hand-drawn paths, boxes and distances.
// Everything is deterministic: the same document always gives the same drawing.

/** mulberry32: small, fast, repeatable. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 32-bit hash of a string (FNV-1a). */
export function hash(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const f = (n) => (Math.round(n * 100) / 100).toString();

export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Total length of a polyline. */
export function length(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i]);
  return total;
}

/** Cut long segments so that no piece is longer than `step`. */
export function densify(points, step) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const n = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let j = 1; j <= n; j++) out.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  return out;
}

/** Move the inner points of a line a little, as an unsteady hand does. End points stay. */
export function wobble(points, amount, rand, closed = false) {
  if (!amount) return points;
  return points.map((p, i) => {
    if (!closed && (i === 0 || i === points.length - 1)) return p;
    return [p[0] + (rand() - 0.5) * 2 * amount, p[1] + (rand() - 0.5) * 2 * amount];
  });
}

/** A smooth SVG path through every point (Catmull-Rom as cubic Béziers). */
export function smoothPath(points, closed = false) {
  const n = points.length;
  if (n < 2) return '';
  if (n === 2 && !closed) return `M${f(points[0][0])} ${f(points[0][1])}L${f(points[1][0])} ${f(points[1][1])}`;
  const at = (i) => (closed ? points[((i % n) + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** A hand-drawn path: densify, wobble, smooth. */
export function sketch(points, { step = 9, amount = 0.5, rand, closed = false } = {}) {
  const src = closed ? [...points, points[0]] : points;
  let dense = densify(src, step);
  if (closed) dense = dense.slice(0, -1);
  return smoothPath(wobble(dense, amount, rand, closed), closed);
}

/** Points along a polyline, one every `step`. */
export function samples(points, step) {
  return densify(points, step);
}

/** The point and direction at a fraction t (0 to 1) of a polyline's length. */
export function pointAt(points, t) {
  const total = length(points);
  let want = total * t;
  for (let i = 1; i < points.length; i++) {
    const seg = dist(points[i - 1], points[i]);
    if (want <= seg || i === points.length - 1) {
      const u = seg ? Math.min(1, want / seg) : 0;
      const a = points[i - 1];
      const b = points[i];
      return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    want -= seg;
  }
  return { x: points[0][0], y: points[0][1], angle: 0 };
}

/** Distance from a point to a polyline. */
export function distToLine(p, points) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t));
  }
  return best;
}

/** Even-odd test: is the point inside the polygon? */
export function inside(p, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
}

/** Area-weighted centre of a polygon; falls back to the mean of its points. */
export function centroid(poly) {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const cross = poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    a += cross;
    cx += (poly[j][0] + poly[i][0]) * cross;
    cy += (poly[j][1] + poly[i][1]) * cross;
  }
  if (Math.abs(a) < 1e-6) {
    return [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
  }
  return [cx / (3 * a), cy / (3 * a)];
}

/** Boxes are { x, y, w, h } with x, y at the top left. */
export const overlaps = (a, b, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

export const grow = (b, by) => ({ ...b, x: b.x - by, y: b.y - by, w: b.w + 2 * by, h: b.h + 2 * by });

export const pointIn = (p, b) => p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h;

/** The upright box around a w x h box turned by `angle` about its centre. */
export function turnedBox(cx, cy, w, h, angle) {
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  const bw = w * c + h * s;
  const bh = w * s + h * c;
  return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh };
}
