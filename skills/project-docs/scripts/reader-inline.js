'use strict';

const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The document prose uses bold field labels and inline code. Source table
// cells and history bypass this formatter entirely.
function renderInline(value, html) {
  function prose(value) {
    if (!html) return value.replace(/\*\*([^*]+)\*\*/g, '$1');
    return esc(value).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|\s)(TBD|لم يُحسم بعد)(?=:|[.،, ]|$)/g, '$1<span class="tbd">$2</span>');
  }
  const source = String(value);
  let result = '', start = 0;
  for (const match of source.matchAll(/(?<!`)(`+)(?!`)([\s\S]*?)(?<!`)\1(?!`)/g)) {
    result += prose(source.slice(start, match.index));
    result += html ? '<code>' + esc(match[2]) + '</code>' : match[2];
    start = match.index + match[0].length;
  }
  return result + prose(source.slice(start));
}

const inline = value => renderInline(value, true);
const inlineText = value => renderInline(value, false);
module.exports = {esc, inline, inlineText};
