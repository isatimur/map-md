// Sage and paper: Soft paper, sage greens and a rust route. Marker title, hand lettering. A Sunday walk.
// `metrics` are the widths of this theme's fonts against an average sans; the
// layout uses them to size label boxes. `style` picks the drawing manner.

export default {
  id: 'sage',
  label: 'Sage and paper',
  mood: 'Soft paper, sage greens and a rust route. Marker title, hand lettering. A Sunday walk.',
  fonts: ['Permanent+Marker', 'Patrick+Hand', 'Caveat:wght@500;700', 'Figtree:wght@400;600;700'],
  metrics: { titleW: 1.06, titleUpper: true, titleSpacing: 0.02, labelW: 0.8, labelUpper: false, areaW: 0.8, areaUpper: true, areaSpacing: 0.16, streetW: 0.8, streetUpper: false, streetSpacing: 0.06, legendW: 0.72, subW: 0.64 },
  style: { wobble: 0.55, route: 'dots', marker: 'circle', title: 'swoosh', compass: 'star', frame: 'sketch', legendDash: true },
  css: `
.theme-sage{--paper:#f1ebdd;--ground:#f5f0e4;--ink:#2c3327;--ink-soft:#5c6455;--title:#24391f;--accent:#b84f2e;--marker-ink:#fff8ec;--green:#bccb9c;--green-ink:#55713f;--tree:#8fae6d;--tree2:#aec689;--water:#a9cad0;--water-ink:#4a7c8a;--road:#fcf9f1;--road-edge:#b5ae99;--warm:#e8c98a;--light:#fbf6ea;--rule:#c9c2ad;--frame:#2c3327;--f-title:"Permanent Marker";--f-label:"Patrick Hand";--f-area:"Patrick Hand";--f-legend:"Caveat";--w-legend:700;--f-sub:"Caveat";--f-body:"Figtree";--f-num:"Figtree";--grain:.5}
.theme-sage .t-main{letter-spacing:.02em}
.theme-sage .panel-head{font-size:1.6em}
`,
};
