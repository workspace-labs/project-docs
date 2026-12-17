'use strict';

const CARD = 196;
const EXIT = 51;
const BREAKPOINT = 1250;
const PAD = 36;

function reasonLines(reason, width) {
  // Kalam and Playpen are proportional. Leave room for their wider glyphs and
  // count long words as breakable, as the stylesheet does.
  let lines = 1, used = 0;
  for (const word of reason.split(/\s+/u)) {
    const advance = [...word].reduce((pixels, c) => pixels
      + (/[ilIjtfr.,'!:|]/.test(c) ? 5 : /[a-z0-9]/.test(c) ? 8 : 14), 0);
    if (used && used + 5 + advance > width) { lines++; used = 0; }
    if (used) used += 5;
    const wraps = Math.max(0, Math.ceil(advance / width) - 1);
    lines += wraps;
    used += advance - wraps * width;
  }
  return lines;
}

function wireGrid(sheet) {
  const { cells, inner, cols } = sheet.positions;
  const starts = Array.from({ length: cols }, () => new Set());
  for (const [to, needs] of inner) {
    for (const { step } of needs) starts[cells.get(to).col].add(step);
  }
  const lanes = starts.map(set => [...set].sort((a, b) => cells.get(a).row - cells.get(b).row || a - b));
  const wires = [];
  const gap = (BREAKPOINT - 2 * PAD - cols * CARD) / (cols - 1);
  for (const [to, needs] of inner) {
    const target = cells.get(to);
    const sources = lanes[target.col];
    const textStart = 23 + (sources.length - 1) * 10;
    // Allow for wrapping at the narrowest desktop gutter, even for an unbroken word.
    const width = Math.max(14, gap - textStart - 9);
    for (const { step: from, reason } of [...needs].sort((a, b) => sources.indexOf(a.step) - sources.indexOf(b.step))) {
      const source = cells.get(from);
      const room = reasonLines(reason, width) * 17 + 8;
      wires.push({ from, to, reason, source, target, room,
        straight: needs.length === 1 && source.row === target.row,
        turn: 15 + sources.indexOf(from) * 10, textStart });
    }
  }

  const bands = new Map();
  const heights = new Map([...cells.keys()].map(n => [n, 102]));
  const left = col => col * (CARD + gap);
  // The inline endpoints have the same order as the gutters widen. Reserve
  // the whole span above a labelled stroke so another stroke cannot cut its text.
  function reserve(row, start, end, room, minimum) {
    const occupied = bands.get(row) || [];
    let y = minimum;
    for (const band of occupied) {
      if (start >= band.end || end <= band.start) continue;
      if (y - room < band.y + 8 && y + 8 > band.y - band.room) y = band.y + 8 + room;
    }
    occupied.push({ start, end, room, y });
    occupied.sort((a, b) => a.y - a.room - (b.y - b.room));
    bands.set(row, occupied);
    return y;
  }

  const groups = new Map();
  const elbow = wire => left(wire.target.col - 1) + CARD + wire.turn;
  for (const wire of wires) {
    if (!groups.has(wire.from)) groups.set(wire.from, []);
    groups.get(wire.from).push(wire);
  }

  function shareExit(group, straight) {
    const { from, source } = group[0];
    const start = left(source.col) + CARD;
    const end = Math.max(...group.map(wire => wire.straight ? left(wire.target.col) : elbow(wire)));
    const room = straight?.room || 0;
    const exit = reserve(source.row, start, end, room, Math.max(EXIT, room + 8));
    for (const wire of group) wire.exit = exit;
    heights.set(from, Math.max(heights.get(from), exit + 20));
    if (straight) {
      straight.port = exit;
      heights.set(straight.to, Math.max(heights.get(straight.to), exit + 20));
    }
  }

  // A straight branch fixes the height of the whole exit. Reserve that group
  // before entries so a separate source cannot take up its labelled stretch.
  for (const group of groups.values()) {
    const straight = group.find(wire => wire.straight);
    if (straight) shareExit(group, straight);
  }

  const entries = new Map();
  for (const wire of wires.filter(w => !w.straight)) {
    const { to, target, room } = wire;
    const previous = entries.get(to);
    wire.port = reserve(target.row, elbow(wire), left(target.col), room,
      previous ? previous + Math.max(46, room) : Math.max(EXIT, room + 8));
    entries.set(to, wire.port);
    heights.set(to, Math.max(heights.get(to), wire.port + 20));
  }
  for (const group of groups.values()) {
    if (group[0].exit === undefined) shareExit(group);
  }
  return { cols, cells, wires, heights };
}

// Each path has its own elements, even where paths from one card use
// the same vertical lane. State and hover belong to the edge that uses it.
function drawWires(grid, steps, esc) {
  const left = col => `calc((100% - ${CARD}px) * ${col / (grid.cols - 1)})`;
  const at = (col, offset) => `calc(${left(col)} + ${offset}px)`;
  const row = (cell, offset) => ({ row: cell.row + 1, offset });
  const classes = wire => `wire edge-${wire.from} edge-${wire.to}`
    + (steps[wire.from - 1].state === 'done' ? ' inked' : '')
    + (steps[wire.to - 1].state === 'work' ? ' working' : '');
  return grid.wires.map(wire => {
    const { source, target, turn, port, textStart, exit, straight } = wire;
    const gutter = target.col - 1;
    const x = at(gutter, CARD + turn);
    const text = at(gutter, CARD + textStart);
    const end = left(target.col);
    const start = at(source.col, CARD);
    const cls = classes(wire);
    const lane = `<div class="${cls} wire-lane" style="grid-row:${target.row + 1};--start:${straight ? start : x};--end:${end};--label:${text};--port:${port}px">`
      + `<span class="wire-reason">${esc(wire.reason)}</span><i aria-hidden="true"></i></div>`;
    if (straight) return lane;

    const origin = row(source, exit);
    const points = [origin, row(target, port)];
    points.sort((a, b) => a.row - b.row || a.offset - b.offset);
    const [first, last] = points;
    const lead = `<i class="${cls} wire-lead" style="grid-row:${source.row + 1};--start:${start};--end:${x};--port:${exit}px"></i>`;
    const direction = first === origin ? 'down' : 'up';
    const stem = (rows, top, height) => `<i class="${cls} wire-stem ${direction}" style="grid-row:${rows};--start:${x};--top:${top}px;--height:${height}"></i>`;
    return lead + (first.row === last.row
      ? stem(first.row, first.offset, (last.offset - first.offset) + 'px')
      : stem(`${first.row}/${last.row}`, first.offset, `calc(100% - ${first.offset}px)`)
        + stem(last.row, 0, last.offset + 'px')) + lane;
  }).join('');
}

module.exports = { wireGrid, drawWires };
