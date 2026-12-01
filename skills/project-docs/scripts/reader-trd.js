'use strict';

const { esc: escapeText } = require('./reader-inline');
const { costBars, costSummary } = require('./reader-trd-cost');
const { figure } = require('./reader-trd-figure');
const { headings, tbd, paragraph, labelValue } = require('./reader-trd-model');
const { isChange, hasHistory } = require('./reader-change');
const { headingLabel } = require('./reader-language');

function disclosure(summary, content) {
  return `<details class="trd-detail"><summary>${summary}</summary>${content}</details>`;
}

// Only the leading template label is markup. The rest of the technology field is literal.
const aiLabel = /^\*\*(Model|Decides alone|A person approves|When it is wrong|Checked by|النموذج|يقرر وحده|يعتمده إنسان|عند الخطأ|يُفحص بـ):\*\*/u;
function aiProse(text, fallback = escapeText) {
  const match = aiLabel.exec(text);
  return match ? '<strong>' + match[1] + ':</strong>' + escapeText(text.slice(match[0].length)) : fallback(text);
}

function remaining(blocks, ctx, prose) {
  if (!blocks.length) return '';
  const html = ctx.renderBlocks(blocks, prose);
  return blocks.some(hasHistory) ? html : disclosure(ctx.ar ? 'تفاصيل أخرى' : 'More detail', html);
}

function technologyTable(sections, ctx) {
  const { ar, esc, inline, box } = ctx;
  const rows = [];
  for (const key of ['screen', 'brain', 'data', 'host', 'services', 'ai']) {
    const section = sections[key];
    if (!section) continue;
    const prose = key === 'ai' ? aiProse : esc;
    if (sections.conflicts?.has(key)) {
      rows.push(`<tr><th scope="row">${inline(headingLabel(section.title))}</th><td colspan="2">${ctx.renderBlocks(section.blocks, prose)}</td></tr>`);
      continue;
    }
    const selected = (key === 'host' && sections.hostEntry) || (key === 'ai' && sections.modelEntry);
    const entries = key === 'services' ? section.blocks : selected ? [selected] : section.blocks.slice(0, 1);
    if (!entries.length) rows.push(`<tr><th scope="row">${inline(headingLabel(section.title))}</th><td></td><td></td></tr>`);
    entries.forEach((item, index) => {
      const state = sections.states.get(item);
      if (!state || (key === 'host' && !selected)) {
        rows.push(`<tr><th scope="row">${inline(headingLabel(section.title))}</th><td colspan="2">${ctx.renderBlocks(key === 'services' ? [item] : section.blocks, prose)}</td></tr>`);
        return;
      }
      const { choice, why, pair, isModel, continuation } = state;
      const label = key === 'ai' && pair && aiLabel.exec(paragraph(item));
      const formattedLabel = label && aiProse(label[0]);
      let value = esc(choice);
      if (tbd.test(choice)) value = '<span class="tbd">' + value + '</span>';
      else if (!isModel && formattedLabel) value = formattedLabel;
      const detail = esc(continuation ? continuation.lead : why);
      const notes = ctx.renderBlocks(item.kids.slice(1), esc) + (key === 'services' ? ''
        : remaining(section.blocks.filter(block => block !== item), ctx, prose));
      const model = isModel ? '<small class="trd-field">' + (formattedLabel || esc(pair[0])) + '</small>' : '';
      rows.push(`<tr><th scope="row">${index === 0 ? esc(headingLabel(section.title)) + model : ''}</th><td>${value}</td><td>${detail}${notes}</td></tr>`);
      if (continuation) rows.push(`<tr><td class="trd-contract" colspan="3" headers="trd-why">${esc(continuation.condition)}</td></tr>`);
    });
  }
  if (!rows.length) return '';
  const columns = ['Part', 'Choice', 'Why'];
  const table = '<table class="trd-stack"><thead><tr>' + columns.map((c, i) => '<th scope="col"' + (i === 2 ? ' id="trd-why"' : '') + '>' + esc(c) + '</th>').join('')
    + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>';
  return box('What it is built with', table);
}

function pairs(section, ctx, code = false) {
  if (!section) return '';
  const items = section.blocks.map(item => {
    const pair = labelValue(paragraph(item));
    if (!pair || isChange(paragraph(item))) return '<div class="trd-unlabelled">' + ctx.renderBlocks([item]) + '</div>';
    // A question also appears in the title block. Keep its complete line available here.
    const label = ctx.inline(pair[0]) + ':';
    const content = '<strong>' + label + '</strong> <span>' + ctx.inline(pair[1]) + '</span>';
    return '<div>' + content + ctx.renderBlocks(item.kids.slice(1)) + '</div>';
  });
  return ctx.box(section.title, '<div class="' + (code ? 'trd-tags' : 'trd-rules') + '">' + items.join('') + '</div>');
}

function runningCost(section, ctx, conflict) {
  if (!section) return '';
  const summary = costSummary(section, conflict);
  if (!summary) return ctx.box(section.title, ctx.renderBlocks(section.blocks));
  const entries = section.blocks.filter(b => b !== summary);
  const [label, value] = labelValue(paragraph(summary));
  const lead = value.split(/[,،](?![0-9٠-٩۰-۹])|[;؛]/u)[0];
  const detail = ctx.renderBlocks(section.blocks);
  const hasNotes = section.blocks.some(item => hasHistory(item) || isChange(paragraph(item)));
  const html = '<strong class="trd-total">' + ctx.inline(lead) + '</strong>'
    + costBars(entries, value, ctx)
    + (hasNotes ? detail : disclosure(ctx.inline(label) + (ctx.ar ? ' · تفاصيل التكلفة' : ' · Cost breakdown'), detail));
  return ctx.box(section.title, html);
}

function renderTrd(doc, ctx) {
  const { sections, other, conflicts } = doc.trd;
  const technology = technologyTable(sections, ctx);
  const rules = pairs(sections.rules, ctx) + pairs(sections.work, ctx);
  const main = figure(sections, ctx)
    + '<div class="trd-lower">' + technology + '<div class="trd-rule-column">' + rules + '</div></div>'
    + other.map(s => ctx.box(s.title, ctx.renderBlocks(s.blocks,
      headings.ai.includes(s.title) ? text => aiProse(text, ctx.inline) : undefined))).join('');
  return { body: main, extras: runningCost(sections.cost, ctx, conflicts.has('cost')) + pairs(sections.code, ctx, true) };
}

module.exports = { renderTrd };
