'use strict';
const { esc, inline, renderBlocks, table } = require('./reader-markdown');
const { isRetiredRequirement } = require('./reader-inline');
const { language } = require('./reader-language');
const words = require('./prd-planner-words');
const { readPicture, drawPicture } = require('./prd-picture');

const field = /^\*\*([^*]+?)(?::\*\*|\*\*:)(?: +(.+))?$/u;
const developmentMark = /\s*\(([^()]*)\)(\.?)$/u;
const first = block => block?.t === 'item' && block.kids[0]?.t === 'para' ? block.kids[0].lines.join(' ') : '';
const label = t => '<span class="cap">' + esc(t) + '</span>';
const tag = (t, tone = '', development = false) => '<span class="pill ' + tone + '"' +
  (development ? ' data-development-mark dir="auto"' : '') + '><span>' + esc(t) + '</span></span>';
const heading = t => t ? '<h2>' + esc(t) + '</h2>' : '';
const box = (klass, content) => '<div class="box ' + klass + '">' + content + '</div>';
const note = content => '<div class="note"><div>' + content + '</div></div>';
const unit = (klass, content) => '<div class="unit ' + klass + '">' + content + '</div>';
const branch = '<svg class="sprig" aria-hidden="true" viewBox="0 0 68 32"><path fill="none" stroke="#7a8f6a" stroke-width="1.6" d="M2 26C20 26 40 22 64 8"/><g fill="#c8743a"><path d="M16 25c-1-7 3-11 8-12c1 6-2 10-8 12zM34 21c0-7 5-10 10-10c0 6-4 9-10 10z"/></g><g fill="#e0b25c"><path d="M25 24c1-5 5-8 9-8c0 5-4 8-9 8z" transform="translate(-2 4) rotate(55 28 20)"/><path d="M50 15c1-6 6-8 10-7c-1 5-5 8-10 7z"/></g></svg>';

