// Ink and seal: Black brush ink on white paper with one vermilion seal colour. Mincho type; at home with Japanese and Chinese text.
// `metrics` are the widths of this theme's fonts against an average sans; the
// layout uses them to size label boxes. `style` picks the drawing manner.

export default {
  id: 'ink',
  label: 'Ink and seal',
  mood: 'Black brush ink on white paper with one vermilion seal colour. Mincho type; at home with Japanese and Chinese text.',
  fonts: ['Shippori+Mincho:wght@500;700;800'],
  metrics: { titleW: 1.2, titleUpper: false, titleSpacing: 0.04, labelW: 1.07, labelUpper: false, areaW: 1.07, areaUpper: false, areaSpacing: 0.3, streetW: 1.07, streetUpper: false, streetSpacing: 0.1, legendW: 1.0, subW: 1.05 },
  style: { wobble: 0.7, route: 'dots', marker: 'square', title: 'bar', compass: 'arrow', frame: 'sketch', legendDash: false },
  css: `
.theme-ink{--paper:#f6f4ee;--ground:#faf8f3;--ink:#1b1b1b;--ink-soft:#575757;--title:#1b1b1b;--accent:#c8281e;--marker-ink:#ffffff;--green:#d6d6cc;--green-ink:#3a3a3a;--tree:#b9b9ae;--tree2:#d0d0c6;--water:#dde2e2;--water-ink:#4a4f4f;--road:#ffffff;--road-edge:#2a2a2a;--warm:#e8e2d2;--light:#ffffff;--rule:#c9c6bb;--frame:#1b1b1b;--f-title:"Shippori Mincho";--w-title:800;--f-label:"Shippori Mincho";--w-label:700;--f-area:"Shippori Mincho";--w-area:500;--f-legend:"Shippori Mincho";--w-legend:500;--f-sub:"Shippori Mincho";--f-body:"Shippori Mincho";--f-num:"Shippori Mincho";--grain:.4;--num-radius:8%}
.theme-ink .frame{stroke-width:calc(var(--k)*.8px)}
.theme-ink .road-edge{opacity:.85}
.theme-ink .t-main{letter-spacing:.04em}
.theme-ink{font-weight:500}
`,
};
