'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { generate: generatePrd } = require('../skills/project-docs/scripts/doc-page');
const { generate: generateReader } = require('../skills/project-docs/scripts/read-page');
const { generate: generateMap } = require('../skills/project-docs/scripts/developer-map');
const writeSources = require('./fixtures/retired-requirement.cjs');

function project(t, lang) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'retired-requirement-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const docs = path.join(folder, 'docs');
  fs.mkdirSync(docs);
  return { folder, docs, ...writeSources(docs, lang) };
}

const read = file => fs.readFileSync(file, 'utf8');
const body = html => html.slice(html.indexOf('<body'));
const stricken = old => '<s><strong>M2.</strong> ' + old + '</s>';
const countChecks = lang => lang === 'ar' ? 'عدد الفحوص: 3' : '3 checks';

function keepsRetirement(html, project, lang, options = {}) {
  assert.ok(html.includes('<html lang="' + lang + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">'));
  const content = body(html);
  const mark = stricken(project.old);
  const start = content.indexOf(mark);
  assert.ok(start >= 0, 'the retired M number and complete sentence are struck through');
  assert.ok(!content.includes(project.retired), 'the authored strike delimiters are consumed');
  assert.doesNotMatch(content, /~~<strong>M2\.<\/strong>/u, 'no visible tildes around a formatted M number');
  assert.ok(content.indexOf('HISTPRD', start + mark.length) > start, 'the change still follows the retired line');
  assert.ok(content.includes(options.plan ? project.literal : '<code>' + project.literal + '</code>'),
    'the exact same syntax stays literal inside code');
  assert.doesNotMatch(content, /<s>[^<]*<strong>M9\./u, 'a literal code example is never retired');
}

for (const lang of ['en', 'ar']) {
  test(lang + ' PRD prints the retired requirement and its note without adding a card or picture link', t => {
    const p = project(t, lang);
    const input = path.join(p.docs, 'prd.md');
    const html = read(generatePrd(input));
    keepsRetirement(html, p, lang);
    const content = body(html);
    const picture = content.match(/<svg class="project-picture"[\s\S]*?<\/svg>/u)?.[0];
    assert.ok(picture, 'the valid picture still renders');
    assert.equal((picture.match(/class="diagram-id"/g) || []).length, 3);
    assert.doesNotMatch(picture, /\bM2\b/u);
    assert.deepEqual([...content.matchAll(/<small dir="ltr">(M\d+)\.<\/small>/g)].map(m => m[1]), ['M1', 'M3', 'M4']);
    assert.ok(content.includes(countChecks(lang)));

    const formerCheck = lang === 'ar' ? 'الفحص: فحص سابق.' : 'Check: A former check.';
    fs.writeFileSync(input, p.prd.replace(p.retired, p.retired + '\n  - ' + formerCheck));
    const imported = body(read(generatePrd(input)));
    assert.ok(imported.includes(countChecks(lang)), 'an imported old check does not count as an active check');
    assert.ok(imported.includes('HISTPRD'), 'the imported change still prints');
    fs.writeFileSync(input, p.prd.replace(/^(  - M1: .+)$/m, '$1\n  - M2: Stale link'));
    assert.throws(() => generatePrd(input), /unknown requirement M2/u);
  });

  test(lang + ' Drawing Sheets, Developer Map and Plan keep an authored retirement quote and its note', t => {
    const p = project(t, lang);
    const reader = read(generateReader(p.folder));
    keepsRetirement(reader, p, lang);
    const print = reader.split('class="print-sheet"')[1];
    const start = print.indexOf(stricken(p.old));
    assert.ok(start >= 0 && print.indexOf('HISTPRD', start) > start, 'the separate layout for paper keeps the strike and note');
    assert.ok(print.includes(p.literal), 'the Drawing Sheet does not reinterpret literal code in print');
    fs.writeFileSync(path.join(p.docs, 'prd.md'), p.overview);
    keepsRetirement(read(generateMap(p.folder)), p, lang);
    execFileSync(process.execPath, [
      path.join(__dirname, '../skills/project-docs/scripts/plan-page.js'), path.join(p.docs, 'plan.md'),
    ]);
    keepsRetirement(read(path.join(p.docs, 'plan.html')), p, lang, { plan: true });
  });
}
