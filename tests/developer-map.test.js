'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const skill = path.join(__dirname, '../skills/project-docs');
const scripts = path.join(skill, 'scripts');
const examples = path.join(skill, 'examples');
const { generate } = require(path.join(scripts, 'developer-map'));
const { readProject, render: renderReader } = require(path.join(scripts, 'read-page'));
const { readDocuments } = require('../skills/project-docs/scripts/plan-writing');
const planPage = require(path.join(scripts, 'plan-page'));
const meetingPage = require(path.join(scripts, 'meeting-page'));
const approved = 'v1 · Approved 2026-11-24';
const minimal = '# TRD: Sample\n> ' + approved + '\n';
const load = file => fs.readFileSync(file, 'utf8');
const file = (dir, name) => path.join(dir, 'docs', name);
const put = (dir, name, text) => fs.writeFileSync(file(dir, name), text);
const body = html => html.split('<main>\n')[1].split('\n</main>')[0];
const fragment = (html, id) => body(html).split('id="' + id + '">')[1]?.split('<footer class="screen-folio"')[0] || '';
const sha = data => createHash('sha256').update(data).digest('hex');

function project(t, sources = {}, example) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'project-docs-developer-map-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  if (example) fs.cpSync(path.join(examples, example), dir, { recursive: true });
  else fs.mkdirSync(path.join(dir, 'docs'));
  for (const [name, text] of Object.entries(sources)) put(dir, name + '.md', text);
  return dir;
}

function plan(statuses, { stamp = approved, check = 'Do the written check.', extra = '', hint = '' } = {}) {
  const steps = statuses.map((status, i) => `### Step ${i + 1}: Recorded title ${i + 1}
- **How we know it works:** ${check}
${extra}- **Status:** ${status}`);
  return '# Plan: Sample\n> ' + stamp + '\n\n' + hint + '## Steps\n\n' + steps.join('\n\n') + '\n';
}

const built = '◐ waiting for your check (ran: checked locally, 2026-11-25)';
const blocked = what => '⛔ waits for TBD: ' + what;

test('selects the first exact not started Status and lists the earlier step awaiting the owner', t => {
  const dir = project(t, { trd: minimal, plan: plan([built, blocked('Provider'), 'not started', 'not started']) });
  const html = load(generate(dir));
  const overview = fragment(html, 'overview');
  const next = fragment(html, 'next-step');
  assert.match(overview, /BUILD NEXT · STEP 3 OF 4.*Recorded title 3.*href="#next-step">/);
  assert.match(next, /<h1>Recorded title 3<\/h1>/);
  assert.match(next, /Step 1 · Recorded title 1<\/bdi> is built and waiting for the owner’s check/);
  assert.doesNotMatch(next, /<h1>Recorded title [124]<\/h1>/);
});

test('with every status checked, awaiting check, or blocked, says no step is ready', t => {
  const dir = project(t, { trd: minimal, plan: plan(['✅ checked 2026-11-25', built, blocked('Provider')]) });
  const html = load(generate(dir));
  assert.doesNotMatch(fragment(html, 'overview'), /class="next-card"/);
  assert.match(fragment(html, 'next-step'), /<h1>No step is ready to start\.<\/h1>/);
  assert.match(fragment(html, 'next-step'), /Step 2 · Recorded title 2/);
});

test('waiting groups keep the exact TBD words, ranges, singletons, and gaps from Status only', t => {
  const dir = project(t, { trd: minimal, plan: plan([
    blocked('provider A'), blocked('provider A'), 'not started', blocked('provider A'),
    blocked('Provider A'), blocked('provider A'), blocked('provider  A'),
  ], { check: 'Never infer the string ⛔ waits for TBD: provider B from a check.',
    hint: '## About\n- **Status:** ⛔ waits for TBD: an example\n\n' }) });
  const html = load(generate(dir));
  for (const id of ['overview', 'next-step']) {
    const waits = fragment(html, id).split('class="caution waiting">')[1].split('</aside>')[0];
    assert.match(waits, /provider A<\/span>: steps <bdi dir="ltr">1–2<\/bdi>, <bdi dir="ltr">4<\/bdi> and <bdi dir="ltr">6<\/bdi>/);
    assert.match(waits, /Provider A<\/span>: step <bdi dir="ltr">5<\/bdi>/);
    assert.match(waits, /provider  A<\/span>: step <bdi dir="ltr">7<\/bdi>/);
    assert.doesNotMatch(waits, /provider B|an example/);
  }
});

