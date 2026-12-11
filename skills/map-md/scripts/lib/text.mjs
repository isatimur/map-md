// Text helpers: HTML escaping, text direction, and notes to HTML.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

const CJK = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]|[\u{1f000}-\u{1faff}]|[\u{20000}-\u{2ffff}]/u;
const NARROW = /[iljtfrI.,:;'!|()\[\]·\-\u2019]/;
const WIDE = /[mwMW@%—]/;
const UPPER = /\p{Lu}/u;
const MARK = /\p{M}/u;
const LATIN = /[\u0000-\u024f]/;

/**
 * Estimate the width of one line of text, in the unit of `size`.
 * `factor` is the theme font's width against an average sans (1 = average).
 * The estimate errs on the wide side, so a label box always holds its text.
 * Scripts that fall back to a system font (Arabic, Cyrillic, CJK) ignore the factor.
 */
export function textWidth(text, size, factor = 1, spacing = 0) {
  let em = 0;
  let count = 0;
  for (const ch of String(text ?? '')) {
    if (MARK.test(ch)) continue;
    count++;
    if (CJK.test(ch)) em += 1.04;
    else if (!LATIN.test(ch)) em += Math.max(0.66, 0.66 * factor);
    else if (ch === ' ') em += 0.32 * factor;
    else if (NARROW.test(ch)) em += 0.36 * factor;
    else if (WIDE.test(ch)) em += 0.92 * factor;
    else if (UPPER.test(ch) || /[0-9]/.test(ch)) em += 0.72 * factor;
    else em += 0.58 * factor;
  }
  return (em + count * spacing) * size;
}

/** Split text into at most two balanced lines at a space. Text without a space stays whole. */
export function twoLines(text) {
  const words = String(text ?? '').trim().split(/\s+/);
  if (words.length < 2) return [words.join(' ')];
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const score = Math.abs([...a].length - [...b].length);
    if (!best || score < best.score) best = { score, lines: [a, b] };
  }
  return best.lines;
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}
