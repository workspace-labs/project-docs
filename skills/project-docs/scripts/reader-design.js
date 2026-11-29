'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { table } = require('./reader-markdown');
const { sectionNamed, grid, ruleGrid } = require('./reader-fields');

const HEX = /^#(?:[a-f\d]{3}|[a-f\d]{4}|[a-f\d]{6}|[a-f\d]{8})$/i;
// Only a font family name can reach the inline style, never arbitrary CSS.
const FONT = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .-]*$/u;
function swatch(value) {
  return HEX.test(value) ? '<i class="colour-chip" aria-hidden="true" style="background-color:' + value + '"></i>' : '';
}
function sample(family, ar, ctx, label) {
  if (!FONT.test(family)) return '';
  const sentence = ar || /Arabic/i.test(family) ? 'هذا مثال لقراءة النص.' : 'A sample of the project’s type.';
  return '<span class="font-specimen" style="font-family:&quot;' + ctx.esc(ar && family === 'Noto Naskh Arabic' ? 'ReaderNaskh' : family) + '&quot;;font-weight:400">' + ctx.esc(label ?? sentence) + '</span>';
}
function fontFromTable(value) {
  return value.split(/[,،]/, 1)[0].trim();
}
function valueTokens(raw) {
  return Array.from(raw.matchAll(/^\s*(--(?:color|font)-[\w-]+):[ \t]*(.+?);[ \t]*$/gm), m => ({
    name: m[1], value: m[2], family: m[1].startsWith('--font-') ? m[2].split(',')[0].trim().replace(/^(["'])(.+)\1$/, '$2') : '',
  }));
}
function designCell(value, kind, ctx) {
  if (kind === 'color') return swatch(value) + ctx.esc(value);
  return sample(fontFromTable(value), ctx.ar, ctx, value) || ctx.esc(value);
}
function designTable(block, ctx, kind) {
  if (block.t !== 'para') return null;
  const table = ctx.table(block.lines);
  if (!table) return null;
  const header = kind === 'color' ? (ctx.ar ? 'اللون' : 'Color') : (ctx.ar ? 'الخط' : 'Font');
  const index = table.head.indexOf(header);
  if (index < 0) return null;
  const rows = table.rows.map(row => row.map((value, i) => i === index ? designCell(value, kind, ctx) : ctx.esc(value)));
  return grid(table.head, rows, ctx, kind === 'color' ? 'colour-table' : 'font-table');
}

// The colour table as cards: a large swatch, its name, its value and its use.
// The table itself stays below, folded, so every cell is still on the sheet.
function colourCards(block, ctx) {
  if (block.t !== 'para') return '';
  const t = ctx.table(block.lines);
  const index = t ? t.head.indexOf(ctx.ar ? 'اللون' : 'Color') : -1;
  if (index < 0) return '';
  const cards = t.rows.filter(row => HEX.test(row[index])).map(row =>
    '<div class="design-swatch"><i style="background:' + row[index] + '"></i><div><b>' + ctx.esc(row[0]) + '</b><code>'
      + ctx.esc(row[index]) + '</code><span>' + ctx.esc(row.filter((_, i) => i !== 0 && i !== index).join(' · ')) + '</span></div></div>');
  return cards.length ? '<div class="design-swatches">' + cards.join('') + '</div>' : '';
}
function paletteOf(section, ctx) {
  const colours = new Map();
  for (const b of section?.blocks || []) {
    const t = b.t === 'para' && ctx.table(b.lines);
    const index = t ? t.head.indexOf(ctx.ar ? 'اللون' : 'Color') : -1;
    if (index >= 0) for (const row of t.rows) if (HEX.test(row[index])) colours.set(row[0].toLowerCase(), row[index]);
  }
  return name => colours.get(name);
}
// A small drawn sample for the standard pieces, in the document's own colours.
function pieceSample(label, colour) {
  const c = (...names) => names.map(colour).find(Boolean);
  const main = c('main color', 'اللون الرئيسي'), on = c('on main', 'على الرئيسي'), card = c('card', 'البطاقة');
  const lines = c('lines', 'الحدود'), quiet = c('quiet text', 'النص الهادئ'), error = c('error', 'الخطأ');
  const name = label.toLowerCase();
  if (/^(button|الزر)$/u.test(name) && main && on) return '<div class="design-piece" style="background:' + main + ';color:' + on + ';font-weight:700;border-radius:12px">' + label + '</div>';
  if (/^(card|البطاقة)$/u.test(name) && card && lines) return '<div class="design-piece" style="background:' + card + ';border:1px solid ' + lines + ';border-radius:12px">' + label + '</div>';
  if (/^(input|حقل الإدخال)$/u.test(name) && card && quiet) return '<div class="design-piece" style="background:' + card + ';border:1px solid ' + quiet + ';border-radius:12px;color:' + quiet + '">' + label + '</div>';
  if (/^(error message|رسالة الخطأ)$/u.test(name) && error) return '<div class="design-piece" style="color:' + error + ';font-weight:700;border-top:2px solid ' + error + '">' + label + '</div>';
  return '';
}
// The spacing steps written on the Spacing line, drawn to scale.
function spacingScale(label, value) {
  if (!/^(spacing|المسافات)$/iu.test(label) || !/px/u.test(value)) return '';
  const steps = [...value.matchAll(/\b(\d{1,2})\b/gu)].map(m => Number(m[1])).filter(n => n > 0 && n <= 64);
  if (steps.length < 2) return '';
  return '<div class="design-scale">' + steps.map(n => '<div><i style="width:' + n + 'px;height:' + n + 'px"></i><small>' + n + '</small></div>').join('') + '</div>';
}

function renderDesign(doc, ctx) {
  const palette = sectionNamed(doc, 'Colors', 'الألوان');
  const fonts = sectionNamed(doc, 'Fonts', 'الخطوط');
  const ready = sectionNamed(doc, 'Ready values', 'القيم الجاهزة');
  const feel = sectionNamed(doc, 'The feel', 'الإحساس');
  const pieces = sectionNamed(doc, 'Pieces', 'العناصر');
  const shapes = sectionNamed(doc, 'Shapes and spacing', 'الأشكال والمسافات');
  const rules = sectionNamed(doc, 'Must-have rules', 'قواعد لا بد منها');
  const colour = paletteOf(palette, ctx);
  const body = doc.sections.map(s => {
    if (s === feel) return ctx.box(s.title, '<div class="design-feel">' + ctx.renderBlocks(s.blocks) + '</div>');
    if (s === pieces) return ctx.box(s.title, ruleGrid(s.blocks, ctx, label => pieceSample(label, colour)));
    if (s === shapes) return ctx.box(s.title, ruleGrid(s.blocks, ctx, spacingScale));
    if (s === rules) return ctx.box(s.title, ruleGrid(s.blocks, ctx));
    const kind = s === palette ? 'color' : s === fonts ? 'font' : '';
    const content = s.blocks.map(b => {
      if (kind === 'color') {
        const cards = colourCards(b, ctx), table = designTable(b, ctx, kind);
        if (cards && table) return cards + '<details class="trd-detail"><summary>' + (ctx.ar ? 'Color table' : 'Color table') + '</summary>' + table + '</details>';
      }
      if (kind) return designTable(b, ctx, kind) ?? ctx.renderBlocks([b]);
      if (s !== ready || b.t !== 'code') return ctx.renderBlocks([b]);
      const samples = [];
      for (const token of valueTokens(b.raw)) {
        const demo = token.family ? sample(token.family, ctx.ar, ctx) : swatch(token.value);
        if (demo) samples.push('<div><code>' + ctx.esc(token.name) + '</code>' + demo + '</div>');
      }
      return (samples.length ? '<div class="ready-samples">' + samples.join('') + '</div>' : '') + ctx.renderBlocks([b]);
    }).join('');
    return ctx.box(s.title, content);
  }).join('');
  return { body, extras: '' };
}
// Only files already shipped with the preview can be embedded, never a path or
// URL supplied by a project. Preserve each font's complete licence in the file.
function designFontCss(doc) {
  if (!doc) return '';
  const families = new Set(['Bricolage Grotesque', 'Crimson Pro', 'Instrument Sans', 'Lora', 'Noto Naskh Arabic', 'Plus Jakarta Sans']);
  const faces = new Set();
  function add(family) {
    if (!families.has(family) || (doc.ar && family === 'Noto Naskh Arabic')) return;
    faces.add(family);
  }
  const fonts = sectionNamed(doc, 'Fonts', 'الخطوط');
  for (const b of fonts?.blocks || []) {
    const parsed = b.t === 'para' && table(b.lines);
    if (!parsed) continue;
    const index = parsed.head.indexOf(doc.ar ? 'الخط' : 'Font');
    if (index < 0) continue;
    for (const row of parsed.rows) add(fontFromTable(row[index]));
  }
  const ready = sectionNamed(doc, 'Ready values', 'القيم الجاهزة');
  for (const b of ready?.blocks || []) {
    if (b.t === 'code') for (const token of valueTokens(b.raw)) add(token.family);
  }
  const folder = path.join(__dirname, '../assets/preview/fonts');
  const css = [];
  for (const family of faces) {
    const name = family.replace(/ /g, '');
    const licence = fs.readFileSync(path.join(folder, name + '-OFL.txt')).toString('base64');
    css.push('/* ' + name + '-OFL.txt (base64): ' + licence + ' */');
    const font = fs.readFileSync(path.join(folder, name + '-Regular.ttf')).toString('base64');
    css.push('@font-face{font-family:"' + family + '";src:url(data:font/ttf;base64,' + font
      + ') format("truetype");font-weight:400}');
  }
  return css.join('\n');
}
module.exports = { renderDesign, designFontCss, designCell };
