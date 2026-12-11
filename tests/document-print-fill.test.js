// Print the approved-look documents with the repository checker at both A4 margins.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile, execFileSync } = require('node:child_process');
const { promisify } = require('node:util');
const { createHash } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { measurePdf, failures, tools, a4Copy, removeCopy, printWebKit, ownMargins } = require('../tools/page-fill.js');
const { sameWordPositions } = require('../tools/print-boundaries.js');

const execFileAsync = promisify(execFile);
const SKILL = path.join(__dirname, '..', 'skills', 'project-docs');
const examples = path.join(SKILL, 'examples');
const fixture = path.join(__dirname, 'fixtures', 'print', 'long-prd.md');
const { chrome, missing } = tools();
const poppler = missing.length > 0 ? `missing Poppler command(s): ${missing.join(', ')}` : false;
const swift = (() => {
  if (process.platform !== 'darwin') return false;
  try { execFileSync('swiftc', ['--version'], { stdio: 'ignore' }); return true; } catch { return false; }
})();
const printers = [
  ['Chrome', poppler || (!chrome && 'needs Google Chrome to print')],
  ['WebKit', poppler || (!swift && 'needs macOS and swiftc to print with WebKit')],
];

function scratch(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'project-doc-print-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function printChrome(source, pdf, dir, timing = []) {
  return execFileAsync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer',
    '--user-data-dir=' + path.join(dir, 'profile'), ...timing,
    '--print-to-pdf=' + pdf, pathToFileURL(source).href], { timeout: 60000 });
}

async function print(source, margin, engine, dir, timing = ['--virtual-time-budget=4000']) {
  const pdf = path.join(dir, `${path.basename(source, '.html')}-${engine}-${margin}.pdf`);
  const copy = a4Copy(source, margin);
  try {
    if (engine === 'WebKit') {
      const margins = margin == null ? ownMargins(fs.readFileSync(source, 'utf8')) : { t: margin, b: margin, l: margin };
      await printWebKit(copy, pdf, margins);
    }
    else await printChrome(copy, pdf, dir, timing);
  } finally { removeCopy(copy); }
  return pdf;
}

async function checkPrinted(pdf, source, margin, engine, dir) {
  const html = fs.readFileSync(source, 'utf8');
  const margins = margin == null ? ownMargins(html) : { t: margin, r: margin, b: margin, l: margin };
  const planner = html.includes('<main class="project-document planner"');
  const it = html.includes('data-document-kind="it"');
  const itForm = it && /<main\b[^>]*\bdata-it-form="true"/.test(html);
  const result = await measurePdf(pdf, { source, margin });
  const problems = failures(result).flatMap(page =>
    [...page.problems, ...page.reviews].map(failure => `page ${page.page} ${failure}`));
  assert.ok(result.a4, 'every page prints on portrait A4');
  assert.deepEqual(problems, []);
  assert.ok(result.pages.every((p, i) => p.exempt === (!itForm && i === result.pages.length - 1)),
    itForm ? 'every form sheet gets a fill check' : 'only the last sheet is exempt');
  // Check the literal credit in the unaltered PDF, independently of the colour-marked boundary check.
  const sheets = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).trimEnd().split('\f');
  assert.equal(sheets.length, result.pages.length);
  const credit = /WorkSpace\s+Labs/g;
  assert.deepEqual(sheets.map(page => (page.match(credit) || []).length), sheets.map((_, i) =>
    Number(it && i === 0) + Number(planner || i === sheets.length - 1)));

  const bounds = execFileSync('pdftotext', ['-bbox', pdf, '-'], { encoding: 'utf8' });
  const pages = bounds.split('<page ').slice(1);
  for (const last of (it ? [] : planner ? pages : pages.slice(-1))) {
    const creditBox = /<word [^>]*?yMin="([\d.]+)"[^>]*>WorkSpace<\/word>/;
    const creditY = Number(last.match(creditBox)?.[1]);
    const paperHeight = Number(last.match(/height="([\d.]+)"/)?.[1]);
    assert.ok(creditY >= paperHeight - (margins.b + 10) * 72 / 25.4 && creditY <= paperHeight - margins.b * 72 / 25.4,
      'the printed credit begins in the bottom ten millimetres of the final printable area');
  }
  const arabic = /<html lang="ar"/.test(html);
  const name = html.match(/data-document-name="([^"]+)"/)?.[1];
  assert.ok(name);
  // Poppler can place RTL punctuation and spaces on either side of a run.
  const printedWords = value => (it ? value.toLowerCase() : value).normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '');
  if (planner && arabic) {
    await require('./fixtures/planner-folio-proof.cjs')({pdf, html, count:sheets.length, margin, margins, engine, dir, print, assert});
    return sheets.join('\f');
  }
  for (const [i, sheet] of sheets.entries()) {
    const number = arabic ? `صفحة ${i + 1} من ${sheets.length}` : `Page ${i + 1} of ${sheets.length}`;
    const footer = sheet.split('\n').map(printedWords).find(line => line.includes(printedWords(number)));
    assert.ok(footer?.includes(printedWords(name)), `sheet ${i + 1} has its localized number and document name`);
  }
  return sheets.join('\f');
}

