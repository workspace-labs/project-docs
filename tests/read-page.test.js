'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const skill = path.join(__dirname, '../skills/project-docs');
const script = path.join(skill, 'scripts/read-page.js');
const {generate, render, readProject} = require(script);
const {readDoc} = require(path.join(skill, 'scripts/reader-markdown.js'));
const {headingLabel} = require(path.join(skill, 'scripts/reader-language.js'));

function fixture(t, md = '# TRD: Sample\n> v1 · Draft\n\n## Why\nA reason.\n') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'project-docs-sheet-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir,'docs/trd.md'), md);
  return dir;
}
const load = file => fs.readFileSync(file, 'utf8');
const page = dir => path.join(dir, 'docs/read.html');
const plain = html => html.replace(/<[^>]+>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
  .replace(/&quot;/g,'"').replace(/&amp;/g,'&');
function words(text) {
  const out = new Map();
  for (const word of text.normalize('NFC').match(/[\p{L}\p{M}\p{N}_]+/gu) || []) out.set(word, 1 + (out.get(word) || 0));
  return out;
}
for (const name of ['cedar-clinic','cedar-clinic-ar','notes-digest','study-timer']) {
  const dir = path.join(skill,'examples',name);
  test(name + ' ships the exact offline reader for the current documents', () => {
    const html = render(readProject(dir));
    assert.ok(load(page(dir)) === html, 'regenerate ' + name + '/docs/read.html');
    assert.doesNotMatch(html, /<script\b|https?:\/\/|\/Users\/|file:\/\/|[A-Z]:\\Users\\/i);
    assert.equal(html.match(/class="sheet"/g).length, name.startsWith('cedar') ? 4 : name === 'study-timer' ? 3 : 2);
  });
  test(name + ' keeps every source word on its own sheet, with links and a decision count', () => {
    const docs = readProject(dir).docs.filter(d => ['trd','design','data','security','agents'].includes(d.id));
    const sheets = load(page(dir)).match(/<article class="sheet"[^]*?<\/article>/g);
    docs.forEach((doc, i) => {
      const sheet = sheets[i];
      assert.match(sheet, new RegExp('id="' + doc.id + '"'));
      const screen = sheet.split('<div class="print-sheet"')[0];
      const shown = words(plain(screen.replace(/<li value="(\d+)">/g, '<li>$1. ')));
      // A fixed Arabic heading is labelled in English on the sheet; the text under it stays as written.
      const source = doc.source.replace(/^## (.+)$/gmu, (line, title) => headingLabel(title) === title ? line : '## ' + headingLabel(title));
      for (const [word,count] of words(source)) {
        assert.ok((shown.get(word) || 0) >= count, doc.file + ' lost ' + word);
      }
      // Notes Digest keeps the settled TBD and price note in full in the cost section.
      const count = name.startsWith('cedar') ? ({trd:3, security:3, handover:1}[doc.id] || 0) : 0;
      if (name === 'notes-digest' && doc.id === 'trd') {
        const [line, note] = doc.source.match(/^- TBD:.+\n  - Changed .+$/mu)[0].split('\n');
        const cost = screen.split('>Running cost</h2>')[1].split('</section>')[0];
        assert.ok(cost.replace(/<[^>]+>/gu, '').includes(line.slice(2)));
        assert.ok(cost.includes(note.trim().slice(2)));
        const decisions = screen.split('class="decision-list">')[1].split('</section>')[0];
        assert.ok(!decisions.includes('the cost of printing one complete digest'));
      }
      if (doc.id !== 'agents') assert.ok(sheet.includes('<span class="open-count">' + count + '</span>'));
      for (const d of docs.filter(d => d !== doc)) assert.ok(sheet.includes('href="#' + d.id + '"'));
    });
  });
}

test('Arabic uses a right-to-left sheet, embedded Arabic type and Arabic labels for every title block', () => {
  const html = load(page(path.join(skill,'examples/cedar-clinic-ar')));
  assert.ok(html.includes('<html lang="ar" dir="rtl">'));
  assert.match(html, /ReaderNaskh;src:url\(data:font\/ttf;base64,/);
  // Engineering labels are English on the Arabic sheet; the text and the footer stay Arabic.
  for (const label of ['>Document<','>File<','>Version<','>Project<','>Still to decide<','>Documents<','يبقى الملف النصي هو المرجع']) assert.ok(html.includes(label), label);
});

test('the decision list reads plain TBD fields outside code, quotes and archived history', () => {
  const source = [
    '# TRD: Sample', '> v1 · Draft', '## Decisions',
    '- TBD: supplier. Decided when the owner signs.', '  - Changed yesterday: the supplier signed.',
    '', '> - TBD: quoted example.', '', '```', '- TBD: code only.', '```',
    '', '<details data-project-docs-history>', '', '- TBD: older choice.', '', '</details>',
  ].join('\n');
  assert.deepEqual(readDoc(source,'trd','docs/trd.md').openItems.map(i => [i.what,i.when]),
    [['supplier','the owner signs.']]);
});
test('unreadable Markdown reports the source and line, preserving the last complete reader', t => {
  const dir = fixture(t);
  generate(dir);
  const before = load(page(dir));
  fs.writeFileSync(path.join(dir,'docs/trd.md'), '# TRD: Sample\n\n```\nunfinished');
  const cli = spawnSync(process.execPath,[script,dir],{encoding:'utf8'});
  assert.equal(cli.status,1);
  assert.match(cli.stderr, /docs\/trd.md: line 3/);
  assert.equal(load(page(dir)),before);
});
test('foreign files, partial signatures and empty files survive an attempted refresh', t => {
  const dir = fixture(t);
  const original = load(generate(dir));
  for (const prior of ['', '<p>My own reader</p>', original.slice(5), original.slice(0,-9)]) {
    fs.writeFileSync(page(dir),prior);
    assert.throws(() => generate(dir), /already exists/);
    assert.equal(load(page(dir)),prior);
  }
});
test('regenerating via CLI refreshes the existing page and includes new documents; default project is cwd', t => {
  const dir = fixture(t);
  const run = () => spawnSync(process.execPath,[script],{cwd:dir,encoding:'utf8'});
  assert.equal(run().status,0);
  fs.writeFileSync(path.join(dir,'DESIGN.md'),'# Design: Sample\n## Notes\nAdded after generation.');
  assert.equal(run().status,0);
  assert.match(load(page(dir)),/href="#design"/);
  assert.match(load(page(dir)),/Added after generation/);
});
test('unknown sections and literal blocks stay readable with all markup escaped', t => {
  const dir = fixture(t, '# Project\n\n## Older heading\n3. Third item\n\n| Field | Value |\n|---|---|\n| A | extra | third |\n\n```\n<article>literal</article>\n```\n');
  const html = load(generate(dir));
  assert.match(html, /Older heading/);
  assert.match(html, /value="3"/);
  assert.match(html, /<td>third<\/td>/);
  assert.match(html, /&lt;article&gt;literal/);
});
test('body text, secondary labels, changes and open decisions meet 4.5:1 on their sheet backgrounds', () => {
  const css = ['reader.css','reader-trd.css','reader-sections.css'].map(name =>
    load(path.join(skill,'scripts',name))).join('\n');
  const luminance = hex => {
    const v = hex.slice(1).match(/../g).map(c => parseInt(c,16) / 255)
      .map(n => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
    return v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722;
  };
  const colours = [...css.matchAll(/(?:^|[;{])\s*color:\s*(#[0-9a-f]{6})\b/gi)].map(m => m[1]);
  assert.ok(colours.includes('#4b5b78') && colours.includes('#14233d'));
  for (const fg of colours) {
    for (const bg of ['#ffffff','#f7f9fc','#fff1c2']) {
      assert.ok((luminance(bg) + 0.05) / (luminance(fg) + 0.05) >= 4.5, fg + ' on ' + bg);
    }
  }
});

test('a missing docs directory is created for a Design-only project', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'project-docs-design-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  fs.writeFileSync(path.join(dir,'DESIGN.md'),'# Design: Sample\n## Look\nWhite.');
  assert.equal(fs.existsSync(path.join(dir, 'docs')), false);
  const dest = generate(dir);
  assert.equal(dest, page(dir));
  assert.match(load(dest), /White\./);
});

test('linked destinations stay untouched', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'project-docs-design-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  fs.writeFileSync(path.join(dir,'DESIGN.md'),'# Design: Sample\n## Look\nWhite.');
  const dest = generate(dir);
  const before = load(dest);
  fs.renameSync(dest, path.join(dir,'saved.html'));
  try {
    fs.symlinkSync(path.join(dir,'saved.html'), dest);
  } catch (error) {
    if (error.code !== 'EPERM') throw error;
    t.skip('This system does not allow test symlinks.');
    return;
  }
  assert.throws(() => generate(dir), /left untouched/);
  assert.equal(load(path.join(dir,'saved.html')),before);
});
test('a bilingual project name does not change the language of a stamped document', () => {
  const doc = readDoc('# PRD: العيادة\n> v1 · Draft\n\n## Why\n- TBD: English choice. Decided when I choose.', 'prd', 'docs/prd.md');
  assert.equal(doc.ar, false);
  assert.equal(doc.version, 'v1 · Draft');
  assert.equal(doc.openItems[0].what, 'English choice');
});

test('a decision condition wraps in full in the title block', () => {
  const when = 'the owner and the operator have both read the revised service terms.';
  const doc = readDoc('# TRD: Sample\n## Open\n- TBD: hosting. Decided when ' + when, 'trd', 'docs/trd.md');
  const rail = render({docs:[doc]}).match(/<section class="decision-list">([^]*?)<\/section>/)[1];
  assert.ok(rail.includes('Decided when ' + when));
  assert.doesNotMatch(rail, /…/);
});

test('a decision condition lasts to the Markdown paragraph boundary in either language', () => {
  const cases = [
    ['# PRD: Courier', '- TBD: the carrier. Decided when North Pier Ltd.', 'confirms in writing that it can meet the delivery deadline.', 'North Pier Ltd.'],
    ['# PRD: Courier', '- TBD: the carrier. Decided when the owner agrees.', 'Decided when also appears in the wording.', 'the owner agrees.'],
    ['# المتطلبات: النقل', '- لم يُحسم بعد: الناقل. يُحسم عندما يؤكد د.', 'سالم الموعد كتابةً.', 'يؤكد د.'],
  ];
  for (const [title, first, rest, start] of cases) {
    const doc = readDoc([title, '## Open', first, '  ' + rest, '', '  A separate paragraph.'].join('\n'), 'trd', 'docs/trd.md');
    assert.equal(doc.openItems[0].when, start + ' ' + rest);
    const rail = render({docs: [doc]}).match(/<section class="decision-list">([^]*?)<\/section>/)[1];
    assert.ok(rail.includes(start + ' ' + rest));
    assert.ok(!rail.includes('A separate paragraph.'));
  }
});

test('a draft design keeps its source status on screen and paper', () => {
  const doc = readDoc('# Design: Sample\n> v2 · Draft\n## The feel\nExperimental.', 'design', 'DESIGN.md');
  const [screen, paper] = render({docs:[doc]}).split('<div class="print-sheet">');
  for (const sheet of [screen, paper]) {
    assert.match(sheet, /v2 · Draft/);
    assert.match(sheet, /The colours, type and ready values in this design\./);
    assert.doesNotMatch(sheet, /the approved look/);
  }
});

test('the agent rules sheet draws the marked AGENTS.md block, with unset lines and their sources', () => {
  const html = load(page(path.join(skill, 'examples/study-timer')));
  const sheet = html.match(/<article class="sheet"[^>]* id="agents"[^]*?<\/article>/)[0].split('<div class="print-sheet"')[0];
  assert.match(sheet, /<h1[^>]*>AGENTS\.md: Study Timer<\/h1>/);
  assert.equal((sheet.match(/<ol class="agent-flow">([^]*?)<\/ol>/)[1].match(/<li value=/g) || []).length, 5);
  assert.equal((sheet.match(/class="agent-cmd unset"/g) || []).length, 3);
  assert.match(sheet, /<code>docs\/plan\.md<\/code><span class="agent-badge ok">Approved<\/span>/);
  assert.match(sheet, /<code>docs\/trd\.md<\/code><span class="agent-badge draft">Draft<\/span>/);
  assert.match(sheet, /<code>DESIGN\.md<\/code><span class="agent-badge none">none<\/span>/);
  assert.doesNotMatch(sheet, /decision-list|open-count/);
  // Only the marked block is drawn; a project without one has no agent sheet.
  assert.doesNotMatch(load(page(path.join(skill, 'examples/cedar-clinic'))), / id="agents"/);
});
