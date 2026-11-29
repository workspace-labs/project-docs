'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const md = require('../skills/project-docs/scripts/reader-markdown');
const { renderDocument } = require('../skills/project-docs/scripts/reader-sections');

function fixture(id, example = 'cedar-clinic') {
  const file = id === 'design' ? 'DESIGN.md' : 'docs/' + id + '.md';
  return fs.readFileSync(path.join(__dirname, '../skills/project-docs/examples', example, file), 'utf8');
}
function view(id, source, options = {}) {
  const doc = md.readDoc(source, id, id + '.md');
  return renderDocument(doc, { ...md, ar: doc.ar, box: (t, html) => '<section><h2>' + md.inline(t) + '</h2>' + html + '</section>', ...options });
}
for (const ar of [false, true]) {
  const example = ar ? 'cedar-clinic-ar' : 'cedar-clinic';
  test(example + ' shows each data table, its tagged columns, and all four declared links', () => {
    const { body, extras } = view('data', fixture('data', example));
    const svg = body.match(/<svg[^]*?<\/svg>/)[0];
    assert.equal((svg.match(/<rect /g) || []).length, 5);
    assert.equal((svg.match(/class="sheet-edge"/g) || []).length, 4);
    assert.equal((body.match(/<table>/g) || []).length, 5);
    assert.match(svg, /sign_in_code_hash 🔐/);
    assert.match(svg, /phone 🔒/);
    assert.match(svg, /audit_events.actor_id → staff.id/);
    assert.match(svg, /visits.patient_id → patients.id/);
    assert.doesNotMatch(svg, /microsoft_account_id →/);
    assert.match(extras, /<dd>5<\/dd>.*<dd>10<\/dd>.*<dd>1<\/dd>/);
    assert.ok(extras.includes(ar ? 'إذا ضاعت هذه النسخة' : 'If this copy is lost'));
  });
  test(example + ' uses the personal-data table, real incident order and service counts', () => {
    const { body, extras } = view('security', fixture('security', example));
    const table = body.match(/<table[^>]*personal-table[^]*?<\/table>/)[0];
    assert.equal(table.match(/<tbody>([^]*)<\/tbody>/)[1].match(/<tr>/g).length, 11);
    // The incident steps now sit in the title block, numbered 1 → 2 → 3.
    const steps = extras.match(/<ol class="incident-steps">([^]*)<\/ol>/)[1];
    const labels = ar ? ['أخبر أولًا', 'افعل أولًا', 'أخبر المتأثرين'] : ['Tell first', 'Do first', 'Tell the people affected'];
    assert.deepEqual(Array.from(steps.matchAll(/<li><b>([^<]+):<\/b>/g), m => m[1]), labels);
    assert.match(extras, /<dd>10<\/dd>.*<dd>1<\/dd>.*<dd>2<\/dd>/);
    assert.ok(table.includes(ar ? 'تُحفظ نسخة مشفّرة فقط.</td><td></td>' : 'only a scrambled copy is saved.</td><td></td>'));
  });
  test(example + ' plan agrees with the plan board, and the board link requires a file', () => {
    const source = fixture('plan', example);
    const { body, extras } = view('plan', source, { hasPlanPage: true });
    assert.equal(body.match(/class="step-state state-/g).length, 18);
    assert.match(extras, /<dd>2<\/dd>.*<dd>1<\/dd>.*<dd>1<\/dd>.*<dd>14<\/dd>/);
    assert.match(extras, /href="plan.html"/);
    assert.doesNotMatch(view('plan', source).extras, /href=/);
  });
  test(example + ' requirements include checks, risk marks and the handover recipient', () => {
    const { body } = view('prd', fixture('prd', example));
    assert.match(body, /must-table/);
    assert.match(body, /<td>M1\.<\/td>/);
    assert.ok(body.includes(ar ? 'الفحص: احجز' : 'Check: book'));
    assert.match(body, /reader-risk/);
    const handover = view('handover', fixture('handover', example));
    assert.ok(handover.extras.includes(ar ? 'يستلمه مدير العيادة' : 'The clinic manager receives it'));
  });
  test(example + ' design sheet uses the named colours, font families and ready values', () => {
    const { body } = view('design', fixture('design', example));
    assert.equal(body.match(/class="colour-chip"/g).length, 16);
    assert.ok(body.includes('background-color:#1F6B4A'));
    assert.ok(body.includes(ar ? 'font-family:&quot;ReaderNaskh&quot;' : 'font-family:&quot;Noto Naskh Arabic&quot;'));
    assert.match(body, /--font-heading/);
  });
}
test('an unresolved link leaves the actual sheet tables visible without a guessed data diagram', () => {
  const source = fixture('data').replace('REFERENCES patients(id)', 'REFERENCES missing_table(id)');
  const { body } = view('data', source);
  assert.doesNotMatch(body, /sheets-diagram/);
  assert.match(body, /missing_table/);
  assert.equal((body.match(/<table>/g) || []).length, 5);
  const contradiction = fixture('data').replace('one Patient and one Doctor.', 'one Missing and one Doctor.');
  assert.doesNotMatch(view('data', contradiction).body, /sheets-diagram/);
});
test('the schema diagram can use explicit prose when the project has no ready SQL yet', () => {
  const tab = name => '| Column | Mark |\n|--|--|\n| id | – |\n' + (name ? '| ' + name + ' | 🔒 personal |\n' : '');
  const source = '# Data: Books\n## Sheets\n### Books (books)\n' + tab()
    + '\n### Loans (loans)\n' + tab('book_id') + '\n## How the sheets link\n- Each Loan belongs to one Book.';
  const { body } = view('data', source);
  assert.match(body, /loans.book_id → books.id/);
  assert.doesNotMatch(view('data', source.replace('one Book.', 'one unknown Book.')).body, /sheets-diagram/);
});
test('an unknown plan status or altered incident order falls back to the words that were written', () => {
  const source = fixture('plan', 'study-timer').replace('**Status:** not started', '**Status:** in the queue');
  const plan = view('plan', source);
  assert.ok(plan.body.includes('in the queue'));
  assert.doesNotMatch(plan.body, /steps-table/);
  assert.doesNotMatch(plan.extras, /<dd>/);
  const incident = fixture('security').replace('**Tell first:**', '**Later:**');
  const security = view('security', incident);
  assert.doesNotMatch(security.body, /incident-steps/);
  assert.match(security.body, /Later:/);
  assert.match(view('security', fixture('security', 'study-timer')).extras, /Outside services<\/dt><dd>0<\/dd>/);
});

test('only the named bundled specimen fonts and their licences accompany the offline page', () => {
  const { designFontCss } = require('../skills/project-docs/scripts/reader-design');
  const doc = md.readDoc(fixture('design'), 'design', 'DESIGN.md');
  const css = designFontCss(doc);
  assert.match(css, /@font-face\{font-family:"Lora";src:url\(data:font\/ttf;base64,/);
  assert.match(css, /PlusJakartaSans-OFL.txt/);
  assert.doesNotMatch(css, /Bricolage|https?:|@import|font-weight:700/);
  assert.equal(designFontCss(md.readDoc(fixture('design', 'cedar-clinic-ar'), 'design', 'DESIGN.md')), '');
});

test('security summaries count marks in a Markdown table by field and mark column', () => {
  const render = require('../skills/project-docs/scripts/read-page').render;
  for (const ar of [false, true]) {
    const title = ar ? '# الأمان: عيادة\n## البيانات الشخصية' : '# Security: Clinic\n## Personal data';
    const headers = ar ? '| العلامة | من يراه | العمود |' : '| Mark | Who sees it | Column |';
    const rows = ['| 🔒 | 🔐 | patients.phone |', '| 🔐 | — | accounts.secret |'];
    const html = markRows => render({docs:[md.readDoc([title, headers, '|---|---|---|', ...markRows].join('\n'), 'security', 'docs/security.md')]});
    const label = ar ? 'حقول موسومة شخصية' : 'Marked personal fields';
    const secret = ar ? 'حقول موسومة سرية' : 'Marked secret fields';
    for (const part of html(rows).split('<div class="print-sheet">')) {
      for (const key of [label, secret]) assert.ok(part.includes(key + '</dt><dd>1</dd>'));
    }
    for (const bad of ['| unclear | 🔒 | other.field |', '| 🔒 | — | accounts.secret |']) {
      const page = html([...rows, bad]);
      assert.ok(page.includes('patients.phone'));
      assert.ok(!page.includes(label) && !page.includes(secret));
    }
  }
});

test('unstructured personal data retains the source without invented totals', () => {
  const source = '# Security: Clinic\n## Personal data\n- **patients.name** (🔒 personal): the clerk.\n- Other fields still need classification.';
  const {body, extras} = view('security', source);
  assert.match(body, /Other fields still need classification/);
  assert.doesNotMatch(extras, /Marked personal|Marked secret/);
  const none = view('security', fixture('security', 'study-timer'));
  assert.match(none.extras, /Marked personal fields<\/dt><dd>0<\/dd>.*Marked secret fields<\/dt><dd>0<\/dd>/);
});
