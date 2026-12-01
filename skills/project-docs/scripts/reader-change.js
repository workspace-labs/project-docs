'use strict';

// The marker identifies a note. Its displayed contents are always literal source text.
const isChange = text => /^(?:Changed|تغيّر في)(?:\s|$)/u.test(text);

function directNote(block) {
  const first = block.t === 'item' ? block.kids[0] : block;
  return first?.t === 'para' && isChange(first.lines[0]) ? first.lines : null;
}

function hasHistory(item) {
  return item.kids?.slice(1).some(directNote) || false;
}

const reopened = /(?:→[\s*`"'“‘«]*TBD|(?<![\p{L}\p{N}\p{M}\p{Pc}\p{Join_Control}])إلى\s[\s*`"'“‘«]*لم يُحسم بعد)(?![\p{L}\p{N}\p{M}\p{Pc}\p{Join_Control}])/u;
const settledEn = /^Changed \d{4}-\d{2}-\d{2}: TBD → (?!, because )\S(?:.*\S)?, because \S(?:.*\S)?\.$/u;
const settledAr = /^تغيّر في \d{4}-\d{2}-\d{2}: من لم يُحسم بعد إلى (?!، لأن )\S(?:.*\S)?، لأن \S(?:.*\S)?\.$/u;

// Only the open/closed state comes from notes. No value is taken from them.
function isTbdOpen(item) {
  let open = true;
  for (const block of item.kids.slice(1)) {
    const lines = directNote(block);
    if (!lines) continue;
    const text = lines.join(' ').normalize('NFC');
    if (reopened.test(text)) open = true;
    else if (settledEn.test(text) || settledAr.test(text)) open = false;
  }
  return open;
}

module.exports = { isChange, hasHistory, isTbdOpen };
