// Paper sizes in millimetres, given in landscape. `k` scales the drawing:
// 1 on A4, larger on A3. The leaflet is an A4 sheet printed on both sides and
// folded once to A5: the map fills the inside, the stop list is on the back.

export const PAPERS = {
  a4: { w: 297, h: 210, k: 1, label: 'A4' },
  a3: { w: 420, h: 297, k: 1.414, label: 'A3' },
  letter: { w: 279.4, h: 215.9, k: 0.97, label: 'US Letter' },
  leaflet: { w: 297, h: 210, k: 1, label: 'A5 folded leaflet', pages: 2, fixed: true },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';
export const ORIENTATIONS = ['landscape', 'portrait'];

/** The sheet for a paper and an orientation. The leaflet is always landscape. */
export function sheet(paperId, orientation = 'landscape') {
  const p = PAPERS[paperId];
  const portrait = orientation === 'portrait' && !p.fixed;
  return { id: paperId, w: portrait ? p.h : p.w, h: portrait ? p.w : p.h, k: p.k, portrait, leaflet: paperId === 'leaflet', label: p.label, pages: p.pages || 1 };
}
