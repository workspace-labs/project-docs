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
function markSource(html, { document = false, planner = false, it = false, itForm = false } = {}) {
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
      const tableHead = document && (tag === 'thead' || parent?.tableHead);
      let scope = parent?.scope;
      const mast = it && (classes.includes('it-mast') || parent?.mast);
      if (mast && classes.includes('it-brand')) scope = { role: 'mast' };
      if (itForm && classes.includes('it-sign')) scope = { role: 'form-sign' };
      if (document && !scope && classes.includes('document-credit')) scope = { role: 'credit' };
      if (planner && !scope && classes.includes('planner-atomic')) scope = { role: 'card' };
      if (document && !scope && tag === 'tr' && !tableHead) scope = { role: 'row' };
      const heading = document ? /^h[1-6]$/.test(tag) : /^h[2-4]$/.test(tag);
      if (scope?.role !== 'title' && (classes.includes('d-head') || classes.includes('first-written') || heading)) {
        const part = itForm && classes.find(name => name === 'it-notes-title' || name === 'it-tracking-title');
        scope = part ? { role: 'title', part } : { role: 'title' };
      }
      if (!scope && (classes.includes('chg') || (timeline && tag === 'li'))) scope = { role: 'entry' };
      stack.push({ tag, index, timeline, tableHead, scope, mast, ignore: parent?.ignore || ['head','title','svg'].includes(tag) || classes.includes('ico') || classes.includes('x') });
    } else if (!token.startsWith('<') && stack.length) {
      const el = stack[stack.length - 1], words = clean(token);
      if (el.ignore || !/[\p{L}\p{N}]/u.test(words)) continue;
      const group = el.scope || (el.body ||= { role: 'body' });
      if (group.id === undefined) {
        group.id = groups.length;
        group.label = words;
        groups.push(group);
        rules.push('[data-print-ink="' + group.id + '"]{color:' + colour(group.id) + '!important}');
      } else if (group.role === 'title' || group.role === 'credit') {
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

// Quartz can place letters of the Latin credit a fraction of a point apart on
// two otherwise identical print runs. All body boxes and the credit's vertical
// edges still match exactly. Allow one CSS pixel of horizontal difference there.
function creditBoxes(page) {
  const pattern = /^xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(WorkSpace|Labs)$/gm;
  const credits = [...page.matchAll(pattern)];
  const bottomTop = Math.max(...credits.map((word) => Number(word[2])));
  const footer = credits.filter((word) => Number(word[2]) === bottomTop).sort((a, b) => a[5].localeCompare(b[5]));
  if (footer.length !== 2 || footer[0][5] !== 'Labs' || footer[1][5] !== 'WorkSpace') return null;
  const body = page.split('\n').filter((word) => !footer.some((part) => part[0] === word)).join('\n');
  return { body, footer };
}

function sameWordPositions(original, copy, nativeDocument = false) {
  if (original.length !== copy.length) return false;
  return original.every((page, index) => {
    if (page === copy[index]) return true;
    if (!nativeDocument || index !== original.length - 1) return false;
    const before = creditBoxes(page), after = creditBoxes(copy[index]);
    return Boolean(before && after && before.body === after.body && before.footer.every((a, i) => {
      const b = after.footer[i];
      return a[2] === b[2] && a[4] === b[4] && Math.abs(a[1] - b[1]) <= 0.75 && Math.abs(a[3] - b[3]) <= 0.75;
    }));
  });
}

function checkBoundaries(pdf, painted, groups, pages, margins, { document = false, native = false, planner = false, it = false, itForm = false } = {}) {
  if (!sameWordPositions(wordPositions(pdf), wordPositions(painted), document && native)) return false;
  const xml = execFileSync('pdftohtml', ['-xml', '-i', '-zoom', '1', '-noroundcoord', '-stdout', painted], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const colours = new Map(groups.map((g) => [colour(g.id), g]));
  const fonts = new Map(), found = new Map(), creditLines = [];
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
      if (g.role === 'credit') creditLines.push({ number, nearFoot: centre >= bottom - 0.1 * (bottom - top) });
    }
  }
  if (!found.size) {
    pages[0].reviews.push(document
      ? 'the source marks could not be read; check headings, table rows and the credit visually'
      : 'the source marks could not be read; check heading and entry boundaries visually');
    return true;
  }
  if (document) checkDocument(groups, found, creditLines, pages, planner, it);
  if (it) checkIt(groups, found, pages, itForm);
  // Hidden screen cards have no printed colour. Walk visible groups in source order: a badge
  // belongs to its step header, and another heading cannot satisfy the first-content requirement.
  let firstBodyPage;
  for (const g of [...groups].reverse()) {
    const sheets = found.get(g);
    if (!sheets || g.role === 'credit') continue;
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

function checkDocument(groups, found, creditLines, pages, planner, it) {
  const credits = groups.filter((g) => g.role === 'credit');
  const last = pages[pages.length - 1];
  if (credits.length !== 1 || credits[0].label !== 'WorkSpace Labs') {
    last.problems.push('needs a single “WorkSpace Labs” credit');
  }
  if (planner) {
    for (const sheet of pages) {
      const onSheet = creditLines.filter(line => line.number === sheet.page);
      if (!onSheet.length) sheet.problems.push('is missing its planner footer credit');
      else if (onSheet.some(line => !line.nearFoot)) sheet.problems.push('has a planner credit above its footer');
    }
  } else {
    if (!creditLines.some((line) => line.number === last.page)) last.problems.push('is missing the last-page credit');
    else if (!it && !creditLines.filter((line) => line.number === last.page).every((line) => line.nearFoot)) {
      last.problems.push('has its credit above the foot of the last page');
    }
    for (const line of creditLines) {
      if (line.number !== last.page) pages[line.number - 1].problems.push('has a credit before the last page');
    }
  }
  for (const group of groups) {
    if (!['row', 'card', 'title'].includes(group.role)) continue;
    const sheets = found.get(group);
    if (!sheets) {
      const label = {row: 'table row starting with', card: 'planner card starting with', title: 'title'}[group.role];
      pages[0].reviews.push('could not locate the printed ' + label + ' “' + group.label + '”');
    }
    else if (group.role !== 'title' && sheets.size > 1) {
      const lastSheet = Math.max(...sheets);
      for (const sheet of sheets) if (sheet < lastSheet) pages[sheet - 1].problems.push(group.role === 'card' ? 'splits a planner card or date row across the page break' : 'splits a table row across the page break');
    }
  }
}
function checkIt(groups, found, pages, form) {
  const pagesOf = predicate => groups.filter(predicate).flatMap(group => [...(found.get(group) || [])]);
  const mast = pagesOf(group => group.role === 'mast');
  if (mast.length !== 1 || mast[0] !== 1) pages[0].problems.push('needs its WorkSpace Labs mast on the first sheet only');
  if (!form) return;

  const last = pages[pages.length - 1];
  const signatures = pagesOf(group => group.role === 'form-sign');
  const notes = pagesOf(group => group.part === 'it-notes-title');
  const tracking = pagesOf(group => group.part === 'it-tracking-title');
  if (signatures.length !== 1 || signatures[0] !== last.page ||
      notes.length !== 1 || notes[0] !== last.page || !tracking.includes(last.page)) {
    last.problems.push('must keep the form signatures, notes and request tracking together on the last page');
  }
}
module.exports = { markSource, checkBoundaries, sameWordPositions };
