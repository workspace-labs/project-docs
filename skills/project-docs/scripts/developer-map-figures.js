'use strict';
const { esc, inline } = require('./reader-inline');

const codeName = text => '<code dir="ltr">' + esc(text) + '</code>';
const sheetNumber = number => '<span class="sheet-number" dir="ltr">' + number + '</span>';

function wires(id, connections) {
  if (!connections.length) return '';
  return ['screen', 'print'].map(medium => {
    const prefix = `${id}-${medium}`;
    const markers = ['ink', 'open'].map(kind => `<marker id="${prefix}-${kind}" viewBox="0 0 10 10"
      refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="${kind}" d="M0 0L10 5L0 10Z"/></marker>`);
    return `<svg class="wires ${medium}-wires" aria-hidden="true"><defs>${markers.join('')}</defs>` + connections.map(({ from, to, axis, kind }) =>
      `<path class="wire ${kind}" data-from="${from}" data-to="${to}" data-axis="${axis}" marker-end="url(#${prefix}-${kind})"/>`).join('') + '</svg>';
  }).join('');
}

function systemFigure(model, ai, labels) {
  if (!model && !ai) return '';
  const node = (id, name, detail = '', kind = '') => `<div class="node ${kind}" data-node="${id}"><strong>${esc(name)}</strong>${detail}</div>`;
  const secondary = text => '<div class="node-detail">' + esc(text) + '</div>';
  const roles = model?.parts || [];
  const connect = (from, to, axis, pending = false) => ({ from, to, axis, kind: pending ? 'open' : 'ink' });
  let deployment = '';
  if (model) {
    const connections = [];
    const people = model.people.map((name, i) => {
      const id = 'person-' + i;
      connections.push(connect(id, roles[0].kind, 'x'));
      return node(id, name);
    }).join('');
    const parts = roles.map((part, i) => {
      if (i) connections.push(connect(roles[i - 1].kind, part.kind, 'y'));
      return node(part.kind, part.title, secondary(part.name), 'internal');
    }).join('');
    const services = model.services.map((service, i) => {
      const id = 'service-' + i;
      const pending = service.kind === 'pending';
      connections.push(connect('host-panel', id, 'x', pending));
      return node(id, service.name, pending ? secondary(labels.notChosen) : '', pending ? 'pending' : '');
    }).join('');
    deployment = '<div class="system-layout' + (people ? ' with-people' : '') + (services ? ' with-services' : '') + '">' +
      (people ? '<div class="people">' + people + '</div>' : '') +
      '<div class="deployment" data-node="host-panel"><strong class="host">' + esc(model.host) + '</strong>' + parts + '</div>' +
      (services ? '<div class="services">' + services + '</div>' : '') +
      wires('system-wire', connections) + '</div>';
  }
  return '<figure class="system-map" aria-label="' + labels.system + '">' + deployment +
    (ai ? node('model', ai.title, secondary(ai.name), 'model-node') : '') + '</figure>';
}

function sheetFigure(sheets, edges, labels) {
  const numbers = new Map(sheets.map((sheet, i) => [sheet.id, i + 1]));
  const fields = new Map();
  const connections = [];
  for (const edge of edges) {
    const key = edge.from + '.' + edge.key;
    if (!fields.has(key)) fields.set(key, []);
    fields.get(key).push(edge);
  }
  const cards = sheets.map((sheet, i) => {
    const columns = sheet.columns.map((column, j) => {
      const links = fields.get(sheet.id + '.' + column.name) || [];
      const mark = column.mark.includes('🔒') ? labels.personal : column.mark.includes('🔐') ? labels.secret : '';
      const port = 'port-' + i + '-' + j;
      const targets = links.map(edge => {
        const destination = numbers.get(edge.to);
        connections.push({ from: port, to: 'schema-' + destination, axis: 'near', kind: 'open' });
        return `<a class="field-link" href="#sheet-${destination}" dir="ltr"><span aria-hidden="true">→</span> ${codeName(edge.to + '.' + edge.column)}</a>`;
      }).join('');
      const name = codeName(column.name);
      return `<li class="schema-field" data-node="${port}"><div class="field-row">${links.length ? '<strong>' + name + '</strong>' : name}` +
        (mark ? '<span class="privacy">' + mark + '</span>' : '') + '</div>' +
        (targets ? '<div class="targets">' + targets + '</div>' : '') + '</li>';
    }).join('');
    return `<div class="schema-card" data-node="schema-${i + 1}" id="sheet-${i + 1}">
      <h3>${codeName(sheet.id)}${sheetNumber(i + 1)}</h3><ul>${columns}</ul></div>`;
  }).join('');
  return `<figure class="schema-map" aria-label="${labels.schema}">${cards}${wires('schema-wire', connections)}</figure>`;
}