const documents = [
  ['cedar-clinic', 'prd'], ['cedar-clinic', 'handover'], ['cedar-clinic-ar', 'prd'],
  ['cedar-clinic-ar', 'handover'], ['notes-digest', 'prd'], ['study-timer', 'prd'],
  ['cedar-clinic', 'it'], ['cedar-clinic-ar', 'it'],
  ['cedar-clinic', 'it-form'], ['cedar-clinic-ar', 'it-form'],
];

function checkDevelopmentCards(pdf, html, printed, language, engine) {
  const arabic = language === 'ar';
  const changes = arabic ? 'يتغير' : 'Changes', retained = arabic ? 'يعمل اليوم' : 'Works today';
  const marked = new Map([[2, changes], [3, changes], [4, changes], [10, changes], [11, retained], [13, changes]]);
  const cards = html.split('<div class="box requirement planner-atomic">').slice(1);
  assert.equal(cards.length, 13, 'all numbered requirements use an atomic card');
  const sheets = printed.normalize('NFKC').replace(/\p{Cf}/gu, '').split('\f');
  function sameSheet(...tokens) {
    const hits = tokens.map(token => sheets.flatMap((sheet, i) =>
      [...sheet.matchAll(new RegExp('\\b' + token + '\\b', 'g'))].map(() => i)));
    assert.equal(hits[0].length, 1, tokens[0] + ' appears once');
    for (const pages of hits.slice(1)) assert.deepEqual(pages, hits[0], tokens.join(' and ') + ' print whole');
    return sheets[hits[0][0]];
  }
  for (const [i, card] of cards.entries()) {
    const title = card.match(/<p class="rq">([^<]+)<\/p>/)?.[1];
    assert.ok(title);
    assert.doesNotMatch(title, /\((?:changes|works today|يتغير|يعمل اليوم)\)/u);
    const tags = card.match(/<div class="req-body">([\s\S]*?)<p class="rq">/)[1].replace(/<[^>]+>/g, '');
    assert.equal(tags, marked.get(i + 1) || '', 'requirement M' + (i + 1) + ' has its expected tag');
    const id = String(i + 1).padStart(2, '0');
    const sheet = sameSheet('M' + (i + 1), 'REQ' + id, 'QA' + id);
    // Native Arabic Playpen glyphs need the source check above, since Quartz
    // does not preserve their Unicode text. The Latin card markers remain readable.
    if (tags && (!arabic || engine === 'Chrome')) {
      assert.match(sheet, new RegExp(tags.replaceAll(' ', '[ \\t]+'), 'iu'), 'tag reaches the print');
    }
  }
  sameSheet('OUTCOMESTART', 'OUTCOMEEND');
  sameSheet('DATEONE', '2026-12-14');
  sameSheet('DATETWO', '2026-12-18');
  assert.match(sheets.at(-1), /Reviewer[\s\S]*Reviewer/, 'approval details and signature print together');
  assert.deepEqual((printed.match(/RISK\d{2}/g) || []).sort(),
    Array.from({ length: 11 }, (_, i) => 'RISK' + String(i + 1).padStart(2, '0')));
  if (arabic) {
    const bounds = execFileSync('pdftotext', ['-bbox', pdf, '-'], { encoding: 'utf8' });
    const tokens = /<word xMin="([\d.]+)"[^>]*>(M\d+\.|REQ\d{2})<\/word>/g;
    const left = new Map([...bounds.matchAll(tokens)].map(([, x, token]) => [token, Number(x)]));
    for (let i = 1; i <= 13; i++) {
      assert.ok(left.get('M' + i + '.') > left.get('REQ' + String(i).padStart(2, '0')),
        'Arabic requirement M' + i + ' prints its chip to the right of its sentence');
    }
  }
}

