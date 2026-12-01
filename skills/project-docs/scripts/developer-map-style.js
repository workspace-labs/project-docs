'use strict';
const fs = require('node:fs');
const path = require('node:path');

const fontDir = path.join(__dirname, '../assets/preview/fonts');
const fontGroups = [
  { family: 'Manrope', license: 'Manrope-OFL.txt', faces: [['Manrope-Variable.ttf', '500 800']] },
  { family: 'IBM Plex Mono', license: 'IBMPlexMono-OFL.txt', faces: [['IBMPlexMono-Regular.ttf', 400], ['IBMPlexMono-Bold.ttf', 700]] },
  { family: 'Noto Naskh Arabic', license: 'NotoNaskhArabic-OFL.txt', arabic: true,
    faces: [['NotoNaskhArabic-Regular.ttf', 400], ['NotoNaskhArabic-Bold.ttf', 700]] },
];

function fontCss(ar) {
  const base64 = name => fs.readFileSync(path.join(fontDir, name)).toString('base64');
  return fontGroups.filter(group => ar || !group.arabic).map(({ family, license, faces }) =>
    '/* ' + license + ' (base64): ' + base64(license) + ' */\n' +
    faces.map(([file, weight]) => `@font-face{font-family:"${family}";src:url(data:font/ttf;base64,${base64(file)}) format("truetype");font-weight:${weight}}`).join('\n')
  ).join('\n');
}

