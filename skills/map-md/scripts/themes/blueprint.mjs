// Blueprint: Deep blue sheet, white line work and a yellow route. Condensed capitals and mono labels on a fine grid.
// `metrics` are the widths of this theme's fonts against an average sans; the
// layout uses them to size label boxes. `style` picks the drawing manner.

export default {
  id: 'blueprint',
  label: 'Blueprint',
  mood: 'Deep blue sheet, white line work and a yellow route. Condensed capitals and mono labels on a fine grid.',
  fonts: ['Big+Shoulders+Display:wght@700;800', 'IBM+Plex+Mono:wght@400;500;600', 'IBM+Plex+Sans:wght@400;600'],
  metrics: { titleW: 0.72, titleUpper: true, titleSpacing: 0.03, labelW: 1.24, labelUpper: false, areaW: 1.06, areaUpper: true, areaSpacing: 0.2, streetW: 1.1, streetUpper: true, streetSpacing: 0.08, legendW: 1.22, subW: 1.3 },
  style: { wobble: 0.12, route: 'dash', marker: 'square', title: 'ticks', compass: 'arrow', frame: 'double', legendDash: false, grid: 10, centreLine: true },
  css: `
.theme-blueprint{--paper:#12305c;--ground:#16376a;--ink:#eaf2ff;--ink-soft:#a9c1e6;--title:#ffffff;--accent:#ffd24a;--marker-ink:#12305c;--green:#2b6a7c;--green-ink:#93d6c8;--tree:#2f7483;--tree2:#3c8a96;--water:#2a62b4;--water-ink:#a5ccff;--road:#16376a;--road-edge:#dfeaff;--warm:#ff9f6b;--light:#274c86;--rule:#3d629c;--frame:#eaf2ff;--f-title:"Big Shoulders Display";--w-title:800;--f-label:"IBM Plex Mono";--w-label:500;--f-area:"IBM Plex Mono";--f-legend:"IBM Plex Mono";--f-sub:"IBM Plex Mono";--f-body:"IBM Plex Sans";--f-num:"IBM Plex Mono";--grain:.35;--grain-blend:soft-light;--num-radius:12%}
.theme-blueprint .park{opacity:.8}
.theme-blueprint .panel-head{text-transform:uppercase;letter-spacing:.03em;font-size:2em}
.theme-blueprint .stop-name{font-size:1.02em;font-weight:600}
`,
};
