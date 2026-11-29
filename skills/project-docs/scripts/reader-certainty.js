'use strict';

// A derived view needs at least one explicit source claim. Every applicable
// source must identify the same fact; a missing claim or conflict leaves prose.
function certain(values, { key = value => value, conflict = false } = {}) {
  if (conflict || !values.length || values.some(value => value == null || value === '')) return null;
  const expected = key(values[0]);
  return values.every(value => key(value) === expected) ? values[0] : null;
}

module.exports = { certain };
