'use strict';

const realDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`))
  && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;

const time = '(\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2})';
const working = new RegExp(`^▶ agent working \\(since ${time}, updated ${time}\\)$`);

function localMoment(text) {
  if (!realDate(text.slice(0, 10))) return NaN;
  const [year, month, day, hour, minute] = text.split(/[- :]/).map(Number);
  if (hour > 23 || minute > 59) return NaN;
  // Date's numeric constructor treats 0–99 as 1900–1999.
  if (year >= 100) return +new Date(year, month - 1, day, hour, minute);
  const result = new Date(2000, 0, 1);
  result.setFullYear(year, month - 1, day);
  return result.setHours(hour, minute);
}

function workTimes([, since, updated], where, steps) {
  const start = localMoment(since), last = localMoment(updated);
  if (!Number.isFinite(start) || !Number.isFinite(last) || last < start) {
    throw new Error(`${where}: working status needs real local times, updated at or after since`);
  }
  if (steps.some(step => step.state === 'work')) throw new Error(`${where}: only one step can be working`);
  return { since, updated, moment: last };
}

function needs(text, n, where) {
  if (text === 'nothing') return [];
  const pattern = /^Step ([1-9]\d*) \((.*)\)$/s;
  const found = new Map();
  let depth = 0, start = 0;
  const fail = entry => { throw new Error(`${where}: invalid dependency "${entry}"; name a distinct earlier step and its reason`); };
  for (let i = 0; i <= text.length; i++) {
    if (text[i] === '(') depth++;
    if (text[i] === ')') depth--;
    if (depth < 0) fail(text);
    if (i !== text.length && (depth || text[i] !== ';')) continue;
    const entry = text.slice(start, i).trim();
    const match = pattern.exec(entry);
    const target = Number(match?.[1]);
    const reason = match?.[2].trim();
    if (depth || !reason || target >= n || found.has(target)) fail(entry);
    // Only one outer pair can enclose the reason. Nested pairs may appear inside it.
    let inner = 0;
    for (const char of reason) {
      if (char === '(') inner++;
      if (char === ')' && --inner < 0) fail(entry);
    }
    if (inner) fail(entry);
    found.set(target, reason);
    start = i + 1;
  }
  return Array.from(found, ([step, reason]) => ({ step, reason }));
}

function checkParts(steps, stepName) {
  if (!steps.some(step => Object.hasOwn(step, 'part'))) return;
  const used = new Set();
  let previous;
  for (const step of steps) {
    const where = `${stepName(step.n)}: ${step.title}`;
    if (!step.part) throw new Error(`${where}: missing part name`);
    if (step.part === previous) continue;
    if (used.has(step.part)) throw new Error(`${where}: steps in the same part must stand together`);
    used.add(step.part);
    previous = step.part;
  }
}

module.exports = { realDate, working, workTimes, needs, checkParts };
