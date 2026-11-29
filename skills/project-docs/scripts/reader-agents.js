'use strict';

// The agent rules sheet: the marked AGENTS.md block that references/plan.md writes,
// drawn as a flow, cards and lists. The block is always English. A line that says
// "not set in <file> yet" is shown in orange, so what is missing reads at a glance.
const { itemText, groupHeadings } = require('./reader-fields');

const unset = /^not set in \S+ yet\.?$/u;
// The five "Before you start" rules are the skill's own fixed text, so it may title them.
const stepTitles = ['Find the next step', 'Read only what it needs', 'Approved documents only',
  'Build only that step', 'Never change, never check'];

function sourceLine(blocks, ctx) {
  const first = blocks[0];
  if (first?.t === 'para' && /^From `/u.test(first.lines[0])) {
    return ['<p class="agent-src">' + ctx.inline(first.lines.join(' ')) + '</p>', blocks.slice(1)];
  }
  return ['', blocks];
}

function value(text, ctx) {
  return unset.test(text.trim()) ? '<span class="agent-unset">' + ctx.inline(text) + '</span>' : ctx.inline(text);
}

function pairs(blocks) {
  return blocks.filter(b => b.t === 'item').map(b => /^([^:]+):\s*(.*)$/u.exec(itemText(b))).filter(Boolean);
}

function steps(blocks, ctx) {
  const items = blocks.filter(b => b.t === 'item');
  if (items.length !== stepTitles.length || blocks.length !== items.length) return ctx.renderBlocks(blocks);
  return '<ol class="agent-flow">' + items.map((b, i) => '<li value="' + (i + 1) + '"><b>' + stepTitles[i] + '</b><span>'
    + ctx.inline(itemText(b)) + '</span></li>').join('') + '</ol>';
}

function commands(blocks, ctx) {
  const rows = pairs(blocks);
  if (!rows.length || rows.length !== blocks.filter(b => b.t === 'item').length) return ctx.renderBlocks(blocks);
  return '<div class="agent-cmds">' + rows.map(([, label, text]) => '<div class="agent-cmd' + (unset.test(text.trim()) ? ' unset' : '')
    + '"><small>' + ctx.esc(label) + '</small>' + (unset.test(text.trim()) ? value(text, ctx) : '<code>' + ctx.esc(text.replace(/^`(.*)`$/u, '$1')) + '</code>')
    + '</div>').join('') + '</div>';
}

function keyValues(blocks, ctx) {
  const rows = pairs(blocks);
  if (!rows.length || rows.length !== blocks.filter(b => b.t === 'item').length) return ctx.renderBlocks(blocks);
  return '<dl class="agent-kv">' + rows.map(([, label, text]) => '<div><dt>' + ctx.esc(label) + '</dt><dd>' + value(text, ctx) + '</dd></div>').join('') + '</dl>';
}

function guards(blocks, ctx) {
  return '<ul class="agent-guards">' + blocks.filter(b => b.t === 'item').map(b => {
    const text = itemText(b);
    const m = /^(.*?:)\s*(not set in \S+ yet\.?)$/u.exec(text);
    return '<li>' + (m ? ctx.inline(m[1]) + ' ' + value(m[2], ctx) : ctx.inline(text)) + '</li>';
  }).join('') + '</ul>' + ctx.renderBlocks(blocks.filter(b => b.t !== 'item'));
}

function stamp(doc) {
  if (!doc) return ['none', 'none'];
  return /Approved|معتمد/u.test(doc.version) ? ['Approved', 'ok'] : ['Draft', 'draft'];
}

function renderAgents(doc, ctx) {
  const html = [];
  const counts = { filled: 0, unset: 0 };
  for (const section of doc.sections) {
    const { before, groups } = groupHeadings(section.blocks);
    if (section.title) html.push('<p class="agent-intro">' + ctx.inline(section.title) + '</p>');
    if (before.length) html.push(ctx.renderBlocks(before));
    for (const g of groups) {
      for (const b of g.blocks.filter(b => b.t === 'item')) {
        if (/not set in \S+ yet/u.test(itemText(b))) counts.unset++; else counts.filled++;
      }
      const [src, rest] = sourceLine(g.blocks, ctx);
      let body;
      if (g.title === 'Before you start') body = steps(rest, ctx);
      else if (g.title === 'Commands') body = commands(rest, ctx);
      else if (g.title === 'How the code is written') body = keyValues(rest, ctx);
      else if (g.title === 'Protect people and data') body = guards(rest, ctx);
      else if (g.title === 'When unsure') { html.push('<div class="agent-stop"><b>' + ctx.inline(g.title) + '</b>' + ctx.renderBlocks(g.blocks) + '</div>'); continue; }
      else body = ctx.renderBlocks(rest);
      html.push(ctx.box(g.title, src + body));
    }
  }
  // Group the two lists side by side, like the mockup the owner approved.
  const body = html.join('').replace(/(<section class="box"><h2>How the code is written<\/h2>[\s\S]*?<\/section>)(<section class="box"><h2>(?:The look|Protect people and data)<\/h2>[\s\S]*?<\/section>)/u,
    '<div class="agent-pair">$1$2</div>');
  const byId = id => ctx.docs.find(d => d.id === id);
  const sources = [['plan', 'docs/plan.md'], ['prd', 'docs/prd.md'], ['trd', 'docs/trd.md'], ['security', 'docs/security.md'], ['design', 'DESIGN.md']];
  const list = sources.map(([id, file]) => { const [label, cls] = stamp(byId(id)); return '<li><code>' + file + '</code><span class="agent-badge ' + cls + '">' + label + '</span></li>'; }).join('');
  const drafts = sources.filter(([id]) => stamp(byId(id))[0] === 'Draft').map(([, file]) => '<code>' + file + '</code>');
  const extras = '<dl class="reader-facts"><div><dt>Filled</dt><dd>' + counts.filled + '</dd></div><div><dt>Not set yet</dt><dd class="agent-warn">' + counts.unset + '</dd></div></dl>'
    + '<section class="agent-rail"><h2>Filled from</h2><ul class="agent-sources">' + list + '</ul></section>'
    + '<section class="agent-rail"><h2>Read by</h2><ul><li>Codex and other AI tools, from <code>AGENTS.md</code></li><li>Claude, through <code>CLAUDE.md</code> → <code>@AGENTS.md</code></li></ul></section>'
    + (counts.unset && drafts.length ? '<section class="agent-rail"><h2>To fill the orange lines</h2><p>Approve ' + drafts.join(' and ') + ', then let project-docs refresh this block.</p></section>' : '');
  return { body, extras };
}

// Only the marked block is drawn; the rest of AGENTS.md belongs to the project.
function agentBlock(source) {
  const block = source.split('<!-- project-docs:start -->')[1]?.split('<!-- project-docs:end -->')[0];
  return block ? '# AGENTS.md\n' + block.trim() + '\n' : null;
}

module.exports = { renderAgents, agentBlock };
