'use strict';

// Keep line boundaries used by the simple CREATE TABLE reader. Comments are
// whitespace, string values are inert tokens, and unsupported quoting abstains.
function activeSql(raw) {
  let result = '', depth = 0, quoted = false;
  for (let i = 0; i < raw.length; i++) {
    const char = raw[i], pair = raw.slice(i, i + 2);
    if (depth) {
      if (pair === '/*') { depth++; i++; }
      else if (pair === '*/') { depth--; i++; }
      else if (char === '\n') result += char;
    } else if (quoted) {
      if (pair === "''") i++;
      else if (char === "'") quoted = false;
      else if (char === '\\') return null; // Dialect-dependent escape semantics.
      else if (char === '\n') result += char;
    } else if (pair === '--') {
      const end = raw.indexOf('\n', i + 2);
      if (end < 0) break;
      i = end - 1;
    } else if (pair === '/*') {
      result += ' ';
      depth = 1;
      i++;
    } else if (char === "'") {
      quoted = true;
      result += '?';
    } else if (/["$`\\]/u.test(char)) return null;
    else result += char;
  }
  return depth || quoted ? null : result;
}

module.exports = { activeSql };
