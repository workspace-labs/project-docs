'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { tools } = require('../tools/page-fill');
const { generate } = require('../skills/project-docs/scripts/doc-page');
const makeCase = require('./fixtures/prd-picture-cases.cjs');
const { chrome } = tools();

// Runs against actual glyph boxes in the browser after the production paginator loads its fonts.
function inspectPicture() {
  const svg = document.querySelector('.planner .project-picture');
  const boxes = [...svg.querySelectorAll('.diagram-box,.diagram-product')].map(r => r.getBBox());
  const issues = [];
  for (const [i, rect] of boxes.entries()) for (const other of boxes.slice(i + 1)) {
    if (rect.x < other.x + other.width && other.x < rect.x + rect.width &&
        rect.y < other.y + other.height && other.y < rect.y + rect.height) issues.push('overlapping boxes');
  }
  let parent;
  for (const child of svg.children) {
    if (child.matches('.diagram-box,.diagram-product')) parent = child.getBBox();
    if (child.matches('.link-number')) {
      const badge = child.previousElementSibling.getBBox(), number = child.getBBox();
      if (boxes.some(rect => rect.x < badge.x + badge.width && badge.x < rect.x + rect.width &&
          rect.y < badge.y + badge.height && badge.y < rect.y + rect.height)) issues.push('badge overlaps a label box');
      if (number.x < badge.x || number.x + number.width > badge.x + badge.width ||
          number.y < badge.y || number.y + number.height > badge.y + badge.height) {
        issues.push('number outside its badge: ' + child.textContent);
      }
      continue;
    }
    if (!child.matches('text[data-fit]')) continue;
    const t = child.getBBox();
    if (t.x < parent.x || t.x + t.width > parent.x + parent.width ||
        t.y < parent.y || t.y + t.height > parent.y + parent.height) issues.push('text outside its box: ' + child.textContent);
  }
  const status = document.createElement('output');
  status.id = 'picture-proof';
  status.textContent = JSON.stringify({boxCount: boxes.length, issues});
  document.body.append(status);
}
for (const lang of ['en','ar']) {
  test(lang + ' minimum picture uses Cedar row spacing and ends below the final box', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'compact-picture-'));
    t.after(() => fs.rmSync(root, {recursive:true, force:true}));
    const docs = path.join(root, 'docs');
    fs.mkdirSync(docs);
    const input = path.join(docs, 'prd.md');
    fs.writeFileSync(input, makeCase(lang, 1, 3, 0));
    const html = fs.readFileSync(generate(input), 'utf8');
    const svg = html.match(/<svg class="project-picture"[\s\S]*?<\/svg>/)[0];
    const rows = [...svg.matchAll(/<rect class="diagram-box"[^>]* y="([\d.]+)"[^>]* height="([\d.]+)"/g)];
    assert.equal(rows.length, 3);
    for (let i = 1; i < rows.length; i++) {
      const previousBottom = Number(rows[i - 1][1]) + Number(rows[i - 1][2]);
      assert.equal(Number(rows[i][1]) - previousBottom, 26.5, 'gap between requirement boxes');
    }
    const height = Number(svg.match(/viewBox="0 0 704 ([\d.]+)"/)[1]);
    assert.equal(height - Number(rows[2][1]) - Number(rows[2][2]), 14, 'bottom padding');
  });
  for (const [users,count,services] of [[1,3,0],[4,8,3]]) {
    test(lang + ' Chrome measures picture bounds at ' + [users,count,services].join('/'), {skip: !chrome && 'needs Chrome'}, t => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(),'picture-bounds-'));
      t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
      const docs = path.join(dir,'docs'); fs.mkdirSync(docs);
      const input = path.join(docs,'prd.md');
      const source = makeCase(lang,users,count,services);
      fs.writeFileSync(input,count === 8 ? source.replace(/\bM8\b/g,'M9999') : source);
      const html = fs.readFileSync(generate(input),'utf8');
      const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
      const observed = script + '\ndocument.fonts.ready.then(' + inspectPicture.toString() + ');';
      const digest = s => createHash('sha256').update(s).digest('base64');
      const probe = path.join(dir,'measure.html');
      fs.writeFileSync(probe,html.replace(digest(script),digest(observed)).replace(script,() => observed));
      const output = execFileSync(chrome,['--headless=new','--disable-gpu','--disable-background-networking',
        '--virtual-time-budget=4000','--user-data-dir='+path.join(dir,'profile'),'--dump-dom',pathToFileURL(probe).href],
      {encoding:'utf8',maxBuffer:16<<20,stdio:['ignore','pipe','pipe'],timeout:60000});
      const answer = output.match(/<output id="picture-proof">([^<]*)<\/output>/);
      assert.ok(answer,'browser completed the measurement');
      assert.deepEqual(JSON.parse(answer[1]),{boxCount:1+users+count+services,issues:[]});
    });
  }
}
