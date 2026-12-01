'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { blocks } = require('../skills/project-docs/scripts/markdown-blocks');
const { renderTrd } = require('../skills/project-docs/scripts/reader-trd');
const { trdSections } = require('../skills/project-docs/scripts/reader-trd-model');

const examples = path.join(__dirname, '../skills/project-docs/examples');

function loadDocument(example, id) {
  const source = fs.readFileSync(path.join(examples, example, 'docs', id + '.md'), 'utf8');
  const sections = [];
  for (const b of blocks(source).kids) {
    if (b.t === 'heading' && b.level === 2) sections.push({ title: b.text, blocks: [] });
    else if (sections.length) sections.at(-1).blocks.push(b);
  }
  return { id, sections };
}

function fixture(example, edit = () => {}) {
  const trd = loadDocument(example, 'trd');
  const docs = [trd, loadDocument(example, 'prd')];
  edit(trd, docs);
  trd.trd = trdSections(trd);
  const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const renderBlocks = nodes => nodes.map(n => n.kids ? renderBlocks(n.kids) : esc((n.lines || []).join(' '))).join(' ');
  const result = renderTrd(trd, {
    ar: example.endsWith('-ar'), docs, esc, renderBlocks, inline: esc, openItems: [],
    box: (title, content) => '<section><h2>' + esc(title) + '</h2>' + content + '</section>',
  });
  return { ...result, svg: /<svg\b[\s\S]*?<\/svg>/u.exec(result.body)?.[0] || '' };
}

const kinds = svg => Array.from(svg.matchAll(/<g data-part="([^"]+)">/gu), m => m[1]);

test('Cedar architecture draws the current main lines and keeps their Changed lines as text', () => {
  const { svg, body } = fixture('cedar-clinic');
  assert.deepEqual(kinds(svg), ['person', 'person', 'screen', 'brain', 'data', 'service', 'pending']);
  for (const label of ['Patients', 'Front desk staff', 'Next.js (React)', 'PostgreSQL', 'Microsoft 365 login', 'text-message service', 'not chosen yet']) {
    assert.ok(svg.includes(label), label);
  }
  assert.doesNotMatch(svg, /SQLite/);
  assert.ok(body.includes('Changed 2026-10-08: SQLite → PostgreSQL'));
});

test('Notes Digest names its AI and omits the explicitly absent storage and brain', () => {
  const { svg } = fixture('notes-digest');
  assert.deepEqual(kinds(svg), ['person', 'screen', 'service', 'ai']);
  assert.match(svg, /<g data-part="ai"><title>AI part — Quill 2 from Harborline/);
});

test('missing sections supply no component; a missing PRD supplies the People fallback', () => {
  const { svg } = fixture('cedar-clinic', (doc, docs) => {
    docs.pop();
    doc.sections = doc.sections.filter(s => s.title !== 'Brain');
  });
  assert.deepEqual(kinds(svg), ['person', 'screen', 'data', 'service', 'pending']);
  assert.match(svg, /<title>People<\/title>/);
});

test('ambiguous people or absent deployment omits the picture and keeps the TRD text', () => {
  for (const edit of [
    (trd, docs) => { docs[1].sections = []; },
    trd => { trd.sections = trd.sections.filter(s => s.title !== 'Where it lives'); },
  ]) {
    const { svg, body } = fixture('cedar-clinic', edit);
    assert.equal(svg, '');
    assert.match(body, /Microsoft 365 login/);
    assert.match(body, /verified signed answer/);
  }
});

test('cost bars keep annual and monthly amounts separate, with excluded charges identified', () => {
  const { extras } = fixture('cedar-clinic');
  assert.match(extras, /about 450 AED a month/);
  assert.match(extras, /aria-label="[^"]*450 AED a month"/);
  assert.match(extras, /aria-label="[^"]*60 AED a year"/);
  assert.match(extras, /Not counted · the text messages/);
  assert.doesNotMatch(extras, /455 AED/);
  assert.doesNotMatch(fixture('notes-digest').extras, /Price still open/);
});