test('an absent Plan, PRD, Data and TRD fields omit their content without empty headings', t => {
  const dir = project(t, { trd: minimal });
  const html = load(generate(dir));
  const main = body(html);
  assert.match(main, /<h1>Sample<\/h1>/);
  assert.match(main, /No data page because docs\/data\.md is missing/);
  assert.doesNotMatch(main, /class="lead"|id="data"|id="next-step"|no step is ready|class="facts"|<h2>|<h3>/i);
});

test('a Data document with no sheets keeps its stamp and explains the omitted page', t => {
  const dir = project(t, { trd: minimal, data: '# Data: Sample\n> v4 · Draft\n\n## Sheets\nNone.\n' });
  const main = body(load(generate(dir)));
  assert.doesNotMatch(main, /id="data"/);
  assert.match(main, /Data v4 · Draft/);
  assert.match(main, /No data page because docs\/data\.md has no sheets to show/);
});

test('an absent PRD does not add a generic actor to the documented system', t => {
  const dir = project(t, { trd: minimal + '\n## Screen\n- Terminal, because it is a CLI.\n' +
    '\n## Where it lives\n- Local computer, because the input is local.\n' });
  const overview = fragment(load(generate(dir)), 'overview');
  assert.match(overview, /class="system-map".*Local computer.*Terminal/);
  assert.doesNotMatch(overview, /class="people"|>People</);
});

test('changing the four source documents refreshes the corresponding visible facts', t => {
  const dir = project(t, {}, 'cedar-clinic');
  const originals = {
    'prd.md': ['A small website', 'A newly described website'],
    'trd.md': ['TypeScript.', 'Kotlin.'],
    'data.md': ['two years after the patient\'s last visit, or sooner if the patient asks to be removed.', 'fourteen months after the last visit.'],
    'plan.md': ['Staff sign in and manage any visit', 'Revised sign-in title'],
  };
  const before = body(load(generate(dir)));
  for (const [name, [oldText, newText]] of Object.entries(originals)) {
    const source = load(file(dir, name));
    assert.ok(source.includes(oldText));
    assert.ok(before.includes(oldText));
    assert.ok(!before.includes(newText));
    put(dir, name, source.replace(oldText, newText));
  }
  const after = body(load(generate(dir)));
  for (const [oldText, newText] of Object.values(originals)) {
    assert.ok(after.includes(newText), 'missing source text: ' + newText);
    assert.ok(!after.includes(oldText), 'kept stale text: ' + oldText);
  }
});

test('the selected step keeps Covers, the original check, dated changes in order, Built and Target', t => {
  const dir = project(t, { trd: minimal, plan: plan(['not started'], {
    check: 'Run `check_all` once; read its whole result.',
    extra: '  - Changed 2026-11-24: original → revised, because the owner asked.\n' +
      '  - Changed 2026-11-25: revised → add the follow-up, because another check is due.\n' +
      '- **Covers:** M19\n- **Built:** preview to keep\n- **Target:** 2026-12-03\n',
  }) });
  const next = fragment(load(generate(dir)), 'next-step');
  assert.match(next, /Covers<\/h2><p>M19<\/p>/);
  assert.match(next, /How we know it works<\/h2><p>Run <code>check_all<\/code> once; read its whole result\.<\/p><p class="change">Changed 2026-11-24: original → revised, because the owner asked\.<\/p><p class="change">Changed 2026-11-25: revised → add the follow-up, because another check is due\.<\/p>/);
  assert.match(next, /Built<\/h2><p>preview to keep<\/p>/);
  assert.match(next, /Target<\/h2><p>2026-12-03<\/p>/);
  assert.doesNotMatch(next, /type="checkbox"/);
});

test('the data diagram and table use each sheet, the reader links and source privacy marks', t => {
  const dir = project(t, {}, 'cedar-clinic');
  const html = load(generate(dir));
  const data = fragment(html, 'data');
  for (const id of ['patients', 'doctors', 'visits', 'staff', 'audit_events']) {
    assert.equal(data.split('<code dir="ltr">' + id + '</code>').length - 1, 2, id);
  }
  for (const name of ['patients.id', 'doctors.id', 'staff.id', 'visits.id']) {
    assert.ok(data.includes('<code dir="ltr">' + name + '</code>'), name);
  }
  assert.equal(data.match(/class="field-link"/g).length, 4);
  assert.match(data, /<strong><code dir="ltr">patient_id<\/code><\/strong><span class="privacy">personal<\/span>/);
  assert.match(data, /sign_in_code_hash<\/code><span class="privacy">secret<\/span>/);
  assert.ok(data.includes('at most 90 days, or less if the linked visit or staff member is removed.'));
});

