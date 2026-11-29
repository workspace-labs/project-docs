'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const md = require('../skills/project-docs/scripts/reader-markdown');
const { renderData } = require('../skills/project-docs/scripts/reader-data');
const { renderPrint } = require('../skills/project-docs/scripts/reader-print');

function source(ar = false) {
  return fs.readFileSync(path.join(__dirname, '../skills/project-docs/examples',
    ar ? 'cedar-clinic-ar' : 'cedar-clinic', 'docs/data.md'), 'utf8');
}

function views(markdown) {
  const doc = md.readDoc(markdown, 'data', 'docs/data.md');
  const ctx = { ...md, ar: doc.ar, box: (title, content) => '<section>' + content + '</section>' };
  const screen = renderData(doc, ctx);
  const paper = renderPrint(doc, ctx, { ...screen, name: 'Data', project: doc.title, lead: '' });
  return [screen.body, paper];
}

const pairs = [
  'visits.patient_id → patients.id', 'visits.doctor_id → doctors.id',
  'audit_events.actor_id → staff.id', 'audit_events.visit_id → visits.id',
];

for (const ar of [false, true]) {
  test((ar ? 'Arabic' : 'English') + ' Cedar exposes the directed field pairs in the screen and paper figure', () => {
    for (const html of views(source(ar))) {
      const figure = html.match(/<figure class="schema-figure">([\s\S]*?)<\/figure>/u)[1];
      const caption = figure.match(/<figcaption>([\s\S]*?)<\/figcaption>/u)[1];
      assert.ok(caption.includes(ar ? 'الحقل المُشار إليه' : 'referenced field'));
      assert.deepEqual([...caption.matchAll(/<bdi dir="ltr">([^<]*)<\/bdi>/gu)].map(match => match[1]), pairs);
      assert.equal((figure.match(/class="sheet-arrow"/gu) || []).length, pairs.length);
      assert.doesNotMatch(caption, /microsoft_account_id/u);

      // Each path starts and ends at the row containing its named field.
      const columns = new Map();
      for (const box of figure.matchAll(/<g><rect[^>]*\/><text class="sheet-label"[^>]*>[^<]*\((\w+)\)<\/text>(.*?)<\/g>/gu)) {
        for (const field of box[2].matchAll(/class="sheet-field" text-anchor="(?:end|start)" x="(\d+(?:\.\d+)?)" y="(\d+)">(\w+)/gu)) {
          columns.set(box[1] + '.' + field[3], { x:Number(field[1]), y:Number(field[2]) });
        }
      }
      const rails = [...figure.matchAll(/<title>([\w.]+) → ([\w.]+)<\/title><path class="sheet-edge" d="M(\d+) (\d+)H\d+V(\d+)H(\d+)"/gu)];
      assert.equal(rails.length, pairs.length);
      for (const [, from, to, x1, y1, y2, x2] of rails) {
        for (const [field, x, y] of [[from, x1, y1], [to, x2, y2]]) {
          const position = columns.get(field);
          assert.ok(Math.abs(position.y - Number(y)) < 8, field + ' row');
          const gap = ar ? Number(x) - position.x : position.x - Number(x);
          assert.ok(gap > 0 && gap <= 8, field + ' label');
        }
      }
    }
  });

  test((ar ? 'Arabic' : 'English') + ' conflicting or unknown prose falls back to the source even with valid SQL', () => {
    const positive = ar ? 'كل موعد يخص مريضًا واحدًا وطبيبًا واحدًا.' : 'Each Visit belongs to one Patient and one Doctor.';
    const denial = ar ? 'كل موعد يخص موظفًا واحدًا فقط، ولا يرتبط بالمريض أو الطبيب.' : 'A visit has no link to either a patient or a doctor.';
    const other = ar ? 'كل موعد يخص موظفًا واحدًا.' : 'Each Visit points at one Staff row.';
    for (const value of [denial, other]) {
      const [screen, paper] = views(source(ar).replace(positive, value));
      assert.doesNotMatch(screen, /schema-figure/u);
      assert.doesNotMatch(paper, /schema-figure/u);
      assert.ok(screen.includes(value));
      assert.equal((screen.match(/<table>/gu) || []).length, 5);
    }
  });
}

