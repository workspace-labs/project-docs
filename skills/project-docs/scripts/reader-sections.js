'use strict';

const { providerTermsQuestion } = require('./reader-language');
const { renderData } = require('./reader-data');
const { renderDesign } = require('./reader-design');
const { securityFigure } = require('./reader-security-figure');
const { renderAgents } = require('./reader-agents');
const { itemText, sectionNamed, groupHeadings, facts, grid, labelLines, ruleGrid } = require('./reader-fields');

function requirements(blocks, ctx) {
  const rows = [];
  for (const block of blocks) {
    const match = /^(?:\*\*)?(M\d+\.)(?:\*\*)?\s+(.+)$/.exec(itemText(block));
    if (!match) return ctx.renderBlocks(blocks);
    const checks = block.kids.slice(1);
    if (!checks.some(b => /^(?:Check|الفحص):/.test(itemText(b)))) return ctx.renderBlocks(blocks);
    rows.push([ctx.esc(match[1]), ctx.esc(match[2]), ctx.renderBlocks(checks, ctx.esc)]);
  }
  return rows.length ? grid(ctx.ar ? ['رقم البند', 'المطلب', 'الفحص'] : ['M number', 'What', 'Check'], rows, ctx, 'must-table') : '';
}

function renderPrd(doc, ctx) {
  const must = sectionNamed(doc, 'What it must do', 'ما يجب أن يفعله');
  const risks = sectionNamed(doc, 'Assumptions and risks', 'الافتراضات والمخاطر');
  const body = doc.sections.map(s => {
    let content;
    if (s === must) content = requirements(s.blocks, ctx);
    else if (s === risks) content = s.blocks.map(b => {
      const risk = /^(?:\*\*)?(Risk:|خطر:)(?:\*\*)?\s*(.*)$/.exec(itemText(b));
      return risk ? '<p class="reader-risk"><b>' + ctx.inline(risk[1]) + '</b> ' + ctx.inline(risk[2]) + '</p>' + ctx.renderBlocks(b.kids.slice(1)) : ctx.renderBlocks([b]);
    }).join('');
    else content = ctx.renderBlocks(s.blocks);
    return ctx.box(s.title, content);
  });
  return { body: body.join(''), extras: '' };
}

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
    const terms = new Set(doc.openItems.filter(item => providerTermsQuestion.test(item.what)).map(item => item.line));
    const entries = services.blocks.filter(item => !terms.has(item.line)).map(itemText);
    const none = /^(?:\*\*)?(None|لا شيء|لا ينطبق)(?:[.:]|$)/;
    if (entries.every(Boolean)) counts.push([ctx.ar ? 'الخدمات الخارجية' : 'Outside services', entries.filter(s => !none.test(s)).length]);
  }
  return { body, extras: (counts.length ? facts(counts, ctx) : '') + rail };
}

function renderPlan(doc, ctx) {
  const { ar, box, renderBlocks, esc } = ctx;
  const section = sectionNamed(doc, 'Steps', 'الخطوات');
  const steps = doc.steps;
  const link = ctx.hasPlanPage ? '<section><a href="plan.html">' + (ar ? 'افتح لوحة الخطة' : 'Open the plan board') + '</a></section>' : '';
  const states = ar ? { done: 'تمّت', check: 'بانتظار فحصك', todo: 'لم تبدأ', blocked: 'بانتظار حسم قرار' }
    : { done: 'Done', check: 'Waiting for your check', todo: 'Not started', blocked: 'Waiting for a TBD' };
  let extras = '';
  if (steps.length) extras = facts(Object.entries(states).map(([key, label]) => [label, steps.filter(s => s.state === key).length]), ctx);
  const body = doc.sections.map(s => {
    if (s !== section || !steps.length) return box(s.title, renderBlocks(s.blocks));
    const rows = steps.map(step => [esc((ar ? 'الخطوة ' : 'Step ') + step.n), esc(step.title),
      '<span class="step-state state-' + step.state + '">' + states[step.state] + '</span>']);
    const { before, groups } = groupHeadings(s.blocks);
    return box(s.title, grid(ar ? ['الخطوة', 'ما يُنفّذ', 'الحالة'] : ['Step', 'What', 'Status'], rows, ctx, 'steps-table') + renderBlocks(before))
      + groups.map(g => box(g.title, renderBlocks(g.blocks))).join('');
  }).join('');
  return { body, extras: extras + link };
}

function renderDocument(doc, ctx) {
  switch (doc.id) {
    case 'data': return renderData(doc, ctx);
    case 'design': return renderDesign(doc, ctx);
    case 'security': return renderSecurity(doc, ctx);
    case 'agents': return renderAgents(doc, ctx);
    case 'prd': return renderPrd(doc, ctx);
    case 'plan': return renderPlan(doc, ctx);
    case 'handover': {
      const receiver = sectionNamed(doc, 'Who receives it', 'من يستلمه');
      return {
        body: doc.sections.map(s => ctx.box(s.title, labelLines(s.blocks, ctx))).join(''),
        extras: receiver ? ctx.box(receiver.title, ctx.renderBlocks(receiver.blocks)) : '',
      };
    }
    default: throw new Error('Unknown reader document: ' + doc.id);
  }
}
module.exports = { renderDocument, isIncidentSequence };
