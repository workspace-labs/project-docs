'use strict';
const { createHash } = require('node:crypto');
const { esc, inline, renderBlocks } = require('./reader-markdown');
const { accessTable, drawWires, sheetFigure, systemFigure } = require('./developer-map-figures');
const { css, fontCss } = require('./developer-map-style');

const generator = '<meta name="generator" content="project-docs developer-map">';
const scriptHash = createHash('sha256').update(drawWires).digest('base64');

const english = {
  name: 'Developer map', overview: 'The project in one page',
  document: { trd: 'TRD', prd: 'PRD', data: 'Data', plan: 'Plan' },
  approved: /^v\d+ · Approved /,
  draft: 'Draft: not approved yet. Do not build from it.',
  system: 'System diagram', notChosen: 'not chosen yet',
  noData: 'No data page because docs/data.md is missing.',
  noSheets: 'No data page because docs/data.md has no sheets to show.',
  data: 'The data', sheets: 'Sheets', schema: 'Sheets and their links',
  sheet: 'Sheet', personal: 'personal', secret: 'secret',
  access: 'Who can see it', retention: 'How long it’s kept',
  accessTitle: 'Who can see it, and how long it is kept', sheetDetails: 'Sheet details',
  buildNext: 'Build next', stepOf: (n, total) => 'Step ' + n + ' of ' + total,
  nextLink: 'Next step', noNext: 'No step is ready to start.',
  stepName: (n, title) => 'Step ' + n + ' · ' + title,
  checkNote: (list, count) => list + (count === 1 ? ' is built and waiting for the owner’s check.' :
    ' are built and waiting for the owner’s check.'),
  fields: { covers: 'Covers', check: 'How we know it works', built: 'Built', target: 'Target' },
  rules: 'Rules it must follow', code: 'How the code is written', implementation: 'Implementation',
  waiting: 'Do not build yet', step: 'step', steps: 'steps', comma: ', ', and: ' and ',
};

const arabic = {
  name: 'خريطة المطوّر', overview: 'المشروع في صفحة واحدة',
  document: { trd: 'المتطلبات التقنية', prd: 'متطلبات المنتج', data: 'البيانات', plan: 'خطة التنفيذ' },
  approved: /^الإصدار \d+ · معتمد /,
  draft: 'مسودة: لم تُعتمد بعد. لا تبدأ البناء استنادًا إليها.',
  system: 'مخطط النظام', notChosen: 'لم تُحدّد بعد',
  noData: 'حُذفت صفحة البيانات لعدم وجود ملف docs/data.md.',
  noSheets: 'حُذفت صفحة البيانات لعدم وجود جداول قابلة للعرض في ملف docs/data.md.',
  data: 'البيانات', sheets: 'الجداول', schema: 'الجداول وروابطها',
  sheet: 'الجدول', personal: 'شخصي', secret: 'سري',
  access: 'من يستطيع رؤيته', retention: 'مدة الاحتفاظ به',
  accessTitle: 'من يستطيع رؤية البيانات ومدة الاحتفاظ بها', sheetDetails: 'تفاصيل الجداول',
  buildNext: 'البناء التالي', stepOf: (n, total) => 'الخطوة ' + n + ' من ' + total,
  nextLink: 'الخطوة التالية', noNext: 'لا توجد خطوة جاهزة للبدء.',
  stepName: (n, title) => 'الخطوة ' + n + ' · ' + title,
  checkNote: list => 'بُنيت هذه الخطوات وتنتظر فحص صاحب المشروع: ' + list + '.',
  fields: { covers: 'تغطي', check: 'كيف نعرف أنها تعمل', built: 'ما بُني', target: 'الموعد المستهدف' },
  rules: 'القواعد التي يلتزم بها', code: 'طريقة كتابة الكود', implementation: 'التنفيذ',
  waiting: 'لا تبنِ بعد', step: 'الخطوة', steps: 'الخطوات', comma: '، ', and: ' و',
};

function joined(parts, L) {
  if (parts.length < 2) return parts.join('');
  return parts.slice(0, -1).join(L.comma) + L.and + parts.at(-1);
}

function ranges(numbers, L) {
  const runs = [];
  for (const n of numbers) {
    const previous = runs.at(-1);
    if (previous && previous[1] + 1 === n) previous[1] = n;
    else runs.push([n, n]);
  }
  return joined(runs.map(([start, end]) => `<bdi dir="ltr">${start}${end === start ? '' : '–' + end}</bdi>`), L);
}

function waitingPanel(waiting, L) {
  if (!waiting.size) return '';
  const groups = Array.from(waiting, ([what, steps]) =>
    '<li><span class="wait-name">' + esc(what) + '</span>: ' +
    (steps.length === 1 ? L.step : L.steps) + ' ' + ranges(steps, L) + '</li>');
  return '<aside class="caution waiting"><strong>' + L.waiting + '</strong><ul>' + groups.join('') + '</ul></aside>';
}

function source(doc, L) {
  return '<bdi>' + L.document[doc.id] + (doc.sourceStamp ? ' ' + esc(doc.sourceStamp) : '') + '</bdi>';
}

function topLine(map, L) {
  const used = Object.values(map.docs).map(doc => source(doc, L)).join(' · ');
  return '<header class="mast"><bdi class="project">' + inline(map.name) +
    '</bdi><div class="sources">' + L.name + ' · ' + used + '</div></header>';
}

