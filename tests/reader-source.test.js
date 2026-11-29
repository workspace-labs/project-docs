'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readProject, render } = require('../skills/project-docs/scripts/read-page');
const { readDoc, table } = require('../skills/project-docs/scripts/reader-markdown');
const { blocks } = require('../skills/project-docs/scripts/markdown-blocks');

const files = ['prd', 'trd', 'design', 'data', 'security', 'handover', 'plan'];
const developer = ['trd', 'design', 'data', 'security'];
const examples = path.join(__dirname, '../skills/project-docs/examples');
const fixtures = path.join(__dirname, 'fixtures');
const directories = folder => fs.readdirSync(folder, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
const projects = directories(examples).map(name => ({ name, ...readProject(path.join(examples, name)) }));
for (const dir of directories(fixtures)) {
  const docs = [];
  for (const id of files) {
    const file = id === 'design' ? 'DESIGN.md' : id + '.md';
    const sourcePath = path.join(fixtures, dir, file);
    if (fs.existsSync(sourcePath)) docs.push(readDoc(fs.readFileSync(sourcePath, 'utf8'), id, file));
  }
  if (docs.length) projects.push({ name: dir, docs });
}

const sampleHistory = 'Changed 2026-11-08: pending → agreed, because Pat confirmed.';
const sampleSources = {
  prd: '## What it must do\n- **M1.** Look up a visit.\n  - Check: Find the visit.\n  - ' + sampleHistory
    + '\n## Who decides\n- TBD: Visit rules. Decided when Pat signs.\n  - ' + sampleHistory,
  trd: '## Where it lives\n- Clinic server, because the clinic owns it.\n  - ' + sampleHistory
    + '\n## Running cost\n- Server: 8 USD a month.\n  - ' + sampleHistory
    + '\n- Each month: 8 USD a month.',
  handover: '## Who receives it\n- The office.\n  - ' + sampleHistory,
};
const samples = Object.entries(sampleSources).map(([id, source]) => readDoc('# Document: Desk\n' + source, id, id + '.md'));
projects.push({ name: 'current fields', docs: samples });

// Compare the complete page, including every diagram, paper row, decision and plan step.
// Permit substitution only in a complete text node. Clipping a note or putting part of it
// into another cell, title or attribute then changes bytes outside the allowed text.
function historyMask(html, value) {
  const escaped = value.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return html.replaceAll('<p class="change">' + escaped + '</p>', '<p class="change">{history}</p>')
    .replaceAll('<span class="note-text">' + escaped + '</span>', '<span class="note-text">{history}</span>');
}

test('History check: editing each source history line changes only the complete displayed note', () => {
  const variants = [
    'Changed 2026-11-29: TBD → "Cloud & backup", because the price is < 12 USD.',
    'تغيّر في اجتماع اليوم: **مسودة**، من بند إلى آخر؟ `نسخة`.',
  ];
  let checked = 0;
  for (const project of projects) {
    const original = render(project);
    for (const [i, doc] of project.docs.entries()) {
      const lines = doc.source.split(/\r?\n/);
      for (const [j, line] of lines.entries()) {
        const history = /^(\s*(?:[-+*] )?)((?:Changed |تغيّر في ).*)$/u.exec(line);
        if (!history) continue;
        for (const replacement of variants) {
          const updated = lines.slice();
          updated[j] = history[1] + replacement;
          const docs = project.docs.slice();
          docs[i] = readDoc(updated.join('\n'), doc.id, doc.file);
          const location = project.name + '/' + doc.file + ':' + (j + 1);
          const result = render({ ...project, docs });
          if (!developer.includes(doc.id)) {
            // Client documents have no sheet; their history never changes the developer page.
            assert.ok(result === original, location + ' a client document history changed the page');
            continue;
          }
          const article = result.split(' id="' + doc.id + '" lang=')[1].split('</article>')[0];
          const [screen, paper] = article.split('<div class="print-sheet">');
          assert.ok(historyMask(screen, replacement) !== screen, location + ' missing whole note on screen');
          // Only one line was edited, including when two entries use the same wording.
          const masked = historyMask(original, history[2]);
          const newPage = historyMask(historyMask(result, replacement), history[2]);
          assert.ok(newPage === masked, location + ' changed outside the history text');
        }
        checked++;
      }
    }
  }
  assert.ok(checked > 0);
});

function sourceTables(source) {
  const found = [];
  function visit(node) {
    if (node.t === 'para') {
      const result = table(node.lines);
      if (result) found.push([result.head, ...result.rows]);
    }
    if (node.kids) node.kids.forEach(visit);
  }
  visit(blocks(source));
  return found;
}

const entities = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' };
function renderedTables(html) {
  // A TRD source table can be nested in a generated technology row. Read the inner table.
  return [...html.matchAll(/<table\b[^>]*>((?:(?!<table\b)[\s\S])*?)<\/table>/gu)].map(([, body]) =>
    [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gu)].map(([, row]) =>
      [...row.matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gu)].map(([, , cell]) => ({
        text: cell.replace(/<[^>]+>/gu, '').replace(/&(?:amp|lt|gt|quot);/gu, entity => entities[entity]),
        emphasis: /<(?:strong|b|em|i)(?:\s|>)/u.test(cell.replace(/<i class="colour-chip"[^>]*><\/i>/gu, '')),
      }))));
}

function sameRow(cells, source) {
  return cells.length === source.length && cells.every((cell, i) => !cell.emphasis && cell.text === source[i]);
}

test('Literal check: source table headers and cells retain every character on screen and paper', () => {
  const sections = ['What it must do', 'Running cost', 'Colors', 'Sheets', 'Personal data', 'Restore', 'Steps'];
  const compactTables = [];
  for (const [i, id] of files.entries()) {
    // An entry short enough to print, including formatted text, an escaped pipe, code and internal spaces.
    const source = ['# Document: Desk', '## ' + sections[i], '| Color | **Used for** |', '|---|---|',
      '| #123456 | **one**  `a\\|b` _ج_ |'].join('\n');
    compactTables.push(readDoc(source, id, id + '.md'));
  }
  for (const project of [...projects, { name: 'compact tables', docs: compactTables }]) {
    for (const doc of project.docs) {
      if (!developer.includes(doc.id)) continue; // Client documents keep their own approved look.
      const sources = sourceTables(doc.source);
      if (!sources.length) continue;
      const [screen, paper] = render({ docs: [doc] }).split('<div class="print-sheet">');
      const shown = renderedTables(screen), printed = renderedTables(paper);
      const location = project.name + '/' + doc.file;
      for (const source of sources) {
        assert.ok(shown.some(rows => rows.length === source.length && rows.every((row, i) => sameRow(row, source[i]))),
          location + ' screen table differs from ' + source[0].join(' | '));
        const matching = printed.filter(rows => sameRow(rows[0], source[0]));
        if (project.docs === compactTables) assert.ok(matching.length, location + ' the short source table must fit on paper');
        for (const rows of matching) {
          // Identically headed tables can describe different sheets. Each retained row must match one original row.
          const candidates = sources.filter(t => sameRow(rows[0], t[0])).flatMap(t => t.slice(1));
          for (const row of rows.slice(1)) assert.ok(candidates.some(candidate => sameRow(row, candidate)), location + ' paper row differs');
        }
      }
    }
  }
});