test('printing uses separate arrow layers for the same system and data connections', t => {
  for (const name of ['cedar-clinic', 'cedar-clinic-ar']) {
    const html = load(generate(project(t, {}, name)));
    const css = html.slice(html.indexOf('@page'), html.indexOf('</style>'));
    assert.match(css, /\.print-measure\s*\{[^}]*width: var\(--paper-width\);/);
    const printCss = html.split('@media print {')[1].split('</style>')[0];
    assert.match(printCss, /\.folio\s*\{[^}]*width: var\(--paper-width\);/);
    assert.match(printCss, /\.screen-wires\s*\{\s*display: none;/);
    assert.match(printCss, /\.print-wires\s*\{\s*display: block;/);
    for (const [section, count] of [['overview', 6], ['data', 4]]) {
      const figure = fragment(html, section);
      const layer = mode => figure.match(new RegExp(`<svg class="wires ${mode}-wires"[^>]*>(.*?)</svg>`, 's'))?.[1] || '';
      const connections = svg => Array.from(svg.matchAll(/data-from="([^"]+)" data-to="([^"]+)"/g), match => match.slice(1));
      const screen = layer('screen');
      const print = layer('print');
      assert.equal(connections(screen).length, count, `${name} ${section}`);
      assert.deepEqual(connections(print), connections(screen), `${name} ${section}`);
      assert.doesNotMatch(print, /<path class="wire [^"]+"[^>]*\sd="[^"]+/);
    }
  }
});

test('early printing measures the A4 layout at both narrow and wide screen widths', t => {
  const html = load(generate(project(t, {}, 'cedar-clinic')));
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

  function printFrom(screenWidth, chartHeight = 80) {
    const lines = {};
    const box = (left, top, width, height) => ({ left, right: left + width, top, bottom: top + height, width, height });
    function chartAt(width) {
      const makeNode = (node, top) => ({ dataset: { node }, getBoundingClientRect: () => box(0, top, width, 20) });
      return {
        getBoundingClientRect: () => box(0, 0, width, chartHeight),
        querySelectorAll: selector => selector === '[data-node]' ? [makeNode('top', 0), makeNode('bottom', 60)] : [],
      };
    }
    const chart = {
      ...chartAt(screenWidth),
      cloneNode: () => chartAt(700),
      querySelector: layer => ({ querySelectorAll: () => [{
        dataset: { from: 'top', to: 'bottom', axis: 'y' },
        setAttribute: (attribute, value) => { if (attribute === 'd') lines[layer] = value; },
        removeAttribute: attribute => { if (attribute === 'd') delete lines[layer]; },
      }] }),
    };
    let beforePrint;
    runInNewContext(script, {
      document: {
        querySelectorAll: () => [chart],
        createElement: () => ({ getBoundingClientRect: () => ({ height: 1030 }), setAttribute() {}, append() {}, remove() {} }),
        body: { append() {} },
        fonts: { ready: new Promise(() => {}) },
      },
      ResizeObserver: class { observe() {} },
      addEventListener: (name, callback) => { if (name === 'beforeprint') beforePrint = callback; },
    }, { timeout: 1000 });
    beforePrint?.();
    return lines;
  }

  assert.deepEqual(printFrom(350), { '.screen-wires': 'M175 20V58', '.print-wires': 'M350 20V58' });
  assert.deepEqual(printFrom(640), { '.screen-wires': 'M320 20V58', '.print-wires': 'M350 20V58' });
  assert.deepEqual(printFrom(640, 1100), { '.screen-wires': 'M320 20V58' });
});

test('a completed service decision leaves the system drawing using the reader’s open-state rules', t => {
  const dir = project(t, { trd: minimal + '\n## Screen\n- Terminal, because it is a CLI.\n' +
    '\n## Where it lives\n- Local computer, because the input is local.\n' +
    '\n## Outside services\n- TBD: host service. Decided when the owner picks.\n' });
  const before = fragment(load(generate(dir)), 'overview');
  assert.match(before, /class="node pending"[^>]*><strong>host service<\/strong><div class="node-detail">not chosen yet/);
  assert.match(before, /data-from="host-panel" data-to="service-0"/);
  put(dir, 'trd.md', load(file(dir, 'trd.md')) + '  - Changed 2026-11-26: TBD → Vendor, because the owner picked it.\n');
  const after = fragment(load(generate(dir)), 'overview');
  assert.match(after, /class="system-map"/);
  assert.doesNotMatch(after, /<strong>host service<\/strong>|not chosen yet/);
});

test('source markup is escaped and quoted URLs stay visible text without URL syntax in the page', t => {
  const dir = project(t, {
    trd: minimal.replace('Sample', 'A <script>marker</script> name') + '\n## How the code is written\n- **Language:** A <script>language</script>.\n',
    prd: '# PRD: Sample\n> ' + approved + '\n\n## What it is\nA <script>intro</script> at https://example.test/a.\n',
    plan: plan(['not started', blocked('<script>wait</script>')], { check: 'See <script>check</script>.' }),
  });
  const html = load(generate(dir));
  for (const marker of ['marker', 'language', 'intro', 'wait', 'check']) {
    assert.ok(body(html).includes('&lt;script&gt;' + marker + '&lt;/script&gt;'), marker);
  }
  assert.ok(!/https?:/i.test(html));
  assert.match(body(html), /https&#58;\/\/example\.test\/a/);
});

test('the Arabic map is RTL with Arabic labels, Western step numbers, and LTR code names', t => {
  const dir = project(t, {}, 'cedar-clinic-ar');
  const html = load(generate(dir));
  assert.ok(html.includes('<html lang="ar" dir="rtl">'));
  assert.match(fragment(html, 'overview'), /البناء التالي · الخطوة 4 من 18/);
  assert.match(fragment(html, 'overview'), /مسودة: لم تُعتمد بعد\. لا تبدأ البناء استنادًا إليها\./);
  assert.match(fragment(html, 'overview'), /معتمد <bdi dir="ltr">2026-10-08<\/bdi>/);
  assert.match(fragment(html, 'data'), /<code dir="ltr">patient_id<\/code>/);
  assert.match(fragment(html, 'data'), /من يستطيع رؤيته.*مدة الاحتفاظ به/);
  assert.match(fragment(html, 'next-step'), /كيف نعرف أنها تعمل/);
});

test('a Draft input gets one warning directly after the title and appears by name and stamp', t => {
  const dir = project(t, { trd: minimal, plan: plan(['not started'], { stamp: 'v3 · Draft' }) });
  const html = load(generate(dir));
  const main = body(html);
  assert.equal(main.match(/class="caution draft-warning"/g).length, 1);
  assert.match(fragment(html, 'overview'), /<h1>Sample<\/h1><aside class="caution draft-warning"><p><strong>Draft: not approved yet\. Do not build from it\.<\/strong><\/p><p class="draft-sources"><bdi>Plan v3 · Draft<\/bdi>/);
  assert.match(fragment(html, 'overview'), /TRD v1 · Approved 2026-11-24/);
  assert.match(fragment(html, 'next-step'), /<h1>Recorded title 1<\/h1>/);
});

test('all Approved inputs omit the warning and display the complete approval stamp', t => {
  const dir = project(t, { trd: minimal.replace(approved, approved + ' by Sample Owner'), plan: plan(['not started']) });
  const main = body(load(generate(dir)));
  assert.match(main, /TRD v1 · Approved 2026-11-24 by Sample Owner/);
  assert.doesNotMatch(main, /draft-warning|Do not build from it/);
});

test('an unrecognised stamp remains visible and counts as not Approved', t => {
  const dir = project(t, { trd: minimal.replace(approved, 'v7 · Reviewed, waiting for approval'), plan: plan(['not started']) });
  assert.match(fragment(load(generate(dir)), 'overview'), /class="draft-sources"><bdi>TRD v7 · Reviewed, waiting for approval<\/bdi>/);
});

test('the page embeds the exact licensed TTF bytes and works without network font sources', t => {
  const dir = project(t, {}, 'cedar-clinic-ar');
  const html = load(generate(dir));
  const fonts = path.join(skill, 'assets/preview/fonts');
  for (const name of ['Manrope-Variable.ttf', 'IBMPlexMono-Regular.ttf', 'IBMPlexMono-Bold.ttf',
    'NotoNaskhArabic-Regular.ttf', 'NotoNaskhArabic-Bold.ttf']) {
    assert.ok(html.includes('url(data:font/ttf;base64,' + fs.readFileSync(path.join(fonts, name)).toString('base64') + ')'), name);
  }
  for (const name of ['Manrope-OFL.txt', 'IBMPlexMono-OFL.txt', 'NotoNaskhArabic-OFL.txt']) {
    const license = fs.readFileSync(path.join(fonts, name));
    assert.match(license.toString(), /SIL OPEN FONT LICENSE/);
    assert.ok(html.includes(name + ' (base64): ' + license.toString('base64')));
  }
  assert.ok(!/https?:/i.test(html));
  assert.match(html, /format\("truetype"\);font-weight:500 800/);
});

test('the CLI writes the same bytes on repeat runs and protects an unrelated destination', t => {
  const dir = project(t, { trd: minimal });
  const run = args => execFileSync(process.execPath, [path.join(scripts, 'developer-map.js'), ...args], { cwd: dir, stdio: 'pipe' });
  run([]);
  const before = load(file(dir, 'developer-map.html'));
  run([dir]);
  assert.ok(before === load(file(dir, 'developer-map.html')), 'repeat generation differs');
  put(dir, 'developer-map.html', '<p>Hand-written notes</p>');
  assert.throws(() => run([]), /already exists/);
  assert.equal(load(file(dir, 'developer-map.html')), '<p>Hand-written notes</p>');
});

test('the four included Developer Maps match fresh generation', t => {
  for (const name of ['cedar-clinic', 'cedar-clinic-ar', 'notes-digest', 'study-timer']) {
    const dir = project(t, {}, name);
    const expected = load(file(dir, 'developer-map.html'));
    assert.ok(expected === load(generate(dir)), name + ' needs regeneration');
  }
});

test('all existing example readers, Plan boards, and the meeting form keep their baseline bytes', () => {
  // Reader fingerprints date to 0.19.5. The 0.20.1 form has one print-rule change. 0.27.0 updates
  // the three English Plan hashes for the new screens and stamps. Study Timer's reader mirrors its updated
  // agent block. The other reader hashes and the meeting form stay at baseline.
  const baseline = {
    'cedar-clinic-ar': {
      read: '05f157940044a92af491a57a7832873027483ea0d9aed4a874d926c95b31398a',
      plan: '3721a821f2399ab95aca19d0ec26cea7e5b2104a3ae8dfa0edd02da3271da341',
    },
    'cedar-clinic': {
      read: '92be74e86b69c17921947350da139e6225042a5a5d9a0809be0869724dcf62d7',
      plan: 'd46480dc201db71cf78c1a9f5d26d6cd98627493ec2acd65048e50fddc9a1e8e',
      'meeting-form': 'b46a3ad96ef73f3fcd3206efdebb5db6c2454f8d172b80ea7b398c98ded9ad1b',
    },
    'notes-digest': {
      read: '884e44df5019d132f8a063f3d3139fa9f7b095d35ac76095d2e443be48b423db',
      plan: '1ceed2817c82c783f5db3017952a2c693622cdf1041c3f96fccd6b2bf8be2124',
    },
    'study-timer': {
      read: '6c8c55bad52695e12b9b973fd1c541cf6345dd5854dad50467c9f8e23785a988',
      plan: '80f669094c4f88f39a77accc26a30ec02ed174043c3357551f97aa3f3514ba32',
    },
  };
  for (const [name, hashes] of Object.entries(baseline)) {
    const dir = path.join(examples, name);
    const plan = planPage.parse(load(file(dir, 'plan.md')));
    const pages = { read: renderReader(readProject(dir)), plan: planPage.render(plan, plan.lang === 'en' ? readDocuments(path.join(dir, 'docs')) : []) };
    if (hashes['meeting-form']) pages['meeting-form'] = meetingPage.render(meetingPage.parse(load(file(dir, 'meeting-form.md'))));
    for (const [page, expected] of Object.entries(hashes)) {
      assert.equal(sha(load(file(dir, page + '.html'))), expected, name + '/' + page + ' on disk');
      assert.equal(sha(pages[page]), expected, name + '/' + page + ' regenerated');
    }
  }
});

test('the next-step link names its destination without assuming a printed page number', t => {
  const cases = [
    { example: 'cedar-clinic', dataPage: true, label: 'Next step' },
    { example: 'cedar-clinic-ar', dataPage: true, label: 'الخطوة التالية' },
    { example: 'notes-digest', dataPage: false, label: 'Next step' },
    { example: 'study-timer', dataPage: false, label: 'Next step' },
    {
      example: 'cedar-clinic-ar', dataPage: false, label: 'الخطوة التالية',
      sources: { data: '# البيانات: حجز عيادة سيدر\n> الإصدار 5 · مسودة\n' },
    },
  ];
  const labels = cases.map(({ example, dataPage, sources }) => {
    const dir = project(t, sources, example);
    const html = load(generate(dir));
    const description = example + (dataPage ? ' with Data' : ' without Data');
    assert.equal(Boolean(fragment(html, 'data')), dataPage, description);
    assert.match(fragment(html, 'next-step'), /<h1>.+<\/h1>/, description);
    return fragment(html, 'overview').match(/<a href="#next-step">([^<]+)<\/a>/)?.[1];
  });
  assert.deepEqual(labels, cases.map(({ label }) => label));
});
