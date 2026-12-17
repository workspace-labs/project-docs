'use strict';

const MAX_COLS = 4;
const MAX_ROWS = 3;

// Reserve the rectangle of each connected group before placing the next group.
function layout(steps, edges) {
  const cells = new Map();
  const used = new Set();
  const groups = [];
  const onSheet = new Set(steps.map(s => s.n));
  const inner = new Map(steps.map(s => [s.n, edges(s).filter(e => onSheet.has(e.step))]));
  for (const { n } of steps) {
    const needs = inner.get(n);
    const joined = groups.filter(group => needs.some(e => group.includes(e.step)));
    for (const group of joined) groups.splice(groups.indexOf(group), 1);
    groups.push([...joined.flat(), n].sort((a, b) => a - b));
  }

  const key = (row, col) => row * MAX_COLS + col;
  for (const group of groups.sort((a, b) => a[0] - b[0])) {
    const local = new Map();
    for (const n of group) {
      local.set(n, { col: 1 + Math.max(-1, ...inner.get(n).map(e => local.get(e.step).col)) });
    }
    const width = 1 + Math.max(...[...local.values()].map(p => p.col));
    if (width > MAX_COLS) return null;
    const average = n => {
      const needs = inner.get(n);
      return needs.length ? needs.reduce((sum, e) => sum + local.get(e.step).row, 0) / needs.length : 0;
    };
    for (let col = 0; col < width; col++) {
      const column = group.filter(n => local.get(n).col === col);
      column.sort((a, b) => average(a) - average(b) || a - b);
      let next = 0;
      for (const n of column) {
        local.get(n).row = Math.max(next, Math.round(average(n)));
        next = local.get(n).row + 1;
      }
    }
    const height = 1 + Math.max(...[...local.values()].map(p => p.row));
    const crossesCard = group.some(n => inner.get(n).some(e => {
      const source = local.get(e.step);
      return [...local.values()].some(p => p.col > source.col && p.col < local.get(n).col && p.row === source.row);
    }));
    if (crossesCard) return null;

    let placed = false;
    for (let row = 0; row + height <= MAX_ROWS && !placed; row++) {
      for (let col = 0; col + width <= MAX_COLS && !placed; col++) {
        const rect = Array.from({ length: height * width }, (_, i) =>
          key(row + Math.floor(i / width), col + i % width));
        if (rect.some(k => used.has(k))) continue;
        rect.forEach(k => used.add(k));
        for (const [n, p] of local) cells.set(n, { col: col + p.col, row: row + p.row });
        placed = true;
      }
    }
    if (!placed) return null;
  }
  return { cells, inner, cols: Math.max(3, ...[...cells.values()].map(p => p.col + 1)) };
}

function splitSheets(steps, edges) {
  const sheets = [];
  for (const step of steps) {
    const last = sheets.at(-1);
    const list = [...(last?.steps || []), step];
    const positions = layout(list, edges);
    if (last && positions) sheets[sheets.length - 1] = { steps: list, positions };
    else sheets.push({ steps: [step], positions: layout([step], edges) });
  }
  if (sheets.length > 1 && sheets.at(-1).steps.length < 4) {
    const pair = [...sheets.at(-2).steps, ...sheets.at(-1).steps];
    const center = Math.ceil(pair.length / 2);
    for (const cut of [center, center + 1, center - 1]) {
      if (cut <= 0 || cut >= pair.length) continue;
      const halves = [pair.slice(0, cut), pair.slice(cut)].map(steps => ({ steps, positions: layout(steps, edges) }));
      if (halves.every(sheet => sheet.positions)) {
        sheets.splice(-2, 2, ...halves);
        break;
      }
    }
  }
  return sheets;
}

module.exports = { layout, splitSheets };
