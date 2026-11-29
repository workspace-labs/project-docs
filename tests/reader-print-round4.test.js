'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {render} = require('../skills/project-docs/scripts/read-page');
const {readDoc} = require('../skills/project-docs/scripts/reader-markdown');
function sheets(id, source) {
  const doc = readDoc(source, id, 'docs/' + id + '.md');
  return render({docs:[doc]}).split('<div class="print-sheet">');
}
test('F06 counts each omitted cost paragraph, nested detail and headline once', () => {
  const details = '- Storage: 5 USD a month.\n  - Supplier quote.\n- Review: 15 USD a month.\n- Monitor: awaiting a quote.';
  for (const [headline, shown, missing] of [['20 USD a month.',true,4],['long '.repeat(120),false,5]]) {
    const [,paper] = sheets('trd','# TRD: Demo\n## Running cost\n' + details + '\n- **Each month:** ' + headline);
    const panel = paper.match(/<section class="print-card"><h3>Running cost<\/h3>(.*?)<\/section>/s)[1];
    assert.equal(panel.includes('Each month:'),shown);
    assert.ok(panel.includes(missing + ' more in the source'));
  }
});
test('F06 gives the page-fit fallback a bounded index, whole-entry count and common final source footer', () => {
  const entries = Array.from({length:60}, (_, i) => '## Section ' + i + '\n- First\n  - Detail\n').join('\n');
  const [,paper] = sheets('security', '# Security: Wide source\n' + entries);
  const compact = paper.slice(paper.indexOf('<div class="print-index">'), paper.indexOf('<div class="print-columns">'));
  assert.equal((compact.match(/<li>/g) || []).length, 6);
  assert.match(compact, /54 more in the source/);
  assert.match(compact, /Document details<small[^>]*>120 more in the source/);
  assert.match(compact, /Print overview/);
  assert.equal((paper.match(/<footer>/g) || []).length,1);
  assert.match(paper, /<footer><p>[^<]+<bdi>docs\/read\.html#security<\/bdi> · <bdi>docs\/security\.md<\/bdi>/);
});

test('F06 counts first choices, skipped rows, sibling decisions and nested tech notes exactly once', () => {
  const source = '# TRD: Incident desk\n## Where it lives\n- Local server, because operations owns it.\n  - Backup record.\n'
    + '## AI part\n- **Model:** Reader\n- Queue jobs.\n  - Retry later.\n- Ask before sending.\n- Keep logs.\n- Delete logs.\n'
    + '## Screen\n- ' + 'oversize '.repeat(500) + '\n  - Device note.';
  const [,paper] = sheets('trd', source);
  const panel = paper.match(/<h3>What it is built with<\/h3>(.*?)<\/section>/s)[1];
  assert.match(panel, /<td>Reader<\/td>/);
  assert.match(panel, /<td>Local server<\/td>/);
  assert.doesNotMatch(panel, /Device note|Keep logs/);
  assert.match(panel, /8 more in the source/);
});

