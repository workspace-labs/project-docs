'use strict';
const { splitSheets } = require('./plan-layout');

function model(plan, documents, words) {
  const { steps } = plan;
  const here = steps.find(s => s.state === 'work') || steps.find(s => s.state !== 'done');
  const parts = [];
  if (documents.length) parts.push({ name: words.documents, documents });
  let delivery = false, part;
  for (const step of steps) {
    delivery ||= step.delivery;
    const name = step.part ?? (delivery ? words.delivery : words.build);
    if (!part || part.name !== name) {
      part = { name, steps: [], sheets: [] };
      parts.push(part);
    }
    part.steps.push(step);
  }

  const downstream = steps.map(() => []);
  const ancestors = [];
  const choices = new Map();
  for (const step of steps) {
    const all = new Set();
    for (const need of step.needs || []) {
      downstream[need.step - 1].push({ step: step.n, reason: need.reason });
      all.add(need.step);
      for (const n of ancestors[need.step - 1]) all.add(n);
    }
    ancestors.push(all);
    if (step.state === 'blocked') {
      if (!choices.has(step.when)) choices.set(step.when, []);
      choices.get(step.when).push(step);
    }
  }
  const edges = step => (step.needs || []).filter(need => !step.needs.some(
    other => other !== need && ancestors[other.step - 1].has(need.step)));
  const location = new Map();
  let id = 0;
  for (const part of parts) {
    const sheets = part.documents ? [{ steps: [] }] : splitSheets(part.steps, edges);
    part.sheets = sheets.map(sheet => {
      sheet.id = ++id;
      sheet.steps.forEach(step => location.set(step.n, sheet));
      return sheet;
    });
  }
  return { steps, here, parts, location, downstream, choices, edges, documents };
}

module.exports = { model };
