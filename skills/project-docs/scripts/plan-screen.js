'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { handwriting, frame, arrow } = require('./plan-art');
const { model } = require('./plan-model');
const { words, stateName } = require('./plan-screen-words');
const { wireGrid, drawWires } = require('./plan-wires');
const { marker } = require('./plan-writing');

const css = fs.readFileSync(path.join(__dirname, '../assets/plan/screen.css'), 'utf8');

// Keep the complete check in the record. A short excerpt preserves the
// original phrasing and ends at a sentence or word boundary where possible.
function checkExcerpt(check) {
  const limit = 300;
  const chars = [...check];
  if (chars.length <= limit) return null;
  const prefix = chars.slice(0, limit).join('');
  let sentence;
  for (const { segment, index } of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(check)) {
    const end = index + segment.trimEnd().length;
    if (end > prefix.length) break;
    sentence = check.slice(0, end);
  }
  if (sentence) return sentence;
  if (/^\s$/u.test(chars[limit])) return prefix.trimEnd() + '…';
  return (prefix.replace(/\s+\S*$/u, '') || prefix) + '…';
}

function screen(plan, documents, L, esc, prose, details) {
  const U = L.ui, W = words.en, M = model(plan, documents, W);
  const tag = `<span class="tape">${U.here}</span>`;
  const sheets = M.parts.flatMap(part => part.sheets);
  const active = M.location.get(M.here?.n) || M.location.get(1);
  const current = M.parts.find(part => part.sheets.includes(active));
  const hasLinks = M.steps.some(step => step.needs !== undefined);
  const stepTitle = step => `<bdi>${step.n}.</bdi> ${esc(step.title)}`;
  const status = step => stateName(W, step.state);
  const stepStatus = step => `<span class="state-word s-${step.state}"><i aria-hidden="true"></i>${status(step)}</span>`;
  const clock = step => step.work
    ? `<small class="work-clock">${W.since} <bdi>${step.work.since}</bdi>, ${W.updated} <bdi>${step.work.updated}</bdi></small>`
      + `<small class="work-clock stale" hidden>${W.stale} <bdi>${step.work.updated}</bdi></small>` : '';
  const link = (n, text) => `<label class="record-link" for="r${n}" tabindex="0">${text}</label>`;
  const stepLink = (n, text, overview) => overview ? `<a href="plan.html?step=${n}">${text}</a>` : link(n, text);
  const names = docs => docs.map(doc => esc(doc.name)).join(L.comma);
  const approved = documents.filter(doc => doc.state && !doc.draft);
  const drafts = documents.filter(doc => doc.draft);
  const unreadable = documents.filter(doc => !doc.state);
  const allBlocked = part => part.steps?.every(s => s.state === 'blocked');

  function tabs(overview) {
    return `<nav class="paper-tabs" aria-label="${W.choose}">${M.parts.map((part, i) => {
      const count = part.documents ? W.approvedCount(approved.length, documents.length)
        : W.count(part.steps.filter(s => s.state === 'done').length, part.steps.length);
      const summary = part.documents ? W.docsSummary(names(approved), names(drafts), names(unreadable))
        : part === current && M.here ? W.partSummary(M.here.n, status(M.here))
          : allBlocked(part) ? W.allBlocked(part.steps.length) : W.stepCount(part.steps.length);
      const first = part === current ? active : part.sheets[0];
      const body = frame(500 + first.id, overview ? 285 : 142, overview ? 102 : 62)
        + (part === current && M.here ? tag : '') + `<b>${esc(part.name)}</b>`
        + (overview ? `<p>${summary}</p>` : '') + `<span>${count}</span>` + (i ? arrow() : '');
      return overview
        ? `<span class="paper-tab${allBlocked(part) ? ' s-blocked' : ''}">${body}</span>`
        : `<label class="paper-tab part-${part.sheets[0].id}" tabindex="0" for="sheet-${first.id}">${body}</label>`;
    }).join('')}</nav>`;
  }

  function waiting(part, overview = false) {
    const inPart = step => overview || part.steps?.includes(step);
    const check = M.steps.find(step => step.state === 'check' && inPart(step));
    const choices = [...M.choices].map(([choice, steps]) => [choice, steps.filter(inPart)])
      .filter(([, steps]) => steps.length).sort((a, b) => a[1][0].n - b[1][0].n);
    const lead = text => overview ? `<strong>${text}</strong>` : text;
    const items = [
      ...(check ? [lead(stepLink(check.n, W.checkStep(check.n), overview) + (overview ? '.' : ''))
        + (overview ? ` ${esc(check.title)}.` : '')] : []),
      ...choices.map(([choice, steps]) => `${lead(esc(choice.replace(/^\p{L}/u, first => first.toUpperCase())))} <span>${W.blocks(steps.map(step => step.n))}</span>`),
      ...(overview && drafts.length ? [`${lead(W.approve)} ${names(drafts)}.`] : []),
    ];
    const list = overview ? 'ol' : 'ul';
    return items.length ? `<aside class="note-paper"><h2${overview ? ' class="tape"' : ''}>${W.waiting}</h2>`
      + `<${list}>${items.map(item => `<li>${item}</li>`).join('')}</${list}></aside>` : '';
  }

  function dependencies(entries, cls, part) {
    return entries.length ? `<ul class="${cls}">${entries.map(({ step, reason }) => {
      const target = M.steps[step - 1];
      const name = target.part && target.part !== part ? L.comma + esc(target.part) : '';
      return `<li>${link(step, `${W.needs} ${W.step(step)}${name}`)}<span>${esc(reason)}</span></li>`;
    }).join('')}</ul>` : '';
  }

  function docsCards() {
    return `<div class="doc-cards">${documents.map((doc, i) => `<div class="document-card">${frame(200 + i)}`
      + `<strong>${esc(doc.name)}</strong><br>${esc(doc.state || W.unreadable)}</div>`).join('')}</div>`;
  }

  function now(sheet) {
    const free = sheet.steps.find(step => step.state === 'todo' && step.needs?.every(need => M.steps[need.step - 1].state === 'done'));
    const s = sheet.steps.includes(M.here) ? M.here : free || sheet.steps.find(step => step.state !== 'done') || sheet.steps.at(-1);
    const heading = s === M.here ? W.now : s.state === 'done' ? W.last : s === free ? W.canStart : W.first;
    const after = M.downstream[s.n - 1].filter(edge => M.edges(M.steps[edge.step - 1]).some(need => need.step === s.n));
    const next = hasLinks ? undefined : M.steps[s.n];
    const follows = after.length ? after.map(({ step }) => `<p>${link(step, stepTitle(M.steps[step - 1]))}</p>`).join('')
      : next ? `<p>${link(next.n, stepTitle(next))}</p>` : `<p>${W.noAfter}</p>`;
    const excerpt = checkExcerpt(s.check);
    return `<section class="now-panel"><div class="s-${s.state}">${frame(900 + sheet.id, 1288, 130)}`
      + `<h2>${heading}: ${W.step(s.n)}</h2><p><strong>${esc(s.title)}</strong></p>`
      + (s.area ? `<p>${esc(s.area)}</p>` : '') + `<p>${link(s.n, W.full)}</p></div>`
      + `<div><h3>${W.check}</h3><p class="check-prose">${prose(excerpt ?? s.check)}</p>`
      + (excerpt ? `<p>${link(s.n, W.readCheck)}</p>` : '')
      + (s.state === 'blocked' ? `<p class="amber">${W.blockedBy}: ${esc(s.when)}</p>` : '') + '</div>'
      + `<div><h3>${next ? W.nextInPlan : W.next}</h3>${follows}</div></section>`;
  }

  function sheetBody(sheet) {
    if (!sheet.steps.length) return docsCards();
    const grid = wireGrid(sheet);
    const cards = sheet.steps.map(s => {
      const { row, col } = grid.cells.get(s.n);
      const height = grid.heights.get(s.n);
      const outside = M.edges(s).filter(need => M.location.get(need.step) !== sheet);
      const missing = hasLinks && !s.needs ? `<small class="needs-missing">${W.unknown}</small>` : '';
      return `<div class="slot" style="--row:${row + 1};--col:${col * 2 + 1};--height:${height}px">`
        + `<label class="card s-${s.state}" data-card="${s.n}" for="r${s.n}" tabindex="0">`
        + `${frame(s.n + 7, 196, Math.max(height, 56 + Math.ceil(s.title.length / 23) * 18))}${s === M.here ? tag : ''}`
        + `<strong>${stepTitle(s)}</strong><span>${stepStatus(s)}${clock(s)}</span></label>`
        + dependencies(outside, 'from-elsewhere', s.part) + dependencies(M.edges(s), 'from-all', s.part) + missing + '</div>';
    });
    return `<div class="paper-map" style="--gaps:${grid.cols - 1}">${cards.join('')}${drawWires(grid, M.steps, esc)}</div>${now(sheet)}`;
  }

  const rail = part => part.sheets.length < 2 ? '' : `<nav class="sheet-rail" aria-label="${W.sheet}">${part.sheets.map(sheet =>
    `<label class="sheet-choice sheet-choice-${sheet.id}" for="sheet-${sheet.id}" tabindex="0">`
    + `${W.range(sheet.steps[0].n, sheet.steps.at(-1).n)}${sheet.steps.includes(M.here) ? W.hereSuffix : ''}<span class="marks">`
    + sheet.steps.map(s => `<i class="s-${s.state}" title="${esc(U.step(s.n) + ': ' + status(s))}"></i>`).join('')
    + '</span></label>').join('')}</nav>`;

  const position = overview => {
    if (!M.here) return overview ? W.allChecked : U.where.done;
    const { n, state, area } = M.here;
    const part = esc(current.name);
    const step = stepLink(n, overview ? W.number(n, M.steps.length) : W.at(n, M.steps.length), overview);
    return overview ? W.overview(part, area && esc(area), step, state)
      : W.position(state === 'work', step, part);
  };

  function sidebar(title, entries, fallback) {
    const cards = entries.map(({ step, reason }, i) => {
      const s = M.steps[step - 1];
      return `<label class="neighbour s-${s.state}" tabindex="0" for="r${step}">${frame(step + 125 + i, 268, 112)}`
        + `<small>${esc(reason)}</small><strong>${stepTitle(s)}</strong>${stepStatus(s)}</label>`;
    }).join('');
    return `<aside class="record-side"><h3>${title}</h3>${cards || `<p>${fallback}</p>`}</aside>`;
  }

  function record(s) {
    const d = details(s);
    const rows = [
      [W.requirement, s.covers && prose(s.covers)],
      [W.where, s.area && esc(s.area)],
      [W.blockedBy, s.state === 'blocked' && `<span class="amber">${esc(s.when)}</span>`],
      [W.built, d.built],
      [W.check, d.first + d.checkP],
      [W.result, (s.state === 'done' ? W.passed(esc(s.when)) : W.noResult) + d.ran],
      [W.changes, d.changes + d.notes || W.noChanges],
    ];
    if (s.target) rows.splice(2, 0, [L.fields.target, esc(s.target)]);
    const fields = rows.map(([name, entry]) => `<div><dt>${name}</dt><dd>${entry || '—'}</dd></div>`).join('');
    return `<section class="screen-record" id="p${s.n}" aria-labelledby="t${s.n}">`
      + `<label class="record-link x" for="r0" tabindex="0">${W.back}</label><div class="record-grid">`
      + sidebar(W.needs, s.needs || [], s.needs ? W.noBefore : W.unknown)
      + `<article class="record-paper d-body s-${s.state}" tabindex="0" aria-labelledby="t${s.n}">${frame(300 + s.n, 670, 510)}`
      + (s === M.here ? tag : '') + stepStatus(s) + clock(s)
      + `<h2 id="t${s.n}">${stepTitle(s)}</h2><dl>${fields}</dl></article>`
      + sidebar(W.opens, M.downstream[s.n - 1], W.noLater) + '</div></section>';
  }

  const board = sheets.map(sheet => `<input class="paper-toggle" type="radio" name="sheet" id="sheet-${sheet.id}"`
    + `${sheet === active ? ' checked' : ''} aria-hidden="true" tabindex="-1">`).join('')
    + `<main class="paper-wrap"><header class="paper-head"><div><h1>${esc(plan.title)}</h1>`
    + `<p>${position(false)} <a href="where-i-am.html">${W.wireframe}</a></p></div>${tabs(false)}</header>`
    + M.parts.flatMap(part => part.sheets.map(sheet =>
      `<section class="board-sheet" id="board-${sheet.id}">${waiting(part)}`
      + (hasLinks || !sheet.steps.length ? '' : `<p>${W.noLinks}</p>`)
      + `${rail(part)}${sheetBody(sheet)}</section>`)).join('')
    + M.steps.map(record).join('') + '</main>';
  const selectors = M.parts.flatMap(part => part.sheets.map(sheet => {
    const on = `#sheet-${sheet.id}:checked~.paper-wrap`;
    return `#r0:checked~${on} #board-${sheet.id}{display:block}`
      + `${on} .part-${part.sheets[0].id} b{background-image:linear-gradient(transparent 48%,#ffd633a6 48%)}`
      + `${on} .sheet-choice-${sheet.id}{border-color:#ffd633;font-weight:700}`;
  })).join('');
  const records = M.steps.map(s => `#r${s.n}:checked~.paper-wrap #p${s.n}{display:block}`).join('');
  const highlight = M.steps.map(s => `.paper-map:has([data-card="${s.n}"]:is(:hover,:focus-visible)) .edge-${s.n}{--wire:var(--blue);--reason:var(--blue);z-index:2}`).join('');
  const style = `@media screen{${handwriting()}${selectors}${records}${highlight}}${css}`;

  const rows = [];
  for (let i = 0; i < current.steps.length;) {
    const limit = Math.min(current.steps.length, i + 5);
    const list = current.steps.slice(i, limit);
    if (list.length === 5 && list.includes(M.here)) list.pop();
    rows.push(list);
    i += list.length;
  }
  const overviewRows = rows.map((row, i) => `<div class="where-row">${row.map((s, j) =>
    `<a class="overview-card s-${s.state}${s === M.here ? ' current' : ''}" href="plan.html?step=${s.n}">`
      + `${frame(700 + s.n, s === M.here ? 480 : 220, s === M.here ? 145 : 104)}${s === M.here ? tag : ''}`
      + (s.state === 'done' || s.state === 'blocked'
        ? `<b class="corner-mark" aria-hidden="true">${s.state === 'done' ? '✓' : W.question}</b>` : '')
      + `<strong>${stepTitle(s)}</strong>`
      + (s === M.here && s.built ? `<p class="check-prose">${prose(s.built)}</p>` : '')
      + (s === M.here && s.state === 'check' ? `<b class="open-check">${W.openCheck}</b>`
        : s.state === 'done' ? `<span class="state-word">${W.checkedBy} <bdi dir="ltr" class="check-date">${esc(s.when)}</bdi></span>`
          : s.state === 'blocked' ? `<span class="state-word">${W.stopped(esc(s.when))}</span>` : stepStatus(s))
      + clock(s) + (s.area ? `<small>${esc(s.area)}</small>` : '') + (j ? arrow() : '') + '</a>').join('')}`
    + (i < rows.length - 1 ? arrow(true) : '') + '</div>').join('');
  const overview = `<!doctype html>\n${marker('where-i-am')}\n<html lang="en" dir="ltr">`
    + `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">`
    + `<title>${esc(plan.title)}: ${W.welcome}</title><style>*{box-sizing:border-box}body{margin:0}${style}</style></head>`
    + `<body><main class="paper-wrap overview"><header class="paper-head"><div><h1>${esc(plan.title)}: ${W.welcome}</h1>`
    + `<p>${position(true)}</p><a href="plan.html">${W.more}</a></div>`
    + `${waiting(current, true)}</header><h2 class="marked"><span>${W.whole}</span></h2>${tabs(true)}`
    + `<h2 class="marked"><span>${W.inside(esc(current.name))}</span></h2><div class="where-list">${overviewRows}</div></main></body></html>\n`;
  return { board, style, overview };
}

module.exports = { screen };
