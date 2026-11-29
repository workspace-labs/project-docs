'use strict';

// Choose line breaks in SVG user units. textLength makes the chosen advance
// deterministic with fallback fonts and with page JavaScript disabled. Leave
// side bearings at each edge. Long unbroken names go into a visible caption.
function advance(text, size, mono) {
  let ems = 0;
  for (const char of text) {
    if (/\p{Mark}/u.test(char)) continue;
    if (mono) ems += /[ -~]/u.test(char) ? 0.61 : 1;
    else if (/[WM@%&]/u.test(char)) ems += 0.98;
    else if (/[A-Z]/u.test(char)) ems += 0.72;
    else if (/[ilI.,':;!|\s]/u.test(char)) ems += 0.31;
    else if (/[\u0600-\u06ff]/u.test(char)) ems += 0.47;
    else if (/[ -~]/u.test(char)) ems += 0.56;
    else ems += 1;
  }
  return Math.max(1, Math.ceil(ems * size));
}

function wrapLabel(text, budget, size, maxLines, mono = false) {
  const lines = [];
  for (const word of text.split(/\s+/u).filter(Boolean)) {
    if (advance(word, size, mono) > budget) return null;
    const last = lines.at(-1);
    if (last && advance(last + ' ' + word, size, mono) <= budget) lines[lines.length - 1] += ' ' + word;
    else lines.push(word);
    if (lines.length > maxLines) return null;
  }
  // The SVG uses fixed baselines. Fallback faces for other scripts can have
  // taller ink than the Latin and Arabic faces; let HTML lay out the full key.
  const tallFallback = /\p{Mark}/u.test(text);
  if (lines.length > 1 && (tallFallback || [...text].some(char =>
    /\p{Letter}/u.test(char) && !/[\p{Script=Latin}\p{Script=Arabic}]/u.test(char)))) return null;
  return lines;
}

function lengthAttributes(text, size, mono = false) {
  return 'textLength="' + advance(text, size, mono) + '" lengthAdjust="spacingAndGlyphs"';
}

module.exports = { advance, wrapLabel, lengthAttributes };
