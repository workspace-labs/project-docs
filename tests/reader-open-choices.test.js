'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readDoc } = require('../skills/project-docs/scripts/reader-markdown');
const { render } = require('../skills/project-docs/scripts/read-page');

const english = {
  name: 'English', tbd: 'TBD', project: 'cedar-clinic',
  change: (old, next, why = 'Pat agreed') => `Changed 2026-12-01: ${old} → ${next}, because ${why}.`,
  reasonWithComma: 'Pat agreed, because the quote fit', reopen: '→ TBD', condition: 'decision condition', other: 'approved in writing',
  similar: 'what SMS to send. Decided when Pat checks what Post may keep or train on.',
  title: '# TRD: Desk', model: 'Model', ai: 'AI part', terms: 'what Post may keep or train on',
  cost: 'Running cost', month: 'Each month', price: 'delivery price', openPrice: 'Price still open',
  security: '# Security: Desk', access: 'Who can get in', person: '**Pat** signs in.',
  outside: 'Outside services', links: 'How the sheets link', service: 'SMS',
  screen: 'Screen', host: 'Where it lives', chosen: 'Relay', because: ', because Pat chose it.',
};
const arabic = {
  name: 'Arabic', tbd: 'لم يُحسم بعد', project: 'cedar-clinic-ar',
  change: (old, next, why = 'المالك وافق') => `تغيّر في 2026-12-01: من ${old} إلى ${next}، لأن ${why}.`,
  reasonWithComma: 'المالك وافق، لأن العرض مناسب', reopen: 'إلى لم يُحسم بعد', condition: 'شرط القرار', other: 'موافقة خطية',
  similar: 'ما يحق لخدمة إرساله. يُحسم عندما تؤكد ليلى ما يحق لبريد الاحتفاظ به أو التدريب عليه.',
  title: '# المتطلبات التقنية: المكتب', model: 'النموذج', ai: 'جزء الذكاء الاصطناعي', terms: 'ما يحق لبريد الاحتفاظ به أو التدريب عليه',
  cost: 'تكلفة التشغيل', month: 'كل شهر', price: 'سعر الإرسال', openPrice: 'سعر غير محسوب',
  security: '# الأمان: المكتب', access: 'من يستطيع الدخول', person: '**علي** يسجل الدخول.',
  outside: 'الخدمات الخارجية', links: 'كيف ترتبط الجداول', service: 'الرسائل',
  screen: 'الواجهة', host: 'أين يعمل', chosen: 'بريد', because: '، لأن المالك اختاره.',
};

const notes = lines => lines.map(line => '  - ' + line);
function views(id, source) {
  const doc = readDoc(source, id, 'docs/' + id + '.md');
  return render({ docs: [doc] }).split('<article class="sheet"')[1].split('<div class="print-sheet">');
}

