'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { generate } = require('../skills/project-docs/scripts/read-page');

const english = {
  language: 'English',
  security: "# Security: Parcel notifications\n> v1 · Draft\n\n## Outside services\n- Relay Harbor: receives the parcel recipient's address.",
  trd: '# TRD: Parcel notifications\n> v1 · Draft\n\n## Screen\n- Browser, because clerks already use one.\n\n'
    + '## Where it lives\n- Parcel server, because the shop maintains it.\n\n## Outside services\n'
    + '- Relay Harbor: parcel email; sends an address; expects a receipt; if unavailable the note stays queued, because it is the agreed mail account.',
  services: 'Outside services', provider: 'Relay Harbor', tbd: '- TBD: ', openLabel: 'Still to decide',
  terms: 'what Relay Harbor may keep or train on', reference: ", see the TRD's Outside services",
  termsCondition: 'Decided when Mia reads the inbox terms.',
  sms: 'dispatch SMS', smsCondition: 'Decided when Mia picks it.',
};

const arabic = {
  language: 'Arabic',
  security: '# الأمان: إشعارات الطرود\n> الإصدار 1 · مسودة\n\n## الخدمات الخارجية\n- نبض الرسائل: يستقبل عنوان المستلم.',
  trd: '# المتطلبات التقنية: إشعارات الطرود\n> الإصدار 1 · مسودة\n\n## الواجهة\n- متصفح، لأن الموظفين يستخدمونه.\n\n'
    + '## أين يعمل\n- خادم المتجر، لأن المتجر يديره.\n\n## الخدمات الخارجية\n'
    + '- نبض الرسائل: إشعارات الطرود؛ يرسل العنوان؛ ينتظر تأكيد التسليم، لأن المتجر يستخدمه.',
  services: 'الخدمات الخارجية', provider: 'نبض الرسائل', tbd: '- لم يُحسم بعد: ', openLabel: 'Still to decide',
  terms: 'ما يحق لـنبض الرسائل الاحتفاظ به أو التدريب عليه', reference: '، راجع الخدمات الخارجية في TRD',
  termsCondition: 'يُحسم عندما تقرأ مريم الشروط.',
  sms: 'مزوّد الرسائل', smsCondition: 'يُحسم عندما تختاره مريم.',
};

function sheets(t, security, trd) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'project-docs-services-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, 'docs/security.md'), security + '\n');
  if (trd) fs.writeFileSync(path.join(dir, 'docs/trd.md'), trd + '\n');
  const html = fs.readFileSync(generate(dir), 'utf8');
  const result = {};
  for (const [, id, body] of html.matchAll(/<article\b[^>]* id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/gu)) {
    const [screen, paper] = body.split('<div class="print-sheet">');
    result[id] = { screen, paper };
  }
  return result;
}

function decisionText(html, label) {
  const panel = html.split('>' + label + '</h')[1].split('</section>')[0];
  return [...panel.matchAll(/<li>([\s\S]*?)<\/li>/gu)].map(m =>
    m[1].replace(/<(?:p|small)\b[^>]*>/gu, ' ').replace(/<[^>]*>/gu, '').replace(/\s+/gu, ' ').trim());
}

for (const f of [english, arabic]) {
  for (const [scenario, withCondition, withSms] of [
    ['cited terms with a condition', true, false],
    ['cited terms without a condition', false, false],
    ['cited terms and a separate cited SMS supplier', true, true],
  ]) {
    test('F13 ' + f.language + ' carries ' + scenario + ' from the TRD to Security', t => {
      const citedTerms = f.terms + f.reference;
      const securityLines = [f.security, f.tbd + citedTerms + '.' + (withCondition ? ' ' + f.termsCondition : '')];
      const trdLines = [f.trd, f.tbd + f.terms + '. ' + f.termsCondition];
      if (withSms) {
        securityLines.push(f.tbd + f.sms + f.reference + '. ' + f.smsCondition);
        trdLines.push(f.tbd + f.sms + '. ' + f.smsCondition);
      }
      const source = securityLines.join('\n');
      const providerCount = source.split('\n').filter(line => line.startsWith('- ' + f.provider + ':')).length;
      const pendingSupplierCount = source.split('\n').filter(line => line.startsWith(f.tbd + f.sms)).length;
      const docs = sheets(t, source, trdLines.join('\n'));

      const trdDecisions = trdLines.slice(1).map(line => line.slice(f.tbd.length));
      const securityDecisions = securityLines.slice(1).map(line => line.slice(f.tbd.length));
      assert.deepEqual(decisionText(docs.trd.screen, f.openLabel), trdDecisions);
      assert.deepEqual(decisionText(docs.trd.paper, f.openLabel), trdDecisions);
      assert.deepEqual(decisionText(docs.security.screen, f.openLabel), securityDecisions);
      assert.equal(decisionText(docs.security.paper, f.openLabel)[0], securityDecisions[0]);
      for (const view of ['screen', 'paper']) {
        const trd = docs.trd[view];
        assert.equal([...trd.matchAll(/<g data-part="service">/gu)].length, providerCount);
        assert.ok(trd.includes('<g data-part="service"><title>' + f.provider + '</title>'));
        assert.equal([...trd.matchAll(/<g data-part="pending">/gu)].length, pendingSupplierCount);
        if (withSms) assert.ok(trd.includes('<g data-part="pending"><title>' + f.sms));

        const facts = docs.security[view].split('<dl class="reader-facts">')[1].split('</dl>')[0];
        const count = facts.split('<dt>' + f.services + '</dt><dd>')[1].split('</dd>')[0];
        assert.equal(Number(count), providerCount + pendingSupplierCount, view + ' Outside services');
      }
    });
  }
}

