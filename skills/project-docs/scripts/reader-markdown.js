'use strict';
// The block reader keeps code, literal HTML, table cells and decision history in source order.
const { blocks } = require('./markdown-blocks.js');
const { trdSections } = require('./reader-trd-model');
const { isChange } = require('./reader-change');
const { readPlan } = require('./plan-page');
const { language, decisionTrigger } = require('./reader-language');

const {esc, inline, inlineText} = require('./reader-inline.js');

// ---- tables: a GitHub-style table is a header row, then a delimiter row with the same number of cells
const DELIM_CELL = /^\s*:?-+:?\s*$/;
function cells(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const out = []; let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue; }
    if (s[i] === '|') { out.push(cur.trim()); cur = ''; continue; }
    cur += s[i];
  }
  out.push(cur.trim());
  return out;
}
function table(lines) {
  if (lines.length < 2 || !lines[0].includes('|') || !lines[1].includes('|')) return null;
  const head = cells(lines[0]); const delim = cells(lines[1]);
  if (delim.length !== head.length || !delim.every((c) => DELIM_CELL.test(c))) return null;
  const rows = lines.slice(2).map(cells);
  // short rows get empty cells (as GitHub does); extra cells are kept, under an empty header, so no word is lost
  const width = Math.max(head.length, ...rows.map((r) => r.length));
  const pad = (r) => r.concat(Array(width - r.length).fill(''));
  return { t: 'table', head: pad(head), rows: rows.map(pad) };
}

const LIST_MARK = /^[ \t]*(?:([-+*])|(\d{1,9})([.)]))(?=[ \t]|$)/;
const tabWidth = (column) => 4 - (column % 4);

// Read only the prefixes of the actual ancestor nodes. An item's width is already
// measured by the block parser. Count tabs in columns, then slice the original text
// so tabs and greater-than signs beyond the container prefix stay literal.
function withoutContainers(raw, lineNo, ancestors) {
  let expanded = raw;
  if (ancestors.length && raw.includes('\t')) {
    expanded = '';
    for (const ch of raw) expanded += ch === '\t' ? ' '.repeat(tabWidth(expanded.length)) : ch;
  }
  let col = 0;
  for (const n of ancestors) {
    const tail = expanded.slice(col);
    if (n.t === 'quote') {
      const marker = /^ {0,3}> ?/.exec(tail);
      if (!marker) break; // a lazy line can omit its remaining container prefixes
      col += marker[0].length;
    } else if (n.line === lineNo || /^ */.exec(tail)[0].length >= n.width) col += n.width;
    else break;
  }
  if (expanded === raw) return raw.slice(col);
  let i = 0; let position = 0;
  while (i < raw.length && position < col) position += raw[i++] === '\t' ? tabWidth(position) : 1;
  return ' '.repeat(Math.max(0, position - col)) + raw.slice(i);
}

function historyClose(from, to, lineOf) {
  // Match complete tags so an attribute's quoted value cannot supply its own tag.
  const tokens = /<!--|`+|<\/?([A-Za-z][\w:-]*)(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>/g;
  const ticks = /`+/g;
  let depth = 0; let comment = false; let fence = '';
  for (let row = from; row <= to; row++) {
    const line = lineOf(row);
    // A displayed history may itself contain Markdown in lists and quotes.
    const head = line.replace(/^(?:[ \t]*(?:>[ \t]?|(?:[-+*]|\d{1,9}[.)])[ \t]+))*/, '').trimStart();
    const run = /^(?:`{3,}|~{3,})/.exec(head)?.[0];
    if (fence) {
      if (run && run[0] === fence[0] && run.length >= fence.length && !head.slice(run.length).trim()) fence = '';
      continue;
    }
    if (!comment && run && (run[0] === '~' || !head.slice(run.length).includes('`'))) {
      fence = run;
      continue;
    }
    let col = 0;
    while (col < line.length) {
      if (comment) {
        const end = line.indexOf('-->', col);
        if (end < 0) break;
        comment = false; col = end + 3;
      }
      tokens.lastIndex = col;
      const token = tokens.exec(line);
      if (!token) break;
      col = tokens.lastIndex;
      if (token[0] === '<!--') comment = true;
      else if (token[0][0] === '`') {
        ticks.lastIndex = col;
        for (let match; (match = ticks.exec(line));) {
          if (match[0].length === token[0].length) { col = ticks.lastIndex; break; }
        }
      } else if (token[1].toLowerCase() === 'details') {
        if (token[0].startsWith('</')) {
          if (!depth) return null;
          if (--depth === 0) return { row, col };
        } else depth++;
      }
    }
  }
  return null;
}

