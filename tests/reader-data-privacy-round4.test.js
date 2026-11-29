'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readDoc } = require('../skills/project-docs/scripts/reader-markdown');
const { render } = require('../skills/project-docs/scripts/read-page');

function views(id, source) {
  const doc = readDoc(source, id, 'docs/' + id + '.md');
  const [screen, paper] = render({ docs: [doc] }).split('<div class="print-sheet">');
  return { screen, paper };
}

const sheets = [
  '# Data: Seed registry',
  '## Sheets',
  '### Owners (owners)', '| Column | Mark |', '|---|---|', '| id | – |',
  '### Baskets (baskets)', '| Column | Mark |', '|---|---|', '| id | – |', '| owner_id | – |',
  '## How the sheets link', '- Each Basket belongs to one Owner.',
].join('\n');
const sql = [
  '```sql', 'CREATE TABLE owners (', ' id bigint PRIMARY KEY', ');', 'CREATE TABLE baskets (',
  ' id bigint PRIMARY KEY,', ' owner_id bigint REFERENCES owners(id)', ');', '```',
].join('\n');
const pair = 'baskets.owner_id → owners.id';

test('O3 accepts a single active Ready fence and agreeing fixed link declarations', () => {
  for (const note of ['', '\n- Free note for the owner.', '\nThis prose says the SQL is only a proposal.']) {
    const { screen, paper } = views('data', sheets + note + '\n## Ready block\n' + sql);
    for (const html of [screen, paper]) assert.ok(html.includes('<title>' + pair + '</title>'));
    if (note) assert.ok(screen.includes(note.replace(/^\n(?:- )?/, '')));
  }
});

test('O3 extra contents in Ready, pending link declarations and mismatched pairs suppress the drawing', () => {
  const proposal = 'The SQL below is a proposed migration only. Today baskets.owner_id has no relationship to owners.id.';
  for (const [source, kept] of [
    [sheets + '\n## Ready block\n' + proposal + '\n\n' + sql, proposal],
    [sheets + '\n## Ready block\n' + sql + '\n\nA second block with unrelated wording.', 'unrelated wording'],
    [sheets + '\n- TBD: the basket link. Decided when the owner chooses.\n## Ready block\n' + sql, 'the basket link'],
    [sheets + '\n- owners.id → baskets.owner_id\n## Ready block\n' + sql, 'owners.id → baskets.owner_id'],
  ]) {
    const { screen, paper } = views('data', source);
    assert.doesNotMatch(screen + paper, /<figure class="schema-figure">/);
    assert.ok(screen.includes(kept));
    assert.ok(screen.includes('CREATE TABLE owners'));
    assert.equal((screen.match(/<table>/g) || []).length, 2);
  }
});

for (const ar of [false, true]) {
  const title = ar ? '# الأمان: السجل' : '# Security: Registry';
  const heading = ar ? '## البيانات الشخصية' : '## Personal data';
  const headers = ar ? '| العلامة | العمود | من يراه |' : '| Mark | Column | Who sees it |';
  const first = [title, heading, headers, '|---|---|---|', '| 🔒 | cases.contact | Clerk |'].join('\n');
  const personal = ar ? 'حقول موسومة شخصية' : 'Marked personal fields';
  const secret = ar ? 'حقول موسومة سرية' : 'Marked secret fields';

  test('F04 aggregates every ' + (ar ? 'Arabic' : 'English') + ' Personal data section and rejects ambiguous counts', () => {
    const second = [heading, headers, '|---|---|---|', '| 🔐 | vault.pin | Nobody |'].join('\n');
    const sample = first + '\n\n' + second;
    for (const html of Object.values(views('security', sample))) {
      assert.ok(html.includes(personal + '</dt><dd>1</dd>'));
      assert.ok(html.includes(secret + '</dt><dd>1</dd>'));
    }
    const none = ar ? '- لا شيء: لا توجد حقول.' : '- None: no fields.';
    const nested = heading + '\n- **codes.other** (🔐): private.\n  - **people.alias** (🔒): private.';
    for (const extra of [second, second.replace('🔐', '🔒'), heading + '\n' + none, heading + '\nAn unfinished declaration.', nested]) {
      const { screen, paper } = views('security', sample + '\n\n' + extra);
      assert.ok(screen.includes('cases.contact') && screen.includes('vault.pin'));
      for (const html of [screen, paper]) assert.ok(!html.includes(personal) && !html.includes(secret));
    }
  });
}
