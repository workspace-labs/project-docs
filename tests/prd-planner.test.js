'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const skill = path.join(__dirname, '../skills/project-docs');
const { generate } = require(path.join(skill, 'scripts/doc-page'));
const { layout } = require(path.join(skill, 'scripts/prd-planner'));
const { readDoc } = require(path.join(skill, 'scripts/reader-markdown'));
const pictureCase = require('./fixtures/prd-picture-cases.cjs');
const text = html => html.replace(/<\/?(?:strong|bdi|code)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const hash = value => createHash('sha256').update(value).digest('hex');
function page(source, lang = 'en') {
  const doc = readDoc(source, 'prd', 'prd.md');
  return layout(doc, lang, doc.title.split(': ')[1]);
}

for (const lang of ['en', 'ar']) {
  const ar = lang === 'ar';
  for (const [u, m, s] of [[1,3,0], [4,3,3], [1,8,3], [4,8,0], [4,8,3]]) {
    test(lang + ' picture draws ' + u + ' users, ' + m + ' requirements and ' + s + ' services', () => {
      const result = page(pictureCase(lang, u, m, s), lang);
      assert.equal((result.match(/class="diagram-box user"/g) || []).length, u);
      assert.equal((result.match(/class="diagram-box (?:waiting|outside)"/g) || []).length, s);
      assert.equal((result.match(/class="diagram-id"/g) || []).length, m);
      assert.equal((result.match(/class="diagram-wire /g) || []).length, Math.max(m, u) + s);
      assert.equal((result.match(/class="wait-tag"/g) || []).length, Math.ceil(s / 2));
      assert.equal((result.match(/class="box requirement planner-atomic"/g) || []).length, m);
      assert.match(result, new RegExp('class="diagram-box user" x="' + (ar ? 551 : 5) + '"'));
      if (s >= 2) assert.match(result, /class="diagram-wire outside"/);
    });
  }

  test(lang + ' Cedar prints each original section, every source value and the approved stamp', () => {
    const folder = path.join(skill, 'examples', ar ? 'cedar-clinic-ar' : 'cedar-clinic', 'docs');
    const source = fs.readFileSync(path.join(folder, 'prd.md'), 'utf8');
    const html = fs.readFileSync(path.join(folder, 'prd.html'), 'utf8').split('<body>')[1].split('</main>')[0];
    const actual = text(html.replace(/<desc\b[^>]*>[\s\S]*?<\/desc>/g, ''));
    for (let line of source.split('\n').filter(Boolean)) {
      line = line.trim().replace(/^(?:#{1,2}|>|-|\d+\.) /u, '').replace(/\*\*/g, '');
      if (line.startsWith('PRD: ') || line.startsWith('متطلبات المنتج (PRD): ')) line = line.split(': ')[1];
      line = line.replace(ar ? /^الفحص: /u : /^Check: /, '');
      const date = /^(.+): (\d{4}-\d{2}-\d{2}) \((.+)\)\.$/u.exec(line);
      if (date) {
        assert.ok(actual.includes(date[1]) && actual.includes(date[2]) && actual.toLowerCase().includes(date[3]), line);
        continue;
      }
      // Diagram captions can have visible line breaks and repeat under a shared edge.
      const values = line.replace(/^(M\d+)\. /, '$1. |').split(/\s*:\s+|\|/u);
      for (const value of values) assert.ok(actual.includes(value), value);
    }
    assert.match(html, /class="approval-row"/);
    assert.equal((html.match(/class="unit date-row planner-atomic"/g) || []).length, 4);
    assert.equal((html.match(/class="big-line"/g) || []).length, 3);
    assert.equal((html.match(/class="wait-tag"/g) || []).length, 1);
  });

  test(lang + ' Cedar cards show the check heading followed by the complete source sentence', () => {
    const folder = path.join(skill, 'examples', ar ? 'cedar-clinic-ar' : 'cedar-clinic', 'docs');
    const source = fs.readFileSync(path.join(folder, 'prd.md'), 'utf8');
    const expected = [...source.matchAll(ar ? /^  - الفحص: (.+)$/gmu : /^  - Check: (.+)$/gm)]
      .map(match => match[1]);
    const cards = [...page(source, lang).matchAll(/<div class="leaf check">([\s\S]*?)<\/div>/g)];
    const title = ar ? 'كيف نفحصه' : 'How we check it';
    assert.equal(expected.length, 5);
    assert.deepEqual(cards.map(card => text(card[1])), expected.map(sentence => title + ' ' + sentence));
  });

  test(lang + ' date rows require one exact real date, and plain lines keep their order', () => {
    const top = ar ? '# متطلبات المنتج (PRD): م\n> الإصدار 1 · مسودة\n\n## المواعيد والميزانية\n- **المواعيد:**' :
      '# PRD: A\n> v1 · Draft\n\n## Dates and budget\n- **Dates:**';
    const fixed = ar ? 'ثابت' : 'fixed';
    const result = page(top + '\n  - FIRST plain\n  - Valid: 2028-02-29 (' + fixed + ').\n' +
      '  - Invalid: 2027-02-29 (' + fixed + ').\n  - Missing stop: 2026-10-09 (' + fixed + ')\n  - LAST plain\n', lang);
    assert.equal((result.match(/class="unit date-row planner-atomic"/g) || []).length, 1);
    assert.match(result, /Valid[\s\S]+FIRST plain[\s\S]+Invalid: [\s\S]+Missing stop:[\s\S]+LAST plain/);
    assert.doesNotMatch(result, /class="approval-row"|class="project-picture"|class="wait-tag"/);
    assert.ok(result.includes(ar ? 'الإصدار 1 · مسودة' : 'v1 · Draft'));
  });

  test(lang + ' regenerates the 0.21.0 Handover byte for byte', t => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'handover-pin-'));
    t.after(() => fs.rmSync(folder, {recursive:true, force:true}));
    const docs = path.join(folder,'docs'); fs.mkdirSync(docs);
    const input = path.join(docs, 'handover.md');
    fs.copyFileSync(path.join(skill,'examples',ar?'cedar-clinic-ar':'cedar-clinic','docs/handover.md'), input);
    assert.equal(hash(fs.readFileSync(generate(input))), ar ?
      '770eb0e7896cdb48927e11a1e3cc06686e6f19c147b2fe5338bb5c0ff89eb216' :
      '87e5c3d7de3cd65938fe18b70124d6b3e68cda52d3968edb62a3353da10b931e');
  });

  test(lang + ' regenerates an unmarked 0.25.1 PRD byte for byte', t => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'prd-pin-'));
    t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
    const docs = path.join(folder, 'docs'); fs.mkdirSync(docs);
    const input = path.join(docs, 'prd.md');
    fs.copyFileSync(path.join(skill, 'examples', ar ? 'cedar-clinic-ar' : 'cedar-clinic', 'docs/prd.md'), input);
    assert.equal(hash(fs.readFileSync(generate(input))), ar ?
      '27ed7ed18757f9041cbbce7d03e87ebdbe7d8de7be0c4338eb739847e9815446' :
      '6c5683aac55b5c161be9736832e88074762b8b9f8b3b21b0cce65dd99a1670e5');
  });
}
test('only authored emphasis supplies a marker and a success headline', () => {
  const result = page('# PRD: X\n> v1 · Draft\n\n## What it is\nA **yellow** word.\n\n## Who decides\n- **Owner**: one.\n\n' +
    '## How we know it worked\n- In **under two minutes** and **without help**.\n- A line with `**code**` only.\n\n' +
    '## Dates and budget\n- **Budget:** none.\n');
  assert.match(result, /A <strong>yellow<\/strong>/);
  assert.match(result, /class="big-line">under two minutes without help<\/div>In <strong>under two minutes<\/strong>/);
  assert.equal((result.match(/class="big-line"/g) || []).length, 1);
  assert.match(result, /<code>\*\*code\*\*<\/code>/);
  assert.doesNotMatch(result, /<strong>(?:Owner|Budget|Dates|M1\.|Check)/);
});
test('older and amended sections retain history, development marks, open items, literal code and reading order', () => {
  const source = '# PRD: Archive\n> v1 · Draft\n\n## What it must do\n- **M1.** Must stay (works today)\n' +
    '  - Check: still works.\n- ~~**M2.** Retired~~\n  - Changed 2026-12-01: A to B.\n- TBD: Still open.\n\n' +
    '## Other field\nSomething **important**.\n\n## Other field\n`<b>raw</b>`\n';
  const result = page(source);
  assert.match(result, /class="box requirement planner-atomic"[\s\S]+data-development-mark[^>]*><span>Works today<\/span>[\s\S]+Must stay[\s\S]+still works[\s\S]+Retired[\s\S]+class="change"[\s\S]+class="tbd"[\s\S]+important[\s\S]+&lt;b&gt;raw/);
  assert.doesNotMatch(result, /class="project-picture"|class="approval-row"|\(works today\)/);
  assert.equal((result.match(/class="box requirement planner-atomic"/g) || []).length, 1);
  assert.equal((result.match(/<h2>Other field<\/h2>/g) || []).length, 2);
});

