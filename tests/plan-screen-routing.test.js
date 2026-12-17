'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const skill = '../skills/project-docs';
const { parse, render } = require(skill + '/scripts/plan-page');
const { model } = require(skill + '/scripts/plan-model');
const { words } = require(skill + '/scripts/plan-screen-words');
const { wireGrid, drawWires } = require(skill + '/scripts/plan-wires');

const cedar = name => fs.readFileSync(path.join(__dirname, skill, 'examples', name, 'docs/plan.md'), 'utf8');
const step = (n, fields = {}) => `### Step ${n}: Step title ${n}
- **Part:** Build
- **Where:** Frontend and backend
- **Needs:** ${fields.needs || 'nothing'}
- **How we know it works:** ${fields.check || 'Run the named check.'}
- **Status:** ${fields.status || 'not started'}
`;
const plan = steps => parse('# Plan: Screen test\n> v1 · Draft\n\n## Steps\n\n' + steps.join('\n'));

function stretches(grid, width) {
  const column = col => col * (width - 196) / (grid.cols - 1);
  const rows = [0];
  for (const [n, { row }] of grid.cells) rows[row + 1] = Math.max(rows[row + 1] || 0, (grid.heights.get(n) || 102) + 34);
  for (let i = 1; i < rows.length; i++) rows[i] = (rows[i] || 136) + rows[i - 1];
  return grid.wires.flatMap(({ from, to, source, target, turn, port, exit = 51, straight }) => {
    const a = column(source.col) + 196, b = column(target.col - 1) + 196 + turn, c = column(target.col);
    const y = rows[source.row] + exit, z = rows[target.row] + port;
    const segment = (axis, fixed, start, end) => ({ from, to, axis, fixed, start: Math.min(start, end), end: Math.max(start, end) });
    return straight ? [segment('h', z, a, c)]
      : [segment('h', y, a, b), segment('v', b, y, z), segment('h', z, b, c)];
  });
}

function checkOverlaps(grid) {
  for (const width of [1179, 1288, 1848]) {
    const segments = stretches(grid, width);
    for (const [i, a] of segments.entries()) {
      for (const b of segments.slice(i + 1)) {
        if (a.from === b.from || a.axis !== b.axis || a.fixed !== b.fixed) continue;
        assert.ok(Math.min(a.end, b.end) <= Math.max(a.start, b.start),
          `${width}px: ${a.axis} overlap between ${a.from} → ${a.to} and ${b.from} → ${b.to}`);
      }
    }
  }
}

const big = plan(Array.from({ length: 42 }, (_, i) => step(i + 1, {
  needs: i === 6 ? Array.from({ length: 5 }, (_, j) => `Step ${j + 1} (output ${j + 1} is ready)`).join('; ')
    : i === 7 ? 'Step 7 (ready)' : 'nothing',
})));

for (const [name, source] of [
  ['Cedar English', parse(cedar('cedar-clinic'))],
  ['42 steps', big],
]) {
  test(`G1: ${name} dependency paths keep different sources on separate strokes`, () => {
    const parts = model(source, [], words[source.lang]).parts;
    for (const { sheets } of parts) for (const sheet of sheets) checkOverlaps(wireGrid(sheet));
  });
}

test('G1: generated fan-ins of two to five needs across all three rows', () => {
  // Select all two- to five-card subsets of two columns, with each of the
  // three target rows. Exercise the raw router even for layouts split by layout().
  const positions = Array.from({ length: 6 }, (_, i) => ({ col: i % 2, row: Math.floor(i / 2) }));
  let checked = 0;
  for (let mask = 0; mask < 2 ** positions.length; mask++) {
    const sources = positions.filter((_, i) => mask & (1 << i));
    if (sources.length < 2 || sources.length > 5) continue;
    for (let row = 0; row < 3; row++) {
      const target = sources.length + 1;
      const cells = new Map(sources.map((cell, i) => [i + 1, cell]));
      cells.set(target, { col: 2, row });
      const needs = sources.map((_, i) => ({ step: i + 1, reason: i % 2 ? 'longer text to test clearance between strokes' : 'ready' }));
      checkOverlaps(wireGrid({ positions: { cols: 3, cells, inner: new Map([[target, needs]]) } }));
      checked++;
    }
  }
  assert.equal(checked, 168);
});

