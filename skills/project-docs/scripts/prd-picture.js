'use strict';
const { blocks } = require('./markdown-blocks');
const { esc } = require('./reader-inline');

function fail(line, why) { throw new Error('prd.md line ' + line + ': ' + why); }

// Give each label a finite number of wrapped lines before accepting the picture.
// The browser also caps each rendered line at its lane width for font substitution.
function wrap(text, limit, maxLines, line) {
  const result = [];
  let current = '';
  for (const word of text.split(/\s+/u)) {
    if ([...word].length > limit) fail(line, 'a picture word is too wide for its box');
    const candidate = current ? current + ' ' + word : word;
    if ([...candidate].length > limit) { result.push(current); current = word; }
    else current = candidate;
  }
  if (current) result.push(current);
  if (result.length > maxLines) fail(line, 'the picture text needs more lines than fit its box');
  return result;
}
function readPicture(doc, L) {
  if (!doc.sections.some(s => s.title === L.picture)) return null;
  const headings = blocks(doc.source).kids.filter(n => n.t === 'heading' && n.level <= 2);
  const indices = headings.filter(n => n.level === 2 && n.text === L.picture);
  if (indices.length !== 1) fail(indices[1].line, 'only one picture section is allowed');
  const heading = indices[0], lines = doc.source.split(/\r?\n/);
  const end = headings.find(n => n.line > heading.line)?.line || lines.length + 1;
  const must = new Map();
  for (const section of doc.sections.filter(s => s.title === L.must)) {
    for (const item of section.blocks) {
      const first = item.t === 'item' && item.kids[0]?.lines?.[0];
      const id = first && /^\*\*(M[1-9]\d*)\.\*\* +/.exec(first)?.[1];
      if (!id) continue;
      if (id.length > 5) fail(item.line, 'the requirement number is too wide for a picture chip');
      if (must.has(id)) fail(item.line, 'duplicate requirement ' + id);
      must.set(id, item.line);
      if (must.size > 8) fail(item.line, 'a picture holds at most eight requirements');
    }
  }
  if (must.size < 3) fail(heading.line, 'a picture needs three to eight current requirements');
  let product, group;
  const users = [], services = [], requirements = new Map();
  for (let line = heading.line + (heading.setext ? heading.lines.length + 1 : 1); line < end; line++) {
    const raw = lines[line - 1];
    if (!raw.trim()) continue;
    const field = /^- \*\*([^*]+)\*\*: (\S(?:.*\S)?)$/u.exec(raw);
    if (field) {
      const [, label, value] = field;
      if (label === L.product) {
        if (product || group) fail(line, 'put one product first');
        product = { value, lines: wrap(value, 33, 2, line) };
        continue;
      }
      if (!product) fail(line, 'the first line must name the product');
      const outside = label === L.outside || label === L.waiting;
      const column = outside ? services : users;
      if (column.length >= (outside ? 3 : 4)) fail(line, 'too many ' + (outside ? 'outside services' : 'kinds of user'));
      if (column.some(g => (outside ? g.value === value : g.label === label))) fail(line, 'duplicate picture group');
      const title = outside ? value : label;
      group = { label, value, outside, waiting: label === L.waiting, line, ids: [],
        title: wrap(title, 23, 3, line), detail: wrap(outside ? label : value, 28, 3, line) };
      column.push(group);
      continue;
    }
    const link = /^  - (M[1-9]\d*): (\S(?:.*\S)?)$/u.exec(raw);
    if (!link || !group) fail(line, 'expected a named group or an indented M-number and caption');
    const [, id, caption] = link;
    if (!must.has(id)) fail(line, 'unknown requirement ' + id);
    if (group.ids.includes(id)) fail(line, 'duplicate link to ' + id);
    let req = requirements.get(id);
    if (req && req.caption !== caption) fail(line, 'use the same picture caption for ' + id);
    if (!req) {
      const parts = /^(.+?) (\([^()]+\))$/u.exec(caption);
      req = { id, caption, title: wrap(parts ? parts[1] : caption, 35, 2, line),
        detail: parts ? wrap(parts[2], 42, 2, line) : [], users: [], services: [] };
      requirements.set(id, req);
    }
    group.ids.push(id);
    req[group.outside ? 'services' : 'users'].push(group);
  }
  if (!product || !users.length) fail(heading.line, 'the picture needs a product and at least one kind of user');
  for (const g of [...users, ...services]) if (!g.ids.length) fail(g.line, 'the group has no requirement link');
  for (const [id, line] of must) if (!requirements.has(id)) fail(line, 'the picture is missing a link for ' + id);
  return { product, users, services, requirements: new Map([...must.keys()].map(id => [id, requirements.get(id)])) };
}