test('Arabic TRD drawing and cost labels use the Arabic document contract', () => {
  const { svg, extras } = fixture('cedar-clinic-ar');
  assert.deepEqual(kinds(svg), ['person', 'person', 'screen', 'brain', 'data', 'service', 'pending']);
  assert.match(svg, /موظفو الاستقبال/);
  assert.match(svg, /not chosen yet/); // the diagram is drawn in English on both pages
  assert.match(extras, /تفاصيل التكلفة/);
  assert.match(extras, /في السنة/);
  assert.doesNotMatch(extras, /Each month|Price still open/);
});
test('a known expense outside the project budget is not labelled an unknown price', () => {
  const result = fixture('cedar-clinic', trd => {
    const cost = trd.sections.find(s => s.title === 'Running cost');
    cost.blocks = blocks('- **Each month:** 4 USD a month, not counted: 10 USD for another project.').kids;
  });
  assert.doesNotMatch(result.extras, /Price still open/);
});

test('diagram labels and all rendered TRD fields retain whole phrases in every example', () => {
  for (const name of ['cedar-clinic', 'cedar-clinic-ar', 'notes-digest', 'study-timer']) {
    const { body, extras } = fixture(name);
    assert.doesNotMatch(body + extras, /…/u);
  }
  for (const [name, expected] of [
    ['cedar-clinic', ['Next.js server routes', 'the text-message service']],
    ['cedar-clinic-ar', ['مسارات خادم Next.js', 'خدمة الرسائل النصية']],
  ]) {
    const { svg, body } = fixture(name);
    const caption = body.match(/<figcaption>(.*?)<\/figcaption>/u)[1];
    const visible = [...svg.matchAll(/<text[^>]*>([^<]+)<\/text>/gu)].map(m => m[1]).join(' ') + ' ' + caption;
    for (const phrase of expected) assert.ok(visible.includes(phrase), phrase);
  }
});

