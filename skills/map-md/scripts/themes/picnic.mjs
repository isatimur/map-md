// Picnic: Bright and round: sunny roads, tomato markers, fat friendly letters. Good for children and parties.
// `metrics` are the widths of this theme's fonts against an average sans; the
// layout uses them to size label boxes. `style` picks the drawing manner.

export default {
  id: 'picnic',
  label: 'Picnic',
  mood: 'Bright and round: sunny roads, tomato markers, fat friendly letters. Good for children and parties.',
  fonts: ['Fredoka:wght@400;500;600;700', 'Nunito:wght@400;600;700;800'],
  metrics: { titleW: 1.07, titleUpper: false, titleSpacing: 0, labelW: 1.03, labelUpper: false, areaW: 0.98, areaUpper: true, areaSpacing: 0.12, streetW: 1.0, streetUpper: false, streetSpacing: 0.03, legendW: 0.95, subW: 0.92 },
  style: { wobble: 0.4, route: 'dots', marker: 'circle', title: 'wave', compass: 'star', frame: 'sketch', legendDash: false },
  css: `
.theme-picnic{--paper:#fff8ea;--ground:#fff3d9;--ink:#27314f;--ink-soft:#56607f;--title:#27314f;--accent:#ef5340;--marker-ink:#ffffff;--green:#bfe3a0;--green-ink:#3d8c50;--tree:#6cc070;--tree2:#9bd68a;--water:#9edcf0;--water-ink:#2a8abd;--road:#ffffff;--road-edge:#e8b23a;--warm:#ffc93c;--light:#ffffff;--rule:#e2d3b0;--frame:#27314f;--f-title:"Fredoka";--w-title:700;--f-label:"Nunito";--w-label:800;--f-area:"Fredoka";--w-area:600;--f-legend:"Nunito";--w-legend:700;--f-sub:"Nunito";--f-body:"Nunito";--f-num:"Fredoka";--grain:.25}
.theme-picnic .park{opacity:.85}
.theme-picnic .frame{stroke-width:calc(var(--k)*.9px)}
.theme-picnic .lb-area{fill:var(--accent)}
.theme-picnic .stop-name{font-size:1.08em}
`,
};
