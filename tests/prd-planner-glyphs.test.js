'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { codepoints } = require('../tools/font-ranges');
const { generate } = require('../skills/project-docs/scripts/doc-page');

for (const [example, heading, bodyFont] of [
  ['cedar-clinic', 'Later', 'Patrick Hand'],
  ['cedar-clinic-ar', 'لاحقًا', 'Playpen Sans Arabic'],
]) {
  test(example + ' carries glyphs for its text and draws its Later star', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-glyphs-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const docs = path.join(root, 'docs');
    fs.mkdirSync(docs);
    const input = path.join(docs, 'prd.md');
    fs.copyFileSync(path.join(__dirname, '../skills/project-docs/examples', example, 'docs/prd.md'), input);
    const page = fs.readFileSync(generate(input), 'utf8');

    // Cedar's full text fits in its embedded body TTF in each language. Read its actual cmap.
    const face = page.match(new RegExp('@font-face\\{font-family:"' + bodyFont +
      '"[^}]*?url\\(data:font/ttf;base64,([^)]*)\\)'))[1];
    const glyphs = new Set(codepoints(Buffer.from(face, 'base64')));
    const main = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    const entities = { lt: '<', gt: '>', amp: '&', quot: '"' };
    const characters = main.replace(/<[^>]*>/g, '').replace(/&(\w+|#\d+|#x[\da-f]+);/gi, (_, name) => {
      if (name.startsWith('#x')) return String.fromCodePoint(parseInt(name.slice(2), 16));
      if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
      assert.ok(Object.hasOwn(entities, name), 'unrecognised entity ' + name);
      return entities[name];
    });
    const missing = [...new Set(characters)].filter(c => !/[\t\r\n]/.test(c) && !glyphs.has(c.codePointAt(0)));
    assert.deepEqual(missing, [], 'Missing glyphs in ' + bodyFont + ': ' + missing.join(' '));
    assert.match(main, new RegExp('<h2>' + heading + '</h2><div class="crossed"><i aria-hidden="true">' +
      '<svg\\b[^>]*><polygon\\b[^>]* points="[^"]+"'));
  });
}