test('a grouped monthly price keeps all digits, its currency, period and independent annual scale', () => {
  const { extras } = fixture('cedar-clinic', doc => {
    const cost = doc.sections.find(s => s.title === 'Running cost');
    cost.blocks = blocks('- Subscription: about 1,450.50 AED a month.\n- Registration: 60 AED a year.\n- **Each month:** about 1,450.50 AED a month, plus 60 AED a year.').kids;
  });
  assert.match(extras, /class="trd-total">about 1,450\.50 AED a month<\/strong>/);
  assert.match(extras, /class="trd-bar" role="img" aria-label="Subscription · 1,450\.50 AED a month"/);
  assert.match(extras, /flex-grow:100"/);
  assert.match(extras, /class="trd-bar" role="img" aria-label="Registration · 60 AED a year"/);
});

test('an explicitly unpriced service has a named stripe even when the total only says excluded', () => {
  const { extras } = fixture('cedar-clinic', doc => {
    const cost = doc.sections.find(s => s.title === 'Running cost');
    cost.blocks = blocks('- Hosting: 40 USD a month.\n- Text messages: usage-based, awaiting a quote.\n- **Each month:** 40 USD a month; not counted: text messages.').kids;
  });
  assert.match(extras, /class="trd-unknown">[^]*?Price still open · Text messages<\/span>/);
});

test('the Notes Digest Model value and its reason occupy their own cells', () => {
  const { body } = fixture('notes-digest');
  assert.match(body, /AI part<small[^>]*><strong>Model:<\/strong><\/small><\/th><td>Quill 2 from Harborline,[^<]*<\/td><td>because the team lead already has an account there/);
});

test('two deployment candidates leave the choice open whichever bullet comes first', () => {
  for (const reverse of [false, true]) {
    const { svg, body } = fixture('cedar-clinic', doc => {
      const s = doc.sections.find(s => s.title === 'Where it lives');
      const alternatives = ['- First host, because this is one option.', '- Second host, because this is another option.'];
      s.blocks = blocks((reverse ? alternatives.reverse() : alternatives).join('\n')).kids;
    });
    assert.equal(svg, '');
    assert.match(body, /colspan="2">First host, because this is one option\. Second host|colspan="2">Second host, because this is another option\. First host/);
  }
});

test('an explicitly undecided host on a single line leaves the architecture undrawn', () => {
  for (const [example, heading, proposal] of [
    ['cedar-clinic', 'Where it lives', 'Either Host A or Host B; the owner has not chosen.'],
    ['cedar-clinic-ar', 'أين يعمل', 'إما خادم العيادة أو خادم خارجي؛ لم يختر المالك بعد.'],
  ]) {
    const { svg, body } = fixture(example, doc => {
      doc.sections.find(s => s.title === heading).blocks = blocks('- ' + proposal).kids;
    });
    assert.equal(svg, '');
    assert.ok(body.includes(proposal));
  }
});

test('SVG node text has a bounded advance and a visible key for an oversized name', () => {
  const names = ['WWW.WORKDAY.COM', 'W'.repeat(120), 'International care coordinator with multiple roles '.repeat(6).trim()];
  for (const name of names) {
    const { body, svg } = fixture('cedar-clinic', doc => {
      doc.sections.find(s => s.title === 'Data storage').blocks = blocks('- SQLite, because it is available.').kids;
      doc.sections.find(s => s.title === 'Screen').blocks = blocks('- ' + name + ', because the clinic chose it.').kids;
    });
    const node = svg.match(/<g data-part="screen">([\s\S]*?)<\/g>/u)[1];
    const width = Number(node.match(/<rect[^>]* width="([.\d]+)"/u)[1]);
    for (const match of node.matchAll(/<text\b([^>]+)>/gu)) {
      assert.ok(Number(match[1].match(/textLength="(\d+)"/u)[1]) <= width - 18);
      assert.match(match[1], /lengthAdjust="spacingAndGlyphs"/u);
    }
    assert.ok(body.match(/<figcaption>([\s\S]*?)<\/figcaption>/u)[1].includes(name));
    assert.match(node, /Screen 1<\/text>/u);
  }
});

test('F07 retains literal characters from a technology choice in its diagram label', () => {
  const { svg } = fixture('cedar-clinic', doc => {
    doc.sections.find(s => s.title === 'Screen').blocks = blocks('- `**/*.json`, because that is the accepted file filter.').kids;
  });
  assert.match(svg, /<text[^>]*>\*\*\/\*\.json<\/text>/u);
});

test('each cost scale reconciles only its included items against the written amount', () => {
  const cost = lines => fixture('cedar-clinic', doc => {
    doc.sections.find(s => s.title === 'Running cost').blocks = blocks(lines.map(line => '- ' + line).join('\n')).kids;
  }).extras;
  const rows = ['Hosting: 1,450.75 AED a month.', 'Other clinic: 600 AED a month, explicitly excluded from this project total.',
    'Domain: 60 AED a year.', 'Messages: quote pending.'];
  const bars = html => [...html.matchAll(/class="trd-bar" role="img" aria-label="([^"]+)"/gu)].map(m => m[1]);
  const fixtureCost = cost([...rows, '**Each month:** 1,450.75 AED a month, plus 60 AED a year; not counted: Other clinic.']);
  assert.deepEqual(bars(fixtureCost), ['Hosting · 1,450.75 AED a month', 'Domain · 60 AED a year']);
  assert.match(fixtureCost, /class="trd-excluded">Excluded · Other clinic · 600 AED a month</u);
  assert.doesNotMatch(fixtureCost, /Price still open · Messages</u);
  assert.match(fixtureCost, /Messages: quote pending\./u);
  assert.deepEqual(bars(cost(['A: 0.10 EUR/month.', 'B: 0.20 EUR/month.', 'C: 0.70 EUR/month.',
    '**Each month:** 0.30 EUR/month; not counted: C.'])), ['A · 0.10 EUR/month / B · 0.20 EUR/month']);
  assert.deepEqual(bars(cost([...rows, '**Each month:** 1,449 AED a month, plus 60 AED a year.'])), ['Domain · 60 AED a year']);
  assert.deepEqual(bars(cost([...rows, '**Each month:** no agreed total.'])), []);
  assert.deepEqual(bars(cost(['Hosting: 10 USD a month or 20 USD a month.', '**Each month:** 20 USD a month.'])), []);
  assert.deepEqual(bars(cost(['Hosting: 10 USD a month or 100 USD a year.',
    '**Each month:** 10 USD a month, plus 100 USD a year.'])), []);
  assert.deepEqual(bars(cost([...rows, '**Each month:** 1,450.75 AED a month.', '**Each month:** 2,050.75 AED a month.'])), []);
});

test('a monthly headline is drawn from its main line and its Changed line stays text', () => {
  const { readDoc, esc, inline, table, renderBlocks } = require('../skills/project-docs/scripts/reader-markdown');
  const { renderPrint } = require('../skills/project-docs/scripts/reader-print');
  const doc = readDoc('# TRD: Monthly cost\n> v2 · Draft\n\n## Running cost\n- Hosting: 40 USD a month.\n'
    + '- **Each month:** 55 USD a month.\n  - Changed 2026-11-25: 40 USD a month → 55 USD a month, because the invoice changed.', 'trd', 'docs/trd.md');
  const ctx = { ar: false, docs: [doc], esc, inline, table, renderBlocks, box: (name, body) => body };
  const screen = renderTrd(doc, ctx);
  assert.match(screen.extras, /class="trd-total">55 USD a month\./u);
  assert.match(screen.extras, /40 USD a month → 55 USD a month/u);
  const paper = renderPrint(doc, ctx, { ...screen, name: 'TRD', project: doc.title, lead: '' });
  assert.match(paper, /55 USD/u);
  assert.match(paper, /docs\/trd\.md/u);
});

test('O1: a wrapped vocalized Arabic and Japanese name uses a visible key in both figures', () => {
  const { figure } = require('../skills/project-docs/scripts/reader-trd-figure');
  const doc = loadDocument('cedar-clinic-ar', 'trd');
  for (const name of [
    'إِدَارَةُ حُقُولِ مَرْكَزِ الصِّحَّةِ 国際',
    'إِدَارَةُ حُقُولِ مَرْكَزِ الصِّحَّةِ الكُبْرَى',
  ]) {
    doc.sections.find(s => s.title === 'تخزين البيانات').blocks = blocks('- SQLite، لأنه متاح.').kids;
    doc.sections.find(s => s.title === 'الواجهة').blocks = blocks('- ' + name + '، لأنها مناسبة.').kids;
    for (const paper of [false, true]) {
      const html = figure(trdSections(doc).sections, { ar: true, docs: [doc], esc: text => text }, { paper });
      const group = html.match(/<g data-part="screen">(.*?)<\/g>/u)[1];
      assert.equal([...group.matchAll(/<text /gu)].length, 1);
      assert.match(group, /Screen 1<\/text>/u);
      assert.ok(html.split('<figcaption>')[1].includes(name));
    }
  }
});

test('F01: a reconciled decimal scale uses the whole track, independently of the currency or decimal precision', () => {
  const { costBars } = require('../skills/project-docs/scripts/reader-trd-cost');
  for (const [unit, period, label, a, b, total] of [
    ['USD', '/month', 'not counted', '0.05', '0.15', '0.20'],
    ['JPY', ' a year', 'not counted', '0.0000005', '0.0000015', '0.000002'],
    ['AED', ' في الشهر', 'غير محسوب', '2,500.50', '7,501.50', '10,002.00'],
  ]) {
    const rows = blocks('- Storage: ' + a + ' ' + unit + period + ', excluding sales tax.\n- Index: ' + b + ' ' + unit + period +
      '.\n- Other: 7 ' + unit + period + ', excluded from the total.').kids;
    const ctx = { esc: s => s };
    const headline = total + ' ' + unit + period;
    assert.doesNotMatch(costBars(rows, headline, ctx), /class="trd-bar"/u);
    const html = costBars(rows, headline + '; ' + label + ': Other.', ctx);
    assert.deepEqual([...html.matchAll(/flex-grow:([\d.]+)/gu)].map(m => Number(m[1])), [25, 75]);
    assert.match(html, /Excluded · Other/u);
  }
});

test('F03: the choice and TBD forms decide a host independently of the reason', () => {
  for (const [line, draw] of [
    ['North Pier, because this is only a proposal.', true],
    ['TBD Labs, because the owner chose it.', true],
    ['TBD: hosting. Decided when the owner approves North Pier.', false],
  ]) {
    const { svg, body } = fixture('cedar-clinic', doc => {
      doc.sections = doc.sections.filter(s => s.title !== 'Work rules');
      doc.sections.find(s => s.title === 'Where it lives').blocks = blocks('- ' + line).kids;
    });
    assert.equal(Boolean(svg), draw);
    assert.ok(body.includes(line.startsWith('TBD:') ? line.slice(5) : line.split(', ').at(-1)));
  }
});

test('F01: written currency symbols, leading decimals and Arabic numerals retain exact shares and distinct scales', () => {
  const { costBars } = require('../skills/project-docs/scripts/reader-trd-cost');
  for (const [small, large, sum, cycle] of [
    ['$0.05', '$0.15', '$0.20', '/month'],
    ['€.005', '€.015', '€.020', ' a year'],
    ['٠٫٠٥ ﷼', '٠٫١٥ ﷼', '٠٫٢٠ ﷼', ' في الشهر'],
    ['﷼۲٬۵۰۰٫۵۰', '﷼۷٬۵۰۱٫۵۰', '﷼۱۰٬۰۰۲٫۰۰', ' في السنة'],
    ['KWD .005', 'KWD .015', 'KWD .020', '/month'],
    ['.005 CHF', '.015 CHF', '.020 CHF', '/year'],
  ]) {
    const entries = blocks('- A: ' + small + cycle + '.\n- B: ' + large + cycle + '.').kids;
    const html = costBars(entries, sum + cycle + '.', { esc: s => s });
    assert.deepEqual([...html.matchAll(/flex-grow:([\d.]+)/gu)].map(m => Number(m[1])), [25, 75], sum);
    assert.ok(html.includes(small + cycle));
  }
  const mixed = blocks('- A: $0.05/month.\n- B: 0.15 USD/month.').kids;
  assert.doesNotMatch(costBars(mixed, '$0.20/month.', { esc: s => s }), /class="trd-bar"/u);
});

for (const ar of [false, true]) {
  const { readDoc } = require('../skills/project-docs/scripts/reader-markdown');
  const { render } = require('../skills/project-docs/scripts/read-page');
  const lang = ar ? 'Arabic' : 'English';
  const services = ar ? 'الخدمات الخارجية' : 'Outside services';
  const tbd = ar ? 'لم يُحسم بعد: ' : 'TBD: ';
  const question = ar ? 'ما يحق لبريد الاحتفاظ به أو التدريب عليه' : 'what Postmark may keep or train on';
  const condition = ar ? 'تقرأ العيادة شروطها.' : 'the clinic reads its terms.';
  const when = ar ? '. يُحسم عندما ' : '. Decided when ';
  const sms = ar ? 'خدمة الرسائل النصية' : 'the SMS provider';
  const provider = ar ? 'بريد' : 'Postmark';
  const outside = ar ? 'خدمة التذكير؛ يرسل العنوان والرسالة؛ ينتظر تأكيد التسليم، لأن العيادة تستخدمه.'
    : 'reminder email; sends the address and message; expects a receipt; if unavailable the reminder stays queued, because the clinic has an account.';
  const stamp = ar ? '> الإصدار 1 · مسودة' : '> v1 · Draft';
  const system = ar ? '## الواجهة\n- متصفح، لأن الموظفين يستخدمونه.\n## أين يعمل\n- خادم العيادة، لأن العيادة تديره.'
    : '## Screen\n- Web browser, because the desk uses it.\n## Where it lives\n- Clinic server, because staff maintain it.';

  for (const id of ['trd', 'security']) {
    test('F13 ' + lang + ' ' + id + ' keeps the terms decision separate from the provider count', () => {
      for (const withSms of [false, true]) {
        const lines = ['# ' + id, stamp, id === 'trd' ? system : '', '## ' + services, '- ' + provider + ': ' + outside,
          '- ' + tbd + question + when + condition];
        if (withSms) lines.push('- ' + tbd + sms + when + (ar ? 'تختار العيادة المزوّد.' : 'the clinic chooses a supplier.'));
        const doc = readDoc(lines.join('\n'), id, 'docs/' + id + '.md');
        assert.deepEqual(doc.openItems.map(item => item.what), withSms ? [question, sms] : [question]);
        assert.equal(doc.openItems[0].when, condition);
        const [screen, paper] = render({docs:[doc]}).split('<div class="print-sheet">');
        assert.ok(screen.split('<section class="decision-list">')[1].includes(question));
        assert.ok(screen.split('<section class="decision-list">')[1].includes(condition));
        for (const html of [screen, paper]) {
          if (id === 'trd') {
            assert.equal(kinds(html).filter(k => k === 'service').length, 1);
            assert.equal(kinds(html).filter(k => k === 'pending').length, Number(withSms));
            assert.ok(html.includes('<g data-part="service"><title>' + provider + '</title>'));
            if (withSms) assert.ok(html.includes('<g data-part="pending"><title>' + sms));
          } else {
            assert.ok(html.includes('<dt>' + services + '</dt><dd>' + (withSms ? 2 : 1) + '</dd>'));
          }
        }
      }
    });
  }
}

for (const [title, section, host, hosting, labels, because] of [
  ['TRD: Test', 'AI part', 'Where it lives', 'Clinic server, because staff maintain it.',
    ['Model', 'Decides alone', 'A person approves', 'When it is wrong', 'Checked by'], ', because it fits.'],
  ['المواصفات التقنية: اختبار', 'جزء الذكاء الاصطناعي', 'أين يعمل', 'خادم العيادة، لأن الموظفين يديرونه.',
    ['النموذج', 'يقرر وحده', 'يعتمده إنسان', 'عند الخطأ', 'يُفحص بـ'], '، لأنه مناسب.'],
]) {
  const { readDoc, esc } = require('../skills/project-docs/scripts/reader-markdown');
  const { render } = require('../skills/project-docs/scripts/read-page');
  const value = '**two** *one* `x` <b>&';
  const model = '- **' + labels[0] + ':**  ' + value + because;
  function page(source) {
    const doc = readDoc('# ' + title + '\n' + source, 'trd', 'trd.md');
    return render({docs:[doc]}).split('<div class="print-sheet">');
  }

  test(section + ' formats its fixed labels and preserves literal values and unknown labels', () => {
    const fields = [model, ...labels.slice(1).map(label => '- **' + label + ':**  ' + value)];
    fields.push('- **Other:** ' + value, '  - Changed 2026-12-01: **Checked by:** → ' + value + ', because we checked.');
    const [screen, paper] = page('## ' + section + '\n' + fields.join('\n'));
    for (const label of labels.slice(1)) {
      assert.ok(screen.includes('<p><strong>' + label + ':</strong>  ' + esc(value) + '</p>'), label);
    }
    assert.ok(screen.includes('<strong>' + labels[0] + ':</strong></small></th><td>' + esc(value) + '</td>'));
    assert.ok(screen.includes('<p>**Other:** ' + esc(value) + '</p>'));
    assert.ok(screen.includes('<p class="change">Changed 2026-12-01: **Checked by:** → ' + esc(value)));
    assert.ok(paper.includes('<td>' + esc(value) + '</td>'), 'the printed model value stays literal');
    for (const label of labels) assert.ok(!paper.includes('**' + label + ':**'), label);
    const [first] = page('## ' + section + '\n- **' + labels[1] + ':** ' + value);
    assert.ok(first.includes('<td><strong>' + labels[1] + ':</strong></td><td>' + esc(value) + '</td>'));
  });

  for (const [prefix, choice] of [
    ['**Other:**', 'Other'],
    ['**Other**:', 'Other'],
    ['**' + labels[1] + '**:', labels[1]],
    [labels[1] + ':', labels[1]],
  ]) {
    test(section + ' preserves the 0.19.4 Choice cell for ' + prefix, () => {
      const [screen, paper] = page('## ' + section + '\n- ' + prefix + ' ' + value);
      const cells = '<td>' + choice + '</td><td>' + esc(value) + '</td>';
      assert.ok(screen.includes(cells), cells);
      assert.ok(paper.includes(cells), cells);
    });

    test(section + ' preserves the 0.19.4 detail after Model for ' + prefix, () => {
      const [screen] = page('## ' + section + '\n' + model + '\n- ' + prefix + ' ' + value);
      const paragraph = '<p>' + prefix + ' ' + esc(value) + '</p>';
      assert.ok(screen.includes(paragraph), paragraph);
    });
  }

  for (const prefix of [labels[0] + ':', '**' + labels[0] + '**:']) {
    test(section + ' preserves the 0.19.4 selected Model label for ' + prefix, () => {
      const [screen] = page('## ' + section + '\n- ' + prefix + ' ' + value + because);
      const cells = '<small class="trd-field">' + labels[0] + '</small></th><td>' + esc(value) + '</td>';
      assert.ok(screen.includes(cells), cells);
    });
  }

  test(section + ' protects the literal exact label in a hosting detail', () => {
    const [screen] = page('## ' + host + '\n- ' + hosting + '\n- **' + labels[1] + ':** ' + value);
    const paragraph = '<p>**' + labels[1] + ':** ' + esc(value) + '</p>';
    assert.ok(screen.includes(paragraph), paragraph);
  });

  test(section + ' keeps ordinary inline rendering in a second section with the same heading', () => {
    const [screen] = page('## ' + section + '\n' + model + '\n## ' + section + '\n- **Other**: `example`');
    const paragraph = '<p><strong>Other</strong>: <code>example</code></p>';
    assert.ok(screen.includes(paragraph), paragraph);
  });
}