for (const [engine, skip] of printers) {
  for (const [example, name] of documents) {
    test(`${engine} prints ${example} ${name} on A4 at 10 and 15 mm with its document-specific footer`, { skip }, async (t) => {
      const dir = scratch(t);
      const source = path.join(dir, `${name}.html`);
      fs.copyFileSync(path.join(examples, example, 'docs', `${name}.html`), source);
      for (const margin of name === 'it-form' ? [10, 15, null] : [10, 15]) {
        const pdf = await print(source, margin, engine, dir);
        await checkPrinted(pdf, source, margin, engine, dir);
        if (name === 'it') {
          assert.equal(execFileSync('pdfinfo', [pdf], { encoding: 'utf8' }).match(/^Pages:\s+(\d+)/m)[1], '2');
        }
        if (name === 'prd' && example.startsWith('cedar-clinic')) {
          assert.equal(execFileSync('pdfinfo', [pdf], { encoding: 'utf8' }).match(/^Pages:\s+(\d+)/m)[1], '4');
        }
      }
    });
  }

  test(`${engine} prints the long PRD at 10 and 15 mm with whole table rows and all 72 records`, { skip }, async (t) => {
    const dir = scratch(t), docs = path.join(dir, 'docs');
    fs.mkdirSync(docs);
    const input = path.join(docs, 'prd.md'), source = path.join(docs, 'prd.html');
    fs.copyFileSync(fixture, input);
    execFileSync(process.execPath, [path.join(SKILL, 'scripts', 'doc-page.js'), input], { stdio: 'pipe' });
    for (const margin of [10, 15]) {
      const pdf = await print(source, margin, engine, dir);
      const printText = await checkPrinted(pdf, source, margin, engine, dir);
      assert.deepEqual((printText.match(/LPRD\d{3}Z/g) || []).sort(), Array.from({ length: 72 }, (_, i) => `LPRD${String(i + 1).padStart(3, '0')}Z`));
      assert.equal((printText.match(/LPRDENDZ/g) || []).length, 1);
    }
  });

  for (const language of ['en', 'ar']) {
    test(`${engine} fills the ${language} development PRD at its own A4 margins with whole cards and date rows`, { skip }, async (t) => {
      const dir = scratch(t), docs = path.join(dir, 'docs');
      fs.mkdirSync(docs);
      const input = path.join(docs, 'prd.md');
      fs.copyFileSync(path.join(__dirname, 'fixtures', 'print', 'develop-prd-' + language + '.md'), input);
      const source = require(path.join(SKILL, 'scripts', 'doc-page.js')).generate(input);
      const pdf = await print(source, null, engine, dir);
      const html = fs.readFileSync(source, 'utf8');
      const printed = await checkPrinted(pdf, source, null, engine, dir);
      checkDevelopmentCards(pdf, html, printed, language, engine);
    });
  }

  test(`${engine} prints a long IT request table with whole rows and its final row with Approval`, { skip }, async (t) => {
    const dir = scratch(t), docs = path.join(dir, 'docs');
    fs.mkdirSync(docs);
    const input = path.join(docs, 'it.md');
    const requests = Array.from({ length: 46 }, (_, n) => 'ITREQ' + String(n + 1).padStart(3, '0'));
    const rows = requests.map(id =>
      `| ${id} | A longer reason wraps so the whole row has to fit on the sheet | Service desk | 2026-12-01 | — | waiting |`);
    fs.writeFileSync(input, '# IT document: Long tracker\n> v1 · Draft\n\n## Request tracking\n\n' +
      '| What we need | Why | Who in IT | Asked on | Received on | Status |\n|---|---|---|---|---|---|\n' +
      rows.join('\n') + '\n');
    const source = require(path.join(SKILL, 'scripts/doc-page.js')).generate(input);
    for (const margin of [10, 15]) {
      const pdf = await print(source, margin, engine, dir);
      const printed = await checkPrinted(pdf, source, margin, engine, dir);
      assert.ok(Number(execFileSync('pdfinfo', [pdf], { encoding: 'utf8' }).match(/^Pages:\s+(\d+)/m)[1]) > 1);
      assert.deepEqual(printed.match(/ITREQ\d{3}/g), requests);
      const lastSheet = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).trimEnd().split('\f').at(-1);
      assert.match(lastSheet, /ITREQ046[\s\S]*?APPROVAL/i, `${margin} mm: Approval follows the final row on the same page`);
    }
  });
  for (const [lang, title, stamp, group, question, answer] of [
    ['en', 'IT document', 'v1 · Draft', 'Question group', 'Can the service desk confirm the request', 'Write the answer here'],
    ['ar', 'وثيقة تقنية المعلومات', 'الإصدار 1 · مسودة', 'مجموعة أسئلة', 'هل يمكن لمسؤول تقنية المعلومات تأكيد الطلب', 'يرجى تأكيد الإجابة'],
  ]) {
    test(`${engine} prints a long ${lang} IT form at both A4 margins with whole rows and a filled last sheet`, { skip }, async (t) => {
      const dir = scratch(t);
      const docs = path.join(dir, 'docs');
      fs.mkdirSync(docs);
      const input = path.join(docs, 'it.md');
      const markers = Array.from({ length: 64 }, (_, index) => String(index + 1).padStart(3, '0'));
      const rows = markers.map((id, index) =>
        `${index % 16 === 0 ? `\n## ${group} ${index / 16 + 1}\n` : ''}- **ROW${id}Q ${question} ${lang === 'ar' ? '؟' : '?'}** ${index % 2 ? `${answer} ROW${id}A.` : ''}`);
      fs.writeFileSync(input, `# ${title}: Print test\n> ${stamp}\n` + rows.join('\n') + '\n');
      const source = path.join(docs, 'it-form.html');
      execFileSync(process.execPath, [path.join(SKILL, 'scripts', 'doc-page.js'), input, '--form'], { stdio: 'pipe' });
      for (const margin of [10, 15]) {
        const pdf = await print(source, margin, engine, dir);
        await checkPrinted(pdf, source, margin, engine, dir);
        const sheets = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).trimEnd().split('\f');
        assert.ok(sheets.length >= 3);
        const countMark = (sheet, marker) => (sheet.match(new RegExp(marker, 'g')) || []).length;
        for (const [index, id] of markers.entries()) {
          const questionPages = sheets.map(sheet => countMark(sheet, 'ROW' + id + 'Q'));
          assert.equal(questionPages.reduce((a, b) => a + b, 0), 1);
          const answerPages = sheets.map(sheet => countMark(sheet, 'ROW' + id + 'A'));
          assert.deepEqual(answerPages, index % 2 ? questionPages : questionPages.map(() => 0));
        }
      }
    });
  }
}

