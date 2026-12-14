'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const skill = path.join(__dirname, '../skills/project-docs');
const cli = path.join(skill, 'scripts/doc-page.js');
const { generate } = require(cli);
const { table } = require(path.join(skill, 'scripts/reader-markdown.js'));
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
    assert.equal(text(html.match(/<title>(.+?)<\/title>/)[1]), sourceTitle);
    if (name === 'prd') {
      assert.ok(body.includes('class="project-document planner"'));
      assert.ok(text(body).includes(project));
      assert.ok(text(body).includes(source.match(/^> (.+)$/m)[1]));
      return; // The planner tests check each source field and each printed folio.
    }
    const title = lang === 'ar' ? 'وثيقة التسليم وما بعده' : 'Handover';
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

function checksum(content) {
  return createHash('sha256').update(content).digest('hex');
}

function bodyOf(html) {
  return html.split('<body>')[1].split('<script>')[0];
}

function cells(markup, tag) {
  const pattern = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g');
  return [...markup.matchAll(pattern)].map(match => text(match[1]));
}

function questionRows(body) {
  return [...body.matchAll(/<table class="it-questions">([\s\S]+?)<\/table>/g)]
    .flatMap(([, grid]) => [...grid.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
      .map(([, row]) => cells(row, 'td')).filter(row => row.length > 0));
}

const itExamples = [
  ['cedar-clinic', 'en', 'IT document', 'At a glance', 'Answered by', 'The IT lead'],
  ['cedar-clinic-ar', 'ar', 'وثيقة تقنية المعلومات', 'نظرة سريعة', 'أجاب عنه', 'مسؤول تقنية المعلومات'],
];
for (const [example, lang, title, glance, answeredLabel, answeredBy] of itExamples) {
  test(example + ' IT document regenerates in the teal layout with its original answers and tracking', (t) => {
    const docs = path.join(skill, 'examples', example, 'docs');
    const source = fs.readFileSync(path.join(docs, 'it.md'), 'utf8');
    const input = scratch(t, 'it', source);
    const output = execFileSync(process.execPath, [cli, input], { encoding: 'utf8' });
    const dest = path.join(path.dirname(input), 'it.html');
    assert.equal(output.trim(), 'Wrote ' + dest);
    assert.equal(fs.readFileSync(input, 'utf8'), source);
    const html = fs.readFileSync(dest, 'utf8');
    assert.equal(checksum(html), checksum(fs.readFileSync(path.join(docs, 'it.html'))));
    const [, style] = html.match(/<style>([\s\S]+?)<\/style>/);
    const [, script] = html.match(/<script>([\s\S]+?)<\/script>/);
    for (const embedded of [style, script]) assert.ok(html.includes("'sha256-" + createHash('sha256').update(embedded).digest('base64') + "'"));
    assert.match(style, /#0f766e/);
    assert.match(style, /border-radius:/);
    assert.match(style, /linear-gradient/);
    assert.doesNotMatch(style, /(?:box|text)-shadow:(?!\s*none)|url\((?!data:)/);
    assert.match(style, lang === 'ar' ? /Alexandria-OFL\.txt/ : /PlusJakartaSans-OFL\.txt/);
    assert.match(html, new RegExp(`<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">`));
    assert.equal(text(html.match(/<title>(.+?)<\/title>/)[1]), source.match(/^# (.+)$/m)[1]);
    const body = bodyOf(html);
    assert.ok(body.includes(`data-document-name="${title}"`));
    const heading = lang === 'en' ? 'What the build needs<em>from IT.</em>' : 'ما يحتاجه المشروع<em>من تقنية المعلومات.</em>';
    assert.ok(body.includes(`<h1 class="it-title">${heading}</h1>`));
    for (const element of ['it-mast', 'it-title', 'it-facts', 'it-glance', 'it-open', 'it-sign', 'it-credit']) {
      assert.match(body, new RegExp('class="[^"]*' + element));
    }
    const visible = text(body).replace(/\s+/g, ' ');
    assert.ok(visible.includes(glance));
    assert.ok(visible.includes(answeredLabel));
    assert.ok(visible.includes(answeredBy));
    const questions = [...source.matchAll(/^- \*\*(.+?[?؟])\*\* (.+)$/gm)];
    assert.deepEqual(questionRows(body), questions.map(([, q, answer]) => [q, answer]));
    const openItem = source.match(/^- (?:TBD|لم يُحسم بعد): (.+)$/m)[1];
    const [subject, trigger] = openItem.split(/\. (?=Decided when|يُحسم عندما)/);
    assert.ok(visible.includes(subject) && visible.includes(trigger), 'the open item retains the decision trigger');
    const originalTable = table(source.split('\n').filter(line => line.startsWith('|')));
    const grid = body.match(/<table class="it-tracking">([\s\S]+?)<\/table>/)[1];
    assert.deepEqual(cells(grid, 'th'), originalTable.head);
    assert.deepEqual([...grid.matchAll(/<tr>((?:<td[\s\S]+?))<\/tr>/g)].map(match => cells(match[1], 'td')), originalTable.rows);
    for (const status of ['waiting', 'received', 'refused']) {
      assert.ok(grid.includes('class="tracking-status ' + status + '"'));
    }
    assert.equal((visible.match(/WorkSpace Labs/g) || []).length, 2, 'one mast and one end credit');
  });

  test(example + ' IT form regenerates from the same Markdown with just its chosen questions and prefilled answers', (t) => {
    const docs = path.join(skill, 'examples', example, 'docs');
    const source = fs.readFileSync(path.join(docs, 'it.md'), 'utf8');
    const input = scratch(t, 'it', source);
    const output = execFileSync(process.execPath, [cli, input, '--form'], { encoding: 'utf8' });
    const dest = path.join(path.dirname(input), 'it-form.html');
    assert.equal(output.trim(), 'Wrote ' + dest);
    assert.deepEqual(fs.readdirSync(path.dirname(input)).sort(), ['it-form.html', 'it.md']);
    assert.equal(fs.readFileSync(input, 'utf8'), source);
    const html = fs.readFileSync(dest, 'utf8');
    assert.equal(checksum(html), checksum(fs.readFileSync(path.join(docs, 'it-form.html'))));
    const body = bodyOf(html);
    assert.match(body, /data-it-form="true"/);
    const heading = lang === 'en' ? 'Questions<em>for IT.</em>' : 'أسئلة<em>لتقنية المعلومات.</em>';
    assert.ok(body.includes(`<h1 class="it-title">${heading}</h1>`));
    assert.match(html, new RegExp(`<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">`));
    for (const element of ['it-mast', 'it-title', 'it-instructions', 'it-facts', 'it-tracking', 'it-blank-row', 'it-notes', 'it-sign', 'it-credit']) {
      assert.match(body, new RegExp('class="[^"]*' + element));
    }
    assert.doesNotMatch(body, /class="(?:it-glance|it-open|tracking-status)|Keep one list|Ask this once|[\*]{2}|`/);
    const expected = [...source.matchAll(/^- \*\*(.+?[?؟])\*\* (.+)$/gm)].map(([, q, a]) => [q, a]);
    const actual = questionRows(body);
    assert.deepEqual(actual, expected);
    assert.ok(actual.length > 0 && actual.length < 101);
  });
}

for (const [example, lang, title, glance, answeredLabel] of itExamples) {
  const ar = lang === 'ar';
  const draft = ar ? 'الإصدار 1 · مسودة' : 'v1 · Draft';
  const group = ar ? 'الأدوات المسموح بها' : 'Tools allowed';
  const plainQuestion = ar ? 'هل يُسمح بتثبيت أداة؟' : 'May we install a tool?';
  const codedQuestion = ar ? 'هل يُسمح باستخدام `Git`؟' : 'May we use `Git`?';
  const boldQuestion = ar ? 'ما محتويات **حزمة التسليم**؟' : 'What is in **one handover pack**?';
  const summary = ar ? '**أداة مسموح بها** تأكد استخدام Git.' : '**Approved tool** Git is confirmed.';
  const respondent = ar ? 'مسؤول تقنية المعلومات' : 'Service desk';
  const draftStart = `# ${title}: Bookings\n> ${draft}\n`;
  const questions = `\n## ${group}\nGather answers before drafting.\n\n` +
    `- **${plainQuestion}**\n- **${codedQuestion}** Yes, **with approval**.\n` +
    `  - Keep one list of waiting times here.\n- **${boldQuestion}** Ask this once here and reuse the answer in the Handover.\n`;
  const render = (t, source, flags = []) => {
    const input = scratch(t, 'it', source);
    const message = execFileSync(process.execPath, [cli, input, ...flags], { encoding: 'utf8' });
    return bodyOf(fs.readFileSync(message.trim().slice('Wrote '.length), 'utf8'));
  };

  test(`${example} parses its Draft glance and Answered by line, with an absent-block fallback`, (t) => {
    const withGlance = render(t, draftStart + `\n## ${glance}\n- ${answeredLabel}: ${respondent}\n- ${summary}\n` + questions);
    const overview = withGlance.match(/<ol class="it-glance">([\s\S]+?)<\/ol>/)[1];
    assert.ok(text(overview).includes(summary.replaceAll('**', '').split(' ').slice(0, 2).join(' ')));
    assert.ok(!overview.includes(respondent), 'the respondent is a fact, not a numbered point');
    const facts = withGlance.match(/class="it-facts">([\s\S]+?)<\/[^>]+>\s*(?:<h[12]|<ol|<section)/)?.[1];
    assert.ok(facts && text(facts).includes(respondent));
    const withoutGlance = render(t, draftStart + questions);
    assert.doesNotMatch(withoutGlance, /class="it-glance"/);
    assert.match(text(withoutGlance).replace(/\s+/g, ' '), new RegExp(answeredLabel + '\\s*—'));
  });

  test(`${example} Draft unanswered line gets a blank form cell and the confirmed answer stays prefilled`, (t) => {
    const source = draftStart + questions;
    const body = render(t, source, ['--form']);
    assert.deepEqual(questionRows(body), [
      [plainQuestion, ''], [codedQuestion.replaceAll('`', ''), 'Yes, with approval.'], [boldQuestion.replaceAll('**', ''), ''],
    ]);
    assert.equal((body.match(/class="it-answer-box"/g) || []).length, 2);
    assert.doesNotMatch(body, /Gather answers before drafting|Keep one list of waiting times|Ask this once|\*\*|`/);
    const filled = render(t, source);
    assert.equal(questionRows(filled)[0][0], plainQuestion);
  });
}

test('the IT form protects handwritten output and refreshes generator-owned output', (t) => {
  const input = scratch(t, 'it', '# IT document: Example\n> v1 · Draft\n');
  const dest = path.join(path.dirname(input), 'it-form.html');
  const run = () => spawnSync(process.execPath, [cli, input, '--form'], { encoding: 'utf8' });
  fs.writeFileSync(dest, 'Handwritten form');
  const refused = run();
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /it-form\.html already exists and was not generated/);
  assert.equal(fs.readFileSync(dest, 'utf8'), 'Handwritten form');
  fs.unlinkSync(dest);
  assert.equal(run().status, 0);
  fs.writeFileSync(input, '# IT document: Revised\n> v2 · Draft\n');
  assert.equal(run().status, 0);
  assert.match(bodyOf(fs.readFileSync(dest, 'utf8')), /Revised/);
  assert.deepEqual(fs.readdirSync(path.dirname(input)).sort(), ['it-form.html', 'it.md']);
});

test('the IT form protects linked output', (t) => {
  const input = scratch(t, 'it', '# IT document: Example\n> v1 · Draft\n');
  const dest = path.join(path.dirname(input), 'it-form.html');
  try {
    fs.symlinkSync(input, dest);
  } catch (error) {
    if (error.code !== 'EPERM') throw error;
    t.skip('This system does not allow test symlinks.');
    return;
  }
  const result = spawnSync(process.execPath, [cli, input, '--form'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.ok(fs.lstatSync(dest).isSymbolicLink());
  assert.match(fs.readFileSync(input, 'utf8'), /Example/);
});

test('the IT form flag refuses other known documents and an unrecognized input name', (t) => {
  for (const [file, title] of [['prd', 'PRD'], ['handover', 'Handover'], ['other', 'IT document']]) {
    const input = scratch(t, file, `# ${title}: Example\n> v1 · Draft\n`);
    const output = spawnSync(process.execPath, [cli, input, '--form'], { encoding: 'utf8' });
    assert.equal(output.status, 1, output.stderr);
    assert.equal(output.stdout, '');
    assert.match(output.stderr, /Document page not written:/);
    assert.deepEqual(fs.readdirSync(path.dirname(input)), [file + '.md']);
  }
});

for (const [title, tracking, columns, statuses, noRequests, changedColumn] of [
  ['IT document', 'Request tracking',
    ['What we need', 'Why', 'Who in IT', 'Asked on', 'Received on', 'Status'],
    ['waiting', 'received', 'refused'], 'No requests.', 'Who at IT'],
  ['وثيقة تقنية المعلومات', 'متابعة الطلبات',
    ['ما نحتاجه', 'السبب', 'المسؤول في تقنية المعلومات', 'تاريخ الطلب', 'تاريخ الاستلام', 'الحالة'],
    ['قيد الانتظار', 'تم الاستلام', 'مرفوض'], 'لا توجد طلبات.', 'جهة الاتصال'],
]) {
  const prefix = `# ${title}: Cedar\n\n## ${tracking}\n\n`;
  const header = labels => '| ' + labels.join(' | ') + ' |\n|---|---|---|---|---|---|\n';
  const row = status => `| A | B | C | 2026-10-09 | — | ${status} |\n`;
  const valid = prefix + header(columns) + row(statuses[0]);

  test(tracking + ' refuses a changed column and names the header line', (t) => {
    const renamed = [...columns];
    renamed[2] = changedColumn;
    for (const badHeader of [renamed, columns.slice(1)]) {
      const input = scratch(t, 'it', prefix + header(badHeader));
      const output = spawnSync(process.execPath, [cli, input], { encoding: 'utf8' });
      assert.equal(output.status, 1, output.stderr);
      assert.equal(output.stdout, '');
      assert.equal(output.stderr.trim(),
        `Document page not written: line 5: expected the ${tracking} table columns: ${columns.join(' | ')}`);
      assert.deepEqual(fs.readdirSync(path.dirname(input)), ['it.md']);
    }
  });

  test(tracking + ' refuses an unknown status with its row line and allowed words', (t) => {
    const invalid = valid + row('pending');
    const input = scratch(t, 'it', invalid);
    const refuse = () => {
      const output = spawnSync(process.execPath, [cli, input], { encoding: 'utf8' });
      assert.equal(output.status, 1, output.stderr);
      assert.equal(output.stdout, '');
      assert.equal(output.stderr.trim(),
        `Document page not written: line 8: expected ${columns[5]} to be one of: ${statuses.join(', ')}`);
    };
    refuse();
    assert.deepEqual(fs.readdirSync(path.dirname(input)), ['it.md']);

    fs.writeFileSync(input, valid);
    const output = generate(input);
    const before = fs.readFileSync(output);
    fs.writeFileSync(input, invalid);
    refuse();
    assert.deepEqual(fs.readFileSync(output), before);
    assert.deepEqual(fs.readdirSync(path.dirname(input)).sort(), ['it.html', 'it.md']);
  });

  test(tracking + ' accepts a header-only tracking table with its no-requests statement', (t) => {
    const input = scratch(t, 'it', prefix + header(columns) + '\n' + noRequests + '\n');
    const output = execFileSync(process.execPath, [cli, input], { encoding: 'utf8' });
    const dest = path.join(path.dirname(input), 'it.html');
    assert.equal(output.trim(), 'Wrote ' + dest);
    const body = fs.readFileSync(dest, 'utf8').split('<body>')[1].split('<script>')[0];
    assert.ok(body.includes('<table class="it-tracking">'));
    assert.match(body, /<tbody><\/tbody><\/table>/);
    assert.ok(text(body).includes(noRequests));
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
      `- **M14.** Must keep \`field\` exactly.\n  - ${check} First **action**.\n    Second line says \`${check}\`.\n  - ${history}\n` +
      '- **M15.** If the check is absent, keep the list item.\n\n' +
      `## Extra\n- **M16.** Looks like a requirement outside its section.\n  - ${check} Leave this as written.\n`;
    const body = fs.readFileSync(generate(scratch(t, 'prd', source)), 'utf8').split('<body>')[1];
    const content = body.split('<script>')[0];
    assert.ok(text(content).includes(today));
    assert.ok(text(content).includes(after));
    assert.match(content, /FIRST[\s\S]+NEXT/);
    assert.match(content, /<small dir="ltr">M14\.<\/small>/);
    assert.match(content, /<p class="rq">Must keep <code>field<\/code> exactly\.<\/p>/);
    const titleOfCheck = ar ? 'كيف نفحصه' : 'How we check it';
    assert.equal(content.match(/<div class="leaf check">([\s\S]*?)<\/div>/)[1],
      `<span class="cap">${titleOfCheck}</span> First <strong>action</strong>. Second line says <code>${check}</code>.`);
    assert.ok(text(content).includes(check + ' Leave this as written.'));
    assert.equal(text(content.match(/<p class="change">(.+?)<\/p>/)[1]), history);
    assert.match(content, /<b>M15\.<\/b> If the check is absent/);
    assert.match(content, /<b>M16\.<\/b> Looks like a requirement outside/);
    assert.equal((content.match(/class="box requirement planner-atomic"/g) || []).length, 1);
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

test('IT uses the tracking grid only for the named six-column table and keeps its notes', (t) => {
  const tableText = '| What we need | Why | Who in IT | Asked on | Received on | Status |\n' +
    '|---|---|---|---|---|---|\n| **Builder access** | Run `node` & check | IT lead | 2026-12-01 | — | waiting |\n';
  const input = scratch(t, 'it', '# IT document: Example\n> v2 · Draft\n\n## Tools allowed\n\n' +
    tableText + '\n## Request tracking\n\n' + tableText +
    '\n- Changed 2026-12-09: Builder access was requested for the first time.\n');
  const body = fs.readFileSync(generate(input), 'utf8').split('<body>')[1].split('<script>')[0];
  assert.equal([...body.matchAll(/<table class="it-tracking">/g)].length, 1);
  assert.match(body, /Tools allowed<\/h3>\s*<div class="table-wrap"><table>/);
  const [, tracking] = body.split('<table class="it-tracking">');
  assert.ok(tracking.includes('<td><strong>Builder access</strong></td><td>Run <code>node</code> &amp; check</td>'));
  assert.match(tracking, /<\/table>[\s\S]*?Changed 2026-12-09: Builder access was requested for the first time\./);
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

test('the CLI replaces its own output when the source changes and protects handwritten files', (t) => {
  const input = scratch(t, 'prd', '# PRD: Example\n> v1 · Draft\n\n## Original\nFirst.\n');
  const dest = input.replace(/\.md$/, '.html');
  const run = () => execFileSync(process.execPath, [cli, 'docs/prd.md'], {
    cwd: path.dirname(path.dirname(input)), stdio: 'pipe', encoding: 'utf8',
  });
  fs.writeFileSync(dest, 'Handwritten');
  assert.throws(run, /not generated by doc-page\.js/);
  assert.equal(fs.readFileSync(dest, 'utf8'), 'Handwritten');
  fs.unlinkSync(dest);
  assert.match(run(), /^Wrote /);
  fs.writeFileSync(input, '# PRD: Example\n> v2 · Approved 2026-12-04\n\n## Revised\nSecond.\n');
  assert.match(run(), /^Wrote /);
  assert.match(fs.readFileSync(dest, 'utf8'), /<h2>Revised<\/h2>/);
  assert.deepEqual(fs.readdirSync(path.dirname(input)).sort(), ['prd.html', 'prd.md']);
});

test('the CLI protects linked output', (t) => {
  const input = scratch(t, 'prd', '# PRD: Example\n> v1 · Draft\n\n## Original\nFirst.\n');
  const dest = input.replace(/\.md$/, '.html');
  try {
    fs.symlinkSync(input, dest);
  } catch (error) {
    if (error.code !== 'EPERM') throw error;
    t.skip('This system does not allow test symlinks.');
    return;
  }
  const run = () => execFileSync(process.execPath, [cli, 'docs/prd.md'], {
    cwd: path.dirname(path.dirname(input)), stdio: 'pipe', encoding: 'utf8',
  });
  assert.throws(run, /not generated by doc-page\.js/);
  assert.match(fs.readFileSync(input, 'utf8'), /First\./);
});

test('the generator refuses another document or a title for the wrong form', (t) => {
  const input = scratch(t, 'prd', '# Handover: Wrong form\n> v1 · Draft\n');
  assert.throws(() => generate(input), /must start with its English or Arabic document title/);
  assert.throws(() => generate(path.join(path.dirname(input), 'plan.md')), /expected docs\/prd\.md, docs\/handover\.md or docs\/it\.md/);
  assert.deepEqual(fs.readdirSync(path.dirname(input)), ['prd.md']);
});
