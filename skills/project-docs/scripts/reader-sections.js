'use strict';

const { inlineText } = require('./reader-inline');
const { language, decisionTrigger, providerTermsQuestion } = require('./reader-language');
const { renderData } = require('./reader-data');
const { renderDesign } = require('./reader-design');
const { securityFigure } = require('./reader-security-figure');
const { renderAgents } = require('./reader-agents');
const { itemText, sectionNamed, facts, grid, labelLines, ruleGrid } = require('./reader-fields');

function personalData(blocks, ctx) {
  const fallback = () => ({ html: ctx.renderBlocks(blocks) });
  const rows = [];
  const marks = new Map();
  const field = /^[\w-]+\.[\w-]+$/;
  const supportedMark = /^(?:🔒(?:\s+(?:personal|شخصي))?|🔐(?:\s+(?:secret|سري))?)$/iu;

  if (blocks.length === 1 && blocks[0].t === 'para') {
    const table = ctx.table(blocks[0].lines);
    if (!table?.rows.length) return fallback();
    const name = ctx.ar ? 'العمود' : 'Column', mark = ctx.ar ? 'العلامة' : 'Mark';
    if ([name, mark].some(h => table.head.filter(v => v === h).length !== 1)) return fallback();
    for (const row of table.rows) {
      const key = row[table.head.indexOf(name)].replace(/^`(.+)`$/, '$1');
      const value = row[table.head.indexOf(mark)];
      if (!field.test(key) || marks.has(key) || !supportedMark.test(value)) return fallback();
      marks.set(key, value);
    }
    return { html: ctx.renderBlocks(blocks), marks };
  }

  for (const block of blocks) {
    const entry = /^(?:\*\*|`)?([\w-]+\.[\w-]+)(?:\*\*|`)?\s+\(((?:🔒|🔐)[^)]*)\):\s*(.+)$/.exec(itemText(block));
    if (!entry) {
      const line = itemText(block);
      const none = /^(?:None|لا شيء|لا ينطبق):/u.test(line) && !/🔒|🔐/u.test(line);
      return blocks.length === 1 && block.kids?.length === 1 && none
        ? { html: ctx.renderBlocks(blocks), marks: new Map() } : fallback();
    }
    if (block.kids.length !== 1 || marks.has(entry[1]) || !supportedMark.test(entry[2])) return fallback();
    marks.set(entry[1], entry[2]);
    // A comma in the list of people is not a division between access and retention.
    const split = /^(.*?)[;؛,]\s*((?:kept|retained|until|for |يُحتفظ|حتى|لمدة|\d).*)$/i.exec(entry[3]);
    rows.push([entry[1], entry[2], split ? split[1] : entry[3], split ? split[2] : ''].map(ctx.esc));
  }
  return {
    marks: marks.size ? marks : undefined,
    html: grid(ctx.ar ? ['العمود', 'العلامة', 'من يراه', 'مدة الحفظ'] : ['Column', 'Mark', 'Who sees it', 'How long kept'], rows, ctx, 'personal-table'),
  };
}

const incidentLabels = ar => ar ? ['أخبر أولًا', 'افعل أولًا', 'أخبر المتأثرين'] : ['Tell first', 'Do first', 'Tell the people affected'];
function isIncidentSequence(blocks, ar) {
  const labels = incidentLabels(ar);
  return blocks.length === labels.length && blocks.every((b, i) => itemText(b).startsWith('**' + labels[i] + ':**'));
}
function incident(blocks, ctx) {
  if (!isIncidentSequence(blocks, ctx.ar)) return ctx.renderBlocks(blocks);
  const labels = incidentLabels(ctx.ar);
  return '<ol class="incident-steps">' + blocks.map((b, i) =>
    '<li><b>' + labels[i] + ':</b><p>' + ctx.inline(itemText(b).slice(labels[i].length + 5).trim()) + '</p>'
      + ctx.renderBlocks(b.kids.slice(1)) + '</li>').join('') + '</ol>';
}