for (const f of [english, arabic]) {
  const close = f.change(f.tbd, f.chosen);
  const reopen = f.change(f.chosen, f.tbd);
  const condition = f.change(f.condition, f.other);
  const line = '- ' + f.tbd + ': ' + f.service + '.';
  const open = (rows, field = line) => readDoc([f.title, field, ...rows].join('\n'), 'trd', 'docs/trd.md').openItems;
  test(f.name + ' direct notes decide a TBD in source order and require a complete settlement', () => {
    for (const [history, expected] of [
      [[], true], [[close], false], [[close, f.change(f.chosen, 'B')], false],
      [[close, reopen], true], [[close, reopen, condition], true], [[close, reopen, f.change(f.tbd, 'C')], false],
      [[condition], true], [[close.replace('2026-12-01', 'today')], true],
      [[f.change(f.tbd, '')], true], [[f.change(f.tbd, '', f.reasonWithComma)], true],
      [[f.change(f.tbd, ' ')], true], [[f.change(f.tbd, 'A', '')], true],
      [[f.change(f.tbd, 'A', '  ')], true], [[close.slice(0, -1)], true], [[f.change(f.tbd + 'x', 'A')], true],
      [[close, close.replace('2026-12-01', 'today')], false], [[close, reopen.replace('2026-12-01', 'today')], true],
      [[f.change(f.tbd, 'A', f.reopen + '!')], true], [[f.change(f.tbd, 'A', f.reopen + 'x')], false],
      [[f.change(f.tbd, 'A', f.reopen + '\u0651')], false], [[f.change(f.tbd, 'A', f.reopen + '_id')], false],
    ]) assert.equal(open(notes(history)).length, Number(expected), JSON.stringify(history));
    if (f === arabic) {
      assert.equal(open(notes([close.normalize('NFD')])).length, 0);
      assert.equal(open(notes([close, reopen.normalize('NFD')])).length, 1);
      assert.equal(open(notes([f.change(f.tbd, 'A', 'س' + f.reopen)])).length, 0);
    }
    assert.equal(open(['  - ' + close.replace(f.chosen, '\n    ' + f.chosen)]).length, 0);
    assert.equal(open(['', '  ' + close]).length, 0, 'direct paragraph note');
    // A non-canonical technology TBD uses the second path into the open list.
    const model = '## ' + f.ai + '\n- **' + f.model + ':** ' + f.tbd;
    assert.equal(open(notes([close]), model).length, 0);
    assert.equal(open(notes([close, reopen]), model).length, 1);
  });

  for (const [form, before, after] of [
    ['bold', '**', '**'], ['code', '`', '`'], ['straight double quote', '"', '"'],
    ['straight single quote', "'", "'"], ['curly double quote', '“', '”'],
    ['curly single quote', '‘', '’'], ['guillemets', '«', '»'], ['mixed marks with spaces', '“ * ` ', '` * ”'],
  ]) {
    test(f.name + ' reopens a TBD with ' + form, () => {
      assert.equal(open(notes([close, f.change(f.chosen, before + f.tbd + after)])).length, 1);
    });
  }

  if (f === english) {
    test('English reopens a TBD directly after the arrow', () => {
      assert.equal(open(notes([close, reopen.replace('→ ', '→')])).length, 1);
    });
  }

  test(f.name + ' reopening boundaries and exact settling syntax are protected', () => {
    const marked = f === english ? '**' + f.tbd + '**' : '«' + f.tbd + '»';
    assert.equal(open(notes([f.change(marked, f.chosen)])).length, 1, 'marks on the old value cannot settle');
    for (const next of ['_' + f.tbd, '**' + f.tbd + 'x**', '`' + f.tbd + '_id`']) {
      assert.equal(open(notes([close, f.change(f.chosen, next)])).length, 0, next);
    }
    if (f === arabic) {
      const quoted = f.change(f.chosen, marked);
      assert.equal(open(notes([close, quoted.replace('إلى ', 'إلى')])).length, 0, 'إلى needs a space');
      assert.equal(open(notes([close, quoted.replace('إلى ', 'سإلى ')])).length, 0, 'إلى must start a word');
    }
  });

  const markedHistory = notes([close, f.change(f.chosen, '**' + f.tbd + '**')]);
  const trdWithMarkedReopening = [f.title, '## ' + f.screen, '- Browser' + f.because, '## ' + f.host,
    '- Desk' + f.because, '## ' + f.outside, line, ...markedHistory].join('\n');
  for (const [view, index, count] of [['screen', 0, '<span class="open-count">1</span>'],
    ['print', 1, '<dt>Open items</dt><dd>1</dd>']]) {
    test(f.name + ' TRD ' + view + ' counts and draws a service reopened with marks', () => {
      const html = views('trd', trdWithMarkedReopening)[index];
      assert.ok(html.includes(count), 'one open item');
      const pending = html.match(/<g data-part="pending">[^]*?<\/g>/u)?.[0] || '';
      assert.ok(pending.includes(f.service), 'service in the pending diagram node');
      assert.ok(pending.includes('>not chosen yet</text>'), 'pending diagram label');
    });
  }

  test(f.name + ' Security screen counts and draws a service reopened with marks', () => {
    const source = [f.security, '## ' + f.access, '- ' + f.person, '## ' + f.outside,
      '- **' + f.tbd + ': ' + f.service + '.**', ...markedHistory].join('\n');
    const [screen] = views('security', source);
    assert.ok(screen.includes('<span class="open-count">1</span>'), 'one open item');
    const diagram = screen.match(/<svg\b[^]*?<\/svg>/u)?.[0] || '';
    assert.ok(diagram.includes('sec-node pending'), 'pending diagram node');
    assert.ok(diagram.includes('>' + f.service + '</text>'), 'service in the diagram');
    assert.ok(diagram.includes('>not chosen yet</text>'), 'pending diagram label');
  });

  test(f.name + ' a closed parent keeps a nested open decision and ignores archived and unrelated changes', () => {
    const history = ['', '  <details data-project-docs-history>', '', '  - ' + reopen, '', '  </details>', ''];
    const nested = 'child';
    const fields = [...notes([close]), ...history, '  - ' + f.tbd + ': ' + nested + '.', '- Other', ...notes([reopen])];
    assert.deepEqual(open(fields).map(i => i.what), [nested]);
    const onlyArchived = ['', '  <details data-project-docs-history>', '', '  - ' + close, '', '  </details>', ''];
    assert.equal(open([...onlyArchived, '- Other', ...notes([close])]).length, 1);
  });

  test(f.name + ' open counts, decision lists, diagrams and unknown running prices follow closing and reopening', () => {
    for (const pending of [false, true]) {
      const history = notes(pending ? [close, reopen] : [close]);
      const trd = [f.title, '## ' + f.screen, '- Browser' + f.because, '## ' + f.host, '- Desk' + f.because,
        '## ' + f.outside, line, ...history, '## ' + f.cost, '- ' + f.tbd + ': ' + f.price + '.', ...history,
        '- **' + f.month + ':** 10 USD/month.'].join('\n');
      const security = [f.security, '## ' + f.access, '- ' + f.person, '## ' + f.outside,
        '- **' + f.tbd + ': ' + f.service + '.**', ...history, '- Post: mail.', '- ' + f.tbd + ': ' + f.terms + '.', ...notes([close]),
        '- ' + f.tbd + ': ' + f.similar, ...notes([close])].join('\n');
      for (const [id, source, count] of [['trd', trd, 2], ['security', security, 1]]) {
        const [screen, paper] = views(id, source);
        assert.ok(screen.includes('<span class="open-count">' + (pending ? count : 0) + '</span>'));
        assert.ok(paper.includes('<dt>Open items</dt><dd>' + (pending ? count : 0) + '</dd>'));
        assert.ok(screen.includes(close));
        for (const html of [screen, paper]) {
          const panel = html.match(/>Still to decide<\/h[23]>([^]*?)<\/section>/u)?.[1] || '';
          assert.equal(panel.includes(f.service), pending);
          assert.equal(panel.includes(f.price), pending && id === 'trd');
          assert.ok(!panel.includes(f.terms));
          // The Security print overview uses the written service card and facts.
          if (id === 'trd' || html === screen) {
            const svg = html.match(/<svg\b[^]*?<\/svg>/u)?.[0];
            assert.ok(svg, id + ' diagram');
            assert.equal(svg.includes(id === 'trd' ? 'data-part="pending"' : 'sec-node pending'), pending);
            assert.ok(!svg.includes(f.chosen), 'no supplier inferred from history');
          }
          if (id === 'security') assert.ok(html.includes('<dt>' + f.outside + '</dt><dd>3</dd>'), 'terms never count as a service');
        }
        if (id === 'trd') assert.equal(screen.includes(f.openPrice + ' · ' + f.price), pending);
      }
    }
  });

  test(f.name + ' reopening an unresolved component hides the system diagram again', () => {
    const src = fs.readFileSync(path.join(__dirname, '../skills/project-docs/examples', f.project, 'docs/trd.md'), 'utf8');
    for (const pending of [false, true]) {
      const updated = src.replace(new RegExp('## ' + f.screen + '\n- [^\n]+'), ['## ' + f.screen, line,
        ...notes(pending ? [close, reopen] : [close])].join('\n'));
      for (const html of views('trd', updated)) assert.equal(html.includes('data-part="brain"'), !pending);
    }
  });

  test(f.name + ' a settled Data link with no current relationship fields still withholds the drawing', () => {
    const source = fs.readFileSync(path.join(__dirname, '../skills/project-docs/examples', f.project, 'docs/data.md'), 'utf8');
    const header = '## ' + f.links + '\n';
    for (const html of views('data', source)) assert.ok(html.includes('class="schema-figure"'));
    for (const history of [[close], [close, reopen]]) {
      const updated = source.replace(header, header + [line, ...notes(history)].join('\n') + '\n');
      const [screen, paper] = views('data', updated);
      assert.equal(screen.includes('<span class="open-count">0</span>'), history.length === 1);
      for (const html of [screen, paper]) assert.ok(!html.includes('class="schema-figure"'));
      assert.ok(screen.includes(close));
    }
  });
}