const boldTerms = [
  {
    language: english, title: 'Security: Library pickup notices', stamp: 'v1 · Draft',
    provider: 'Lantern Post: receives the pickup email address.',
    question: 'what Lantern Post may keep or train on.', reference: "See the TRD's Outside services.",
    condition: 'Decided when Ava checks the terms.',
  },
  {
    language: arabic, title: 'الأمان: إشعارات الاستلام', stamp: 'الإصدار 1 · مسودة',
    provider: 'بريد الشرفة: يستقبل عنوان البريد الإلكتروني.',
    question: 'ما يحق لبريد الشرفة الاحتفاظ به أو التدريب عليه.', reference: 'راجع الخدمات الخارجية في TRD.',
    condition: 'يُحسم عندما تقرأ ليلى الشروط.',
  },
];

for (const { language, title, stamp, provider, question, reference, condition } of boldTerms) {
  for (const withCondition of [true, false]) {
    const variant = withCondition ? 'with its condition' : 'without a condition';
    test('F13 ' + language.language + ' keeps the full bold terms decision ' + variant, t => {
      const tail = withCondition ? reference + ' ' + condition : reference;
      const line = '- **' + language.tbd.slice(2) + question + '** ' + tail;
      const source = ['# ' + title, '> ' + stamp, '', '## ' + language.services, '- ' + provider, line].join('\n');
      const { security } = sheets(t, source);
      for (const [medium, html] of Object.entries(security)) {
        assert.deepEqual(decisionText(html, language.openLabel), [question + ' ' + tail], medium);
        assert.ok(html.includes('<dt>' + language.services + '</dt><dd>1</dd>'), medium);
      }
    });
  }
}

for (const [language, section, label, question, condition, reference] of [
  [english, 'Who can get in', 'export files', 'who checks', 'Decided when Ava confirms.', 'See the handover.'],
  [arabic, 'من يستطيع الدخول', 'ملفات التصدير', 'من يراجع', 'يُحسم عندما تؤكد ليلى.', 'راجع وثيقة التسليم.'],
]) {
  test('F13 ' + language.language + ' keeps a decision with inline emphasis and a later reference', t => {
    const line = language.tbd + question + ' **' + label + '** (`**/*.csv`). ' + condition + ' ' + reference;
    const source = [language.security, '', '## ' + section, line].join('\n');
    const expected = question + ' ' + label + ' (**/*.csv). ' + condition + ' ' + reference;
    for (const [medium, html] of Object.entries(sheets(t, source).security)) {
      assert.deepEqual(decisionText(html, language.openLabel), [expected], medium);
    }
  });
}

for (const [language, reference] of [
  [english, 'See the supplier agreement.'],
  [arabic, 'راجع اتفاقية المزوّد.'],
]) {
  test('F13 ' + language.language + ' TRD keeps its bold terms decision and separate pending supplier', t => {
    for (const withCondition of [false, true]) {
      const tail = withCondition ? reference + ' ' + language.termsCondition : reference;
      const terms = '- **' + language.tbd.slice(2) + language.terms + '.** ' + tail;
      const sms = '- **' + language.tbd.slice(2) + language.sms + '.** ' + language.smsCondition;
      const { trd } = sheets(t, language.security, [language.trd, terms, sms].join('\n'));
      const expected = [language.terms + '. ' + tail, language.sms + '. ' + language.smsCondition];
      for (const [medium, html] of Object.entries(trd)) {
        assert.deepEqual(decisionText(html, language.openLabel), expected, medium);
        assert.equal([...html.matchAll(/<g data-part="service">/gu)].length, 1, medium);
        assert.equal([...html.matchAll(/<g data-part="pending">/gu)].length, 1, medium);
        assert.ok(html.includes('<g data-part="service"><title>' + language.provider + '</title>'), medium);
        assert.ok(html.includes('<g data-part="pending"><title>' + language.sms), medium);
      }
    }
  });
}
