'use strict';
const fs = require('node:fs');
const path = require('node:path');
const directory = path.join(__dirname, '../assets/document/fonts');
const faces = {
  en: [
    ['Patrick Hand', 'PatrickHand.ttf', 'PatrickHand', '400', 'normal'],
    ['Playfair Display', 'PlayfairDisplay-Italic.woff2', 'PlayfairDisplay', '400 900', 'italic'],
    ['Dancing Script', 'DancingScript.ttf', 'DancingScript', '400 700', 'normal'],
  ],
  ar: [
    ['Playpen Sans Arabic', 'PlaypenSansArabic.ttf', 'PlaypenSansArabic', '100 800', 'normal'],
    ['Figtree', 'Figtree.woff2', 'Figtree', '300 900', 'normal'],
    ['Rakkas', 'Rakkas-Regular.ttf', 'Rakkas', '400', 'normal'],
  ],
};
function fontCss(lang) {
  const base64 = file => fs.readFileSync(path.join(directory, file)).toString('base64');
  return faces[lang].map(([family, file, licence, weight, style]) => {
    const type = path.extname(file).slice(1);
    return '/* ' + licence + '-OFL.txt (base64): ' + base64(licence + '-OFL.txt') + ' */\n' +
      '@font-face{font-family:"' + family + '";font-style:' + style + ';font-weight:' + weight +
      ';src:url(data:font/' + type + ';base64,' + base64(file) + ')}';
  }).join('\n');
}
module.exports = { fontCss, faces };
