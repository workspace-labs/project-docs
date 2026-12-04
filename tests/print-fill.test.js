// Printed pages without gaps (owner's report and review rounds 1–4, 2026-12-04). The example Plans and the blank
// meeting form in both languages are printed to verified A4 and checked with tools/page-fill.js: no middle page
// more than a quarter empty (a form's first page counts), no title alone at the foot of a page, no gap inside a
// Plan page, no dated change split across pages. Trap pages prove the checker fails what it must, and on macOS
// the Plans are also printed with the system WebKit. Without Chrome or poppler the tests are skipped and say so.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { execFileSync, spawnSync } = require('node:child_process');
const { measure, measurePdf, failures, tools, a4Copy, printWebKit } = require('../tools/page-fill.js');

const ROOT = path.join(__dirname, '..');
const SKILL = path.join(ROOT, 'skills', 'project-docs');
const TRAPS = path.join(__dirname, 'fixtures', 'print');
const { chrome, missing } = tools();
const needPoppler = missing.length ? 'missing Poppler command(s): ' + missing.join(', ') : false;
const skip = needPoppler || (!chrome && 'needs Google Chrome to print');
const said = (r) => r.pages.map((p) => `p${p.page} text ${p.text}% ink ${p.ink}% ${[...p.problems, ...p.reviews].join('; ')}`).join(' | ');
const passes = (r) => { assert.ok(r.a4, 'printed on A4'); assert.deepStrictEqual(failures(r), [], said(r)); };
const tmp = (name) => fs.mkdtempSync(path.join(os.tmpdir(), name));
const plan = (name) => path.join(SKILL, 'examples', name, 'docs', 'plan.html');

// A copy of a page with one print rule taken out, beside the original so its fonts and links still load.
function without(file, rule, replacement = '') {
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(text.includes(rule), `the page still has the rule ${rule}`);
  const copy = path.join(path.dirname(file), `.print-test-${process.pid}-${path.basename(file)}`);
  fs.writeFileSync(copy, text.replace(rule, replacement));
  return copy;
}
// The Plan page made from a plan file, in a scratch folder.
function planFrom(source, edit = (text) => text) {
  const dir = tmp('plan-');
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, 'docs', 'pl' + 'an.md'), edit(fs.readFileSync(source, 'utf8')));
  execFileSync(process.execPath, [path.join(SKILL, 'scripts', 'plan-page.js'), path.join(dir, 'docs', 'pl' + 'an.md')], { stdio: 'ignore' });
  return { dir, page: path.join(dir, 'docs', 'plan.html') };
}
// The blank form a person prints for a new client, made from the template in the guide.
function blankForm(lang) {
  const guide = fs.readFileSync(path.join(SKILL, 'references', 'meeting-form.md'), 'utf8');
  const part = lang === 'ar' ? guide.split('## In Arabic')[1] : guide.split('## The form')[1];
  const form = part.split('```markdown')[1].split('```')[0]
    .replace('<Project name>', 'Corner Bakery orders').replace('<اسم المشروع>', 'طلبات مخبز الزاوية');
  const dir = tmp(`blank-form-${lang}-`);
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, 'docs', 'meeting-form.md'), form.replace(/^\n/, ''));
  execFileSync(process.execPath, [path.join(SKILL, 'scripts', 'meeting-page.js'), 'docs/meeting-form.md'], { cwd: dir, stdio: 'ignore' });
  return { dir, page: path.join(dir, 'docs', 'meeting-form.html') };
}

for (const name of ['cedar-clinic', 'cedar-clinic-ar', 'notes-digest', 'study-timer']) {
  for (const margin of [10, 15]) {
    test(`(${name}) the printed Plan passes on A4 at ${margin} mm margins`, { skip }, () => passes(measure(plan(name), { margin })));
  }
}