// A named person becomes a card; any other line stays as written.
function accessCards(blocks, ctx) {
  const cards = [], rest = [];
  for (const block of blocks) {
    const m = /^\*\*([^*]+)\*\*\s+(.+)$/u.exec(itemText(block));
    if (m && block.kids.length === 1) cards.push('<div class="sec-card"><b>' + ctx.inline(m[1]) + '</b><span>' + ctx.inline(m[2]) + '</span></div>');
    else rest.push(block);
  }
  return (cards.length ? '<div class="sec-cards">' + cards.join('') + '</div>' : '') + ctx.renderBlocks(rest);
}

function renderSecurity(doc, ctx) {
  const access = sectionNamed(doc, 'Who can get in', 'من يستطيع الدخول');
  const guarded = sectionNamed(doc, "How it's protected", 'كيف يُحمى');
  const services = sectionNamed(doc, 'Outside services', 'الخدمات الخارجية');
  const response = sectionNamed(doc, 'If something goes wrong', 'إذا حدث خطأ');
  const declarations = [];
  let rail = '';
  const sections = doc.sections.map(s => {
    let html;
    if (['Personal data', 'البيانات الشخصية'].includes(s.title)) {
      const fields = personalData(s.blocks, ctx);
      declarations.push(fields.marks);
      html = fields.html;
    } else if (s === response && isIncidentSequence(s.blocks, ctx.ar)) {
      rail = ctx.box(s.title, incident(s.blocks, ctx));
      return '';
    } else if (s === response) html = incident(s.blocks, ctx);
    else if (s === access) html = accessCards(s.blocks, ctx);
    else if (s === guarded) html = ruleGrid(s.blocks, ctx);
    else if (s === services) html = labelLines(s.blocks, ctx);
    else html = ctx.renderBlocks(s.blocks);
    return ctx.box(s.title, html);
  }).join('');
  const marks = declarations.length === 1 ? declarations[0] : undefined;
  const body = securityFigure(doc, { access, protected: guarded, services }, marks, ctx) + sections;
  const counts = [];
  if (declarations.length && declarations.every(marks => marks !== undefined)) {
    const fields = declarations.flatMap(marks => [...marks]);
    const unique = new Set(fields.map(([name]) => name));
    // A repeated field or a None declaration beside actual fields makes
    // the aggregate ambiguous. Keep each source section on the sheet.
    if (unique.size === fields.length && (!fields.length || declarations.every(marks => marks.size))) {
      const secret = fields.filter(([, mark]) => mark.startsWith('🔐')).length;
      counts.push([ctx.ar ? 'حقول موسومة شخصية' : 'Marked personal fields', fields.length - secret],
        [ctx.ar ? 'حقول موسومة سرية' : 'Marked secret fields', secret]);
    }
  }
  if (services && services.blocks.length && services.blocks.every(b => b.t === 'item')) {
    const { tbd } = doc.ar ? language.ar : language.en;
    // A provider's terms question never adds a service, even after it is closed.
    const entries = services.blocks.map(itemText).filter(line => {
      if (!tbd.test(line)) return true;
      const question = inlineText(line).replace(tbd, '').split(decisionTrigger, 1)[0];
      return !providerTermsQuestion.test(question);
    });
    const none = /^(?:\*\*)?(None|لا شيء|لا ينطبق)(?:[.:]|$)/;
    if (entries.every(Boolean)) counts.push([ctx.ar ? 'الخدمات الخارجية' : 'Outside services', entries.filter(s => !none.test(s)).length]);
  }
  return { body, extras: (counts.length ? facts(counts, ctx) : '') + rail };
}

function renderDocument(doc, ctx) {
  switch (doc.id) {
    case 'data': return renderData(doc, ctx);
    case 'design': return renderDesign(doc, ctx);
    case 'security': return renderSecurity(doc, ctx);
    case 'agents': return renderAgents(doc, ctx);
    default: throw new Error('Unknown reader document: ' + doc.id);
  }
}
module.exports = { renderDocument, isIncidentSequence };