// markdown-blocks tracks structure. Recover literal text for opaque blocks using its
// line boundaries, never treating fenced code or a saved historical record as a live decision.
function content(kids, lines, end, ancestors = []) {
  const nodes = [];
  const lineOf = n => withoutContainers(lines[n - 1] || '', n, ancestors);
  const range = (from, to) => lines.slice(from - 1, to).map((_, i) => lineOf(from + i)).join('\n').trimEnd();
  const endOf = i => kids[i + 1] ? kids[i + 1].line - 1 : end;
  for (let i = 0; i < kids.length; i++) {
    const n = kids[i];
    const b = {t: n.t, line: n.line};
    if (n.t === 'html' || n.t === 'code') {
      const close = n.t === 'html' && /^<details(?=[\s/>]|$)/i.test(lineOf(n.line).trimStart())
        && historyClose(n.line, end, lineOf);
      if (close) {
        while (kids[i + 1] && kids[i + 1].line <= close.row) i++;
        const last = lineOf(close.row);
        b.raw = [range(n.line, close.row - 1), last.slice(0, close.col)].filter(Boolean).join('\n');
        nodes.push(b);
        const suffix = [last.slice(close.col), range(close.row + 1, endOf(i))].filter(Boolean);
        if (suffix.join('').trim()) nodes.push({t: 'para', lines: suffix, line: close.row});
        continue;
      }
      b.raw = range(n.line, endOf(i));
    } else if (n.t === 'heading') {
      Object.assign(b, {level: n.level, text: n.text, setext:n.setext, endLine: n.line + (n.setext ? n.lines.length : 0)});
    } else if (n.t === 'para') {
      b.lines = n.lines;
    } else if (n.kids) {
      if (n.t === 'item') b.marker = LIST_MARK.exec(lineOf(n.line))?.[0].trim() || '-';
      b.kids = content(n.kids, lines, endOf(i), [...ancestors, n]);
    }
    nodes.push(b);
  }
  return nodes;
}

function decisions(nodes, L, technology) {
  const found = [];
  function visit(blocks) {
    for (const b of blocks) {
      if (b.t !== 'item') continue;
      const p = b.kids[0];
      if (p?.t === 'para' && isChange(p.lines[0])) continue;
      const pending = technology?.get(b)?.pending;
      if (p?.t === 'para' && L.tbd.test(p.lines[0])) {
        // Keep the panel's complete text independent of the fields used by diagrams and counts.
        const text = inlineText(p.lines.join(' ')).replace(L.tbd, '');
        const boundary = decisionTrigger.exec(text);
        const what = boundary ? text.slice(0, boundary.index) : text.replace(/\.$/u, '');
        const when = boundary ? text.slice(boundary.index + boundary[0].length) : '';
        found.push({text, what, when, line: b.line, open: true});
      } else if (pending) {
        found.push({...pending, text: inlineText(p.lines.join(' '))});
      }
      visit(b.kids);
    }
  }
  visit(nodes);
  return found;
}