for (const [lang, mark, title] of [
  ['en', 'works today', 'Works today'], ['en', 'changes', 'Changes'],
  ['en', 'found in code', 'Found in code, not confirmed'],
  ['ar', 'يعمل اليوم', 'يعمل اليوم'], ['ar', 'يتغير', 'يتغير'],
  ['ar', 'found in code', 'Found in code, not confirmed'],
]) {
  test(lang + ' requirement with (' + mark + ') retains its grid, chip and check', () => {
    const ar = lang === 'ar';
    const start = ar ? '# متطلبات المنتج (PRD): م\n> الإصدار 1 · مسودة\n\n## ما يجب أن يفعله' :
      '# PRD: A\n> v1 · Draft\n\n## What it must do';
    const sentence = ar ? 'يسجل النظام الموعد' : 'The system records the appointment';
    const check = ar ? 'الفحص: يظهر الموعد.' : 'Check: The appointment appears.';
    const result = page(start + '\n- **M1.** ' + sentence + ' (' + mark + ').\n  - ' + check +
      '\n- **M2.** ' + sentence + '.\n  - ' + check + '\n', lang);
    const cards = result.split('<div class="box requirement planner-atomic">');
    assert.equal(cards.length, 3);
    assert.ok(cards[0].endsWith('<div class="unit grid c2 ">'));
    assert.ok(cards[1].includes('<b dir="ltr">01</b><small dir="ltr">M1.</small>'));
    assert.ok(cards[1].includes('data-development-mark dir="auto"><span>' + title + '</span>'));
    assert.ok(cards[1].includes('<p class="rq">' + sentence + '.</p>'));
    assert.ok(cards[1].includes('<div class="leaf check">'));
    assert.ok(cards[1].includes(check.slice(check.indexOf(':') + 2)));
    assert.ok(!cards[2].includes('data-development-mark'));
    assert.ok(!result.includes('(' + mark + ')'));
  });
}

