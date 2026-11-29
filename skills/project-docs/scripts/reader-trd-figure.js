'use strict';

const { modelPart, systemModel } = require('./reader-trd-model');

const { wrapLabel, lengthAttributes } = require('./reader-svg-label');

function deploymentCount(model) {
  return 1 + model.people.length + model.parts.length + model.services.length;
}

function figure(sections, ctx, { paper = false, modelOnly = false } = {}) {
  const model = systemModel(sections, ctx);
  const ai = modelPart(sections);
  return draw(modelOnly ? null : model, ai, ctx, paper, modelOnly && model ? deploymentCount(model) : 0);
}

// The diagram is a technical drawing: English labels, left to right, in both languages.
// Names written in the document (people, the server, services) stay as written.
const roles = { screen: 'Screen', brain: 'Brain', data: 'Data storage', ai: 'AI part' };

function draw(model, aiPart, { esc }, paper, omitted = 0) {
  if (!model && !aiPart) return '';
  const ar = false;
  const ai = aiPart && { ...aiPart, title: roles.ai };
  const { host, parts: sourceParts, people: actorsInSource, services: servicesInSource } = model
    || { host: '', parts: [], people: [], services: [] };
  const parts = sourceParts.map(p => ({ ...p, title: roles[p.kind] || p.title }));
  // On paper, reserve room for two people, two services and two short keys.
  const people = paper ? actorsInSource.slice(0, 2) : actorsInSource;
  const services = paper ? servicesInSource.slice(0, 2) : servicesInSource;
  omitted += actorsInSource.length - people.length + servicesInSource.length - services.length;
  const pendingLabel = ar ? 'لم تُحدّد بعد' : 'not chosen yet';
  const caption = !host ? '' : ar ? 'الشكل ١. يضمّ الإطار المتقطّع الأجزاء التي تعمل معًا.' : 'Fig. 1. The dashed enclosure groups the parts running together.';
  const fullLabel = [
    people.join(ar ? '، ' : ', '), host,
    ...parts.map(p => p.title + ' — ' + p.name),
    ...services.map(p => p.name + (p.kind === 'pending' ? ' (' + pendingLabel + ')' : '')),
    ...(ai ? [ai.title + ' — ' + ai.name] : []),
  ].filter(Boolean).join('. ');
  const width = 920;
  const hostX = 203, hostW = services.length ? 486 : 699;
  const gap = 21, inset = 14;
  const w = (hostW - inset * 2 - (parts.length - 1) * gap) / Math.max(1, parts.length);
  const descriptions = [];
  const names = ar ? { person:'مستخدم', service:'خدمة خارجية', pending:'خدمة خارجية', host:'مكان التشغيل' }
    : { person:'User', service:'Outside service', pending:'Outside service', host:'Deployment' };
  function layout(part, boxWidth) {
    const budget = boxWidth - 18;
    let title = part.title;
    let lines = wrapLabel(part.name, budget, part.kind === 'host' ? 14 : 15, 5);
    if (!lines) {
      const role = title || names[part.kind];
      const number = descriptions.length + 1;
      const key = role + ' ' + number;
      if (paper && (key.length + part.name.length > 120 || descriptions.length >= 2)) {
        omitted++;
        return null;
      }
      // Put the number first in the caption so the part and its full name read together.
      descriptions.push([number + ' · ' + role, part.name]);
      lines = wrapLabel(key, budget, 15, 5);
      title = null;
    }
    const pending = part.kind === 'pending';
    const condition = part.when ? wrapLabel(part.when, budget, 13, 2) : [];
    // A condition too long for its box stays in the table and in Still to decide, not in the caption.
    const conditionLines = condition || [];
    const height = Math.max(58, 16 * (lines.length + (title ? 1 : 0) + (pending ? 1 : 0) + conditionLines.length) + 16);
    return { ...part, lines, title, height, conditionLines };
  }
  const modelWidth = 458;
  const modelNode = ai && layout(ai, modelWidth);
  const hostLabel = host && layout({ kind: 'host', name: host }, hostW - inset * 2);
  const actors = people.map(name => layout({ name, kind: 'person' }, 164)).filter(Boolean);
  const inner = parts.map(part => layout(part, w));
  const outer = services.map(part => layout(part, 196)).filter(Boolean);
  if (host && (!hostLabel || inner.some(part => !part))) {
    // The deployment does not fit on paper. Keep the independent Model box.
    return modelNode ? draw(null, ai, { ar, esc }, paper, deploymentCount(model)) : '';
  }
  if (!host && !modelNode) return '';
  const stackHeight = nodes => nodes.reduce((total, part) => total + part.height + 10, -10);
  const headingHeight = host ? hostLabel.lines.length * 16 + 18 : 0;
  const height = host ? Math.max(164, stackHeight(actors) + 12, stackHeight(outer) + 12,
    headingHeight + Math.max(...inner.map(p => p.height)) + 30) : 8;
  const mid = (height + headingHeight) / 2;
  const px = x => ar ? width - x : x;
  const left = (x, w) => ar ? width - x - w : x;
  const rect = (x, y, w, h, cls) => `<rect class="${cls}" x="${left(x, w)}" y="${y}" width="${w}" height="${h}" rx="10"/>`;
  const label = (x, y, value, cls) => `<text class="${cls}" x="${px(x)}" y="${y}" text-anchor="middle" ${lengthAttributes(value, cls === 'trd-name' ? 15 : cls === 'trd-location' ? 14 : 13)}>${esc(value)}</text>`;
  const marker = paper ? 'print-trd-arrow-' : 'trd-arrow-';
  const arrow = (x1, y1, x2, y2, pending = false) => {
    const cx = px((x1 + x2) / 2);
    const kind = pending ? 'open' : 'ink';
    return `<path class="trd-line ${kind}" d="M${px(x1)} ${y1} C${cx} ${y1} ${cx} ${y2} ${px(x2)} ${y2}" marker-end="url(#${marker}${kind})"/>`;
  };
  function node(part, x, center, w) {
    const top = center - part.height / 2;
    const count = part.lines.length + (part.title ? 1 : 0) + (part.kind === 'pending' ? 1 : 0) + part.conditionLines.length;
    let baseline = center - (count - 1) * 8 + 5;
    let labels = '';
    if (part.title) {
      labels += label(x + w / 2, baseline, part.title, 'trd-key');
      baseline += 16;
    }
    labels += part.lines.map((line, i) => label(x + w / 2, baseline + i * 16, line, 'trd-name')).join('');
    if (part.kind === 'pending') {
      const pendingBaseline = baseline + part.lines.length * 16;
      labels += label(x + w / 2, pendingBaseline, pendingLabel, 'trd-undecided');
      labels += part.conditionLines.map((line, i) => label(x + w / 2, pendingBaseline + 16 * (i + 1), line, 'trd-key')).join('');
    }
    const description = part.when ? '<desc>' + esc(part.when) + '</desc>' : '';
    return `<g data-part="${part.kind}"><title>${esc(part.title ? part.title + ' — ' + part.name : part.name)}</title>`
      + description + rect(x, top, w, part.height, 'trd-node ' + part.kind) + labels + '</g>';
  }
  function centers(nodes, draw) {
    let top = (height - stackHeight(nodes)) / 2;
    for (const part of nodes) {
      draw(part, top + part.height / 2);
      top += part.height + 10;
    }
  }
  let svg = '<defs>' + ['ink', 'open'].map(kind =>
    `<marker id="${marker}${kind}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path class="${kind}" d="M0 0 10 5 0 10z"/></marker>`
  ).join('') + '</defs>';
  const modelHeight = modelNode ? modelNode.height + 12 : 0;
  const diagramHeight = height + modelHeight;
  if (host) {
    svg += rect(hostX, 9, hostW, height - 16, 'trd-host');
    svg += `<g><title>${esc(host)}</title>${hostLabel.lines.map((line, i) => label(hostX + hostW / 2, 28 + i * 15, line, 'trd-location')).join('')}</g>`;
  }
  centers(actors, (part, y) => {
    svg += node(part, 2, y, 164);
    svg += arrow(166, y, hostX + inset - 3, mid);
  });
  inner.forEach((part, i) => {
    const x = hostX + inset + i * (w + gap);
    svg += node(part, x, mid, w);
    if (i < parts.length - 1) svg += arrow(x + w, mid, x + w + gap - 2, mid);
  });
  centers(outer, (part, y) => {
    svg += arrow(hostX + hostW, mid, 719, y, part.kind === 'pending');
    svg += node(part, 722, y, 196);
  });
  // The TRD may name a model without claiming that it runs in the same deployment.
  if (modelNode) svg += node(modelNode, hostX + inset, height + modelNode.height / 2, modelWidth);
  const more = omitted ? '<div class="print-more">' + omitted + (ar ? ' أخرى في المصدر' : ' more in the source') + '</div>' : '';
  const notes = descriptions.map(([key, text]) => '<div><b>' + esc(key) + '</b> · ' + esc(text) + '</div>').join('');
  const cue = ar ? 'مرّر المخطط أفقيًا لقراءة جميع الأجزاء.' : 'Scroll across the diagram to read all parts.';
  return `<figure class="trd-figure" dir="ltr"><small class="trd-scroll-cue">${cue}</small><div class="trd-scroll" tabindex="0" role="region" aria-label="${ar ? 'مخطط النظام' : 'System diagram'}"><svg viewBox="0 0 ${width} ${diagramHeight}" role="img" aria-label="${esc(fullLabel)}">${svg}</svg></div><figcaption>${caption}${notes}${more}</figcaption></figure>`;
}
module.exports = { figure };
