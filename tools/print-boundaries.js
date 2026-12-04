// Identify printed headings and entries by their source elements, including in PDFs with unreliable
// Arabic font-to-Unicode maps. A second print changes only text colours. Its word boxes must match
// the original pagination before any page assignment is used. This tool only annotates a temporary copy.
'use strict';
const { execFileSync } = require('node:child_process');

const voidTags = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
// Leave four levels between channels. Poppler can round an 8-bit Skia colour down by one.
const hex = (values) => '#' + values.map((v) => v.toString(16).padStart(2, '0')).join('');
const colour = (index) => hex([12, 6, 0].map((shift) => (((index + 0x20000) >> shift) & 63) * 4 + 2));
const readColour = (value) => hex(value.match(/[\da-f]{2}/gi).map((v) => Math.round((parseInt(v, 16) - 2) / 4) * 4 + 2));
const clean = (text) => text.replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (entity) =>
  ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' })[entity]).trim();

// The generated pages use explicit closing tags. Keep tags and text intact, including quoted
// attributes and raw script/style contents. A descendant of a dated entry shares its entry's ID.
function markSource(html) {
  const tokens = html.match(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?[a-z][\w:-]*\b(?:[^>"']|"[^"]*"|'[^']*')*>|<![^>]*>|[^<]+|</gi) || [];
  const stack = [], groups = [], rules = [];
  for (const [index, token] of tokens.entries()) {
    if (/^<\//.test(token)) {
      const tag = token.slice(2).match(/^[\w:-]+/)[0].toLowerCase();
      const open = stack.map((el) => el.tag).lastIndexOf(tag);
      if (open >= 0) stack.length = open;
    } else if (/^<[a-z]/i.test(token)) {
      const tag = token.slice(1).match(/^[\w:-]+/)[0].toLowerCase();
      if (voidTags.has(tag) || tag === 'style' || tag === 'script' || /\/>$/.test(token)) continue;
      const parent = stack[stack.length - 1];
      const classes = (token.match(/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i) || []).slice(1).find(Boolean)?.split(/\s+/) || [];
      const timeline = classes.includes('tl') || parent?.timeline;
      let scope = parent?.scope;
      if (scope?.role !== 'title' && (classes.includes('d-head') || classes.includes('first-written') || /^h[2-4]$/.test(tag))) scope = { role: 'title' };
      if (!scope && (classes.includes('chg') || (timeline && tag === 'li'))) scope = { role: 'entry' };
      stack.push({ tag, index, timeline, scope, ignore: parent?.ignore || ['head','title','svg'].includes(tag) || classes.includes('ico') || classes.includes('x') });
    } else if (!token.startsWith('<') && stack.length) {
      const el = stack[stack.length - 1], words = clean(token);
      if (el.ignore || !/[\p{L}\p{N}]/u.test(words)) continue;
      const group = el.scope || (el.body ||= { role: 'body' });
      if (group.id === undefined) {
        group.id = groups.length;
        group.label = words;
        groups.push(group);
        rules.push('[data-print-ink="' + group.id + '"]{color:' + colour(group.id) + '!important}');
      } else if (group.role === 'title') {
        group.label += ' ' + words;
      }
      if (!el.marked) {
        tokens[el.index] = tokens[el.index].replace(/>$/, ' data-print-ink="' + group.id + '">');
        el.marked = true;
      }
    }
  }
  return { html: tokens.join(''), css: '@media print{[data-print-ink]{-webkit-print-color-adjust:exact;print-color-adjust:exact}' + rules.join('') + '}', groups };
}

// PDF object order can change when a colour changes. Require exactly the same words and
// coordinates on every sheet, counting repetitions independently of the PDF drawing order.
function wordPositions(pdf) {
  const xml = execFileSync('pdftotext', ['-bbox', pdf, '-'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  return xml.split('<page ').slice(1).map((page) =>
    [...page.matchAll(/<word ([^>]+)>([\s\S]*?)<\/word>/g)].map((m) => m[1] + '>' + m[2]).sort().join('\n'));
}

function checkBoundaries(pdf, painted, groups, pages, margins) {
  const original = wordPositions(pdf), copy = wordPositions(painted);
  if (original.length !== copy.length || original.some((p, i) => p !== copy[i])) return false;
  const xml = execFileSync('pdftohtml', ['-xml', '-i', '-zoom', '1', '-noroundcoord', '-stdout', painted], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const colours = new Map(groups.map((g) => [colour(g.id), g]));
  const fonts = new Map(), found = new Map();
  for (const pg of xml.matchAll(/<page number="(\d+)"[^>]*>([\s\S]*?)<\/page>/g)) {
    const number = Number(pg[1]);
    for (const font of pg[2].matchAll(/<fontspec id="(\d+)"[^>]*? color="(#[\da-f]+)"/gi)) fonts.set(font[1], colours.get(readColour(font[2])));
    // Quartz may draw the next page's heading again beyond the current page's print clip.
    const top = margins.t * 72 / 25.4, bottom = pages[number - 1].size.height - margins.b * 72 / 25.4;
    for (const line of pg[2].matchAll(/<text top="([^"]+)"[^>]*? height="([^"]+)" font="(\d+)"[^>]*>([\s\S]*?)<\/text>/g)) {
      const centre = Number(line[1]) + Number(line[2]) / 2;
      const g = fonts.get(line[3]);
      if (!g || centre < top - 1 || centre > bottom + 1 || !line[4].replace(/<[^>]+>/g, '').trim()) continue;
      if (!found.has(g)) found.set(g, new Set());
      found.get(g).add(number);
    }
  }
  if (!found.size) {
    pages[0].reviews.push('the source marks could not be read; check heading and entry boundaries visually');
    return true;
  }
  // Hidden screen cards have no printed colour. Walk visible groups in source order: a badge
  // belongs to its step header, and another heading cannot satisfy the first-content requirement.
  let firstBodyPage;
  for (const g of [...groups].reverse()) {
    const sheets = found.get(g);
    if (!sheets) continue;
    const first = Math.min(...sheets);
    if (g.role === 'title') {
      for (const n of sheets) if (n < pages.length && n !== firstBodyPage) {
        pages[n - 1].problems.push('ends with the title “' + g.label + '” alone');
      }
    } else {
      firstBodyPage = first;
      if (g.role === 'entry' && sheets.size > 1) for (const n of sheets) {
        if (n < Math.max(...sheets)) pages[n - 1].problems.push('splits a dated change or decision entry across the page break');
      }
    }
  }
  return true;
}
module.exports = { markSource, checkBoundaries };
