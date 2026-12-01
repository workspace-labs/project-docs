'use strict';

// The drawing is a second view of the tables. Keep incomplete tables and
// unrecognised relationships readable in the document without guessing a graph.
const { certain } = require('./reader-certainty');
const { isChange } = require('./reader-change');
const { activeSql } = require('./reader-sql');
const { groupHeadings, itemText, sectionNamed, facts } = require('./reader-fields');
const { relationship, language } = require('./reader-language');

function readSheets(section, ctx) {
  if (!section) return null;
  const { groups, before } = groupHeadings(section.blocks);
  if (!groups.length || before.some(b => b.t === 'heading')) return null;
  const sheets = [];
  for (const group of groups) {
    const name = /^(.*?)\s+\(([\w]+)\)$/.exec(group.title);
    const tables = group.blocks.filter(b => b.t === 'para').map(b => ctx.table(b.lines)).filter(Boolean);
    const columnTable = tables.filter(t => t.head.includes(ctx.ar ? 'العمود' : 'Column') && t.head.includes(ctx.ar ? 'العلامة' : 'Mark'));
    if (!name || columnTable.length !== 1 || !columnTable[0].rows.length) return null;
    const { head, rows } = columnTable[0];
    const columns = rows.map(row => ({
      name: row[head.indexOf(ctx.ar ? 'العمود' : 'Column')].replace(/^`([^`]+)`$/, '$1'),
      mark: row[head.indexOf(ctx.ar ? 'العلامة' : 'Mark')],
    }));
    if (columns.some(c => !c.name) || new Set(columns.map(c => c.name)).size !== columns.length) return null;
    sheets.push({ ...group, name: name[1], id: name[2], columns });
  }
  return new Set(sheets.map(s => s.id)).size === sheets.length ? sheets : null;
}

// Read only the simple, one-column-per-line CREATE TABLE form the Data
// reference shows. An external account identifier need not be a foreign key.
// Require every documented column to have a definition before using the map.
function sqlEdges(sheets, ready) {
  // The active Ready section in data.md consists of exactly one fence.
  // A paragraph plus SQL, whatever the paragraph says, is a different form.
  if (ready?.blocks.length !== 1 || ready.blocks[0].t !== 'code') return null;
  const fenced = ready.blocks[0].raw.trimEnd().split('\n');
  if (!/^(?:`{3,}|~{3,})sql\s*$/i.test(fenced[0]) || !/^(?:`{3,}|~{3,})\s*$/.test(fenced.at(-1))) return null;
  const active = activeSql(fenced.slice(1, -1).join('\n'));
  if (active === null) return null;
  const lines = active.split('\n');
  const edges = [], definitions = new Map();
  let sheet = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const create = /^CREATE TABLE ([\w]+)\s*\($/i.exec(line);
    if (create) {
      if (sheet || definitions.has(create[1])) return null;
      sheet = sheets.find(s => s.id === create[1]);
      if (!sheet) return null;
      definitions.set(sheet.id, new Set());
      continue;
    }
    if (!sheet) {
      if (!/^CREATE (?:UNIQUE )?INDEX\b[^;]+;$/i.test(line)) return null;
      continue;
    }
    if (/^\);$/.test(line)) { sheet = null; continue; }
    const column = /^(\w+)\s+\S/.exec(line);
    if (!column || !sheet.columns.some(c => c.name === column[1]) || definitions.get(sheet.id).has(column[1])) return null;
    definitions.get(sheet.id).add(column[1]);
    if (/\bREFERENCES\b/i.test(line)) {
      // Match the supported column-constraint grammar as a whole. A word in
      // a default value, expression or unsupported dialect is never an edge.
      const target = /^\w+\s+\w+(?:\s+(?:NOT NULL|UNIQUE|PRIMARY KEY))*\s+REFERENCES\s+(\w+)\s*\(\s*(\w+)\s*\)(?:\s+ON (?:DELETE|UPDATE) (?:CASCADE|RESTRICT|SET NULL|NO ACTION))*,?$/i.exec(line);
      if (!target || !sheets.some(s => s.id === target[1] && s.columns.some(c => c.name === target[2]))) return null;
      edges.push({ from: sheet.id, key: column[1], to: target[1], column: target[2] });
    }
  }
  if (sheet || !sheets.every(s => definitions.get(s.id)?.size === s.columns.length)) return null;
  return edges;
}

// Recognise names written on the sheet, including the singular in an Arabic
// row description. An ambiguous name cannot corroborate a database reference.
function nameForms(name) {
  const words = name.toLowerCase().replace(/_/g, ' ').replace(/ًا/gu, '')
    .replace(/[\u064b-\u065f]/gu, '').split(/\s+/u);
  const clean = words.map(w => w.replace(/^ال/u, '')).join(' ');
  const singular = words.map(w => w.replace(/^ال/u, '').replace(/s$/u, '')
    .replace(/(?:ون|ين)$/u, '').replace(/^أ(.)(.)ا(.)$/u, '$1$2$3')).join(' ');
  return [clean, singular];
}

function declaredEdges(sheets, line, sql) {
  const explicit = relationship.fields.exec(line);
  if (explicit) {
    const [, a, fieldA, direction, b, fieldB] = explicit;
    if (![[a, fieldA], [b, fieldB]].every(([table, field]) =>
      sheets.some(s => s.id === table && s.columns.some(c => c.name === field)))) return null;
    return [direction === '←' ? { from:b, key:fieldB, to:a, column:fieldA } : { from:a, key:fieldA, to:b, column:fieldB }];
  }

  const find = value => {
    const names = nameForms(value);
    const matches = sheets.filter(s => {
      const row = s.blocks.find(b => b.t === 'para')?.lines[0] || '';
      const rowName = /^الصف الواحد هو (\S+)/u.exec(row)?.[1];
      return [s.id, s.name, rowName].filter(Boolean).flatMap(nameForms).some(alias => names.includes(alias));
    });
    return matches.length === 1 && matches[0];
  };
  const relation = relationship.phrases.reduce((match, pattern) => match || pattern.exec(line), null);
  if (!relation) return undefined;
  const source = find(relation[1]);
  if (!source) return null;
  const edges = [];
  for (const phrase of relation[2].replace(/ واحدًا(?= |$)/gu, '').split(/ and | و/iu)) {
    const target = find(phrase.replace(/^one | row$/giu, ''));
    if (!target) return null;
    // An FK such as actor_id is not necessarily named after the referenced table.
    let matches;
    if (sql !== null) {
      matches = sql.filter(e => e.from === source.id && e.to === target.id);
    } else {
      // Before a ready block exists, an explicit sheet-level declaration
      // can use one matching documented <sheet>_id and the target's id.
      if (!target.columns.some(column => column.name === 'id')) return null;
      matches = source.columns.filter(column => column.name.endsWith('_id') && find(column.name.slice(0, -3)) === target)
        .map(column => ({ from: source.id, key: column.name, to: target.id, column: 'id' }));
    }
    if (matches.length !== 1) return null;
    edges.push(matches[0]);
  }
  return edges;
}

function readEdges(sheets, links, ready, tbd) {
  const sql = sqlEdges(sheets, ready);
  if (ready && sql === null) return null;
  if (!links?.blocks.length) return certain([sql]);
  const edges = [];
  let none = false;
  for (const block of links.blocks) {
    const line = itemText(block) || (block.t === 'para' && block.lines.join(' '));
    if (!line || isChange(line)) continue;
    // Even a settled TBD has no current relationship fields to draw.
    if (block.t === 'item' && tbd.test(line)) return null;
    if (/^(?:None|لا شيء)(?:[.:]|$)/u.test(line)) { none = true; continue; }
    for (const sentence of line.replace(/\.$/u, '').split(/\.\s+|[;؛]\s*/u)) {
      const declared = declaredEdges(sheets, sentence, sql);
      // Free prose has no effect. A recognized declaration whose fields
      // cannot be resolved is a conflict, even if other lines do resolve.
      if (declared === undefined) continue;
      if (!declared || (block.t === 'item' && block.kids.length !== 1)) return null;
      for (const edge of declared) {
        const same = e => e.from === edge.from && e.key === edge.key;
        const matches = e => same(e) && e.to === edge.to && e.column === edge.column;
        if ((sql && !sql.some(matches)) || edges.some(e => same(e) && !matches(e))) return null;
        if (!edges.some(matches)) edges.push(edge);
      }
    }
  }
  if (none) return !edges.length && !sql?.length ? [] : null;
  const signature = set => set.map(e => [e.from, e.key, e.to, e.column].join('.')).sort().join('|');
  return certain(sql ? [sql, edges] : [edges.length ? edges : null], { key: signature });
}

const { advance, wrapLabel, lengthAttributes } = require('./reader-svg-label');

function drawSheets(sheets, edges, ctx) {
  const { ar, esc } = ctx;
  const title = ar ? 'الشكل ١ · الجداول وروابطها' : 'Fig. 1 · Sheets and their links';
  const fieldText = c => c.name + (c.mark.match(/🔒|🔐/u) ? ' ' + c.mark.match(/🔒|🔐/u)[0] : '');
  const cell = sheets.reduce((max, s) => s.columns.reduce((w, c) =>
    Math.max(w, Math.min(230, advance(fieldText(c), 13, true) + 24)), max), 160);
  const left = 18 + 10 * edges.length;
  const width = left + 3 * cell + 24;
  const descriptions = [];
  function linesFor(text, budget, size, mono) {
    const lines = wrapLabel(text, budget, size, 4, mono);
    if (lines) return lines;
    const key = (ar ? 'رقم ' : 'Key ') + (descriptions.length + 1);
    descriptions.push([key, text]);
    return [key];
  }
  const diagramX = x => ar ? width - x : x;
  let y = 8;
  // Give connected fields their own row at the rail. This keeps paths clear
  // of every label and places each arrowhead beside its destination field.
  const nodes = sheets.map(s => {
    const connected = s.columns.filter(c => edges.some(e =>
      (e.from === s.id && e.key === c.name) || (e.to === s.id && e.column === c.name)));
    const rows = Math.max(Math.ceil(s.columns.length / 3), connected.length);
    const fields = Array.from({ length:3 * rows });
    connected.forEach((c, row) => { fields[row * 3] = c; });
    const others = s.columns.filter(c => !connected.includes(c));
    for (let i = 0; i < fields.length && others.length; i++) {
      if (!fields[i]) fields[i] = others.shift();
    }
    const titleLines = linesFor(s.title, width - left - 40, 16, false);
    const fieldLines = fields.map(c => c && linesFor(fieldText(c), cell - 18, 13, true));
    const top = y, rowY = [];
    let height = 43 + 18 * (titleLines.length - 1);
    for (let row = 0; row < rows; row++) {
      rowY.push(top + height + 8);
      height += 23 + 16 * (Math.max(1, ...fieldLines.slice(row * 3, row * 3 + 3).map(lines => lines?.length || 0)) - 1);
    }
    y += height + 14;
    return { ...s, fields, top, height, titleLines, fieldLines, rowY };
  });
  function port(table, field) {
    const node = nodes.find(s => s.id === table);
    const index = node.fields.findIndex(c => c?.name === field);
    return node.rowY[Math.floor(index / 3)] - 4;
  }
  const lang = ar ? 'ar' : 'en';
  const label = [title, ...sheets.map(s => s.title), ...edges.map(e => e.from + '.' + e.key + relationship.references[lang] + e.to + '.' + e.column)].join('. ');
  const rails = edges.map((edge, i) => {
    const x = diagramX(left + 10), rail = diagramX(8 + i * 10);
    const a = port(edge.from, edge.key), b = port(edge.to, edge.column);
    const arrow = ar ? -6 : 6;
    return '<g><title>' + esc(edge.from + '.' + edge.key + relationship.arrow + edge.to + '.' + edge.column) + '</title>'
      + '<path class="sheet-edge" d="M' + x + ' ' + a + 'H' + rail + 'V' + b + 'H' + x + '"/>'
      + '<path class="sheet-arrow" d="M' + (x - arrow) + ' ' + (b - 4) + 'l' + arrow + ' 4 ' + (-arrow) + ' 4z"/></g>';
  }).join('');
  const boxes = nodes.map(n => {
    const fields = n.fields.map((column, index) => {
      if (!column) return '';
      const x = diagramX(left + 14 + (index % 3) * cell);
      const cy = n.rowY[Math.floor(index / 3)];
      return n.fieldLines[index].map((line, j) => '<text ' + lengthAttributes(line, 13, true) + ' class="sheet-field" text-anchor="'
        + (ar ? 'end' : 'start') + '" x="' + x + '" y="' + (cy + j * 16) + '">' + esc(line) + '</text>').join('');
    }).join('');
    return '<g><rect x="' + (ar ? 8 : left) + '" y="' + n.top + '" width="' + (width - left - 8) + '" height="' + n.height + '"/>'
      + n.titleLines.map((line, j) => '<text class="sheet-label" ' + lengthAttributes(line, 16) + ' x="' + diagramX(left + 14)
        + '" y="' + (n.top + 24 + j * 18) + '" direction="' + (ar ? 'rtl' : 'ltr') + '">' + esc(line) + '</text>').join('')
      + fields + '</g>';
  }).join('');
  const svg = '<svg class="sheets-diagram" role="img" direction="ltr" viewBox="0 0 ' + width + ' ' + y + '" aria-label="' + esc(label) + '">' + boxes + rails + '</svg>';
  const pairs = edges.map(e => '<li><bdi dir="ltr">' + esc(e.from + '.' + e.key + relationship.arrow + e.to + '.' + e.column) + '</bdi></li>').join('');
  const key = pairs ? '<div class="schema-key"><strong>' + relationship.caption[lang]
    + '</strong><ul class="schema-links">' + pairs + '</ul></div>' : '';
  const labelKey = descriptions.map(([key, name]) => '<div class="diagram-label-key"><b>' + esc(key) + '</b> · ' + esc(name) + '</div>').join('');
  return '<figure class="schema-figure"><div class="schema-scroll" tabindex="0" role="region" aria-label="' + title + '">'
    + svg + '</div><figcaption>' + title + key + labelKey + '</figcaption></figure>';
}

function readDataModel(doc, ctx) {
  const section = sectionNamed(doc, 'Sheets', 'الجداول');
  const links = sectionNamed(doc, 'How the sheets link', 'كيف ترتبط الجداول');
  const ready = sectionNamed(doc, 'Ready block', 'الكود الجاهز');
  const sheets = readSheets(section, ctx);
  const duplicated = [['Sheets', 'الجداول'], ['How the sheets link', 'كيف ترتبط الجداول'], ['Ready block', 'الكود الجاهز']]
    .some(names => doc.sections.filter(part => names.includes(part.title)).length > 1);
  const edges = certain([sheets && readEdges(sheets, links, ready, (doc.ar ? language.ar : language.en).tbd)], { conflict: duplicated });
  return { section, sheets, edges };
}

function renderData(doc, ctx) {
  const { ar, renderBlocks, box } = ctx;
  const { section, sheets, edges } = readDataModel(doc, ctx);
  const figure = edges && drawSheets(sheets, edges, ctx);
  let extras = '';
  if (sheets) {
    const columns = sheets.flatMap(s => s.columns);
    extras = facts([
      [ar ? 'عدد الجداول' : 'Sheets', sheets.length],
      [ar ? 'أعمدة شخصية' : 'Personal columns', columns.filter(c => c.mark.includes('🔒')).length],
      [ar ? 'أعمدة سرية' : 'Secret columns', columns.filter(c => c.mark.includes('🔐')).length],
    ], ctx);
  }
  const saves = sectionNamed(doc, 'What it saves', 'ما يحفظه');
  const loss = saves?.blocks.find(b => /^\*\*(If this copy is lost|إذا ضاعت هذه النسخة):\*\*/.test(itemText(b)));
  if (loss) extras += '<section class="reader-loss">' + renderBlocks([loss]) + '</section>';
  const content = doc.sections.map(s => {
    if (s !== section) return box(s.title, renderBlocks(s.blocks));
    const { before, groups } = groupHeadings(s.blocks);
    return box(s.title, renderBlocks(before)) + groups.map(g => box(g.title, renderBlocks(g.blocks))).join('');
  });
  return { body: (figure || '') + content.join(''), extras };
}
module.exports = { readDataModel, renderData };
