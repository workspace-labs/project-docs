'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const skill = path.join(__dirname, '../skills/project-docs');
const cli = path.join(skill, 'scripts/doc-page.js');
const { generate } = require(cli);
const examples = [
  ['cedar-clinic', 'prd', 'en'], ['cedar-clinic', 'handover', 'en'],
  ['cedar-clinic-ar', 'prd', 'ar'], ['cedar-clinic-ar', 'handover', 'ar'],
  ['notes-digest', 'prd', 'en'], ['study-timer', 'prd', 'en'],
];

function scratch(t, name, source) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'project-doc-page-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'docs'));
  const input = path.join(root, 'docs', name + '.md');
  fs.writeFileSync(input, source);
  return input;
}

function text(markup) {
  return markup.replace(/<[^>]*>/g, '').replace(/&(?:amp|lt|gt|quot);/g,
    entity => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' })[entity]);
}

for (const [example, name, lang] of examples) {
  test(`${example} ${name} regenerates as written, in the document’s direction`, (t) => {
    const fixture = path.join(skill, 'examples', example, 'docs', name);
    const source = fs.readFileSync(fixture + '.md', 'utf8');
    const input = scratch(t, name, source);
    const html = fs.readFileSync(generate(input), 'utf8');
    assert.equal(html, fs.readFileSync(fixture + '.html', 'utf8'));
    assert.equal(fs.readFileSync(input, 'utf8'), source);
    assert.match(html, new RegExp(`<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">`));
    const body = html.split('<body>')[1];
    const sourceTitle = source.match(/^# (.+)$/m)[1];
    const project = sourceTitle.slice(sourceTitle.indexOf(': ') + 2);
    const title = name === 'prd' ?
      (lang === 'ar' ? 'وثيقة المتطلبات (PRD)' : 'Product Requirements (PRD)') :
      (lang === 'ar' ? 'وثيقة التسليم وما بعده' : 'Handover');
    assert.equal(text(html.match(/<title>(.+?)<\/title>/)[1]), sourceTitle);
    assert.ok(body.includes(`<h1 class="document-title">${title}</h1>`));
    assert.equal(text(body.match(/<p class="document-project">(.+?)<\/p>/)[1]), (lang === 'ar' ? 'المشروع: ' : 'Project: ') + project);
    assert.deepEqual([...body.matchAll(/<h2>(.*?)<\/h2>/g)].map(match => text(match[1])),
      [...source.matchAll(/^## (.+)$/gm)].map(match => match[1]));
    assert.equal(text(body.match(/<p class="stamp">(.+?)<\/p>/)[1]), source.match(/^> (.+)$/m)[1]);
    const inPage = text(body).replace(/\s+/g, ' ');
    for (const line of source.split('\n').filter(line => line && !line.startsWith('# '))) {
      const words = line.trim().replace(/^(?:#{1,2}|>|-|\d+\.) /, '').replace(/\*\*|`/g, '');
      assert.ok(inPage.includes(words), `source words were lost or changed: ${words}`);
    }
    assert.equal([...body.matchAll(/WorkSpace Labs/g)].length, 1);
    assert.match(body, /<footer class="document-credit" dir="ltr">WorkSpace Labs<\/footer>\s*<\/main>/);
  });
}

for (const lang of ['en', 'ar']) {
  test(`${lang} fixed PRD requirements and workflow keep their own words and structure`, (t) => {
    const ar = lang === 'ar';
    const title = ar ? 'متطلبات المنتج (PRD): مشروع' : 'PRD: Project';
    const today = ar ? 'كيف يسير العمل اليوم' : 'How it works today';
    const after = ar ? 'كيف سيسير العمل معه' : 'How it will work';
    const section = ar ? 'ما يجب أن يفعله' : 'What it must do';
    const check = ar ? 'الفحص:' : 'Check:';
    const history = ar ? 'تغيّر في 2026-12-04: من خيار إلى آخر، لأن الموعد تغير.' :
      'Changed 2026-12-04: before → after, because the date moved.';
    const source = `# ${title}\n\n## ${today}\n1. FIRST\n\n## ${after}\n1. NEXT\n\n## ${section}\n` +
      `- **M14.** Must keep \`field\` exactly.\n  - ${check} First action.\n    Second line.\n  - ${history}\n` +
      '- **M15.** If the check is absent, keep the list item.\n\n' +
      `## Extra\n- **M16.** Looks like a requirement outside its section.\n  - ${check} Leave this as written.\n`;
    const body = fs.readFileSync(generate(scratch(t, 'prd', source)), 'utf8').split('<body>')[1];
    const pair = body.match(/<div class="document-pair">([\s\S]*?)<\/div>/)[1];
    assert.deepEqual([...pair.matchAll(/<section class="document-column"><h2>([^<]*)<\/h2>/g)].map(m => m[1]), [today, after]);
    assert.match(pair, /FIRST[\s\S]+NEXT/);
    const row = body.match(/<table class="document-requirements">([\s\S]+?)<\/table>/)[1];
    assert.match(row, /<td class="requirement-id" dir="ltr">M14\.<\/td>/);
    assert.match(row, /<strong class="requirement-text">Must keep <code>field<\/code> exactly\.<\/strong>/);
    assert.ok(text(row).includes(check + ' First action. Second line.'));
    assert.equal(text(row.match(/<p class="change">(.+?)<\/p>/)[1]), history);
    assert.doesNotMatch(row, /M15|M16/);
    assert.match(body, /<ul><li><p><strong>M15\.<\/strong>/);
    assert.match(body, /<ul><li><p><strong>M16\.<\/strong>/);
  });
}

test('Handover tables use only the named maintenance fields and leave free lists in order', (t) => {
  const source = '# Handover: Sample\n\n## Maintenance and updates\n' +
    '- First free entry.\n- **Light visit rhythm:** Every week.\n' +
    '- TBD: A new maintainer.\n- **Visit results go to:** The owner.\n- Last free entry.\n\n' +
    '## Running it\n- **Light visit rhythm:** A quote outside its section.\n';
  const body = fs.readFileSync(generate(scratch(t, 'handover', source)), 'utf8').split('<body>')[1];
  assert.equal([...body.matchAll(/<table class="document-fields">/g)].length, 2);
  assert.match(body, /First free entry[\s\S]+field-label">Light visit rhythm:[\s\S]+Every week\.[\s\S]+A new maintainer[\s\S]+field-label">Visit results go to:[\s\S]+The owner[\s\S]+Last free entry/);
  assert.match(body, /<h2>Running it<\/h2>\s*<ul><li><p><strong>Light visit rhythm:<\/strong> A quote outside its section/);
});

for (const lang of ['en', 'ar']) {
  test(`${lang} the fixed stamp, Changed and TBD forms never rewrite the source`, (t) => {
    const ar = lang === 'ar';
    const title = ar ? 'التسليم وما بعده: مشروع' : 'Handover: Sample';
    const stamp = ar ? 'الإصدار 2 · مسودة' : 'v2 · Draft';
    const tbd = ar ? 'لم يُحسم بعد' : 'TBD';
    const record = ar ? 'تغيّر في 2026-12-01: من لم يُحسم بعد إلى خيار، لأن الموعد تحدد.' :
      'Changed 2026-12-01: TBD → choice, because the date is set.';
    const prose = ar ? 'تغيّر في رواية النص، وورد لم يُحسم بعد في الجملة.' :
      'Changed an example. The prose says TBD: three times.';
    const source = `# ${title}\r\n> ${stamp}\r\n\r\n## Section & original words\r\n` +
      `- **${tbd}:** first choice.\r\n  - ${record}\r\n- ${prose}\r\n\r\n` +
      '| Name | Count |\r\n| --- | ---: |\r\n| A \\| B | 12 |\r\n\r\n' +
      '> v9 · Approved 2099-01-01 by someone else\r\n\r\n' +
      '```text\r\n<img src="https://invalid.example/pixel">\r\n```\r\n';
    const input = scratch(t, 'handover', source);
    const html = fs.readFileSync(generate(input), 'utf8');
    const body = html.split('<body>')[1];
    assert.ok(body.includes(`<p class="stamp">${stamp}</p>`));
    assert.equal(text(body.match(/<p class="change">(.+?)<\/p>/)[1]), record);
    if (lang === 'ar') assert.ok(body.includes('<bdi dir="ltr">2026-12-01</bdi>'));
    assert.ok(body.includes(`<span class="tbd">${tbd}</span>`));
    assert.equal([...body.matchAll(/class="tbd"/g)].length, 1);
    assert.equal([...body.matchAll(/class="stamp"/g)].length, 1);
    assert.ok(body.includes(prose));
    assert.match(body, /<h2>Section &amp; original words<\/h2>/);
    assert.match(body, /<thead><tr><th>Name<\/th><th>Count<\/th><\/tr><\/thead><tbody><tr><td>A \| B<\/td><td class="numeric">12<\/td>/);
    assert.equal(text(body.match(/<blockquote>(.+?)<\/blockquote>/)[1]), 'v9 · Approved 2099-01-01 by someone else');
    if (lang === 'ar') assert.ok(body.includes('<bdi dir="ltr">2099-01-01</bdi>'));
    assert.match(body, /&lt;img src=&quot;https:\/\/invalid\.example\/pixel&quot;&gt;/);
    assert.doesNotMatch(body, /<img\b|\r/);
    const style = html.match(/<style>([\s\S]+?)<\/style>/)[1];
    assert.match(style, /url\(data:font\/ttf;base64,/);
    assert.match(style, /Alexandria-OFL\.txt \(base64\)/);
    assert.doesNotMatch(style, /__ALEXANDRIA_|url\((?!data:)/);
    assert.ok(html.includes("'sha256-" + createHash('sha256').update(style).digest('base64') + "'"));
  });
}

test('the CLI replaces its own output when the source changes and protects other files', (t) => {
  const input = scratch(t, 'prd', '# PRD: Example\n> v1 · Draft\n\n## Original\nFirst.\n');
  const dest = input.replace(/\.md$/, '.html');
  const run = () => execFileSync(process.execPath, [cli, 'docs/prd.md'], {
    cwd: path.dirname(path.dirname(input)), stdio: 'pipe', encoding: 'utf8',
  });
  fs.writeFileSync(dest, 'Handwritten');
  assert.throws(run, /not generated by doc-page\.js/);
  assert.equal(fs.readFileSync(dest, 'utf8'), 'Handwritten');
  fs.unlinkSync(dest);
  fs.symlinkSync(input, dest);
  assert.throws(run, /not generated by doc-page\.js/);
  assert.match(fs.readFileSync(input, 'utf8'), /First\./);
  fs.unlinkSync(dest);
  assert.match(run(), /^Wrote /);
  fs.writeFileSync(input, '# PRD: Example\n> v2 · Approved 2026-12-04\n\n## Revised\nSecond.\n');
  assert.match(run(), /^Wrote /);
  assert.match(fs.readFileSync(dest, 'utf8'), /<h2>Revised<\/h2>/);
  assert.deepEqual(fs.readdirSync(path.dirname(input)).sort(), ['prd.html', 'prd.md']);
});

test('the generator refuses another document or a title for the wrong form', (t) => {
  const input = scratch(t, 'prd', '# Handover: Wrong form\n> v1 · Draft\n');
  assert.throws(() => generate(input), /must start with its English or Arabic document title/);
  assert.throws(() => generate(path.join(path.dirname(input), 'plan.md')), /expected docs\/prd.md or docs\/handover.md/);
  assert.deepEqual(fs.readdirSync(path.dirname(input)), ['prd.md']);
});
