// The drawn icons, one per kind of stop. Authored for map-md on a 40 x 40 grid,
// all in one stroke style. Fill classes pick theme colours:
//   fa accent, fg green, fw water, fp light paper, fy warm.
// Shapes without a class are line only.

const GROUND = '<path d="M3 34h34"/>';

export const KINDS = {
  cafe: {
    label: 'coffee',
    svg: `<path class="fp" d="M8 15h24v19H8z"/><path class="fy" d="M9 10h22v5H9z"/><path class="fa" d="M6 15h28l2 6H4z"/><path d="M11.5 15l-1.5 6M17 15l-.8 6M23 15l.8 6M28.5 15l1.5 6"/><path class="fg" d="M12 25h6v9h-6z"/><path class="fw" d="M21 25h8v5h-8z"/><path d="M17 7c-1.2-1.5 1.2-2.5 0-4M22 7c-1.2-1.5 1.2-2.5 0-4"/>${GROUND}`,
  },
  food: {
    label: 'food',
    svg: `<path class="fp" d="M15 13h19v21H15z"/><path class="fa" d="M13 13h23l1.5 5H11.500z"/><path class="fg" d="M26 23h6v11h-6z"/><path class="fw" d="M18 23h5v5h-5z"/><path class="fy" d="M1.500 23c2-6 11-6 13 0z"/><path d="M8 23v11M4.500 30h7M5.500 30v4M10.500 30v4"/><path d="M2 34h36"/>`,
  },
  bar: {
    label: 'bar',
    svg: `<path class="fp" d="M7 11h20v23H7z"/><path class="fy" d="M6 7.500h22V11H6z"/><path class="fg" d="M13 34V25a4 4 0 0 1 8 0v9z"/><path class="fw" d="M10 15h4v5h-4zM20 15h4v5h-4z"/><path d="M27 14h8M33 14v2.500"/><path class="fa" d="M29.500 16.500h7l-3.500 5z"/><path d="M33 21.500v3.500M31 25h4"/>${GROUND}`,
  },
  bakery: {
    label: 'bakery',
    svg: `<path class="fp" d="M8 17h24v17H8z"/><path class="fa" d="M6 17h28v3.500a3.500 3.500 0 0 1-7 0 3.500 3.500 0 0 1-7 0 3.500 3.500 0 0 1-7 0 3.500 3.500 0 0 1-7 0z"/><path class="fg" d="M11 26.500h6V34h-6z"/><path class="fw" d="M20 26.500h9V31h-9z"/><path class="fy" d="M12 13.500c0-6 16-6 16 0V17H12z"/><path d="M16.500 10.500v2.500M20 9.800v2.700M23.500 10.500v2.500"/>${GROUND}`,
  },
  shop: {
    label: 'shop',
    svg: `<path class="fp" d="M9 13h22v21H9z"/><path class="fy" d="M7 8.500h26V13H7z"/><path class="fw" d="M12 17h7v7h-7z"/><path class="fg" d="M22 21h6v13h-6z"/><path class="fa" d="M12 28h7v6h-7z"/><path d="M13.800 28c0-3.400 3.400-3.400 3.400 0"/>${GROUND}`,
  },
  market: {
    label: 'market',
    svg: `<path class="fa" d="M4 17l5-8h22l5 8z"/><path d="M14 9l-2.500 8M20 9v8M26 9l2.500 8"/><path class="fy" d="M4 17h32v3H4z"/><path d="M8 20v14M32 20v14"/><path class="fp" d="M8 27h24v7H8z"/><path class="fg" d="M11 27a2.600 2.600 0 0 1 5.200 0zM17.400 27a2.600 2.600 0 0 1 5.200 0zM23.800 27a2.600 2.600 0 0 1 5.200 0z"/>${GROUND}`,
  },
  books: {
    label: 'books',
    svg: `<path class="fp" d="M20 12c-4-3-10-3-14-1v20c4-2 10-2 14 1z"/><path class="fy" d="M20 12c4-3 10-3 14-1v20c-4-2-10-2-14 1z"/><path d="M10 16c2-.6 4-.6 6 0M10 20.500c2-.6 4-.6 6 0M10 25c2-.6 4-.6 6 0M24 21c2-.6 4-.6 6 0M24 25.500c2-.6 4-.6 6 0"/><path class="fa" d="M25 6.500h4.500v10l-2.250-2.200-2.250 2.200z"/>`,
  },
  gallery: {
    label: 'gallery',
    svg: `<path class="fy" d="M4 14.500L20 6l16 8.500z"/><path class="fp" d="M7 14.500h26V31H7z"/><path d="M10.500 14.500V31M29.500 14.500V31"/><path class="fa" d="M14 18h12v10H14z"/><path class="fg" d="M15.500 26.500l3.500-4.500 2.400 2.800 1.600-1.600 1.500 3.300z"/><path class="fy" d="M4.500 31h31v3h-31z"/>`,
  },
  museum: {
    label: 'museum',
    svg: `<path class="fw" d="M13 12.500a7 6 0 0 1 14 0z"/><path class="fy" d="M5 17l15-4.500L35 17v2H5z"/><path class="fp" d="M7 19h26v12H7z"/><path d="M11 19v12M15.500 19v12M24.500 19v12M29 19v12"/><path class="fa" d="M18 24h4v7h-4z"/><path class="fy" d="M4.500 31h31v3h-31z"/><path d="M20 6.500V2.500"/><path class="fa" d="M20 2.500h4.500l-1.200 1.500 1.200 1.500H20z"/>`,
  },
  church: {
    label: 'church',
    svg: `<path class="fp" d="M20 24h14v10H20z"/><path class="fa" d="M19 24.500l8-6.500 8 6.500z"/><path class="fw" d="M26 31v-2.500a1.500 1.500 0 0 1 3 0V31z"/><path class="fp" d="M12 17h8v17h-8z"/><path class="fa" d="M11 17.500l5-9 5 9z"/><path d="M16 8.500V3.500M14 5.500h4"/><path class="fg" d="M14.300 34v-5.500a1.700 1.700 0 0 1 3.400 0V34z"/><path class="fw" d="M14.800 20.500h2.400v3h-2.400z"/>${GROUND}`,
  },
  shrine: {
    label: 'shrine',
    svg: `<path class="fa" d="M11.500 14.500H15V34h-3.500zM25 14.500h3.500V34H25z"/><path class="fa" d="M4.500 9.500c6 2.200 25 2.200 31 0l-1.800 4.500H6.300z"/><path class="fa" d="M8 18.500h24V21H8z"/><path d="M20 14v4.500"/>${GROUND}`,
  },
  landmark: {
    label: 'landmark',
    svg: `<path class="fp" d="M14.500 14h11v20h-11z"/><path class="fa" d="M12.500 14.500L20 5l7.500 9.500z"/><circle class="fy" cx="20" cy="20.500" r="3.200"/><path d="M20 18.800v1.700l1.300 1"/><path class="fg" d="M18 34v-5a2 2 0 0 1 4 0v5z"/><path d="M20 5V1.800"/><path class="fy" d="M11.500 31.500h3v2.500h-3zM25.500 31.500h3v2.500h-3z"/>${GROUND}`,
  },
  viewpoint: {
    label: 'viewpoint',
    svg: `<circle class="fy" cx="30.500" cy="9.500" r="4"/><path class="fg" d="M2 34l11.500-18 6 8.500 5-6.500L38 34z"/><path d="M13.500 16V7"/><path class="fa" d="M13.500 7h6.500l-1.600 2.200L20 11.400h-6.500z"/><path d="M10 24l3.500-2 2.500 2.500M25 22.500l2.500 2"/><path d="M2 34h36"/>`,
  },
  park: {
    label: 'park',
    svg: `<path d="M12.500 34V24M28 34v-8"/><path class="fg" d="M12.500 27c-5 .3-7.500-4-5.500-7.200-1.200-4.300 3-7.300 6.200-5.300 3-3 8.300-.2 7 4 3 3.200.2 8.300-4 8.300z"/><circle class="fg" cx="28" cy="20.500" r="6"/><path d="M26 20c1.200-.8 2.400-.8 3.600 0M10 19.500c1.400-1 2.800-1 4.200 0"/><path d="M16.500 30.500h8M17.500 30.500V34M23.500 30.500V34M16.500 27.800h8"/>${GROUND}`,
  },
  garden: {
    label: 'garden',
    svg: `<path d="M20 34V18"/><path class="fg" d="M20 29c-4.500 0-6.500-2.200-6.500-5.500 4.500 0 6.500 2.200 6.500 5.500zM20 26c4.500 0 6.500-2.200 6.500-5.500-4.500 0-6.500 2.200-6.500 5.500z"/><circle class="fa" cx="20" cy="8" r="3.300"/><circle class="fa" cx="24.600" cy="11.300" r="3.300"/><circle class="fa" cx="22.800" cy="16.600" r="3.300"/><circle class="fa" cx="17.200" cy="16.600" r="3.300"/><circle class="fa" cx="15.400" cy="11.300" r="3.300"/><circle class="fy" cx="20" cy="12.800" r="2.800"/><path d="M8 34h24"/>`,
  },
  beach: {
    label: 'beach',
    svg: `<circle class="fy" cx="31.500" cy="8.500" r="4"/><path class="fa" d="M5 20a11.500 10 0 0 1 23 0z"/><path d="M11.500 20a5 10 0 0 1 10 0M16.500 20v12M16.500 10V8"/><path class="fw" d="M2 33c3-3 6-3 9 0 3-3 6-3 9 0 3-3 6-3 9 0 3-3 6-3 9 0v4H2z"/>`,
  },
  station: {
    label: 'station',
    svg: `<path class="fa" d="M10 7h20a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3z"/><path class="fw" d="M11 11.500h18v8.500H11z"/><path d="M20 11.500V20"/><circle class="fy" cx="13" cy="24.500" r="1.700"/><circle class="fy" cx="27" cy="24.500" r="1.700"/><path d="M12 29l-3 5M28 29l3 5M5 34h30"/>`,
  },
  home: {
    label: 'home',
    svg: `<path class="fy" d="M26 8h3.500v8H26z"/><path class="fp" d="M9 18.500h22V34H9z"/><path class="fa" d="M4.500 19.500L20 7l15.500 12.500z"/><path class="fg" d="M17 25h6v9h-6z"/><path class="fw" d="M11.500 22.500h3.500V26h-3.500zM25 22.500h3.500V26H25z"/>${GROUND}`,
  },
  music: {
    label: 'music',
    svg: `<path d="M15 28V9.500l14-3.500v19"/><path d="M15 14.500l14-3.500"/><ellipse class="fa" cx="11.300" cy="28.300" rx="4" ry="3.100"/><ellipse class="fa" cx="25.300" cy="25.300" rx="4" ry="3.100"/><path d="M33.500 30.500l1.500 2.500M5 11l2.500-1M33 14l2-1.500"/>`,
  },
  other: {
    label: 'place',
    svg: `<path class="fg" d="M6 34c2.500-5 15.500-5 18 0z"/><path d="M15 31V5.500"/><path class="fa" d="M15 6.500h15l-4.200 5 4.200 5H15z"/><path d="M4 34h32"/>`,
  },
};

export const KIND_IDS = Object.keys(KINDS);

/** One icon as an SVG group, drawn in a box of `size` with its top left at x, y. */
export function icon(kind, x, y, size) {
  const k = KINDS[kind] || KINDS.other;
  const s = size / 40;
  return `<g class="ic" transform="translate(${(Math.round(x * 100) / 100)} ${(Math.round(y * 100) / 100)}) scale(${Math.round(s * 10000) / 10000})">${k.svg}</g>`;
}