// Give the existing plan reader just the current fields. It validates the
// status and step sequence once for both screen and print.
function currentSteps(blocks) {
  function current(nodes) {
    return nodes.filter(n => !(n.t === 'item' && isChange(n.kids[0]?.lines?.[0] || '')))
      .map(n => n.kids ? {...n, kids:current(n.kids)} : n);
  }
  try { return readPlan(current(blocks)).steps; } catch { return []; }
}

function readDoc(source, id, file) {
  const lines = source.split(/\r?\n/);
  const raw = blocks(source).kids;
  const nodes = content(raw, lines, lines.length);
  const steps = id === 'plan' ? currentSteps(nodes) : null;
  const h = nodes.findIndex(b => b.t === 'heading' && b.level <= 2);
  const title = nodes[h]?.level === 1 ? nodes[h].text : '';
  const stamp = nodes[h + 1]?.t === 'quote' ? nodes[h + 1]?.kids[0]?.lines?.[0] || '' : '';
  const typeName = title.split(/[:：]/, 1)[0];
  const ar = language.ar.stamp.test(stamp) || (!language.en.stamp.test(stamp) && /[\u0600-\u06ff]/.test(typeName));
  const L = language[ar ? 'ar' : 'en'];
  let version = '';
  if (title) {
    const q = nodes[h + 1];
    const p = q?.kids?.[0];
    if (q?.t === 'quote' && q.line === nodes[h].endLine + 1 && q.kids.length === 1 &&
        p.t === 'para' && p.lines.length === 1 && L.stamp.test(p.lines[0])) version = p.lines[0];
    nodes.splice(h, version ? 2 : 1);
  }
  const sections = [];
  for (const b of nodes) {
    if (b.t === 'heading' && b.level === 2) sections.push({title: b.text, blocks: []});
    else {
      if (!sections.length) sections.push({title: '', blocks: []});
      sections.at(-1).blocks.push(b);
    }
  }
  const doc = {id, file, title, version, source, sections, ar};
  if (steps) doc.steps = steps;
  if (id === 'trd') doc.trd = trdSections(doc);
  doc.openItems = decisions(nodes, L, doc.trd?.sections.states);
  return doc;
}

function renderBlocks(bs, prose = inline, history = text => '<p class="change">' + esc(text) + '</p>') {
  const html = [];
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i];
    if (b.t === 'para') {
      const t = table(b.lines);
      if (t) {
        const row = (r, tag) => '<tr>' + r.map(c => '<' + tag + '>' + esc(c) + '</' + tag + '>').join('') + '</tr>';
        html.push('<div class="table-wrap"><table><thead>' + row(t.head, 'th') + '</thead><tbody>' +
          t.rows.map(r => row(r, 'td')).join('') + '</tbody></table></div>');
      } else {
        const text = b.lines.join(' ');
        html.push(isChange(text) ? history(text) : '<p>' + prose(text) + '</p>');
      }
    } else if (b.t === 'heading') {
      const tag = 'h' + Math.max(2, b.level);
      html.push('<' + tag + '>' + prose(b.text) + '</' + tag + '>');
    } else if (b.t === 'item') {
      const ordered = /^\d/.test(b.marker);
      const tag = ordered ? 'ol' : 'ul';
      let list = '<' + tag + '>';
      for (;;) {
        const item = bs[i];
        const value = ordered ? ' value="' + parseInt(item.marker, 10) + '"' : '';
        list += '<li' + value + '>' + renderBlocks(item.kids, prose, history) + '</li>';
        if (bs[i + 1]?.t !== 'item' || /^\d/.test(bs[i + 1].marker) !== ordered) break;
        i++;
      }
      html.push(list + '</' + tag + '>');
    } else if (b.t === 'quote') html.push('<blockquote>' + renderBlocks(b.kids, prose, history) + '</blockquote>');
    else if (b.t === 'hr') html.push('<hr>');
    else html.push('<pre><code>' + esc(b.raw) + '</code></pre>');
  }
  return html.join('\n');
}

module.exports = { esc, inline, inlineText, table, readDoc, renderBlocks };
