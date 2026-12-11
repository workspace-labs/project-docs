'use strict';

const fs = require('node:fs');
const path = require('node:path');
const pictureCase = require('./prd-picture-cases.cjs');

module.exports = function writeSources(docs, lang) {
  const ar = lang === 'ar';
  const old = ar ? 'يصدر إشعارًا ورقيًا RETIREDPRD' : 'Send a paper notice RETIREDPRD';
  const retired = '~~**M2.** ' + old + '~~';
  const literal = '~~**M9.** LITERALCODE~~';
  const note = ar
    ? 'تغيّر في 2026-12-11: من إشعار ورقي إلى إشعار رقمي، لأن المالك وافق HISTPRD.'
    : 'Changed 2026-12-11: paper notice → digital notice, because the owner agreed HISTPRD.';
  const quote = '- ' + retired + '\n  - ' + note + '\n';
  const intro = ar ? '## ما هو\n' : '## What it is\n';
  const must = ar ? '## ما يجب أن يفعله\n' : '## What it must do\n';
  const code = ar ? 'النص الحرفي: ' : 'Literal example: ';
  const literalExample = code + '`' + literal + '`\n';
  const prd = pictureCase(lang, 1, 4, 0)
    .replace(ar ? '## الصورة\n' : '## The picture\n', intro + literalExample + '\n$&')
    .replace(/^  - M2: [^\n]+\n/m, '')
    .replace(/^- \*\*M2\.\*\* [^\n]+\n  - [^\n]+\n/m, quote);
  const overview = prd.slice(0, prd.indexOf(must) - 1)
    .replace(literalExample, '\n' + quote + '\n' + literalExample)
    + '\n' + prd.slice(prd.indexOf(must));
  const trd = ar ? '# المتطلبات التقنية: مثال\n> الإصدار 1 · مسودة\n\n## نطاق سابق\n\n'
    : '# TRD: Example\n> v1 · Draft\n\n## Prior scope\n\n';
  const plan = ar
    ? '# خطة التنفيذ: مثال\n> الإصدار 1 · مسودة\n\n## الخطوات\n\n### الخطوة 1: مراجعة النطاق\n' +
      '- **تغطي:** M1\n- **كيف نعرف أنها تعمل:** ' + retired + '\n  - ' + note + '\n' +
      '- **الموعد المستهدف:** `' + literal + '`\n- **الحالة:** لم تبدأ\n'
    : '# Plan: Example\n> v1 · Draft\n\n## Steps\n\n### Step 1: Review the scope\n' +
      '- **Covers:** M1\n- **How we know it works:** ' + retired + '\n  - ' + note + '\n' +
      '- **Target:** `' + literal + '`\n- **Status:** not started\n';

  const literalHeading = ar ? '## مثال حرفي\n\n' : '## Literal syntax\n\n';
  for (const [name, source] of Object.entries({ prd, trd: trd + quote + '\n' + literalHeading + literalExample, plan })) {
    fs.writeFileSync(path.join(docs, name + '.md'), source);
  }
  return { prd, overview, retired, old, literal, note };
};