test('opposite arrow spellings resolve to the same directed fields without SQL', () => {
  const only = source().split('## How the sheets link')[0] + '## How the sheets link\n- ';
  for (const line of ['patients.id ← visits.patient_id', 'visits.patient_id → patients.id']) {
    const [screen] = views(only + line);
    assert.ok(screen.includes('<bdi dir="ltr">' + pairs[0] + '</bdi>'));
    assert.doesNotMatch(screen, /<bdi dir="ltr">patients.id →/u);
  }
  const [conflict] = views(only + 'patients.id ← visits.patient_id\n- visits.patient_id → doctors.id');
  assert.doesNotMatch(conflict, /schema-figure/u);
  assert.match(conflict, /visits.patient_id → doctors.id/u);
});

test('only active column constraints are evidence for a relationship', () => {
  for (const decoration of [
    '/* external directory ID; no REFERENCES staff(id) */',
    '/* outer /* REFERENCES visits(id) */ still no REFERENCES staff(id) */',
    "DEFAULT 'literal -- /* REFERENCES staff(id) */ it''s text'",
  ]) {
    const src = source().replace('microsoft_account_id text NOT NULL UNIQUE,', 'microsoft_account_id text NOT NULL UNIQUE ' + decoration + ',');
    for (const html of views(src)) {
      assert.equal((html.match(/class="sheet-arrow"/gu) || []).length, 4);
      assert.doesNotMatch(html, /microsoft_account_id → staff.id/u);
    }
  }
});

test('disputed, unsupported and contradictory constraints preserve the original tables without an arrow', () => {
  const prefix = 'patient_id       bigint NOT NULL ';
  const unchanged = prefix + 'REFERENCES patients(id),';
  for (const src of [
    source().replace(unchanged, prefix + '/* REFERENCES patients(id) */,'),
    source().replace(unchanged, prefix + ', -- REFERENCES patients(id)'),
    source().replace(unchanged, prefix + "DEFAULT 'REFERENCES patients(id)',"),
    source().replace(unchanged, prefix + '/* unclosed comment REFERENCES patients(id),'),
    source().replace(unchanged, prefix + 'REFERENCES doctors(id),'),
    source().replace('microsoft_account_id text NOT NULL UNIQUE,', 'microsoft_account_id bigint REFERENCES staff(id),'),
    source() + '\n## How the sheets link\n- None: there are no references.\n',
  ]) {
    const [screen, paper] = views(src);
    assert.doesNotMatch(screen + paper, /class="schema-figure"/u);
    assert.equal((screen.match(/<table>/gu) || []).length, 5);
  }
});

test('large sheet names wrap and long field identifiers have a visible key beside the SVG', () => {
  const field = 'WW_WIDE'.repeat(30);
  const name = 'Patient directory for ' + 'regional offices '.repeat(9) + '(patients)';
  const [screen] = views(source().replaceAll('full_name', field).replace('Patients (patients)', name));
  const figure = screen.match(/<figure class="schema-figure">([\s\S]*?)<\/figure>/u)[1];
  const firstSheet = figure.match(/<g><rect[\s\S]*?<\/g>/u)[0];
  const titles = [...firstSheet.matchAll(/<text class="sheet-label"[^>]*>([^<]+)<\/text>/gu)].map(m => m[1]);
  assert.ok(titles.length > 1);
  assert.equal(titles.join(' '), name);
  assert.match(firstSheet, /Key 1<\/text>/u);
  assert.ok(figure.includes('<b>Key 1</b> · ' + field + ' 🔒'));
});

test('a prose-only sheet declaration needs exactly one documented field pair and no ready block', () => {
  const sample = '# Data: Library\n## Sheets\n### Books (books)\n| Column | Mark |\n|---|---|\n| id | – |'
    + '\n### Loans (loans)\n| Column | Mark |\n|---|---|\n| id | – |\n| book_id | – |'
    + '\n## How the sheets link\n- Each Loan belongs to one Book.';
  for (const html of views(sample)) assert.match(html, /loans.book_id → books.id/u);
  for (const ambiguous of [
    sample.replace('| book_id | – |', '| book_id | – |\n| books_id | – |'),
    sample.replace('### Books (books)\n| Column | Mark |\n|---|---|\n| id |', '### Books (books)\n| Column | Mark |\n|---|---|\n| isbn |'),
    sample + '\n## Ready block\nThe database choice is still open.',
    sample + '\n## Ready block\n```sql\n/* all constraints are inactive */\n```',
  ]) {
    for (const html of views(ambiguous)) assert.doesNotMatch(html, /class="schema-figure"/u);
  }
});
