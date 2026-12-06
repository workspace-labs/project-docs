'use strict';
// Independent fixed-form input for both extremes and for shared user/service links.
module.exports = function pictureCase(lang, users, count, services) {
  const ar = lang === 'ar';
  const cap = i => ar ? 'مهمة ' + i : 'Task ' + i;
  const links = i => '  - M' + i + ': ' + cap(i);
  const actors = [];
  for (let i = 1; i <= users; i++) {
    actors.push('- **' + (ar ? 'مستخدم ' : 'Reader ') + i + '**: ' + (ar ? 'في المكتب' : 'at the desk'));
    const ids = Array.from({length:count}, (_, n) => n + 1).filter(n => (n - 1) % users === i - 1);
    for (const id of (ids.length ? ids : [1])) actors.push(links(id));
  }
  for (let i = 1; i <= services; i++) {
    const field = ar ? (i % 2 ? 'خدمة خارجية، بانتظار الموافقة' : 'خدمة خارجية') : (i % 2 ? 'Outside, waiting' : 'Outside');
    actors.push('- **' + field + '**: ' + (ar ? 'خدمة ' : 'Service ') + i, links(i));
  }
  return [
    ar ? '# متطلبات المنتج (PRD): مثال' : '# PRD: Example',
    ar ? '> الإصدار 3 · مسودة' : '> v3 · Draft', '',
    ar ? '## الصورة' : '## The picture',
    ar ? '- **المنتج**: دليل' : '- **Product**: Directory', ...actors, '',
    ar ? '## ما يجب أن يفعله' : '## What it must do',
    ...Array.from({ length: count }, (_, i) => '- **M' + (i + 1) + '.** ' + cap(i + 1) +
      '\n  - ' + (ar ? 'الفحص: جرّب ' : 'Check: Try ') + (i + 1) + '.'), '',
  ].join('\n');
};