test('ineligible development requirements stay plain and a code literal keeps its text', () => {
  const result = page('# PRD: A\n> v1 · Draft\n\n## What it must do\n- ~~**M1.** Retired (changes)~~\n' +
    '  - Check: Old.\n- **M2.** Unknown (works today)\n- TBD: Confirm the request (found in code)\n' +
    '- **M3.** TBD: Confirm the ticket (changes)\n  - Check: Ask.\n' +
    '- **M4.** Keep the literal `(changes)`\n  - Check: Read the output.\n');
  assert.equal((result.match(/class="box requirement planner-atomic"/g) || []).length, 1);
  assert.match(result, /Retired \(changes\)[\s\S]+Unknown \(works today\)[\s\S]+class="tbd"[\s\S]+Confirm the request \(found in code\)[\s\S]+Confirm the ticket \(changes\)[\s\S]+<code>\(changes\)<\/code>/);
  assert.doesNotMatch(result, /data-development-mark/);
});

const base = pictureCase('en',1,3,0);
const checkRefusal = (source, line, reason) => assert.throws(() => page(source),
  e => e.message.includes('prd.md line ' + line + ':') && reason.test(e.message));
const row = (s, needle) => s.split('\n').findIndex(l => l === needle) + 1;
for (const [name, from, to, badLine, reason] of [
  ['bad indentation','  - M1: Task 1',' - M1: Task 1',' - M1: Task 1',/indented/],
  ['unknown number','  - M2: Task 2','  - M99: Task 2','  - M99: Task 2',/unknown requirement/],
  ['missing link','  - M2: Task 2\n','','- **M2.** Task 2',/missing a link/],
  ['duplicate edge','  - M1: Task 1','  - M1: Task 1\n  - M1: Repeat','  - M1: Repeat',/duplicate link/],
  ['missing product','- **Product**: Directory\n','','- **Reader 1**: at the desk',/first line/],
  ['empty group','## What it must do','- **Desk**: office\n\n## What it must do','- **Desk**: office',/no requirement/],
  ['missing group','- **Reader 1**: at the desk\n','','  - M1: Task 1',/group/],
  ['unbounded text','  - M1: Task 1','  - M1: '+ 'X'.repeat(75),'  - M1: '+ 'X'.repeat(75),/too wide/],
  ['too many lines','  - M1: Task 1','  - M1: '+ 'long '.repeat(46).trim(),'  - M1: '+ 'long '.repeat(46).trim(),/more lines/],
  ['duplicate heading','## What it must do','## The picture\n\n## What it must do',null,/only one picture/],
  ['different shared caption','## What it must do','- **Outside**: Mail\n  - M1: Changed\n\n## What it must do','  - M1: Changed',/same picture caption/],
]) {
  test('picture refuses ' + name + ' at the physical source line', () => {
    const source = base.replace(from,to);
    const line = badLine ? row(source,badLine) : source.split('\n').lastIndexOf('## The picture') + 1;
    checkRefusal(source.replace(/\n/g,'\r\n'),line,reason);
  });
}
for (const [u,m,s,line,reason] of [[5,5,0,'- **Reader 5**: at the desk',/too many kinds/],
  [1,4,4,'- **Outside**: Service 4',/too many outside/], [1,9,0,'- **M9.** Task 9',/at most eight/],
  [1,2,0,'## The picture',/three to eight/]]) {
  test('picture refuses an out-of-range count at ' + line, () => {
    const source = pictureCase('en',u,m,s);
    checkRefusal(source,row(source,line),reason);
  });
}
test('planner fonts and licences are embedded, per language, inside the original hash policy', () => {
  const families = [['cedar-clinic',['PatrickHand','PlayfairDisplay','DancingScript']],['cedar-clinic-ar',['PlaypenSansArabic','Figtree','Rakkas']]];
  for (const [folder,names] of families) {
    const html = fs.readFileSync(path.join(skill,'examples',folder,'docs/prd.html'),'utf8');
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    for (const bytes of [css,script]) assert.ok(html.includes("'sha256-" + createHash('sha256').update(bytes).digest('base64') + "'"));
    assert.equal((css.match(/@font-face\{/g) || []).length,3);
    for (const name of names) {
      const lic = fs.readFileSync(path.join(skill,'assets/document/fonts',name+'-OFL.txt'));
      assert.ok(lic.includes('SIL OPEN FONT LICENSE'));
      assert.ok(css.includes(lic.toString('base64')));
    }
    assert.doesNotMatch(css, /url\((?!data:)/);
    assert.match(css, /"Snell Roundhand", "Dancing Script"/); assert.match(css, /"Waseem", "Rakkas"/);
  }
  assert.ok(fs.readdirSync(path.join(skill,'assets/document/fonts')).every(f => !/snell|waseem/i.test(f)));
});

test('the unmodified 0.2.2 PRD keeps every old requirement without inventing a check or drawing', () => {
  const source = fs.readFileSync(path.join(__dirname,'fixtures/approved-0.2.2/prd.md'),'utf8');
  const html = page(source), visible = text(html);
  for (const line of source.split('\n').filter(Boolean).slice(1)) {
    const words = line.replace(/^(?:## |> |- )/, '').replace(/\*\*/g,'');
    assert.ok(visible.includes(words.replace(': ', ' : ')) || visible.includes(words),words);
  }
  assert.doesNotMatch(html,/class="project-picture"|class="rq"|class="wait-tag"/);
});
test('rejected picture input preserves the prior generated page and reports the physical line', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'refused-picture-'));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  const docs = path.join(root,'docs'); fs.mkdirSync(docs);
  const input = path.join(docs,'prd.md');
  fs.writeFileSync(input,base);
  const output = generate(input), before = fs.readFileSync(output);
  const broken = base.replace('  - M3: Task 3','  - M99: Unlisted');
  fs.writeFileSync(input,broken);
  assert.throws(() => generate(input),new RegExp('line ' + row(broken,'  - M99: Unlisted') + ': unknown requirement M99'));
  assert.ok(before.equals(fs.readFileSync(output)));
  assert.deepEqual(fs.readdirSync(docs).sort(),['prd.html','prd.md']);
});
test('free lines after the budget stay with it, in source order', () => {
  const source = '# PRD: Example\n\n## Dates and budget\n- **Dates:** None.\n- **Budget:** Confirmed.\n\nAFTER ONE.\n\nAFTER TWO.\n';
  assert.match(page(source), /Confirmed\.[\s\S]+AFTER ONE\.[\s\S]+AFTER TWO\./);
});

test('bold inside a plain Markdown table uses the marker while code and literal angles stay literal', () => {
  const raw = '# PRD: Record\n\n## Archive\n| Word | Value |\n| --- | --- |\n| A | **paper & ink** <note> |\n| B | `**literal**` |\n';
  const html = page(raw);
  assert.match(html, /<td><strong>paper &amp; ink<\/strong> &lt;note&gt;<\/td>/);
  assert.match(html, /<td><code>\*\*literal\*\*<\/code><\/td>/);
});