function heading(kicker, title) {
  return (kicker ? '<p class="kicker">' + kicker + '</p>' : '') + '<h1>' + title + '</h1>';
}

const nextKicker = (step, total, L) => (L.buildNext + ' · ' + L.stepOf(step.n, total)).toUpperCase();

function overview(map, L) {
  const notApproved = Object.values(map.docs).filter(doc => !L.approved.test(doc.version));
  const warning = notApproved.length
    ? '<aside class="caution draft-warning"><p><strong>' + L.draft + '</strong></p>' +
      '<p class="draft-sources">' + notApproved.map(doc => source(doc, L)).join(' · ') + '</p></aside>'
    : '';
  const intro = map.intro?.length ? '<div class="lead">' + renderBlocks(map.intro) + '</div>' : '';
  const facts = map.facts.length ? '<dl class="facts">' + map.facts.map(([label, text]) =>
    '<div><dt>' + inline(label) + '</dt><dd>' + inline(text) + '</dd></div>').join('') + '</dl>' : '';
  const next = map.next ? '<div class="next-card"><div><p class="kicker">' + nextKicker(map.next, map.total, L) +
    '</p><h2>' + inline(map.next.title) + '</h2></div><a href="#next-step">' + L.nextLink + '</a></div>' : '';
  const noData = map.sheets.length ? '' : '<p class="note data-omitted">' + (map.docs.data ? L.noSheets : L.noData) + '</p>';
  return heading(L.overview.toUpperCase(), inline(map.name)) + warning + intro +
    systemFigure(map.system, map.ai, L) + facts + next + waitingPanel(map.waiting, L) + noData;
}

function dataPage(map, L) {
  return heading(L.data.toUpperCase(), map.edges.length ? L.schema : L.sheets) +
    sheetFigure(map.sheets, map.edges, L) + accessTable(map.sheets, L);
}

function stepFields(step, L) {
  return Object.entries(L.fields).filter(([key]) => step[key]).map(([key, label]) => {
    const notes = key === 'check' ? step.changes.filter(change => change.under === 'check') : [];
    return '<section class="step-field"><h2>' + label + '</h2><p>' + inline(step[key]) + '</p>' +
      notes.map(change => '<p class="change">' + inline(change.text) + '</p>').join('') + '</section>';
  }).join('');
}

function implementation(map, L) {
  const rules = map.rules.length ? '<section class="rules"><h2>' + L.rules + '</h2>' +
    map.rules.map(([label, value]) => '<p><strong>' + inline(label) + ':</strong> ' + inline(value) + '</p>').join('') +
    '</section>' : '';
  const code = map.code.length ? '<section><h2>' + L.code + '</h2><dl class="code-panel">' +
    map.code.map(([label, value]) => '<div><dt>' + inline(label) + '</dt><dd>: ' + inline(value) + '</dd></div>').join('') +
    '</dl></section>' : '';
  const size = [...map.rules, ...map.code].reduce((length, pair) => length + pair.join('').length, 0);
  return rules || code ? '<div class="implementation' + (size > 1900 ? ' long' : '') + '">' + rules + code + '</div>' : '';
}

function nextPage(map, L) {
  const check = map.check.length ? '<p class="note check-note">' + L.checkNote(joined(map.check.map(step =>
    '<bdi>' + L.stepName(step.n, inline(step.title)) + '</bdi>'), L), map.check.length) + '</p>' : '';
  const title = map.next ? inline(map.next.title) : map.docs.plan ? L.noNext : L.implementation;
  const kicker = map.next ? nextKicker(map.next, map.total, L) : map.docs.plan ? L.buildNext.toUpperCase() : '';
  return heading(kicker, title) + check + (map.next ? stepFields(map.next, L) : '') +
    implementation(map, L) + waitingPanel(map.waiting, L);
}

function render(map) {
  const L = map.ar ? arabic : english;
  const lang = map.ar ? 'ar' : 'en';
  const dir = map.ar ? 'rtl' : 'ltr';
  const sections = [['overview', overview(map, L)]];
  if (map.sheets.length) sections.push(['data', dataPage(map, L)]);
  if (map.docs.plan || map.rules.length || map.code.length) sections.push(['next-step', nextPage(map, L)]);
  const mast = topLine(map, L);
  const folios = sections.map(([id, content], i) => '<section class="folio" id="' + id + '">' + mast + content +
    `<footer class="screen-folio" dir="ltr">${i + 1} / ${sections.length}</footer></section>`).join('\n');
  // Keep Western ISO dates in source order within Arabic statements and stamps.
  const content = map.ar ? folios.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '<bdi dir="ltr">$&</bdi>') : folios;
  const policy = `default-src 'none'; style-src 'unsafe-inline'; font-src data:; script-src 'sha256-${scriptHash}'`;
  return (`<!doctype html>\n<html lang="${lang}" dir="${dir}"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1">${generator}\n` +
    `<meta http-equiv="Content-Security-Policy" content="${policy}"><title>${esc(map.name)} · ${L.name}</title>` +
    '<style>\n' + fontCss(map.ar) + '\n' + css + '</style></head><body><main>\n' + content +
    '\n</main><script>' + drawWires + '</script></body></html>\n')
    // A URL quoted in a source stays readable text and cannot become a request.
    .replace(/\b(https?):/gi, '$1&#58;');
}

module.exports = { generator, render };