test('a Plan with extra notes keeps its dated changes and titles whole at 10 and 15 mm', { skip }, () => {
  const { dir, page } = planFrom(path.join(TRAPS, 'extra-notes-en.md'));
  try { for (const margin of [10, 15]) passes(measure(page, { margin })); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

for (const lang of ['en', 'ar']) {
  test(`(${lang}) the printed blank meeting form passes on A4 with its own margins and at 10 mm`, { skip }, () => {
    const { dir, page } = blankForm(lang);
    try { passes(measure(page)); passes(measure(page, { margin: 10 })); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
}

test('a changed-margin copy keeps the form stylesheet allowed by its content security policy', () => {
  const { dir, page } = blankForm('en');
  try {
    const copy = a4Copy(page, 10);
    try {
      const text = fs.readFileSync(copy, 'utf8');
      const style = text.match(/<style>([\s\S]*?)<\/style>/)[1];
      assert.match(style, /@page\{size:A4;margin:10mm\}$/);
      const hash = crypto.createHash('sha256').update(style, 'utf8').digest('base64');
      assert.ok(text.includes(`'sha256-${hash}'`), 'the policy names the changed stylesheet');
    } finally { fs.rmSync(copy, { force: true }); }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// Trap pages: each must be refused. They are the ways an earlier checker passed a bad page.
const traps = [
  ['empty-middle.html', 2, /empty/], ['near-threshold.html', 2, /26% empty/], ['sparse-first.html', 1, /empty/],
  ['empty-table.html', 2, /look at it/], ['border-plan.html', 2, /below its text/],
];
for (const [file, page, said2] of traps) {
  test(`the checker refuses the trap page ${file}`, { skip }, () => {
    const bad = failures(measure(path.join(TRAPS, file)));
    const hit = bad.find((p) => p.page === page);
    assert.ok(hit, `page ${page} is refused`);
    assert.match([...hit.problems, ...hit.reviews].join(' '), said2);
  });
}

test('without the keep-together rule a part title is caught alone at the foot of a page', { skip }, () => {
  const copy = without(plan('cedar-clinic'), '.d-head,.tl li,.chg,.top{break-inside:avoid}', '.d-head,.tl li,.chg{break-inside:avoid}');
  try { assert.ok(failures(measure(copy, { margin: 10 })).some((p) => p.problems.some((m) => /title .* alone/.test(m)))); } finally { fs.rmSync(copy, { force: true }); }
});

test('without the keep-whole rule for dated changes a split change is caught', { skip }, () => {
  const { dir, page } = planFrom(path.join(TRAPS, 'extra-notes-en.md'));
  try {
    const copy = without(page, '.d-head,.tl li,.chg,.top{break-inside:avoid}', '.d-head,.tl li,.top{break-inside:avoid}');
    assert.ok(failures(measure(copy, { margin: 15 })).some((p) => p.problems.some((m) => /splits a dated change/.test(m))));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the 0.20.0 meeting form rule is caught leaving page 4 nearly empty', { skip }, () => {
  const { dir, page } = blankForm('en');
  try {
    const old = path.join(dir, 'docs', 'old.html');
    const text = fs.readFileSync(page, 'utf8');
    const style = text.match(/<style>([\s\S]*?)<\/style>/)[1];
    const oldStyle = style.replace('  h2, h3 { break-after: avoid; }', '  h2, h3, legend { break-after: avoid; }');
    const h = (s) => `'sha256-${crypto.createHash('sha256').update(s, 'utf8').digest('base64')}'`;
    fs.writeFileSync(old, text.replace(style, oldStyle).replace(h(style), h(oldStyle)));
    assert.ok(failures(measure(old)).some((p) => p.page === 4));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// The system WebKit (Safari's engine), on a Mac with the Swift compiler.
const swiftc = (() => { try { execFileSync('swiftc', ['--version'], { stdio: 'ignore' }); return process.platform === 'darwin'; } catch { return false; } })();
const skipWebKit = needPoppler || (!swiftc && 'needs macOS and swiftc to print with WebKit');
function withPrinted(page, margin, engine, inspect) {
  const dir = tmp('rendered-page-'), pdf = path.join(dir, 'out.pdf');
  try {
    if (engine === 'WebKit') printWebKit(page, pdf, { t: margin, b: margin, l: margin });
    else {
      const copy = a4Copy(page, margin);
      try {
        execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer',
          '--user-data-dir=' + path.join(dir, 'profile'), '--print-to-pdf=' + pdf, pathToFileURL(copy).href],
          { stdio: 'ignore', timeout: 60000 });
      } finally { fs.rmSync(copy, { force: true }); }
    }
    return inspect(pdf);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
const native = (page, margin) => withPrinted(page, margin, 'WebKit', (pdf) => measurePdf(pdf, { source: page, margin }));
for (const name of ['cedar-clinic', 'cedar-clinic-ar', 'notes-digest', 'study-timer']) {
  for (const margin of [10, 15]) {
    test(`(${name}) the Plan printed by WebKit passes at ${margin} mm`, { skip: skipWebKit }, () => {
      passes(native(plan(name), margin));
    });
  }
}
test('a step card left as a flex box is caught in WebKit', { skip: skipWebKit }, () => {
  const copy = without(plan('cedar-clinic'), '.sheet{display:block;overflow:visible;width:auto;', '.sheet{');
  try { assert.ok(failures(native(copy, 10)).length > 0); } finally { fs.rmSync(copy, { force: true }); }
});

for (const lang of ['en', 'ar']) {
  test(`(${lang}) native blank forms count visible headings and keep their writing space`, { skip: skipWebKit }, () => {
    const { dir, page } = blankForm(lang);
    try {
      for (const margin of [null, 10, 15]) {
        const src = margin == null ? page : a4Copy(page, margin);
        const pdf = path.join(dir, `form-${margin}.pdf`);
        printWebKit(src, pdf, { t: margin ?? 16, b: margin ?? 17, l: margin ?? 15 });
        const r = measurePdf(pdf, { source: page, margin });
        assert.ok(r.a4, said(r));
        for (const p of r.pages) {
          assert.deepEqual(p.problems, [], said(r));
          // This page has ruled answer space below the last label. The CLI still requests inspection.
          if (lang === 'en' && margin === 10 && p.page === 7 && p.reviews.length) {
            assert.equal(p.reviews.length, 1, said(r));
            assert.match(p.reviews[0], /looks full, but its text ends/);
            assert.ok(p.ink >= 75, said(r));
          } else assert.deepEqual(p.reviews, [], said(r));
        }
      }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
}

for (const [engine, render, reason] of [
  ['Chrome', (page, margin) => measure(page, { margin }), skip],
  ['WebKit', native, skipWebKit],
]) {
  for (const lang of ['en', 'ar']) {
    test(`(${engine}, ${lang}) decision lists continue between complete entries at both margins`, { skip: reason }, () => {
      for (const count of [12, 40]) {
        const { dir, page } = planFrom(path.join(TRAPS, `history-${lang}.md`), (markdown) =>
          markdown.split('\n').filter((line) => Number(line.match(/N(\d{3})Z/)?.[1] || 0) <= count).join('\n'));
        try { for (const margin of [10, 15]) passes(render(page, margin)); }
        finally { fs.rmSync(dir, { recursive: true, force: true }); }
      }
    });
  }
  test(`(${engine}) oversized English and Arabic checks print every numbered sentence exactly once`, { skip: reason }, () => {
    for (const lang of ['en', 'ar']) {
      const { dir, page } = planFrom(path.join(TRAPS, `long-check-${lang}.md`));
      try {
        for (const margin of [10, 15]) withPrinted(page, margin, engine, (pdf) => {
          const text = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' });
          const markers = text.match(/P\d{3}Z/g) || [];
          assert.deepEqual(markers.sort(), Array.from({ length: 150 }, (_, i) => 'P' + String(i + 1).padStart(3, '0') + 'Z'));
          assert.equal((text.match(/END150Z/g) || []).length, 1);
          passes(measurePdf(pdf, { source: page, margin }));
        });
      } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    }
  });
  test(`(${engine}) a status badge cannot count as a step's first instruction in either language`, { skip: reason }, () => {
    for (const lang of ['ar', 'en']) {
      const ar = lang === 'ar', title = ar ? 'تأكيد الموعد' : 'Confirm the appointment';
      const head = `<div class="d-head"><h2>${title}</h2><span class="state">${ar ? 'بانتظار قرار' : 'Waiting for a decision'}</span></div>`;
      const body = `<p>${ar ? 'اختر اليوم.' : 'Choose a day.'}</p>`;
      const dir = tmp('step-status-'), page = path.join(dir, 'step.html');
      try {
        fs.writeFileSync(page, `<!doctype html><html lang="${lang}" dir="${ar ? 'rtl' : 'ltr'}"><meta charset="utf-8"><style>@page{size:A4;margin:10mm}section{break-before:page}</style><body><div class="sheet">${head}</div><section>${body}</section></body></html>`);
        const bad = render(page, 10);
        assert.ok(bad.pages[0].problems.some((m) => m.includes(title) && m.includes('alone')), said(bad));
      } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    }
  });
  test(`(${engine}) a dated entry is measured to the end of its actual Arabic or English text`, { skip: reason }, () => {
    for (const lang of ['ar', 'en']) {
      const ar = lang === 'ar', dir = tmp('dated-entry-'), page = path.join(dir, 'change.html');
      try {
        const entry = `<div class="chg"><time>${ar ? 'تغيّرت في' : 'Changed'} 2026-12-04</time><p>${ar ? 'لأن الاختبار نجح' : 'Because: the check passed'}</p><p class="end">${ar ? 'التفاصيل التي كتبها العميل.' : 'The remainder of the actual entry.'}</p></div>`;
        const html = `<!doctype html><html lang="${lang}" dir="${ar ? 'rtl' : 'ltr'}"><meta charset="utf-8"><style>@page{size:A4;margin:10mm}section{break-before:page}</style><body><div class="sheet">${entry}</div><section><p>End</p></section></body></html>`;
        fs.writeFileSync(page, html.replace('</style>', '.end{break-before:page}</style>'));
        const bad = render(page, 10);
        assert.ok(bad.pages[0].problems.some((m) => m.includes('splits a dated change')), said(bad));
        fs.writeFileSync(page, html);
        passes(render(page, 10));
      } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    }
  });
  test(`(${engine}) a complete dated entry recorded as written needs no separate reason`, { skip: reason }, () => {
    const { dir, page } = planFrom(path.join(SKILL, 'examples/cedar-clinic/docs', 'pl' + 'an.md'), (md) =>
      md.replace('\n- **Your note:**', '\n  - Changed 2026-12-04: Kept exactly as the client recorded it.\n- **Your note:**'));
    try {
      assert.match(fs.readFileSync(page, 'utf8'), /class="chg unclear"/);
      for (const margin of [10, 15]) passes(render(page, margin));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  test(`(${engine}) a wrapped title needs first content on its own page`, { skip: reason }, () => {
    const bad = render(path.join(TRAPS, 'two-line-title.html'), 10);
    assert.ok(failures(bad).some((p) => p.problems.some((s) => /title .*confirming the appointment.* alone/.test(s))), said(bad));
    const good = render(path.join(TRAPS, 'two-line-title-with-content.html'), 10);
    passes(good);
  });
  test(`(${engine}) a gap before the first line counts on a middle page`, { skip: reason }, () => {
    const r = render(path.join(TRAPS, 'leading-gap-plan.html'), 10);
    assert.ok(r.pages[1].problems.some((s) => s.includes('above its first text')), said(r));
  });
}

// Named @page sizes are honoured by Chrome. Check the very same mixed-size document through the PDF entry point.
test('both checker routes identify the Letter sheet between two A4 sheets', { skip }, () => {
  const page = path.join(TRAPS, 'mixed-paper.html');
  withPrinted(page, 10, 'Chrome', (pdf) => {
    for (const r of [measure(page, { margin: 10 }), measurePdf(pdf, { source: page, margin: 10 })]) {
      assert.deepEqual(r.pages.filter((p) => !p.a4).map((p) => p.page), [2], said(r));
      assert.match(r.pages[1].problems.join(' '), /612 × 792 pt/);
    }
  });
  passes(measure(path.join(TRAPS, 'full-plan-control.html')));
});

test('a page with genuine writing space is referred for visual review', { skip }, () => {
  const r = measure(path.join(TRAPS, 'writing-only-form.html'));
  assert.ok(r.pages.some((p) => p.reviews.some((s) => s.includes('look at it'))), said(r));
});

test('a saved Chrome PDF uses its paper settings and a different source requests review', { skip }, () => {
  const page = plan('cedar-clinic'), dir = tmp('saved-paper-'), pdf = path.join(dir, 'printed.pdf');
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'tools/print-chrome-paper.js'), chrome, path.join(dir, 'profile'),
      page, pdf, '10', '10', '10', '10'], { stdio: 'pipe', timeout: 55000 });
    passes(measurePdf(pdf, { source: page, margin: 10 }));
    const wrong = measurePdf(pdf, { source: plan('notes-digest'), margin: 10 });
    assert.ok(wrong.pages.some((p) => p.reviews.some((s) => s.includes('different pagination'))), said(wrong));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('with only pdfinfo missing, the CLI gives the reason and the rendered Cedar test skips', { skip }, () => {
  const dir = tmp('partial-poppler-');
  try {
    for (const name of ['pdftoppm', 'pdftotext', 'pdftohtml']) {
      const exe = process.platform === 'win32' ? name + '.exe' : name;
      const source = process.env.PATH.split(path.delimiter).map((p) => path.join(p, exe)).find((p) => fs.existsSync(p));
      fs.symlinkSync(source, path.join(dir, exe));
    }
    const env = { ...process.env, PATH: dir, CHROME: chrome };
    delete env.NODE_TEST_CONTEXT; // Start an independent TAP runner inside the partial installation.
    const run = (args) => spawnSync(process.execPath, args, { env, encoding: 'utf8' });
    const cli = run([path.join(ROOT, 'tools/page-fill.js'), plan('cedar-clinic')]);
    assert.equal(cli.status, 2, cli.stderr);
    assert.match(cli.stderr, /missing Poppler command\(s\): pdfinfo;/);
    const child = run(['--test', '--test-reporter=tap', '--test-name-pattern=cedar-clinic.*A4 at 10 mm', __filename]);
    assert.equal(child.status, 0, child.stdout + child.stderr);
    assert.match(child.stdout, /SKIP missing Poppler command\(s\): pdfinfo/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