for (const [engine, skip] of printers) {
  for (const [language, header, status, roles, wholeWords] of [
    ['en', '# IT document: Tracker\n> v1 · Draft\n\n## Request tracking\n\n' +
      '| What we need | Why | Who in IT | Asked on | Received on | Status |', 'waiting',
    ['IT infrastructure lead', 'Database administrator'], ['infrastructure', 'administrator']],
    ['ar', '# وثيقة تقنية المعلومات: متابعة\n> الإصدار 1 · مسودة\n\n## متابعة الطلبات\n\n' +
      '| ما نحتاجه | السبب | المسؤول في تقنية المعلومات | تاريخ الطلب | تاريخ الاستلام | الحالة |', 'قيد الانتظار',
    ['مسؤول تقنية المعلومات', 'مدير البنية التحتية والمعلومات'], ['مسؤول', 'التحتية', 'والمعلومات']],
  ]) {
    test(`${engine} keeps ${language} IT roles whole and breaks a long hostname after a dot`, { skip }, async (t) => {
      const dir = scratch(t), docs = path.join(dir, 'docs');
      fs.mkdirSync(docs);
      const input = path.join(docs, 'it.md');
      const hostname = 'internal-tracker.example.test';
      const rows = roles.map((role, i) => `| ${i ? 'QA' : hostname} | — | ${role} | — | — | ${status} |`);
      fs.writeFileSync(input, header + '\n|---|---|---|---|---|---|\n' + rows.join('\n') + '\n');
      const source = require(path.join(SKILL, 'scripts/doc-page.js')).generate(input);
      const pdf = await print(source, 15, engine, dir);
      const xml = execFileSync('pdftotext', ['-bbox', pdf, '-'], { encoding: 'utf8' });
      const words = [...xml.matchAll(/<word [^>]+>(.*?)<\/word>/g)].map(([, word]) => word.normalize('NFKC').replace(/\p{Cf}/gu, ''));
      for (const word of wholeWords) {
        assert.ok(words.includes(word) || words.includes([...word].reverse().join('')), `prints ${word} as one word`);
      }
      const first = words.find(word => word.startsWith('internal-tracker.'));
      assert.ok(first?.endsWith('.') && words.includes(hostname.slice(first.length)), 'the two hostname pieces meet at a dot');
    });
  }
}

