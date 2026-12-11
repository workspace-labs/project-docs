'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

// Arabic Playpen includes glyphs with no one-to-one Unicode mapping in Quartz PDFs.
// Read the actual ink against an independent, numbered font specimen from the same
// print engine. The specimen knows the expected words and does not run the paginator.
module.exports = async function checkFolios({pdf, html, count, margin, margins, engine, dir, print, assert}) {
  const style = html.match(/<style>([\s\S]+?)<\/style>/)[1];
  const probe = path.join(dir, 'folio-specimen.html');
  const pages = Array.from({length: count}, (_, i) =>
    '<section class="document-sheet"><footer class="document-sheet-footer"><span>صفحة ' + (i + 1) + ' من ' + count +
    '</span><span><span class="document-credit" dir="ltr">WorkSpace Labs</span> | متطلبات المنتج</span></footer></section>');
  fs.writeFileSync(probe,'<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>' + style +
    '\n.document-paper{--w:'+ (210 - margins.l - margins.r) +'mm;--h:'+ (296 - margins.t - margins.b) +'mm;display:block}</style><body>' +
    '<div class="document-paper">' + pages.join('') + '</div></body></html>');
  const specimen = await print(probe,margin,engine,dir);
  function band(file, page, side) {
    // Read the text band below the rule, one half at a time. Browser PDF boxes
    // can round a fraction of a point. Use finer sampling at the asymmetric
    // default margins, where the coarser raster can add isolated edge pixels.
    const dpi = margin == null ? 220 : 110;
    const scale = dpi / 25.4;
    const y = Math.round((297 - margins.b - 7) * scale);
    const width = Math.round(82 * scale);
    const args = ['-f',String(page),'-l',String(page),'-singlefile','-r',String(dpi),'-gray',
      '-x',String(Math.round((side === 'left' ? margins.l - 1 : 210 - margins.r - 81) * scale)),'-y',String(y),
      '-W',String(width),'-H',String(Math.round(7 * scale)),file];
    const pgm = execFileSync('pdftoppm',args);
    const start = pgm.indexOf(Buffer.from('\n255\n')) + 5;
    return pgm.subarray(start);
  }
  for (let n = 1; n <= count; n++) for (const side of ['left','right']) {
    const observed = band(pdf,n,side), expected = band(specimen,n,side);
    assert.equal(observed.length,expected.length);
    let ink = 0, different = 0;
    for (let i = 0; i < expected.length; i++) {
      if (expected[i] < 160) ink++;
      if ((observed[i] < 160) !== (expected[i] < 160)) different++;
    }
    assert.ok(ink > 35 && different <= ink * .01,
      engine + ' Arabic footer, sheet ' + n + ' ' + side + ': ' + different + ' differing ink pixels out of ' + ink);
  }
};