test('G2 and G6: a long same-row line stays straight and a shared lane has edge-specific state', () => {
  const source = plan([
    step(1), step(2, { needs: 'Step 1 (a deliberately long reason that takes multiple lines at the narrowest desktop width)'}),
    step(3, { needs: 'Step 1 (done)', status: '▶ agent working (since 2026-12-17 14:20, updated 2026-12-17 14:35)' }),
    step(4, { needs: 'Step 1 (ready)' }),
  ]);
  const grid = wireGrid(model(source, [], words.en).parts[0].sheets[0]);
  const [straight, working, sibling] = grid.wires;
  assert.equal(straight.source.row, straight.target.row);
  assert.equal(straight.exit, straight.port);
  assert.ok(straight.port > 51);
  assert.equal(stretches(grid, 1179).filter(s => s.to === 2).length, 1);
  assert.equal(working.turn, sibling.turn);
  const markup = drawWires(grid, source.steps, value => value);
  assert.match(markup, /edge-1 edge-3 working wire-(?:lead|stem)/);
  assert.match(markup, /edge-1 edge-4 wire-stem/);
  assert.doesNotMatch(markup, /class="wire[^"]*edge-3[^"]*edge-4|class="wire[^"]*edge-4[^"]*working/);
});

test('H1: every source in every English Cedar part has one exit height', () => {
  const source = parse(cedar('cedar-clinic'));
  const { parts } = model(source, [], words.en);
  const branching = new Set();
  for (const { sheets } of parts) for (const sheet of sheets) {
    const exits = new Map();
    for (const { from, exit } of wireGrid(sheet).wires) {
      if (exits.has(from)) {
        branching.add(from);
        assert.equal(exit, exits.get(from), `step ${from} has more than one exit`);
      }
      exits.set(from, exit);
    }
  }
  assert.deepEqual([...branching].sort((a, b) => a - b), [1, 6, 10]);
});

test('G4: overview describes progress, shows state marks and keeps dates together', () => {
  const { screen } = require(skill + '/scripts/plan-screen');
  const locale = { fields: { target: 'Target' }, ui: { here: 'You are here', where: { done: 'All steps are checked.' } } };
  const overview = source => screen(source, [], locale, String, String, () => ({})).overview;
  const source = parse(cedar('cedar-clinic'));
  const html = overview(source);
  assert.match(html, /We are in Build, working on the Frontend\. <a[^>]*>Step 3 of 18<\/a> is built and waiting for you\./);
  assert.match(html, /Checked by you, <bdi dir="ltr" class="check-date">2026-10-10<\/bdi>/);
  assert.match(html, /class="corner-mark" aria-hidden="true">✓/);
  assert.match(html, /class="corner-mark" aria-hidden="true">\?/);
  assert.match(html, /<li><strong><a[^>]+>Check step 3<\/a>\.<\/strong>/);
  assert.match(html, /<li><strong>The text-message service<\/strong>/);
  for (const [state, text] of [
    ['not started', 'has not started.'],
    ['▶ agent working (since 2026-12-17 14:20, updated 2026-12-17 14:35)', 'is in progress.'],
    ['✅ checked 2026-12-17', 'All steps are checked.'],
  ]) assert.ok(overview(plan([step(1, { status: state })])).includes(text));
  source.steps.slice(0, 9).forEach(s => { s.state = 'done'; });
  assert.match(overview(source), /Step 10 of 18<\/a> is blocked\./);
});

test('G5 and H2: Now excerpts prefer a sentence, then a word, and link to the full check', () => {
  const remainder = 'more checks to perform '.repeat(17) + 'until finished.';
  for (const [check, expected] of [
    ['Run the first check. Then ' + remainder, /^Run the first check\.$/],
    [remainder, /^more(?:[a-z ]+)?(?:more|checks|to|perform)…$/],
  ]) {
    const html = render(plan([step(1, { check })]));
    const now = html.split('class="now-panel"')[1].split('</section>')[0];
    const excerpt = now.match(/<p class="check-prose">([^<]+)<\/p>/)[1];
    assert.match(excerpt, expected);
    assert.match(now, /<h2>Now: step 1<\/h2><p><strong>Step title 1<\/strong>/);
    assert.ok(excerpt.length <= 301);
    assert.match(now, /for="r1" tabindex="0">Read all of it in its record<\/label>/);
    assert.ok(html.split('id="p1"')[1].includes(check));
  }
  const short = render(plan([step(1)]));
  assert.doesNotMatch(short.split('class="now-panel"')[1].split('</section>')[0], /Read all of it|…/);
});
