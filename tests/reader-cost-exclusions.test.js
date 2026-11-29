'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { blocks } = require('../skills/project-docs/scripts/markdown-blocks');
const { costBars } = require('../skills/project-docs/scripts/reader-trd-cost');

for (const { language, rows, headline, compound, extra } of [
  {
    language: 'English',
    rows: ['Storage: 0.005 KWD/month.', 'Index: 0.015 KWD/month.', 'Backup and Restore: 0.080 KWD/month.'],
    headline: '0.020 KWD/month; not counted: Backup and Restore',
    compound: 'Backup and Restore',
    extra: { row: 'Mail: 1 KWD/month.', suffix: ', Mail' },
  },
  {
    language: 'Arabic',
    rows: ['التخزين: ۰٫۰۰۵ KWD في الشهر.', 'الفهرس: ۰٫۰۱۵ KWD في الشهر.', 'النسخ والاستعادة: ۰٫۰۸۰ KWD في الشهر.'],
    headline: '۰٫۰۲۰ KWD في الشهر؛ غير محسوب: النسخ والاستعادة',
    compound: 'النسخ والاستعادة',
    extra: { row: 'البريد: ۱ KWD في الشهر.', suffix: '، البريد' },
  },
]) {
  test('F01: keep a compound cost name whole in an ' + language + ' exclusion list', () => {
    for (const multiple of [false, true]) {
      const entries = multiple ? [...rows, extra.row] : rows;
      const parsed = blocks(entries.map(row => '- ' + row).join('\n')).kids;
      const html = costBars(parsed, headline + (multiple ? extra.suffix : '') + '.', {
        ar: language === 'Arabic', esc: text => text,
      });
      assert.deepEqual(Array.from(html.matchAll(/flex-grow:([\d.]+)/gu), m => Number(m[1])), [25, 75]);
      const excluded = html.match(/class="trd-excluded">([^<]+)/u)[1];
      assert.ok(excluded.includes(compound));
      if (multiple) assert.ok(excluded.includes(extra.row.split(':')[0]));
    }
  });
}
