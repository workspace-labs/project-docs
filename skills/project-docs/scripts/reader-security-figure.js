'use strict';

// "Who can reach what": drawn only from the fixed forms of security.md — the
// named lines under Who can get in, the bold labels under How it's protected,
// the marked Personal data fields and the Outside services lines. Labels are
// English on both pages; names keep the words the document wrote.
const { wrapLabel, advance } = require('./reader-svg-label');
const { isTbdOpen } = require('./reader-change');
const { itemText } = require('./reader-fields');

const tbd = /^(?:TBD|لم يُحسم بعد):\s*/u;

// Wrap whole names joined by ' · ', so no line starts or ends with a dot.
function joinWrap(items, budget, size, max) {
  const lines = [];
  for (const item of items) {
    const last = lines.at(-1);
    if (last && advance(last + ' · ' + item, size) <= budget) lines[lines.length - 1] += ' · ' + item;
    else lines.push(item);
  }
  return lines.length <= max ? lines : [];
}

function people(section) {
  return (section?.blocks || []).map(itemText)
    .map(line => /^\*\*([^*]+)\*\*\s+(.+)$/u.exec(line)).filter(Boolean)
    .map(([, name, text]) => ({ name: name.trim(), text: text.trim() }));
}

function protections(section) {
  return (section?.blocks || []).map(itemText)
    .map(line => /^\*\*([^*:]+):\*\*/u.exec(line)?.[1]).filter(Boolean);
}

function services(section) {
  return (section?.blocks || []).map(item => {
    const line = itemText(item);
    const m = /^\*\*(.+?)\*\*\s*(.*)$/u.exec(line);
    if (!m) return null;
    const label = m[1].replace(/[:.]$/u, '').trim();
    const pending = tbd.test(label);
    if (pending && !isTbdOpen(item)) return null;
    return { name: label.replace(tbd, ''), text: m[2].replace(/^:\s*/u, ''), pending };
  }).filter(Boolean);
}

function securityFigure(doc, sections, marks, { esc }) {
  const who = people(sections.access);
  if (!who.length) return '';
  const guards = protections(sections.protected);
  const out = services(sections.services);
  const fields = marks ? [...marks] : [];
  const tables = [...new Set(fields.map(([name]) => name.split('.')[0]))];
  const secret = fields.filter(([, mark]) => mark.startsWith('🔐')).length;
  const project = /^.+?[:：]\s*(.+)$/u.exec(doc.title || '')?.[1] || '';

  const text = (x, y, s, cls, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(s)}</text>`;
  function box(x, y, w, item, kind) {
    const sub = item.text ? wrapLabel(item.text, w - 20, 11.5, kind === 'pending' ? 2 : 3) || [] : [];
    const title = wrapLabel(item.name, w - 20, 15, 2) || [item.name];
    const extra = kind === 'pending' ? 1 : 0;
    const h = 24 + 18 * title.length + 15 * (sub.length + extra) + 8;
    let svg = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" class="sec-node ${kind}"/>`;
    let ty = y + 24;
    for (const line of title) { svg += text(x + w / 2, ty, line, 'trd-name'); ty += 18; }
    if (extra) { svg += text(x + w / 2, ty, 'not chosen yet', 'trd-undecided'); ty += 15; }
    for (const line of sub) { svg += text(x + w / 2, ty, line, 'trd-key'); ty += 15; }
    return { svg, h, mid: y + h / 2 };
  }

  let svg = '', y = 14;
  const left = who.map(person => { const b = box(10, y, 230, person, 'person'); y += b.h + 14; svg += b.svg; return b; });
  let ry = 30;
  const right = out.map(service => { const b = box(760, ry, 230, service, service.pending ? 'pending' : 'service'); ry += b.h + 16; svg += b.svg; return b; });

  // The project: the app with its protections, the database with its marked fields.
  const guardLines = joinWrap(guards, 150, 12, 4);
  const appH = 40 + 15 * guardLines.length;
  const dbLines = joinWrap(tables, 145, 12, 4);
  const dbH = 34 + 15 * dbLines.length + (fields.length ? 50 : 0);
  const innerH = Math.max(appH, dbH);
  const height = Math.max(y, ry, innerH + 90) + 6;
  const top = (height - innerH - 50) / 2;
  svg = `<line x1="292" y1="8" x2="292" y2="${height - 8}" class="sec-line"/>`
    + text(300, 20, 'Sign-in checked here', 'sec-line-label', 'start')
    + `<rect x="330" y="${top}" width="390" height="${innerH + 50}" rx="12" class="trd-host"/>`
    + (project ? text(525, top + 20, project, 'trd-location') : '')
    + svg;
  const appY = top + 34;
  svg += `<rect x="350" y="${appY}" width="170" height="${appH}" rx="10" class="trd-node"/>`
    + text(435, appY + 22, 'App', 'trd-key');
  guardLines.forEach((line, i) => { svg += text(435, appY + 40 + 15 * i, line, 'sec-small'); });
  const dbY = top + 34;
  svg += `<rect x="545" y="${dbY}" width="160" height="${dbH}" rx="10" class="trd-node"/>`
    + text(625, dbY + 22, 'Database', 'trd-key');
  dbLines.forEach((line, i) => { svg += text(625, dbY + 40 + 15 * i, line, 'sec-mono'); });
  if (fields.length) {
    const by = dbY + 40 + 15 * dbLines.length;
    svg += text(625, by + 6, '🔒 ' + (fields.length - secret) + ' personal', 'sec-small')
      + text(625, by + 26, '🔐 ' + secret + ' secret', 'sec-small');
  }
  const appMid = appY + appH / 2;
  for (const b of left) svg += `<path d="M240 ${b.mid} C 300 ${b.mid}, 300 ${appMid}, 348 ${appMid}" class="trd-line" marker-end="url(#sec-ink)"/>`;
  svg += `<line x1="520" y1="${appMid}" x2="543" y2="${appMid}" class="trd-line" marker-end="url(#sec-ink)"/>`;
  right.forEach((b, i) => {
    const pending = out[i].pending;
    svg += `<path d="M720 ${appMid} C 740 ${appMid}, 740 ${b.mid}, 758 ${b.mid}" class="trd-line${pending ? ' open' : ''}" marker-end="url(#sec-${pending ? 'open' : 'ink'})"/>`;
  });
  const defs = '<defs><marker id="sec-ink" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="ink" d="M0 0L10 5L0 10z"/></marker>'
    + '<marker id="sec-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="open" d="M0 0L10 5L0 10z"/></marker></defs>';
  return `<figure class="trd-figure sec-figure" dir="ltr"><div class="trd-scroll" tabindex="0" role="region" aria-label="Who can reach what">`
    + `<svg viewBox="0 0 1000 ${height}" role="img" aria-label="Who can reach what">${defs}${svg}</svg></div>`
    + '<figcaption>Fig. 1. Who can reach what. The blue dashed line is where sign-in is checked; orange dashes are not decided yet.</figcaption></figure>';
}

module.exports = { securityFigure };