function grid(items, columns = 2, extra = '') {
  const rows = [];
  for (let n = 0; n < items.length; n += columns) {
    const row = items.slice(n, n + columns);
    rows.push(unit('grid c' + row.length + ' ' + extra, row.join('')));
  }
  return rows.join('\n');
}
function calendar(iso, L) {
  const [y, m, d] = iso.split('-');
  const date = new Date(iso + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return null;
  return { y, d, month: L.months[Number(m) - 1] };
}

function layout(doc, lang, name) {
  const L = words[lang], ar = lang === 'ar';
  const picture = readPicture(doc, L);
  const approved = /^(?:v|الإصدار )(\d+) · (?:Approved|معتمد) (\d{4}-\d{2}-\d{2})(?: (.+))?$/u.exec(doc.version);
  const date = approved && calendar(approved[2], L);
  const stamp = date ? '<span class="italic">' + L.version + ' <bdi>' + approved[1] + '</bdi></span> <u>' +
    (ar ? date.month : date.month.toLowerCase()) + '</u> <bdi dir="ltr">' + date.d + ' | ' + date.y + '</bdi>' : esc(doc.version);

  const isolateDates = html => ar ? html.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '<bdi dir="ltr">$&</bdi>') : html;
  function format(text) {
    let html = inline(text).replace(/<span class="tbd">([^<]*)<\/span>/g, '$1');
    if (language[lang].tbd.test(text)) {
      html = html.replace(/^(?:<strong>)?([^<]+?):(?:<\/strong>)?/u, '<span class="tbd">$1:</span>');
    }
    // Fixed-form list labels keep their identity in a plain, historical section too.
    const fixed = [...L.people, ...L.riskLabels, L.dates, L.budget];
    html = html.replace(/^<strong>([^<>]+)<\/strong>(:?)/u, (original, word, colon) => {
      const key = word.replace(/:$/, '');
      return /^M[1-9]\d*\.$/.test(word) || ((colon || key !== word) && fixed.includes(key))
        ? '<b>' + word + '</b>' + colon : original;
    });
    return isolateDates(html);
  }
  function plain(blocks) {
    const history = t => /^(?:Changed|تغيّر في) \d{4}-\d{2}-\d{2}:/u.test(t)
      ? '<p class="change">' + isolateDates(esc(t)) + '</p>' : '<p>' + format(t) + '</p>';
    // The shared reader escapes table cells literally. Apply PRD emphasis only
    // to authored bold in those cells, passing their text through the same escaper.
    const entity = {'&lt;':'<', '&gt;':'>', '&amp;':'&', '&quot;':'"'};
    return renderBlocks(blocks, format, history)
      .replace(/<(td|th)>([^<]*\*\*[^<]*)<\/\1>/g, (_, cell, value) =>
        '<' + cell + '>' + format(value.replace(/&(?:lt|gt|amp|quot);/g, e => entity[e])) + '</' + cell + '>')
      .replace(/<td>([+−-]?\p{Nd}+(?:[.,٫٬]\p{Nd}+)*)<\/td>/gu, '<td class="numeric">$1</td>');
  }
  function ordinary(s) {
    return s.blocks.map((b, i) => unit('plain', (i === 0 ? heading(s.title) : '') + box('', plain([b])))).join('') ||
      unit('plain', heading(s.title));
  }
  function rows(s, style, names) {
    return s.blocks.map(b => {
      const text = first(b), f = field.exec(text);
      if (!text || b.kids.length !== 1 || /^(?:Changed \d|تغيّر في \d|~~)/u.test(text) || language[lang].tbd.test(text))
        return box('plain', plain([b]));
      if (f && (!names || names.includes(f[1])))
        return '<div class="' + style + '">' + label(f[1] + ':') + format(f[2] || '') + '</div>';
      return '<div class="' + style + '">' + format(text) + '</div>';
    }).join('');
  }
  function reqCard(b) {
    const m = /^[-+*]$/.test(b.marker) && /^\*\*(M([1-9]\d*)\.)\*\* +(.+)/u.exec(first(b));
    const check = first(b.kids?.[1]);
    if (!m || !/^[-+*]$/.test(b.kids[1]?.marker) || !check.startsWith(L.check + ' ')) return '';
    const mark = developmentMark.exec(m[3]);
    const markWord = mark && Object.hasOwn(words.developmentMarks, mark[1]) ? words.developmentMarks[mark[1]] : '';
    const sentence = markWord ? m[3].slice(0, mark.index) : m[3];
    if (markWord && (!sentence || sentence.startsWith('~~') || language[lang].tbd.test(sentence))) return '';
    const development = markWord ? tag(markWord, '', true) : '';
    const links = picture?.requirements.get('M' + m[2]);
    const tags = links?.users.map(g => tag(g.label, picture.users.indexOf(g) % 2 ? 'terra' : '')).join('') || '';
    const waits = links?.services.some(s => s.waiting) ? '<span class="wait-tag">' + L.waitTag + '</span>' : '';
    const checkBlock = b.kids[1];
    return box('requirement planner-atomic', '<div class="chip">' + L.mustChip + '<b dir="ltr">' +
      m[2].padStart(2, '0') + '</b><small dir="ltr">' + m[1] + '</small></div><div class="req-body">' + tags + waits + development +
      '<p class="rq">' + format(sentence + (markWord ? mark[2] : '')) + '</p><div class="leaf check">' + label(L.checkTitle) +
      ' ' + format(check.slice(L.check.length + 1)) + '</div>' +
      plain(checkBlock.kids.slice(1)) + plain(b.kids.slice(2)) + '</div>');
  }
  function crossed(s, star) {
    const mark = star ? '<svg width="1em" height="1em" viewBox="0 0 20 20"><polygon fill="currentColor" points="10,1 12.7,7 19.4,7.8 14.4,12.2 15.8,19 10,15.4 4.2,19 5.6,12.2 0.6,7.8 7.3,7"/></svg>' : '×';
    return heading(s.title) + s.blocks.map(b => first(b) && b.kids.length === 1 ?
      '<div class="crossed"><i aria-hidden="true">' + mark + '</i><span>' + format(first(b)) + '</span></div>' :
      box('plain', plain([b]))).join('');
  }
  function requirements(s, exclusions) {
    let cards = [], html = '';
    for (const b of s?.blocks || []) {
      const card = reqCard(b);
      if (card) cards.push(card);
      else {
        html += grid(cards) + unit('plain', box('', plain([b])));
        cards = [];
      }
    }
    if (exclusions) cards.push('<div class="cross-list">' + exclusions + '</div>');
    return html + grid(cards);
  }
  function dates(s) {
    const dates = [unit('section-start', heading(s.title))], budget = [];
    let sawBudget = false;
    for (const b of s.blocks) {
      const f = field.exec(first(b));
      if (!f || ![L.budget, L.dates].includes(f[1])) {
        const fallback = box('plain', plain([b]));
        if (sawBudget) budget.push(fallback);
        else dates.push(unit('plain', fallback));
        continue;
      }
      if (sawBudget && f[1] === L.dates) return { dates: ordinary(s), budget: '' };
      if (f[1] === L.budget) {
        sawBudget = true;
        budget.push(box('budget', label(L.budget + ':') + format(f[2] || '') + plain(b.kids.slice(1))));
        continue;
      }
      const dated = [], extra = [];
      for (const item of b.kids.slice(1)) {
        const match = /^([^:]+): (\d{4}-\d{2}-\d{2}) \(([^()]+)\)\.$/u.exec(first(item));
        const day = match && item.marker === '-' && item.kids.length === 1 && item.kids[0].lines.length === 1 &&
          [L.fixed, L.movable].includes(match[3]) && calendar(match[2], L);
        if (!day) { extra.push(unit('date-plain', plain([item]))); continue; }
        dated.push(unit('date-row planner-atomic', '<div class="chip">' + (ar ? day.month : day.month.slice(0, 3)) +
          '<b dir="ltr">' + day.d + '</b></div><div class="date-status">' +
          tag(match[3] === L.fixed ? L.fixedTag : L.moveTag, match[3] === L.fixed ? 'terra' : 'grey') +
          '</div><div>' + format(match[1]) + '<small><bdi dir="ltr">' + match[2] + '</bdi></small></div>'));
      }
      dates.push(unit('section-start', label(f[1] + ':') + format(f[2] || '')), ...dated, ...extra);
    }
    return { dates: dates.join(''), budget: budget.join('') };
  }
  function outcomes(s) {
    return grid(s.blocks.map(b => {
      const text = first(b) || (b.t === 'para' && !table(b.lines) ? b.lines.join(' ') : '');
      if (!text || (b.t === 'item' && b.kids.length !== 1)) return box('plain', plain([b]));
      const html = format(text), marks = [...html.matchAll(/<strong>([\s\S]*?)<\/strong>/g)].map(m => m[1]);
      return box('outcome planner-atomic', (marks.length ? '<div class="big-line">' + marks.join(' ') + '</div>' : '') + html);
    }), 3);
  }
  function approval() {
    if (!approved) return '';
    return unit('approval planner-atomic', heading(L.approval) + '<div class="approval-row"><div>' + tag(L.approved, 'terra') +
      ' ' + esc(approved[3] || '') + '</div><div>' + label(L.version) + '<bdi>' + approved[1] +
      '</bdi></div><div>' + label(L.date) + '<bdi dir="ltr">' + approved[2] + '</bdi></div></div><p class="signed-stamp">' + isolateDates(esc(doc.version)) + '</p>');
  }

  const order = ['lead','picture','why','who','today','after','decides','must','excluded','later','risks','proof','terms'];
  const keys = doc.sections.map(s => order.find(k => L[k] === s.title));
  const by = Object.fromEntries(doc.sections.map((s, i) => [keys[i], s]));
  const canonical = keys.every((k, i) => k && (!i || order.indexOf(k) > order.indexOf(keys[i - 1])));
  function part(title, sub, content, kind, firstPage = false) {
    if (!content && !firstPage) return '';
    return '<section class="planner-part ' + kind + '"><header class="part-heading"><div><h1>' + esc(title) +
      (firstPage ? ' ' + branch : '') + '</h1><span class="italic">' + esc(sub) + '</span></div><div class="stamp">' +
      stamp + '</div></header>' + content + '</section>';
  }
  const pictureHtml = () => unit('picture-unit', heading(L.picture) + drawPicture(picture, L, ar));
  let content;
  if (!canonical) {
    // Imported documents may insert, repeat or rearrange sections. Walk their original sequence.
    function originalSection(s) {
      if (s.title === L.picture) return pictureHtml();
      if (s.title === L.must) return unit('section-start', heading(s.title)) + requirements(s, '');
      if (s.title === L.proof) return unit('section-start', heading(s.title)) + outcomes(s);
      if (s.title === L.terms) {
        const terms = dates(s);
        return terms.dates + (terms.budget ? unit('', terms.budget) : '');
      }
      return ordinary(s);
    }
    content = part(name, L.document, doc.sections.map(originalSection).join('') + approval(), 'legacy', true);
  } else {
    const overview = [];
    if (by.lead) overview.push(unit('lead', box('', label(L.lead) + plain(by.lead.blocks))));
    if (picture) overview.push(pictureHtml());
    const intro = [];
    if (by.why) intro.push('<div>' + heading(L.why) + note(plain(by.why.blocks)) + '</div>');
    if (by.who) intro.push('<div>' + heading(L.who) + rows(by.who, 'leaf') + '</div>');
    overview.push(grid(intro));
    const exclusions = (by.excluded ? crossed(by.excluded, false) : '') + (by.later ? crossed(by.later, true) : '');
    const workflow = ['today','after'].filter(k => by[k]).map(k => box('workflow', tag(L[k], k === 'today' ? 'grey' : '') +
      rows(by[k], k === 'today' ? 'leaf dot' : 'leaf')));
    const checks = by.must?.blocks.filter(b => !isRetiredRequirement(first(b)) &&
      first(b.kids?.[1]).startsWith(L.check + ' ')).length || 0;
    const checkCount = ar ? 'عدد الفحوص: ' + checks : checks + (checks === 1 ? ' check' : ' checks');
    const terms = by.terms ? dates(by.terms) : { dates: '', budget: '' };
    const people = [];
    if (by.decides) people.push('<div>' + heading(L.decides) + rows(by.decides, 'leaf', L.people) + '</div>');
    const notes = (by.risks ? heading(L.risks) + note(rows(by.risks, 'risk', L.riskLabels)) : '') + terms.budget;
    if (notes) people.push('<div>' + notes + '</div>');
    content = part(name, L.document, overview.join(''), 'overview', true) +
      part(by.must?.title || L.excluded, checkCount, requirements(by.must, exclusions) || (by.must ? unit('section-start', heading(L.must)) : ''), 'requirements') +
      part(L.beforeAfter, ar ? 'سير العمل والمواعيد' : 'Workflow and dates', grid(workflow) + terms.dates, 'workflow-part') +
      part(L.evidence, by.proof?.title || L.document, (by.proof ? outcomes(by.proof) : '') + grid(people, 2, 'decisions') + approval(), 'proof-part');
  }
  return '<main class="project-document planner" data-document-name="' + L.document + '">' + content +
    '<footer class="document-credit" dir="ltr">WorkSpace Labs</footer></main>';
}
module.exports = { layout };