const css = `
@page {
  size: A4 portrait;
  margin: 10mm 12.5mm 14mm;
  @bottom-right {
    content: counter(page) " / " counter(pages);
    font: 10px "IBM Plex Mono", monospace;
    color: #53645d;
    direction: ltr;
  }
}
:root {
  --paper-width: 185mm;
  --paper-height: 273mm;
  --ink: #14251f;
  --mute: #53645d;
  --green: #00875F;
  --mint: #e9f5f0;
  --rule: #d9e2de;
  --orange: #C77700;
  --cream: #fff6e6;
  --mono: "IBM Plex Mono", "Noto Naskh Arabic", monospace;
  --text: Manrope, system-ui, sans-serif;
}
[dir="rtl"] {
  --text: "Noto Naskh Arabic", Manrope, serif;
  --paper-font-size: 15px;
  --paper-line-height: 1.42;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: #eef2f0;
  color: var(--ink);
  font: 500 14px/1.48 var(--text);
  overflow-wrap: anywhere;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
h1, h2, h3, p, dl, dd, ul, figure { margin: 0; }
ul { padding-inline-start: 1.35em; }
code { font-family: var(--mono); font-size: .92em; direction: ltr; unicode-bidi: isolate; }
strong { font-weight: 800; }
a { color: inherit; text-underline-offset: .17em; }
a:focus-visible { outline: 2px solid var(--green); outline-offset: 3px; }
.folio {
  display: flex;
  flex-direction: column;
  width: min(100%, 210mm);
  min-height: 297mm;
  margin: 18px auto;
  padding: 10mm 12.5mm 7mm;
  background: #fff;
}
.mast {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 6px 20px;
  font-size: 12px;
  color: var(--mute);
}
.mast .project { flex: none; max-width: 42%; color: var(--ink); font-family: var(--mono); font-weight: 700; }
.sources { text-align: end; }
.sources bdi { display: inline; }
.kicker { margin-block: 21px 3px; font: 700 11.5px/1.4 var(--mono); color: var(--green); }
h1 { font-size: 34px; font-weight: 800; letter-spacing: -.01em; line-height: 1.17; }
h2 { font-size: 18px; font-weight: 800; line-height: 1.27; margin-bottom: 6px; }
h3 { font-size: 16px; line-height: 1.24; }
.lead { margin-block-start: 15px; font-size: 17px; line-height: 1.55; }
.lead > * + * { margin-block-start: .5em; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; }
.note { margin-block-start: 10px; color: var(--mute); }
.screen-folio {
  margin-block-start: auto;
  padding-block-start: 20px;
  color: var(--mute);
  font: 400 11px var(--mono);
  text-align: right;
}
.caution, .next-card {
  border-radius: 12px;
  padding: 11px 16px;
  margin-block-start: 14px;
}
.caution { border: 1.5px dashed var(--orange); background: var(--cream); }
.caution p + p, .caution li { margin-block-start: 3px; }
.wait-name { white-space: pre-wrap; }
.draft-warning .draft-sources { font-size: .9em; }
.facts {
  display: flex;
  gap: 12px 22px;
  flex-wrap: wrap;
  margin-block-start: 22px;
  padding-block-start: 13px;
  border-top: 2px solid var(--ink);
}
.facts > div { flex: 1 1 145px; }
.facts dt { font-size: 13px; color: var(--mute); }
.facts dd { font-size: 16px; font-weight: 800; }
.next-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  background: var(--mint);
  margin-block-start: 22px;
}
.next-card .kicker { margin: 0 0 3px; }
.next-card h2 { margin: 0; font-size: 21px; }
.next-card a { flex: none; font-weight: 800; }
.system-map { margin-block-start: 25px; }
.system-layout {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
  align-items: center;
}
.system-layout.with-people { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); }
.system-layout.with-services { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
.system-layout.with-people.with-services { grid-template-columns: minmax(0, 1fr) minmax(0, 1.72fr) minmax(0, 1fr); }
.system-layout:not(.with-people):not(.with-services) { max-width: 410px; }
.people, .services, .deployment { display: grid; gap: 14px; min-width: 0; }
.deployment {
  padding: 12px;
  border: 1.5px solid var(--green);
  border-radius: 14px;
  background: var(--mint);
}
.host { font-size: 12.5px; text-transform: uppercase; }
.node {
  min-width: 0;
  padding: 8px 11px;
  border: 1.5px solid var(--ink);
  border-radius: 8px;
  background: #fff;
  line-height: 1.36;
}
.node.internal { border-color: var(--green); }
.node.pending { border-color: var(--orange); border-style: dashed; background: var(--cream); }
.node-detail { margin-block-start: 2px; color: var(--mute); font-size: 12.5px; }
.model-node { margin-block-start: 10px; }
.wires {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.print-wires { display: none; }
.print-measure {
  position: fixed;
  inset: 0 auto auto 0;
  visibility: hidden;
  width: var(--paper-width);
  height: var(--paper-height);
  font-size: var(--paper-font-size, inherit);
  line-height: var(--paper-line-height, inherit);
}
.wires .ink { color: var(--ink); }
.wires .open { color: var(--orange); }
.wires marker path { fill: currentColor; }
.wires .wire { fill: none; stroke: currentColor; stroke-width: 1.5; }
.system-layout .wire.open { stroke-dasharray: 4 3; }
.schema-map {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: start;
  gap: 17px 24px;
  margin-block-start: 19px;
}
.schema-card { border: 1px solid var(--green); border-radius: 8px; }
.schema-card h3 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border-radius: 6px 6px 0 0;
  background: var(--green);
  color: #fff;
  font-size: 14px;
}
.sheet-number {
  display: inline-grid;
  place-items: center;
  min-width: 1.55em;
  min-height: 1.55em;
  flex: none;
  border-radius: 50%;
  padding: 0 .15em;
  color: #fff;
  background: var(--ink);
  font: 700 11px var(--mono);
}
.schema-card ul { list-style: none; padding: 4px 8px; }
.schema-field { padding-block: 2px; font-size: 12px; line-height: 1.25; }
.field-row { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }
.privacy { color: var(--mute); font-size: .88em; flex: none; }
.field-link { display: block; color: var(--mute); font-size: .9em; }
.field-link span { color: var(--orange); font-weight: 800; }
.field-link code { font-size: 1em; }
.data-access { width: 100%; table-layout: fixed; border-collapse: collapse; margin-block-start: 20px; font-size: 12.5px; }
.data-access caption { text-align: start; font-weight: 800; font-size: 18px; margin-block-end: 8px; }
.data-access thead { background: var(--ink); color: #fff; }
.data-access thead th:first-child:not(:only-child) { width: 28%; }
.data-access thead th { text-transform: uppercase; font-size: 11px; }
.data-access th, .data-access td { padding: 6px 8px; vertical-align: top; text-align: start; }
.data-access tbody tr > * { border-bottom: 1px solid #aebbb5; }
.data-access tbody tr:last-child > * { border-bottom: 1.5px solid var(--ink); }
.data-access tbody tr > * + * { border-inline-start: 1px solid #aebbb5; }
.data-access tbody tr:nth-child(even) { background: #f1f6f4; }
.table-name { display: flex; align-items: baseline; gap: 6px; }
.step-field, .check-note, .implementation { margin-block-start: 15px; }
.step-field + .step-field { margin-block-start: 12px; }
.change { border-inline-start: 2px solid var(--rule); padding-inline-start: 9px; margin-block-start: 7px; color: var(--mute); }
.implementation { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 25px; }
.implementation > :only-child { grid-column: 1 / -1; }
.rules > p { padding-inline-start: 11px; border-inline-start: 2px solid var(--green); }
.rules > p + p { margin-block-start: 5px; }
.code-panel { background: #f1f6f4; padding: 9px 11px; border-radius: 8px; font: 400 11px/1.55 var(--mono); }
.code-panel > div + div { margin-block-start: 4px; }
.code-panel dt { display: inline; font-weight: 700; color: #006748; }
.code-panel dd { display: inline; }
[dir="rtl"] .folio { font-size: 17px; }
[dir="rtl"] .mast, [dir="rtl"] .kicker { font-size: 14px; }
[dir="rtl"] .node-detail, [dir="rtl"] .host, [dir="rtl"] .facts dt, [dir="rtl"] .data-access { font-size: 15px; }
[dir="rtl"] .data-access thead th, [dir="rtl"] .code-panel { font-size: 13px; }
[dir="rtl"] .privacy { font-size: 14px; }
@media screen and (max-width: 680px) {
  .folio { min-height: 0; padding: 23px clamp(14px, 5vw, 36px); margin: 0 auto 12px; }
  .mast { flex-wrap: wrap; }
  .sources { text-align: start; }
  main .system-layout, main .system-layout.with-people, main .system-layout.with-services,
  main .system-layout.with-people.with-services { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  main .people, main .services { grid-template-columns: repeat(auto-fit, minmax(min(100%, 110px), 1fr)); gap: 8px; }
  main .schema-map { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .implementation { grid-template-columns: minmax(0, 1fr); }
}
@media screen and (max-width: 410px) {
  main .schema-map { grid-template-columns: minmax(0, 1fr); }
  .next-card { align-items: start; flex-direction: column; }
  .table-name { flex-wrap: wrap; }
}
@media print {
  body { background: #fff; }
  .folio { display: block; margin: 0; padding: 0; width: var(--paper-width); min-height: 0; }
  [dir="rtl"] .folio { font-size: var(--paper-font-size); line-height: var(--paper-line-height); }
  .folio + .folio { break-before: page; }
  .screen-wires { display: none; }
  .print-wires { display: block; }
  .screen-folio { display: none; }
  :is(.system-layout, .schema-map):has(.print-wires .wire[d]:not([d=""])),
  .schema-card, .data-access tr, .next-card { break-inside: avoid; }
  h1, h2, h3, .kicker, .data-access caption { break-after: avoid; }
  p { orphans: 2; widows: 2; }
  .implementation.long { display: block; }
  .implementation.long > * + * { margin-block-start: 15px; }
}
`;

module.exports = { css, fontCss, fontDir, fontGroups };