function accessTable(sheets, labels) {
  const columns = [[labels.access, 'access'], [labels.retention, 'retention']].filter(([, key]) => sheets.some(sheet => sheet[key]));
  const headings = [labels.sheet, ...columns.map(([label]) => label)].map(label => `<th scope="col">${label}</th>`).join('');
  const rows = sheets.map((sheet, i) => '<tr><th scope="row"><div class="table-name">' + sheetNumber(i + 1) + codeName(sheet.id) +
    '</div></th>' + columns.map(([, key]) => '<td>' + (sheet[key] ? inline(sheet[key]) : '') + '</td>').join('') + '</tr>').join('');
  return '<table class="data-access"><caption>' + (columns.length === 2 ? labels.accessTitle : labels.sheetDetails) +
    '</caption><thead><tr>' + headings + '</tr></thead><tbody>' + rows + '</tbody></table>';
}

// Measure responsive screen boxes and fixed-width paper boxes separately.
// Both keep their labels in flow, including Data links where no wire fits.
const drawWires = `(() => {
  function draw(chart, svg) {
    const nodes = new Map(Array.from(chart.querySelectorAll('[data-node]'), n => [n.dataset.node, n]));
    const bounds = chart.getBoundingClientRect();
    const rect = id => {
      const box = nodes.get(id).getBoundingClientRect();
      return { l: box.left - bounds.left, r: box.right - bounds.left,
        t: box.top - bounds.top, b: box.bottom - bounds.top,
        x: (box.left + box.right) / 2 - bounds.left, y: (box.top + box.bottom) / 2 - bounds.top };
    };
    const horizontal = (a, b, forward) => {
      const x = forward ? a.r : a.l;
      const end = forward ? b.l - 2 : b.r + 2;
      const bend = (x + end) / 2;
      return 'M' + x + ' ' + a.y + 'H' + bend + 'V' + b.y + 'H' + end;
    };
    const vertical = (a, b) => {
      const down = a.y < b.y;
      const y = down ? a.b : a.t;
      const end = down ? b.t - 2 : b.b + 2;
      return 'M' + a.x + ' ' + y + 'V' + end;
    };
    for (const path of svg.querySelectorAll('[data-from]')) {
      const { from, to, axis } = path.dataset;
      const a = rect(from), b = rect(to);
      let line = '';
      if (axis === 'y') line = vertical(a, b);
      if (axis === 'x' && (a.r + 2 < b.l || b.r + 2 < a.l)) line = horizontal(a, b, a.x < b.x);
      if (axis === 'near' && bounds.width >= 550 && bounds.height < 650) {
        const card = nodes.get(from).closest('.schema-card');
        const c = rect(card.dataset.node);
        const targetIsRight = c.x < b.x;
        const gap = targetIsRight ? b.l - c.r : c.l - b.r;
        if (gap > 5 && gap < 40) {
          a.l = c.l; a.r = c.r;
          line = horizontal(a, { ...b, y: Math.max(b.t + 18, Math.min(a.y, b.b - 8)) }, targetIsRight);
        } else if (gap >= 40 && Math.abs(c.t - b.t) < 1) {
          const exit = targetIsRight ? c.r : c.l;
          const gutter = exit + (targetIsRight ? 7 : -7);
          line = 'M' + exit + ' ' + a.y + 'H' + gutter + 'V' + (b.t - 8) + 'H' + b.x + 'V' + (b.t - 2);
        } else if (Math.abs(c.x - b.x) < 1 && (c.b < b.t || b.b < c.t) &&
            !Array.from(chart.querySelectorAll('.schema-card')).some(other => {
              if (other === card || other === nodes.get(to)) return false;
              const r = rect(other.dataset.node);
              return r.l < c.x && c.x < r.r && r.t < Math.max(c.t, b.t) && r.b > Math.min(c.b, b.b);
            })) {
          line = vertical(c, b);
        }
      }
      path.setAttribute('d', line);
    }
  }

  function drawPrint(chart, svg) {
    const measure = document.createElement('div');
    measure.className = 'print-measure';
    measure.setAttribute('aria-hidden', 'true');
    const copy = chart.cloneNode(true);
    copy.querySelectorAll('.wires').forEach(wires => wires.remove());
    copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    measure.append(copy);
    document.body.append(measure);
    try {
      if (copy.getBoundingClientRect().height <= measure.getBoundingClientRect().height) {
        draw(copy, svg);
      } else {
        // A chart that spans sheets cannot keep a single arrow overlay aligned.
        svg.querySelectorAll('[data-from]').forEach(path => path.removeAttribute('d'));
      }
    } finally {
      measure.remove();
    }
  }

  for (const chart of document.querySelectorAll('.system-layout, .schema-map')) {
    const screen = chart.querySelector('.screen-wires');
    const print = chart.querySelector('.print-wires');
    if (!screen) continue;
    const updateScreen = () => draw(chart, screen);
    const updatePrint = () => drawPrint(chart, print);
    new ResizeObserver(updateScreen).observe(chart);
    updateScreen();
    document.fonts.ready.then(updateScreen);
    document.fonts.ready.then(updatePrint);
    // Headless Chrome can start printing before the fonts-ready callback runs.
    addEventListener('beforeprint', updatePrint);
  }
})();`;

module.exports = { accessTable, codeName, drawWires, sheetFigure, systemFigure };