// Three separate lanes. Connector tracks occupy the two gutters, never a label box.
// The same logical coordinates are reflected in Arabic, leaving letters upright.
function drawPicture(picture, L, rtl) {
  const W = 704, left = 5, side = 148, panel = 204, middle = 296, right = 551;
  const x = v => rtl ? W - v : v;
  const rect = (start, y, width, height, cls) => '<rect class="' + cls + '" x="' +
    (rtl ? W - start - width : start) + '" y="' + y + '" width="' + width + '" height="' + height + '"/>';
  function label(start, y, lines, width, cls, step) {
    return lines.map((line, i) => '<text class="' + cls + '" x="' + x(start) + '" y="' + (y + i * step) +
      '" data-fit="' + width + '">' + esc(line) + '</text>').join('');
  }
  const reqs = [...picture.requirements.values()];
  const productHeight = 25 + 17 * picture.product.lines.length;
  const contentTop = productHeight + 15;
  const heights = reqs.map(r => 19 + 19 * r.title.length + 16 * r.detail.length);
  const groupsHeight = gs => gs.reduce((sum, g) => sum + 28 + 18 * g.title.length + 15 * g.detail.length, 0);
  const boxesHeight = heights.reduce((a, b) => a + b, 0);
  const gaps = reqs.length - 1;
  // Keep the five-row Cedar spacing on short diagrams and the existing tighter fit on dense ones.
  const rowGap = Math.max(9, Math.min(26.5, (360 - boxesHeight) / gaps));
  const contentHeight = Math.max(boxesHeight + rowGap * gaps, groupsHeight(picture.users), groupsHeight(picture.services));
  const height = contentTop + contentHeight + 14;
  const gap = (contentHeight - boxesHeight) / gaps;
  const positions = new Map(), drawn = [], wires = [];
  let y = contentTop;
  for (const [i, r] of reqs.entries()) {
    const h = heights[i], a = panel + 12, w = middle - 24;
    positions.set(r.id, y + h / 2);
    drawn.push(rect(a, y, w, h, 'diagram-box'),
      label(a + 11, y + 21, [r.id], 32, 'diagram-id', 15),
      label(a + 51, y + 21, r.title, w - 62, 'diagram-title', 19),
      label(a + 11, y + 22 + 19 * r.title.length, r.detail, w - 22, 'diagram-detail', 16));
    y += h + gap;
  }
  function sideLane(groups, outside) {
    const room = (contentHeight - groupsHeight(groups)) / (groups.length + 1);
    let top = contentTop + room;
    for (const [i, g] of groups.entries()) {
      const start = outside ? right : left, h = 16 + 18 * g.title.length + 15 * g.detail.length;
      const stroke = g.waiting ? 'waiting' : outside ? 'outside' : 'user';
      drawn.push(rect(start, top, side, h, 'diagram-box ' + stroke),
        label(start + 10, top + 21, g.title, side - 20, 'diagram-title', 18),
        label(start + 10, top + 21 + 18 * g.title.length, g.detail, side - 20, 'diagram-detail', 15));
      for (const [j, id] of g.ids.entries()) {
        const groupY = top + h * (j + 1) / (g.ids.length + 1);
        const req = picture.requirements.get(id);
        const peers = outside ? req.services : req.users;
        const reqY = positions.get(id) + (peers.indexOf(g) - (peers.length - 1) / 2) * 7;
        const edge = outside ? start - 2 : start + side;
        const target = outside ? panel + middle - 12 : panel + 10;
        const track = outside ? right - 12 - i * 9 : left + side + 13 + i * 9;
        const d = outside ? 'M' + x(target) + ' ' + reqY + 'H' + x(track) + 'V' + groupY + 'H' + x(edge)
          : 'M' + x(edge) + ' ' + groupY + 'H' + x(track) + 'V' + reqY + 'H' + x(target);
        const tip = outside ? edge : target, ty = outside ? groupY : reqY;
        wires.push('<path class="diagram-wire ' + stroke + '" d="' + d + '"/><path fill="' +
          (outside ? '#c8743a' : '#2b2b30') + '" d="M' + x(tip) + ' ' + ty + 'L' + x(tip - 7) +
          ' ' + (ty - 3.4) + 'V' + (ty + 3.4) + 'z"/>');
      }
      top += h + 12 + room;
    }
  }
  sideLane(picture.users, false); sideLane(picture.services, true);
  for (const r of reqs) {
    const cy = positions.get(r.id);
    for (const [side, active] of [[false, r.users.length], [true, r.services.length]]) {
      if (!active) continue;
      const digits = r.id.slice(1), fill = side ? '#c8743a' : '#2b2b30';
      const width = 7 * digits.length + 4;
      const offset = digits.length > 2 ? (width - 16) / 2 : 0;
      const cx = x(side ? panel + middle + 1 + offset : panel - 1 - offset);
      const badge = digits.length <= 2 ? '<circle cx="' + cx + '" cy="' + cy + '" r="8"' :
        '<rect x="' + (cx - width / 2) + '" y="' + (cy - 8) + '" width="' + width + '" height="16" rx="8"';
      drawn.push(badge + ' fill="' + fill + '"/><text class="link-number" x="' + cx + '" y="' +
        (cy + 3.6) + '">' + esc(digits) + '</text>');
    }
  }
  const description = [picture.product.value, ...[...picture.users, ...picture.services].map(g =>
    g.label + ': ' + g.value + ' — ' + g.ids.map(id => id + ': ' + picture.requirements.get(id).caption).join(' · '))].join('. ');
  return '<svg class="project-picture" role="img" aria-describedby="picture-details" aria-label="' + esc(L.picture + ' — ' + picture.product.value) +
    '" viewBox="0 0 ' + W + ' ' + height + '"><title>' + esc(L.picture) + '</title><desc id="picture-details">' + esc(description) + '</desc>' +
    rect(panel, 3, middle, height - 7, 'diagram-panel') + rect(panel + 12, 12, middle - 24, productHeight - 5, 'diagram-product') +
    label(panel + 21, 30, [L.product + ': ' + picture.product.lines[0], ...picture.product.lines.slice(1)], middle - 42, 'diagram-product-name', 17) +
    wires.join('') + drawn.join('') + '</svg>';
}
module.exports = { readPicture, drawPicture };