async function synthetic(t, css, content, engine = 'Chrome', form = false) {
  const dir = scratch(t), source = path.join(dir, 'probe.html');
  const it = form ? ' data-document-kind="it" data-it-form="true"' : '';
  fs.writeFileSync(source, `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>@page{size:A4;margin:10mm}body{margin:0}${css}</style></head><body><main class="project-document"${it}>${content}</main></body></html>`);
  const pdf = await print(source, 10, engine, dir);
  return measurePdf(pdf, { source, margin: 10 });
}

const chromeSkip = printers[0][1];
const webKitSkip = printers[1][1];
const credit = '<footer class="document-credit">WorkSpace Labs</footer>';

function fullDraft(language, dir) {
  const arabic = language === 'ar';
  const reference = fs.readFileSync(path.join(SKILL, 'references', 'it.md'), 'utf8').replace(/\r\n/g, '\n');
  const bank = arabic ? reference.split(/^### الأسئلة بالعربية$/m)[1] :
    reference.split(/^## The questions$/m)[1].split(/^## Make the form for IT$/m)[0];
  const groups = bank.split(arabic ? /^#### /m : /^### /m).slice(1);
  const title = arabic ? '# وثيقة تقنية المعلومات: كل الأسئلة\n> الإصدار 1 · مسودة' :
    '# IT document: All questions\n> v1 · Draft';
  const tracking = arabic ? '## متابعة الطلبات\n\n| ما نحتاجه | السبب | المسؤول في تقنية المعلومات | تاريخ الطلب | تاريخ الاستلام | الحالة |' :
    '## Request tracking\n\n| What we need | Why | Who in IT | Asked on | Received on | Status |';
  let questionCount = 0;
  const questions = groups.map(group => {
    const [heading, ...lines] = group.split('\n');
    const rows = lines.filter(line => line.startsWith('- '));
    questionCount += rows.length;
    return ['## ' + heading, ...rows.map(line => '- **' + line.slice(2).replace(/\*\*|`/g, '') + '**')].join('\n');
  });
  assert.equal(groups.length, 17, 'the Draft uses every question group');
  assert.equal(questionCount, 101, 'the Draft uses all 101 unanswered questions');
  const docs = path.join(dir, 'docs');
  fs.mkdirSync(docs);
  const input = path.join(docs, 'it.md');
  const draft = [title, ...questions, tracking + '\n|---|---|---|---|---|---|'].join('\n\n') + '\n';
  fs.writeFileSync(input, draft);
  execFileSync(process.execPath, [path.join(SKILL, 'scripts', 'doc-page.js'), input, '--form'], { stdio: 'pipe' });
  return { source: path.join(docs, 'it-form.html'), questionMarks: draft.match(/[?؟]/gu).length };
}

function fullDraftPrintProblems(pdf, language, margin, questionMarks) {
  const label = margin == null ? 'default margins' : `${margin} mm`;
  const info = execFileSync('pdfinfo', [pdf], { encoding: 'utf8' });
  const count = Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);
  assert.ok(count > 1, `${label}: the long Draft spans multiple PDF pages`);
  assert.match(info, /^Page size:\s+[\d.]+ x [\d.]+ pts \(A4\)/m, `${label}: the PDF uses A4`);
  const printed = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' });
  assert.equal((printed.match(/[?؟]/gu) || []).length, questionMarks, `${label}: the PDF retains every question mark`);
  const pages = printed.split('\f');
  if (pages.at(-1) === '') pages.pop(); // The last form feed terminates the final real page.
  assert.equal(pages.length, count, `${label}: extract each of the ${count} physical PDF pages`);
  // Poppler may reorder the RTL full stop or insert direction marks.
  const lines = pages[0].normalize('NFKC').replace(/[\p{Cf}.]/gu, '').split('\n').map(line => line.trim()).filter(Boolean);
  const formTitle = language === 'ar' ? ['أسئلة', 'لتقنية المعلومات'] : ['Questions', 'for IT'];
  assert.ok(lines.some((line, index) => line === formTitle[0] && lines[index + 1] === formTitle[1]),
    `${label}: the approved two-line form title prints`);

  const folio = language === 'ar' ? /صفحة(\d+)من(\d+)/g : /page(\d+)of(\d+)/g;
  return pages.flatMap((page, index) => {
    const lines = page.split('\n').map(line => line.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
    const numbers = lines.flatMap(line => [...line.matchAll(folio)].map(match => `${match[1]}/${match[2]}`));
    const description = `${label}: PDF page ${index + 1} of ${count}`;
    if (lines.every(line => !line)) return [`${description} is empty`];
    return numbers.length === 1 && numbers[0] === `${index + 1}/${count}` ? [] :
      [`${description} prints folio ${numbers.join(', ') || '(missing)'}`];
  });
}

for (const language of ['en', 'ar']) {
  for (const [engine, label, skip, timing] of [
    ['Chrome', 'Chrome without a time budget', chromeSkip, []],
    ['Chrome', 'Chrome with a time budget', chromeSkip, ['--virtual-time-budget=6000']],
    ['WebKit', 'native WebKit', webKitSkip, []],
  ]) {
    test(`${label} prints all 101 ${language} IT form questions with one folio per PDF page`, { skip }, async (t) => {
      const dir = scratch(t);
      const { source, questionMarks } = fullDraft(language, dir);
      const problems = [];
      for (const margin of [null, 10, 15]) {
        const pdf = await print(source, margin, engine, dir, timing);
        problems.push(...fullDraftPrintProblems(pdf, language, margin, questionMarks));
      }
      assert.deepEqual(problems, []);
    });
  }
}

function assertArabicFooterClear(pdf) {
  const xml = execFileSync('pdftotext', ['-bbox-layout', pdf, '-'], { encoding: 'utf8' });
  const pages = [...xml.matchAll(/<page width="([\d.]+)" height="([\d.]+)">([\s\S]*?)<\/page>/g)];
  assert.equal(pages.length, 2, 'the example keeps both sheets');
  assert.equal((xml.match(/؟/gu) || []).length, 12, 'all twelve questions print');

  // Poppler can return each Arabic word in visual order. Accept either direction.
  const hasWord = (text, word) => text.includes(word) || text.includes([...word].reverse().join(''));
  for (const [index, [, width, height, body]] of pages.entries()) {
    const lines = [...body.matchAll(/<line xMin="([\d.]+)" yMin="([\d.]+)" xMax="[\d.]+" yMax="([\d.]+)">([\s\S]*?)<\/line>/g)]
      .map(([, left, top, bottom, content]) => ({
        left: Number(left), top: Number(top), bottom: Number(bottom),
        text: [...content.matchAll(/<word [^>]+>(.*?)<\/word>/g)].map(word => word[1]).join(' '),
      }));
    const number = lines.find(line => line.top > height * .8 && line.left < width / 4 && hasWord(line.text, 'صفحة'));
    const title = lines.find(line => number && line.left > width / 2 && Math.abs(line.top - number.top) < 4 &&
      hasWord(line.text, 'تقنية') && hasWord(line.text, 'سيدر'));
    assert.ok(number && title, 'page ' + (index + 1) + ' has its folio title and page number');
    assert.equal(lines.filter(line => line.text.includes('WorkSpace')).length, 1,
      'page ' + (index + 1) + ' has its mast or credit');
    const footerTop = Math.min(number.top, title.top);
    for (const line of lines.filter(line => line !== number && line !== title)) {
      assert.ok(line.bottom <= footerTop,
        'page ' + (index + 1) + ' body line "' + line.text + '" ends at ' + line.bottom +
        ' pt and crosses the folio at ' + footerTop + ' pt');
    }
  }
}

function openPrintWhileFontsLoad(html) {
  const [tag, original] = html.match(/<script>([\s\S]*?)<\/script>/);
  // End the parser's script task with the print event while font decoding is pending.
  const script = original + "\ndispatchEvent(new Event('beforeprint'));\n";
  const hash = value => createHash('sha256').update(value).digest('base64');
  return html.replace(hash(original), hash(script)).replace(tag, () => '<script>' + script + '</script>');
}

for (const name of ['it', 'it-form']) {
  test('Chrome prints Arabic ' + name + ' without waiting and keeps body text out of the folio', { skip: chromeSkip }, async (t) => {
    const dir = scratch(t);
    const source = path.join(examples, 'cedar-clinic-ar', 'docs', name + '.html');
    for (const [variant, input] of [['immediate', source], ['early-beforeprint', path.join(dir, name + '.html')]]) {
      if (variant === 'early-beforeprint') {
        fs.writeFileSync(input, openPrintWhileFontsLoad(fs.readFileSync(source, 'utf8')));
      }
      const pdf = path.join(dir, variant + '.pdf');
      await printChrome(input, pdf, dir);
      assertArabicFooterClear(pdf);
    }
  });
}

test('WebKit rejects a last-sheet credit outside the bottom band even when it appears once', { skip: webKitSkip }, async (t) => {
  const result = await synthetic(t, '', `<h1>Title</h1><p>The first paragraph</p>${credit}`, 'WebKit');
  assert.ok(result.a4);
  assert.equal(result.pages.length, 1);
  assert.deepEqual(result.pages[0].problems, ['has its credit above the foot of the last page']);
});
test('the project-document checker names a sparse first sheet, a stranded heading and an early credit', { skip: chromeSkip }, async (t) => {
  const result = await synthetic(t, 'main{padding-top:80mm}section{break-before:page}', `<p>A short first page</p>${credit}<h2>Stranded heading</h2><section><p>The heading content</p></section>`);
  assert.match(result.pages[0].problems.join('\n'), /empty above its first text/);
  assert.match(result.pages[0].problems.join('\n'), /empty below its text/);
  assert.match(result.pages[0].problems.join('\n'), /title “Stranded heading” alone/);
  assert.match(result.pages[0].problems.join('\n'), /credit before the last page/);
  assert.match(result.pages[1].problems.join('\n'), /missing the last-page credit/);
});

test('the project-document checker refuses a repeated or high credit on a single sheet', { skip: chromeSkip }, async (t) => {
  const result = await synthetic(t, '', `<h1>Title</h1><p>The first paragraph</p>${credit}${credit}`);
  assert.equal(result.pages.length, 1);
  assert.match(result.pages[0].problems.join('\n'), /single “WorkSpace Labs” credit/);
  assert.match(result.pages[0].problems.join('\n'), /credit above the foot/);
  const word = (x, y, width, text) => `xMin="${x}" yMin="${y}" xMax="${x + width}" yMax="${y + 8}">${text}`;
  const positions = (creditX = 0, creditY = 0, bodyX = 0) => [[
    word(50 + bodyX, 100, 20, 'Body'), word(480 + creditX, 780 + creditY, 46, 'WorkSpace'),
    word(530 + creditX, 780 + creditY, 22, 'Labs'),
  ].sort().join('\n')];
  assert.equal(sameWordPositions(positions(), positions(0.75), true), true, 'accept observed Quartz horizontal credit jitter within one CSS pixel');
  assert.equal(sameWordPositions(positions(), positions(0.8), true), false);
  assert.equal(sameWordPositions(positions(), positions(0, 0.1), true), false);
  assert.equal(sameWordPositions(positions(), positions(0, 0, 0.1), true), false);
  assert.equal(sameWordPositions(positions(), positions(0.75)), false, 'other engines retain exact equality');
});

test('the project-document checker catches an actual table row split across two sheets', { skip: chromeSkip }, async (t) => {
  const cells = '<p>A long row continues here.</p>'.repeat(85);
  const result = await synthetic(t, 'p{margin:0;line-height:24px}', `<h1>Title</h1><table><tbody><tr><td>${cells}</td><td>Other cell.</td></tr></tbody></table>${credit}`);
  assert.ok(result.pages.length > 1);
  assert.ok(result.pages.some((p) => p.problems.includes('splits a table row across the page break')));
});

test('the IT form checker catches an empty closing sheet that stranded the signatures', { skip: chromeSkip }, async (t) => {
  const before = '<div class="it-mast"><span class="it-brand">WorkSpace Labs</span></div>' +
    '<h2 class="it-tracking-title">Request tracking</h2><table><tr><td>First row</td></tr></table>' +
    '<h2 class="it-notes-title">Notes</h2><p>Writing space</p>';
  const after = '<section><div class="it-sign">Answered by</div>' + credit + '</section>';
  const result = await synthetic(t, 'section{break-before:page}', before + after, 'Chrome', true);
  assert.equal(result.pages.length, 2);
  assert.equal(result.pages[1].exempt, false);
  assert.match(result.pages[1].problems.join('\n'), /empty between the form body and the folio/);
  assert.match(result.pages[1].problems.join('\n'), /keep the form signatures, notes and request tracking together/);
});

for (const [engine, skip] of printers) {
  test(engine + ' prints the yellow marker without opaque dark bands', {skip}, async (t) => {
    const dir = scratch(t), docs = path.join(dir,'docs'); fs.mkdirSync(docs);
    const input = path.join(docs,'prd.md');
    fs.writeFileSync(input,'# PRD: Marked words\n> v1 · Draft\n\n## What it is\nPaper **MARKER999** paper.\n');
    const html = require(path.join(SKILL,'scripts/doc-page')).generate(input);
    const pdf = await print(html,10,engine,dir);
    const xml = execFileSync('pdftotext',['-bbox',pdf,'-'],{encoding:'utf8'});
    const bounds = xml.match(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">MARKER999<\/word>/);
    assert.ok(bounds,'the print contains the marked word');
    const [x,y,r,b] = bounds.slice(1).map(v => +v * 2);
    const w = Math.floor(r-x), h = Math.ceil(b-y)+4;
    const rgb = execFileSync('pdftoppm',['-singlefile','-f','1','-r','144','-x',String(Math.floor(x)),
      '-y',String(Math.floor(y)-2),'-W',String(w),'-H',String(h),pdf]);
    const pixels = rgb.subarray(rgb.indexOf(Buffer.from('\n255\n'))+5);
    let yellow = 0, longestDarkRun = 0;
    for (let row = 0; row < h; row++) {
      let run = 0;
      for (let col = 0; col < w; col++) {
        const i = 3*(row*w+col), red = pixels[i], green = pixels[i+1], blue = pixels[i+2];
        if (red>220 && green>190 && green<247 && blue<195 && red-blue>45) yellow++;
        run = Math.max(red,green,blue)<70 ? run+1 : 0;
        longestDarkRun = Math.max(longestDarkRun,run);
      }
    }
    assert.ok(yellow > .1*w*h,'yellow ink appears behind the word');
    assert.ok(longestDarkRun < .5*w, 'a dark band spans '+longestDarkRun+' of '+w+' pixels');
  });
}
