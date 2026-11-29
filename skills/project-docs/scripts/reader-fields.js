'use strict';

const { isChange } = require('./reader-change');

function itemText(block) {
  return block.t === 'item' && block.kids[0]?.t === 'para' ? block.kids[0].lines.join(' ') : '';
}
function sectionNamed(doc, english, arabic) {
  return doc.sections.find(s => s.title === english || s.title === arabic);
}
function groupHeadings(blocks) {
  const before = [], groups = [];
  let current = before;
  for (const block of blocks) {
    if (block.t === 'heading' && block.level === 3) {
      current = [];
      groups.push({ title: block.text, blocks: current });
    } else current.push(block);
  }
  return { before, groups };
}
function facts(pairs, ctx) {
  return '<dl class="reader-facts">' + pairs.map(([label, value]) =>
    '<div><dt>' + ctx.esc(label) + '</dt><dd>' + ctx.esc(String(value)) + '</dd></div>').join('') + '</dl>';
}
function grid(headers, rows, ctx, kind) {
  return '<div class="reader-table-wrap"><table class="reader-table ' + kind + '"><thead><tr>'
    + headers.map(h => '<th scope="col">' + ctx.esc(h) + '</th>').join('') + '</tr></thead><tbody>'
    + rows.map(row => '<tr>' + row.map(html => '<td>' + html + '</td>').join('') + '</tr>').join('')
    + '</tbody></table></div>';
}
function labelLines(blocks, ctx) {
  return blocks.map(block => {
    const raw = itemText(block);
    if (isChange(raw)) return ctx.renderBlocks([block]);
    const parts = /^\*\*(.+?)\*\*\s*(:?\s*.*)$/.exec(raw) || /^([^:\n]{1,80}:)\s+(.+)$/.exec(raw);
    if (!parts) return ctx.renderBlocks([block]);
    return '<div class="reader-label-line"><b>' + ctx.inline(parts[1]) + '</b><div>'
      + ctx.inline(parts[2]) + ctx.renderBlocks(block.kids.slice(1)) + '</div></div>';
  }).join('');
}
// A labelled line reads as a bold title over its grey text; other lines stay as written.
function ruleGrid(blocks, ctx, decorate = () => '') {
  const items = [], rest = [];
  for (const block of blocks) {
    const m = /^\*\*([^*]+:)\*\*\s*(.+)$/u.exec(itemText(block));
    if (m) items.push('<div>' + decorate(m[1].slice(0, -1), m[2]) + '<strong>' + ctx.inline(m[1]) + '</strong> <span>'
      + ctx.inline(m[2]) + '</span>' + ctx.renderBlocks(block.kids.slice(1)) + '</div>');
    else rest.push(block);
  }
  return (items.length ? '<div class="trd-rules">' + items.join('') + '</div>' : '') + ctx.renderBlocks(rest);
}
module.exports = { itemText, sectionNamed, groupHeadings, facts, grid, labelLines, ruleGrid };
