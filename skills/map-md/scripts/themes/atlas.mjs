// Old atlas: Parchment, sepia ink and an oxblood route. Engraved serif lettering and a double frame.
// `metrics` are the widths of this theme's fonts against an average sans; the
// layout uses them to size label boxes. `style` picks the drawing manner.

export default {
  id: 'atlas',
  label: 'Old atlas',
  mood: 'Parchment, sepia ink and an oxblood route. Engraved serif lettering and a double frame.',
  fonts: ['IM+Fell+English+SC', 'IM+Fell+English:ital@0;1', 'EB+Garamond:ital,wght@0,400;0,600;1,400'],
  metrics: { titleW: 1.06, titleUpper: false, titleSpacing: 0.03, labelW: 0.86, labelUpper: false, areaW: 1.05, areaUpper: true, areaSpacing: 0.22, streetW: 0.98, streetUpper: false, streetSpacing: 0.04, legendW: 0.78, subW: 0.68 },
  style: { wobble: 0.3, route: 'dash', marker: 'circle', title: 'double', compass: 'rose', frame: 'double', legendDash: false },
  css: `
.theme-atlas{--paper:#e9dcc0;--ground:#efe4ca;--ink:#3b2a1a;--ink-soft:#6b543c;--title:#3b2a1a;--accent:#8c2f1b;--marker-ink:#f7efdc;--green:#c3c694;--green-ink:#5d6b3a;--tree:#9aa56a;--tree2:#b5bd86;--water:#b6ccc7;--water-ink:#456b74;--road:#f7efdb;--road-edge:#9c8767;--warm:#d9b36c;--light:#f8f0dd;--rule:#bca983;--frame:#3b2a1a;--f-title:"IM Fell English SC";--f-label:"IM Fell English";--f-area:"IM Fell English SC";--f-legend:"IM Fell English";--f-sub:"IM Fell English";--f-body:"EB Garamond";--f-num:"EB Garamond";--grain:.7}
.theme-atlas .lb-stop,.theme-atlas .lg,.theme-atlas .t-sub{font-style:italic}
.theme-atlas .stop-name{font-style:italic}
.theme-atlas{font-size:calc(var(--k)*10pt)}
.theme-atlas .mk-n{font-weight:600}
`,
};
