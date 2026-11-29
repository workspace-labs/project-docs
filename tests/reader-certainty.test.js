'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const markdown = require('../skills/project-docs/scripts/reader-markdown');
const { certain } = require('../skills/project-docs/scripts/reader-certainty');
const { renderTrd } = require('../skills/project-docs/scripts/reader-trd');
const { renderPrint } = require('../skills/project-docs/scripts/reader-print');

function load(example, file) {
  return fs.readFileSync(path.join(__dirname, '../skills/project-docs/examples', example, 'docs', file + '.md'), 'utf8');
}

function views(example, edit) {
  const trd = markdown.readDoc(edit(load(example, 'trd')), 'trd', 'docs/trd.md');
  const ctx = { ...markdown, ar: trd.ar, docs: [trd, markdown.readDoc(load(example, 'prd'), 'prd', 'docs/prd.md')],
    box: (title, html) => '<section>' + html + '</section>', openItems: [] };
  const screen = renderTrd(trd, ctx);
  return [screen.body, renderPrint(trd, ctx, { ...screen, name: 'TRD', project: trd.title, lead: '' })];
}

test('each applicable explicit claim must resolve to the same fact', () => {
  assert.equal(certain([]), null);
  assert.equal(certain(['A', null]), null);
  assert.equal(certain(['A', 'B']), null);
  assert.equal(certain([0, 0]), 0);
  assert.equal(certain([1, 1], { conflict: true }), null);
  assert.equal(certain(['A', 'a'], { key: s => s.toLowerCase() }), 'A');
});

