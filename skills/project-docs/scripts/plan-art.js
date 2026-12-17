'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const assets = path.join(__dirname, '../assets');
let generator;
let fonts;

function handwriting() {
  fonts ??= [['kalam-latin-400-normal', 'Pen', '400'],
    ['kalam-latin-700-normal', 'Pen', '700'], ['caveat-latin-700-normal', 'Title', '700']]
    .map(([file, family, weight]) => {
      const bytes = fs.readFileSync(path.join(assets, 'plan/fonts', file + '.woff2')).toString('base64');
      return `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${bytes}) format('woff2');font-display:swap}`;
    }).join('');
  return fonts;
}

function frame(seed, width = 240, height = 100) {
  if (!generator) {
    const rough = vm.runInNewContext(fs.readFileSync(path.join(assets, 'plan/rough.js'), 'utf8') + '\nrough');
    generator = rough.generator();
  }
  // Stretch each edge only along its length. Its pen wobble stays the same
  // depth even when a long title or history makes the card much taller.
  const sides = [
    ['top', width, 6, 2, 3, width - 2, 3],
    ['right', 6, height, 3, 2, 3, height - 2],
    ['bottom', width, 6, width - 2, 3, 2, 3],
    ['left', 6, height, 3, height - 2, 3, 2],
  ];
  const art = sides.map(([side, w, h, x1, y1, x2, y2], i) => {
    const line = generator.line(x1, y1, x2, y2, {
      seed: seed * 4 + i, roughness: .7, maxRandomnessOffset: .9, bowing: .35, disableMultiStroke: true,
    });
    const paths = generator.toPaths(line).map(({ d }) => `<path d="${d}"/>`).join('');
    return `<svg class="pen-${side}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${paths}</svg>`;
  }).join('');
  return `<span class="pen-frame" aria-hidden="true">${art}</span>`;
}

const arrow = turn => `<svg class="flow-arrow${turn ? ' flow-turn' : ''}" viewBox="${turn ? '0 0 1000 40' : '0 0 40 16'}" preserveAspectRatio="none" aria-hidden="true"><path d="${turn
  ? 'M998 2 Q998 19 973 19 L29 20 Q2 18 2 38 M0 31 L2 38 L8 30'
  : 'M2 9 Q17 7 37 9 M29 3 L38 9 L29 14'}" vector-effect="non-scaling-stroke"/></svg>`;

module.exports = { handwriting, frame, arrow };
