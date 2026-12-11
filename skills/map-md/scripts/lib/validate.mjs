// Validate a map document. Zero dependencies: this mirrors schema/map-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS, ORIENTATIONS } from './papers.mjs';
import { KIND_IDS } from './icons.mjs';
import { charCount } from './text.mjs';
import { layoutFor } from './render.mjs';

export const LIMITS = { title: 48, subtitle: 80, footer: 120, scale: 60, listTitle: 30 };
export const ITEM_LIMITS = { stopName: 40, stopNote: 140, lineName: 30, labelText: 30, legendLabel: 20 };
export const COUNTS = { stops: 20, route: 60, streets: 80, rivers: 8, parks: 24, water: 8, labels: 16, points: 40 };
export const REQUIRED = ['title', 'stops'];
export const STREET_KINDS = ['main', 'street', 'lane', 'path'];
export const UNITS = ['metric', 'imperial'];
const FIELDS = ['$schema', 'title', 'subtitle', 'stops', 'route', 'loop', 'streets', 'rivers', 'parks', 'water', 'labels', 'legend', 'listTitle', 'footer', 'scale', 'units', 'north', 'theme', 'paper', 'orientation', 'lang'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const GRID = [-50, 150];

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!isObj(doc)) return { errors: ['the file must hold one JSON object'], warnings };
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  const text = (value, where, max, required = false) => {
    if (value === undefined && !required) return;
    if (typeof value !== 'string' || (required && value.trim() === '')) return void errors.push(`${where} ${required ? 'is required and must be non-empty text' : 'must be text'}`);
    if (charCount(value) > max) errors.push(`${where} has ${charCount(value)} characters; the limit is ${max}`);
  };
  const oneOf = (value, where, allowed) => {
    if (value !== undefined && !allowed.includes(value)) errors.push(`${where} is ${JSON.stringify(value)}; use one of: ${allowed.join(', ')}`);
  };

  text(doc.title, '"title"', LIMITS.title, true);
  for (const key of ['subtitle', 'footer', 'scale', 'listTitle']) text(doc[key], `"${key}"`, LIMITS[key]);
  if (doc.$schema !== undefined && typeof doc.$schema !== 'string') errors.push('"$schema" must be text');
  oneOf(doc.theme, '"theme"', THEME_IDS);
  oneOf(doc.paper, '"paper"', PAPER_IDS);
  oneOf(doc.orientation, '"orientation"', ORIENTATIONS);
  oneOf(doc.units, '"units"', UNITS);
  if (doc.lang !== undefined && (typeof doc.lang !== 'string' || !LANG.test(doc.lang))) {
    errors.push(`"lang" is ${JSON.stringify(doc.lang)}; use a language tag such as "en", "pt-BR" or "ar"`);
  }
  if (doc.loop !== undefined && typeof doc.loop !== 'boolean') errors.push('"loop" must be true or false');
  if (doc.north !== undefined && !(isNum(doc.north) && doc.north >= 0 && doc.north <= 360)) errors.push('"north" must be a number from 0 to 360: the direction of north in degrees, clockwise from the top of the page');

  // Stops decide the kind of coordinates for the whole document.
  let geo = null;
  if (!Array.isArray(doc.stops) || doc.stops.length === 0) {
    errors.push('"stops" is required: a list with at least one stop');
  } else {
    if (doc.stops.length > COUNTS.stops) errors.push(`"stops" has ${doc.stops.length} stops; the limit is ${COUNTS.stops}. Split the map in two.`);
    doc.stops.forEach((s, i) => {
      const at = `stop ${i + 1}`;
      if (!isObj(s)) return void errors.push(`${at} must be an object with a name and a position`);
      for (const key of Object.keys(s)) if (!['name', 'note', 'kind', 'x', 'y', 'lat', 'lon'].includes(key)) errors.push(`${at}: unknown field "${key}" (allowed: name, note, kind, x, y, lat, lon)`);
      text(s.name, `${at}: "name"`, ITEM_LIMITS.stopName, true);
      text(s.note, `${at}: "note"`, ITEM_LIMITS.stopNote);
      oneOf(s.kind, `${at}: "kind"`, KIND_IDS);
      const hasGrid = s.x !== undefined || s.y !== undefined;
      const hasGeo = s.lat !== undefined || s.lon !== undefined;
      if (hasGrid === hasGeo) return void errors.push(`${at}: give either "x" and "y" (0 to 100) or "lat" and "lon", not ${hasGrid ? 'both' : 'neither'}`);
      if (geo === null) geo = hasGeo;
      else if (geo !== hasGeo) return void errors.push(`${at}: every stop must use the same kind of position; stop 1 uses ${geo ? '"lat" and "lon"' : '"x" and "y"'}`);
      if (hasGeo) {
        if (!(isNum(s.lat) && s.lat >= -85 && s.lat <= 85)) errors.push(`${at}: "lat" must be a number from -85 to 85`);
        if (!(isNum(s.lon) && s.lon >= -180 && s.lon <= 180)) errors.push(`${at}: "lon" must be a number from -180 to 180`);
      } else {
        for (const key of ['x', 'y']) if (!(isNum(s[key]) && s[key] >= 0 && s[key] <= 100)) errors.push(`${at}: "${key}" must be a number from 0 to 100`);
      }
    });
  }
  const pointOk = (p) => Array.isArray(p) && p.length === 2 && p.every(isNum) && (geo ? p[0] >= -90 && p[0] <= 90 && p[1] >= -180 && p[1] <= 180 : p.every((v) => v >= GRID[0] && v <= GRID[1]));
  const pointHint = () => (geo ? '[lat, lon]' : `[x, y] with values from ${GRID[0]} to ${GRID[1]}`);

  const stopCount = Array.isArray(doc.stops) ? doc.stops.length : 0;
  if (doc.route !== undefined) {
    if (!Array.isArray(doc.route)) errors.push('"route" must be a list of stop numbers, with optional [x, y] bends between them');
    else {
      if (doc.route.length > COUNTS.route) errors.push(`"route" has ${doc.route.length} items; the limit is ${COUNTS.route}`);
      doc.route.forEach((item, i) => {
        if (Array.isArray(item)) {
          if (!pointOk(item)) errors.push(`route item ${i + 1}: a bend must be ${pointHint()}`);
        } else if (!(Number.isInteger(item) && item >= 1 && item <= stopCount)) {
          errors.push(`route item ${i + 1} is ${JSON.stringify(item)}; use a stop number from 1 to ${stopCount}, or a bend as ${pointHint()}`);
        }
      });
    }
  }

  const shapes = (key, min, extra) => {
    const list = doc[key];
    if (list === undefined) return;
    if (!Array.isArray(list)) return void errors.push(`"${key}" must be a list`);
    if (list.length > COUNTS[key]) errors.push(`"${key}" has ${list.length} items; the limit is ${COUNTS[key]}`);
    list.forEach((o, i) => {
      const at = `${key} ${i + 1}`;
      if (!isObj(o)) return void errors.push(`${at} must be an object with "points"`);
      for (const k of Object.keys(o)) if (!['name', 'points', ...Object.keys(extra)].includes(k)) errors.push(`${at}: unknown field "${k}" (allowed: ${['name', 'points', ...Object.keys(extra)].join(', ')})`);
      text(o.name, `${at}: "name"`, ITEM_LIMITS.lineName);
      for (const [k, check] of Object.entries(extra)) check(o[k], `${at}: "${k}"`);
      if (!Array.isArray(o.points) || o.points.length < min) return void errors.push(`${at}: "points" needs at least ${min} points, each ${pointHint()}`);
      if (o.points.length > COUNTS.points) errors.push(`${at}: "points" has ${o.points.length} points; the limit is ${COUNTS.points}`);
      const bad = o.points.findIndex((p) => !pointOk(p));
      if (bad !== -1) errors.push(`${at}: point ${bad + 1} must be ${pointHint()}`);
    });
  };
  shapes('streets', 2, { kind: (v, where) => oneOf(v, where, STREET_KINDS) });
  shapes('rivers', 2, { width: (v, where) => v !== undefined && !(isNum(v) && v >= 1 && v <= 10) && errors.push(`${where} must be a number from 1 (a stream) to 10 (a wide river)`) });
  shapes('parks', 3, {});
  shapes('water', 3, {});

  if (doc.labels !== undefined) {
    if (!Array.isArray(doc.labels)) errors.push('"labels" must be a list');
    else {
      if (doc.labels.length > COUNTS.labels) errors.push(`"labels" has ${doc.labels.length} items; the limit is ${COUNTS.labels}`);
      doc.labels.forEach((l, i) => {
        const at = `label ${i + 1}`;
        if (!isObj(l)) return void errors.push(`${at} must be an object with "text" and a position`);
        for (const k of Object.keys(l)) if (!['text', 'x', 'y', 'lat', 'lon'].includes(k)) errors.push(`${at}: unknown field "${k}" (allowed: text, x, y, lat, lon)`);
        text(l.text, `${at}: "text"`, ITEM_LIMITS.labelText, true);
        const p = geo ? [l.lat, l.lon] : [l.x, l.y];
        if (!pointOk(p)) errors.push(`${at}: give ${geo ? '"lat" and "lon"' : `"x" and "y" from ${GRID[0]} to ${GRID[1]}`}, the same kind of position as the stops`);
      });
    }
  }
  if (doc.legend !== undefined) {
    if (!isObj(doc.legend)) errors.push('"legend" must be an object that maps a kind to the word shown for it, such as {"cafe": "coffee"}');
    else {
      for (const [k, v] of Object.entries(doc.legend)) {
        if (!KIND_IDS.includes(k)) errors.push(`legend: unknown kind "${k}"; use one of: ${KIND_IDS.join(', ')}`);
        text(v, `legend: "${k}"`, ITEM_LIMITS.legendLabel, true);
      }
    }
  }

  if (!errors.length) {
    for (const w of layoutFor(doc).layout.warnings) warnings.push(w);
    if (geo && doc.north) warnings.push('"north" is ignored with latitude and longitude: north is always up.');
  }
  return { errors, warnings };
}