test('deployment follows the choice form regardless of the descriptive words', () => {
  for (const sentence of [
    'The clinic server is a candidate; the final choice is pending.',
    'One possibility is the clinic server, because this would be inexpensive.',
    "Possibly on the clinic's own in-country server, because the owner might agree.",
    'Hosted on Future Platform if approved.',
    'Hosted on UnrelatedCloud.',
  ]) {
    const [screen, paper] = views('cedar-clinic', src => src.replace(/## Where it lives[\s\S]*?(?=## Outside services)/u, '## Where it lives\n- ' + sentence + '\n\n'));
    const [choice, why] = sentence.split(', because ');
    for (const html of [screen, paper]) assert.equal(html.includes('<title>' + choice + '</title>'), Boolean(why));
    assert.ok(screen.includes(choice));
    if (why) assert.ok(screen.includes(why));
  }
});

test('duplicate sections withhold the corresponding deployment or model claim', () => {
  for (const [change, host, model] of [
    [src => src + '\n## Where it lives\n- Hosted on AnotherCloud.\n', false, true],
    [src => src + '\n## Outside services\n- None: runs locally.\n', false, true],
    [src => src.replace('- **Decides alone:**', '- **Model:** Another, on the owner’s server.\n- **Decides alone:**'), true, false],
  ]) {
    for (const html of views('notes-digest', change)) {
      assert.equal(html.includes('class="trd-host"'), host);
      assert.equal(html.includes('<g data-part="ai">'), model);
    }
  }
});

test('an unselected component or service and a nested Markdown table remain source material', () => {
  for (const change of [
    src => src.replace(/- Next\.js \(React\), because[^\n]*/u, '- Svelte is a possibility; the selection is open.'),
    src => src.replace(/- Next\.js \(React\), because[^\n]*/u, '- Choice | Source\n  ---|---\n  X | Y, because the clinic chose it.'),
    src => src.replace(/- Microsoft 365 login: [^\n]*/u, '- Example API: a candidate; selection is pending.').replace(/^  - Changed.*$/gmu, ''),
  ]) {
    for (const html of views('cedar-clinic', change)) assert.doesNotMatch(html, /class="trd-figure"/u);
  }
});

test('free text in a remote model and a service is reported from each field independently', () => {
  for (const edit of [
    src => src.replace(/## Outside services[\s\S]*?(?=## AI part)/u,
      '## Outside services\n- Harborline API: no longer runs the Quill 2 model; sends log records; expects receipts.\n\n'),
    src => src.replace('running on Harborline\'s servers, because', 'running on AnotherCorp\'s servers, because'),
  ]) {
    const choice = edit(load('notes-digest', 'trd')).match(/^- \*\*Model:\*\* (.+?), because /mu)[1];
    for (const html of views('notes-digest', edit)) assert.ok(html.includes('<g data-part="ai"><title>AI part — ' + choice + '</title>'));
  }
});

test('F02: the current complete Model choice has its own box in both languages and both media', () => {
  for (const ar of [false, true]) {
    const file = ar ? 'cedar-clinic-ar' : 'cedar-clinic';
    const host = ar ? 'على الرصيف ٦، لندن' : 'Hosted on Pier 6, London';
    const reason = ar ? '، لأن المالك وافق.' : ', because the owner approved.';
    const heading = ar ? '## أين يعمل' : '## Where it lives';
    const services = ar ? '## الخدمات الخارجية' : '## Outside services';
    const ai = ar ? '## جزء الذكاء الاصطناعي' : '## AI part';
    for (const city of [ar ? 'لندن' : 'London', ar ? 'أوسلو' : 'Oslo']) {
      const choice = ar ? 'عصفور على الرصيف ٦، ' + city : 'Finch on Pier 6, ' + city;
      for (const service of [ar ? 'لا شيء: —' : 'None: —', (ar ? 'بريد: للإشعارات' : 'North Mail: sends notices') + reason]) {
        const src = (ar ? '# TRD: الأرشيف\n## الواجهة\n- نافذة' : '# TRD: Archive\n## Screen\n- Terminal') + reason
          + '\n' + heading + '\n- ' + host + reason + '\n' + services + '\n- ' + service + '\n' + ai
          + (ar ? '\n- **النموذج:** ' : '\n- **Model:** ') + choice + reason;
        for (const html of views(file, () => src)) {
          assert.ok(html.includes('<title>' + host + '</title>'), host);
          assert.ok(html.includes('<g data-part="ai"><title>AI part — ' + choice + '</title>'), choice);
          const rect = cls => / y="([.\d]+)"[^>]* height="([.\d]+)"/u.exec(html.split('<rect class="' + cls + '"')[1]);
          const hostBounds = rect('trd-host'), modelBounds = rect('trd-node ai');
          assert.ok(Number(modelBounds[1]) > Number(hostBounds[1]) + Number(hostBounds[2]), choice);
        }
      }
    }
  }
});

test('F02: a valid model remains independently drawn when the host choice is open', () => {
  const src = '# TRD: Port\n## Screen\n- CLI, because this runs in a terminal.\n## Where it lives\n'
    + '- TBD: hosting. Decided when the owner chooses.\n## AI part\n- **Model:** Finch — Cape station, because it is available.\n';
  for (const html of views('notes-digest', () => src)) {
    assert.doesNotMatch(html, /class="trd-host"/u);
    assert.match(html, /<g data-part="ai"><title>AI part — Finch — Cape station<\/title>/u);
  }
});

test('F03: device and recovery notes before the sole host declaration keep the current Choice and Why on both media', () => {
  const src = '# TRD: Ledger\n## Screen\n- Rivet, because the staff use it.\n## Where it lives\n'
    + '- Staff use a browser.\n- **Release recovery:** the operator decides, because this is a shared system.\n'
    + '- Pier 6, London, because it is nearby.\n';
  const [screen, paper] = views('notes-digest', () => src);
  for (const html of [screen, paper]) {
    assert.ok(html.includes('<title>Pier 6, London</title>'));
    assert.match(html, /<td>Pier 6, London<\/td><td>because it is nearby\./u);
  }
  for (const note of ['Staff use a browser.', 'the operator decides']) assert.ok(screen.includes(note));
});

test('F02: an oversized deployment label on paper leaves the independent model box and counts the omitted drawing entries', () => {
  const src = '# TRD: Port\n## Screen\n- Interface, because the operators use it.\n## Where it lives\n- '
    + 'x'.repeat(350) + ', because operations runs it.\n## AI part\n- **Model:** Finch on Pier 6, Oslo, because it works there.\n';
  const [screen, paper] = views('notes-digest', () => src);
  assert.ok(screen.includes('class="trd-host"'));
  assert.ok(!paper.includes('class="trd-host"'));
  assert.match(paper, /<g data-part="ai"><title>AI part — Finch on Pier 6, Oslo<\/title>/u);
  const caption = /<figcaption>([\s\S]*?)<\/figcaption>/u.exec(paper)[1];
  assert.ok(caption.includes('3 more in the source'));
});

test('F02: a nested mail-service table leaves the model printable and a long model omission is counted', () => {
  const source = '# TRD: Desk\n## Screen\n- Terminal, because staff use it.\n## Where it lives\n- Pier 6, London, because it has power.\n'
    + '## AI part\n- **Model:** Finch on Pier 6, Oslo, because it works there.\n';
  const mail = '## Outside services\n- North Mail: outgoing notices, because users need them.\n\n'
    + '  | Event | Response |\n  | --- | --- |\n  | Sent | Receipt |\n';
  const [, paper] = views('notes-digest', () => source + mail);
  assert.match(paper, /<g data-part="ai"><title>AI part — Finch on Pier 6, Oslo<\/title>/u);
  assert.match(paper, /4 more in the source/u);
  const long = 'Finch-' + 'x'.repeat(230);
  const [screen, longPaper] = views('notes-digest', () => source.replace('Finch', long));
  assert.ok(screen.includes(long));
  assert.match(longPaper, /class="trd-host"/u);
  assert.doesNotMatch(longPaper, /<g data-part="ai">/u);
  assert.match(longPaper, /<figcaption>[^]*?1 more in the source/u);
});
