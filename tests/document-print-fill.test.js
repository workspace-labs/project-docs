// Print the approved-look documents with the repository checker at both A4 margins.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { measurePdf, failures, tools, a4Copy, printWebKit } = require('../tools/page-fill.js');
const { sameWordPositions } = require('../tools/print-boundaries.js');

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

function print(source, margin, engine, dir) {
  const pdf = path.join(dir, `${path.basename(source, '.html')}-${engine}-${margin}.pdf`);
  const copy = a4Copy(source, margin);
  try {
    if (engine === 'WebKit') printWebKit(copy, pdf, { t: margin, b: margin, l: margin });
    else execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer',
      '--user-data-dir=' + path.join(dir, 'profile'), '--virtual-time-budget=4000',
      '--print-to-pdf=' + pdf, pathToFileURL(copy).href], { stdio: 'pipe', timeout: 60000 });
  } finally { fs.rmSync(copy, { force: true }); }
  return pdf;
}

function checkPrinted(pdf, source, margin) {
  const result = measurePdf(pdf, { source, margin });
  const problems = failures(result).flatMap(page =>
    [...page.problems, ...page.reviews].map(failure => `page ${page.page} ${failure}`));
  assert.ok(result.a4, 'every page prints on portrait A4');
  assert.deepEqual(problems, []);
  assert.ok(result.pages.every((p, i) => p.exempt === (i === result.pages.length - 1)), 'only the last sheet is exempt');
  // Check the literal credit in the unaltered PDF, independently of the colour-marked boundary check.
  const sheets = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).trimEnd().split('\f');
  assert.equal(sheets.length, result.pages.length);
  assert.deepEqual(sheets.map((page) => (page.match(/WorkSpace\s+Labs/g) || []).length), sheets.map((_, i) => i === sheets.length - 1 ? 1 : 0));

  const bounds = execFileSync('pdftotext', ['-bbox', pdf, '-'], { encoding: 'utf8' });
  const last = bounds.split('<page ').at(-1);
  const creditY = Number(last.match(/<word [^>]*?yMin="([\d.]+)"[^>]*>WorkSpace<\/word>/)?.[1]);
  const paperHeight = Number(last.match(/height="([\d.]+)"/)?.[1]);
  assert.ok(creditY >= paperHeight - (margin + 10) * 72 / 25.4 && creditY <= paperHeight - margin * 72 / 25.4,
    'the printed credit begins in the bottom ten millimetres of the final printable area');

  const html = fs.readFileSync(source, 'utf8');
  const arabic = /<html lang="ar"/.test(html);
  const name = html.match(/data-document-name="([^"]+)"/)?.[1];
  assert.ok(name);
  // Poppler can place RTL punctuation and spaces on either side of a run.
  const printedWords = value => value.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '');
  for (const [i, sheet] of sheets.entries()) {
    const number = arabic ? `صفحة ${i + 1} من ${sheets.length}` : `Page ${i + 1} of ${sheets.length}`;
    const footer = sheet.split('\n').map(printedWords).find(line => line.includes(printedWords(number)));
    assert.ok(footer?.includes(printedWords(name)), `sheet ${i + 1} has its localized number and document name`);
  }
  return sheets.join('\n');
}

const documents = [
  ['cedar-clinic', 'prd'], ['cedar-clinic', 'handover'], ['cedar-clinic-ar', 'prd'],
  ['cedar-clinic-ar', 'handover'], ['notes-digest', 'prd'], ['study-timer', 'prd'],
];
for (const [engine, skip] of printers) {
  for (const [example, name] of documents) {
    test(`${engine} prints ${example} ${name} on A4 at 10 and 15 mm with one credit at the last sheet foot`, { skip }, (t) => {
      const dir = scratch(t);
      const source = path.join(dir, `${name}.html`);
      fs.copyFileSync(path.join(examples, example, 'docs', `${name}.html`), source);
      for (const margin of [10, 15]) checkPrinted(print(source, margin, engine, dir), source, margin);
    });
  }

  test(`${engine} prints the long PRD at 10 and 15 mm with whole table rows and all 72 records`, { skip }, (t) => {
    const dir = scratch(t), docs = path.join(dir, 'docs');
    fs.mkdirSync(docs);
    const input = path.join(docs, 'prd.md'), source = path.join(docs, 'prd.html');
    fs.copyFileSync(fixture, input);
    execFileSync(process.execPath, [path.join(SKILL, 'scripts', 'doc-page.js'), input], { stdio: 'pipe' });
    for (const margin of [10, 15]) {
      const printText = checkPrinted(print(source, margin, engine, dir), source, margin);
      assert.deepEqual((printText.match(/LPRD\d{3}Z/g) || []).sort(), Array.from({ length: 72 }, (_, i) => `LPRD${String(i + 1).padStart(3, '0')}Z`));
      assert.equal((printText.match(/LPRDENDZ/g) || []).length, 1);
    }
  });
}

function synthetic(t, css, content, engine = 'Chrome') {
  const dir = scratch(t), source = path.join(dir, 'probe.html');
  fs.writeFileSync(source, `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>@page{size:A4;margin:10mm}body{margin:0}${css}</style></head><body><main class="project-document">${content}</main></body></html>`);
  return measurePdf(print(source, 10, engine, dir), { source, margin: 10 });
}

const chromeSkip = printers[0][1];
const webKitSkip = printers[1][1];
const credit = '<footer class="document-credit">WorkSpace Labs</footer>';

test('WebKit rejects a last-sheet credit outside the bottom band even when it appears once', { skip: webKitSkip }, (t) => {
  const result = synthetic(t, '', `<h1>Title</h1><p>The first paragraph</p>${credit}`, 'WebKit');
  assert.ok(result.a4);
  assert.equal(result.pages.length, 1);
  assert.deepEqual(result.pages[0].problems, ['has its credit above the foot of the last page']);
});
test('the project-document checker names a sparse first sheet, a stranded heading and an early credit', { skip: chromeSkip }, (t) => {
  const result = synthetic(t, 'main{padding-top:80mm}section{break-before:page}', `<p>A short first page</p>${credit}<h2>Stranded heading</h2><section><p>The heading content</p></section>`);
  assert.match(result.pages[0].problems.join('\n'), /empty above its first text/);
  assert.match(result.pages[0].problems.join('\n'), /empty below its text/);
  assert.match(result.pages[0].problems.join('\n'), /title “Stranded heading” alone/);
  assert.match(result.pages[0].problems.join('\n'), /credit before the last page/);
  assert.match(result.pages[1].problems.join('\n'), /missing the last-page credit/);
});

test('the project-document checker refuses a repeated or high credit on a single sheet', { skip: chromeSkip }, (t) => {
  const result = synthetic(t, '', `<h1>Title</h1><p>The first paragraph</p>${credit}${credit}`);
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

test('the project-document checker catches an actual table row split across two sheets', { skip: chromeSkip }, (t) => {
  const cells = '<p>A long row continues here.</p>'.repeat(85);
  const result = synthetic(t, 'p{margin:0;line-height:24px}', `<h1>Title</h1><table><tbody><tr><td>${cells}</td><td>Other cell.</td></tr></tbody></table>${credit}`);
  assert.ok(result.pages.length > 1);
  assert.ok(result.pages.some((p) => p.problems.includes('splits a table row across the page break')));
});
