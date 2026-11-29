'use strict';

// The marker identifies a note. Its contents are always literal source text.
const isChange = text => /^(?:Changed|تغيّر في)(?:\s|$)/u.test(text);

function hasHistory(item) {
  return item.kids?.slice(1).some(block => {
    const first = block.t === 'item' ? block.kids[0] : block;
    return first?.t === 'para' && isChange(first.lines[0]);
  }) || false;
}

module.exports = { isChange, hasHistory };
