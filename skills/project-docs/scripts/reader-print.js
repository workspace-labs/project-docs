'use strict';

const { itemText, groupHeadings } = require('./reader-fields');
const { headings } = require('./reader-trd-model');
const { isChange, hasHistory } = require('./reader-change');
const { designCell } = require('./reader-design');
const { costSummary } = require('./reader-trd-cost');
const { figure } = require('./reader-trd-figure');
const { isIncidentSequence } = require('./reader-sections');
const { inlineText } = require('./reader-markdown');
const { headingLabel } = require('./reader-language');

// Every paper item is admitted whole. A row uses as many lines as its tallest
// cell; figures, cards and sidebars have separate allocations on the A4 sheet.
function plain(value) {
  return inlineText(value ?? '').replace(/\s+/gu, ' ').trim();
}
function visible(html) {
  return html.replace(/<[^>]*>/gu, ' ').replace(/&(?:lt|gt|amp|quot);/gu, 'x').trim();
}
function lineUnits(value, width) {
  // Reserve extra room for wide characters and for a word moving to a new line.
  const units = Array.from(String(value).replace(/\s+/gu, ' ').trim(), c => /[MW@%\u2e80-\uffef\u{10000}-\u{10ffff}]/u.test(c) ? 2 : 1);
  return Math.max(1, Math.ceil(units.reduce((sum, n) => sum + n, 0) / width));
}
function budget(items, maxItems, maxLines, cost) {
  let left = maxLines;
  const kept = [];
  for (const item of items) {
    const lines = cost(item);
    if (kept.length >= maxItems || lines > left) continue;
    kept.push(item);
    left -= lines;
  }
  return { kept, missing: items.length - kept.length };
}

function renderPrint(doc, ctx, { name, project, lead, body, extras }) {
  const { ar, esc } = ctx;
  // Engineering labels are English on both pages; full sentences (ending in a stop) stay in the page's language.
  const tr = (en, arabic) => ar && /[.:]$/u.test(en) ? arabic : en;
  const text = value => esc(plain(value));
  const used = new Set();
  const find = (...titles) => doc.sections.find(s => titles.includes(s.title));
  const omitted = n => n > 0 ? '<small class="print-more" dir="ltr">' + tr(n + ' more in the source', n + ' إضافية في المصدر') + '</small>' : '';
  const label = (value, width, fallback) => lineUnits(value, width) <= 2 ? text(value) : esc(fallback) + omitted(1);
  function panel(title, html) {
    return '<section class="print-card"><h3>' + label(headingLabel(title), 32, tr('Section','القسم')) + '</h3>' + html + '</section>';
  }
  function tableHtml(header, rows, widths) {
    if (!rows.length) return '';
    const col = widths.map(n => '<col style="width:' + n + '%">').join('');
    return '<table><colgroup>' + col + '</colgroup><thead><tr>' + header.map(h => '<th>' + h + '</th>').join('')
      + '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('')
      + '</tbody></table>';
  }
  function equalWidths(header) { return header.map(() => 100 / header.length); }
  // Reserve the same space for a note whatever its words. CSS uses the
  // actual printed font to show that whole note or its single omission count.
  const note = value => '<span class="paper-note"><span class="note-spare">'
    + omitted(1) + '</span><span class="note-text">' + esc(value) + '</span></span>';
  function cellLines(cell, width) {
    let notes = 0;
    const prose = cell.replace(/<span class="paper-note">[\s\S]*?<\/span><\/span>/gu, () => { notes++; return ''; });
    return lineUnits(visible(prose), width) + notes * 4;
  }
  function rowLines(row, widths, width) {
    return Math.max(...row.map((cell,i) => cellLines(cell, Math.max(1, Math.floor(width * widths[i] / 100) - 2))));
  }
  // Keep a list item's direct history with its own paragraph. Other nested
  // details and source table rows keep their own places and omission counts.
  function entries(blocks) {
    const result = [];
    function visit(b, owner) {
      if (b.t === 'item') {
        const [first, ...rest] = b.kids;
        const parent = first && visit(first, owner);
        rest.forEach(child => visit(child, parent));
        return;
      }
      if (b.kids) { b.kids.forEach(child => visit(child)); return; }
      if (b.t === 'para') {
        const t = ctx.table?.(b.lines);
        if (t) {
          if (!t.rows.length) result.push({sourceOnly:true});
          t.rows.forEach(row => result.push({ t, row:row.map(esc) }));
          return;
        }
        const value = b.lines.join(' ');
        if (owner && isChange(value)) { owner.notes.push(value); return; }
        const item = {value, notes:[], history:isChange(value)};
        result.push(item);
        return item;
      }
      if (b.t === 'heading') result.push({ value:b.text });
      else if (b.raw) result.push({ sourceOnly:true });
    }
    blocks.forEach(b => visit(b));
    return result;
  }
  const sourceCountOf = blocks => entries(blocks).reduce((sum, item) => sum + 1 + (item.notes?.length || 0), 0);
  function historyDetails(blocks) {
    let html = '', count = 0;
    for (const item of entries(blocks)) {
      if (item.history) { html += note(item.value); count++; }
      else if (item.notes?.length) {
        html += '<p>' + esc(item.value) + '</p>' + item.notes.map(note).join('');
        count += 1 + item.notes.length;
      }
    }
    return { html, count };
  }
  const hasTable = blocks => blocks.some(b => (b.t === 'para' && ctx.table?.(b.lines)) || (b.kids && hasTable(b.kids)));
  const sourceTable = tr('See the table in the source.', 'راجع الجدول في المصدر.');
  function card(section, maxEntries = 2, width = 43, maxLines = 5) {
    if (!section) return '';
    used.add(section);
    const items = entries(section.blocks);
    let remaining = maxLines, count = 0, shown = 0, activeTable = null, rows = [], html = '';
    function flush() {
      if (activeTable) html += tableHtml(activeTable.head.map(esc), rows, equalWidths(activeTable.head));
      activeTable = null;
      rows = [];
    }
    for (const item of items) {
      if (count >= maxEntries || item.sourceOnly) continue;
      const t = item.t;
      if (t && (t.head.length > 5 || t.head.length > width / 6)) continue;
      const widths = t && equalWidths(t.head);
      const headerLines = t && t !== activeTable ? rowLines(t.head.map(esc), widths, width) + 1 : 0;
      const cost = t ? headerLines + rowLines(item.row, widths, width) + 1
        : (item.history ? 4 : lineUnits(item.value, width)) + 4 * (item.notes?.length || 0);
      if (cost > remaining) continue;
      remaining -= cost;
      count++;
      shown += 1 + (item.notes?.length || 0);
      if (activeTable !== t) flush();
      if (t) { activeTable = t; rows.push(item.row); }
      else html += (item.history ? note(item.value) : '<p>' + text(item.value) + '</p>') + (item.notes || []).map(note).join('');
    }
    flush();
    return panel(section.title, html + omitted(sourceCountOf(section.blocks) - shown));
  }
  function grid(cards) { return '<div class="print-grid">' + cards.join('') + '</div>'; }
  function tabulate(title, header, rows, limit, maxLines, widths = equalWidths(header), missing = kept => rows.length - kept.length) {
    const headerHtml = header.map(esc);
    if (!rows.length && !missing([])) return '';
    if (header.length > 6 || rowLines(headerHtml, widths, 91) > 2) return panel(title, omitted(missing([])));
    const selection = budget(rows, limit, maxLines, row => rowLines(row, widths, 91) + 1);
    return panel(title, tableHtml(headerHtml, selection.kept, widths) + omitted(missing(selection.kept)));
  }
  function tableAt(section, heading) {
    for (const b of section?.blocks || []) {
      const t = b.t === 'para' && ctx.table(b.lines);
      if (t && t.head.includes(heading)) return t;
    }
    return null;
  }
  let rail = '', main = '';
  if (doc.id === 'trd') {
    const { sections, conflicts } = doc.trd;
    const parts = ['screen','brain','data','host','services','ai'];
    const tableInDiagram = parts.some(key => sections[key] && hasTable(sections[key].blocks));
    const drawing = figure(sections, ctx, {paper:true, modelOnly:tableInDiagram});
    main += drawing || (body.startsWith('<figure class="trd-figure">') ? omitted(1) : '');
    const widths = [19,37,44];
    const rows = [], represented = new Map();
    let sourceEntries = 0;
    for (const key of parts) {
      const s = sections[key];
      if (!s) continue;
      for (const part of doc.sections.filter(section => headings[key].includes(section.title))) {
        used.add(part);
        sourceEntries += sourceCountOf(part.blocks);
      }
      if (conflicts.has(key)) {
        rows.push([text(headingLabel(s.title)), tr('See the competing statements in the source.', 'راجع الأقوال المتعارضة في المصدر.'), '']);
        continue;
      }
      if (hasTable(s.blocks)) {
        rows.push([text(headingLabel(s.title)), sourceTable, '']);
        continue;
      }
      const selected = (key === 'host' && sections.hostEntry) || (key === 'ai' && sections.modelEntry);
      if (key === 'host' && s.blocks.length > 1 && !selected) {
        rows.push([esc(headingLabel(s.title)), tr('See deployment alternatives in the source.', 'راجع بدائل الاستضافة في المصدر.'), '']);
        continue;
      }
      const first = selected || s.blocks[0];
      const items = key === 'services' ? s.blocks : first ? [first] : [];
      for (const b of items) {
        const state = sections.states.get(b);
        if (!state) continue;
        const { choice, why } = state;
        const details = historyDetails(b.kids.slice(1));
        const row = [esc(headingLabel(s.title)), esc(choice), esc(why) + details.html];
        rows.push(row);
        represented.set(row, 1 + details.count);
      }
    }
    main += tabulate(tr('What it is built with', 'ممّ يتكوّن المشروع'), [tr('Part','الجزء'),tr('Choice','الاختيار'),tr('Why','السبب')], rows, 7, 18, widths,
      kept => sourceEntries - kept.reduce((sum, row) => sum + (represented.get(row) || 0), 0));
    main += grid([card(find(...headings.rules), 2, 42, 3), card(find(...headings.work), 2, 42, 3)]);
    const cost = find(...headings.cost);
    if (cost && hasTable(cost.blocks)) rail += card(cost, 2, 29, 5);
    else if (cost) {
      used.add(cost);
      const summary = costSummary(cost, conflicts.has('cost'));
      const total = summary && itemText(summary);
      const showTotal = total && lineUnits(total, 29) <= 6;
      const details = historyDetails(showTotal ? summary.kids.slice(1) : []);
      const missing = sourceCountOf(cost.blocks) - (showTotal ? 1 + details.count : 0);
      rail += panel(cost.title, (showTotal ? '<p>' + text(total) + '</p>' : '') + details.html + omitted(missing));
    }
    rail += card(find(...headings.code), 3, 27, 4);
  } else if (doc.id === 'plan') {
    const section = find('Steps','الخطوات');
    const steps = doc.steps || [];
    if (section && steps.length && !hasTable(section.blocks)) {
      used.add(section);
      const states = ar ? { done:'تمّت', check:'بانتظار فحصك', todo:'لم تبدأ', blocked:'بانتظار حسم قرار' }
        : { done:'Done', check:'Waiting for your check', todo:'Not started', blocked:'Waiting for a TBD' };
      const { groups } = groupHeadings(section.blocks);
      const counts = new Map();
      const statusLabel = ar ? '**الحالة:**' : '**Status:**'; // matches the source field, in its own language
      const rows = steps.map((s, index) => {
        const fields = groups[index].blocks;
        const details = historyDetails(fields);
        const row = [text(s.n), esc(s.title) + details.html, esc(states[s.state])];
        // The state column covers a plain status. A date or condition remains
        // in the source; a status printed beside its notes is already counted.
        const statusInColumnOnly = !s.when && fields.some(field => itemText(field).startsWith(statusLabel) && !hasHistory(field));
        counts.set(row, 1 + details.count + Number(statusInColumnOnly));
        return row;
      });
      main = tabulate(section.title, [tr('Step','الخطوة'),tr('What','المهمة'),tr('Status','الحالة')],
        rows, 16, 29, [10,62,28], kept => sourceCountOf(section.blocks) - kept.reduce((sum, row) => sum + counts.get(row), 0));
      rail += panel(tr('Step status','حالات الخطوات'), '<dl>' + Object.entries(states).map(([state, label]) =>
        '<div><dt>' + label + '</dt><dd>' + steps.filter(s => s.state === state).length + '</dd></div>').join('') + '</dl>');
    }
  } else if (doc.id === 'prd') {
    const must = find('What it must do', 'ما يجب أن يفعله');
    const rows = (must?.blocks || []).map(b => {
      const m = /^\*{0,2}(M\d+\.)\*{0,2}\s+(.+)$/u.exec(itemText(b));
      if (!m) return null;
      return [esc(m[1]), esc(m[2]), ctx.renderBlocks(b.kids.slice(1), esc, note)];
    });
    if (must && hasTable(must.blocks)) main += card(must, 4, 85, 8);
    else if (must && rows.length && rows.every(Boolean)) {
      used.add(must);
      main += tabulate(must.title, [tr('M number','رقم البند'),tr('What','المطلب'),tr('Check','الفحص')], rows, 6, 25, [13,43,44]);
    }
    main += grid([card(find('What it is','ما هو'), 1, 43, 5), card(find("Who it's for",'لمن'), 2, 43, 4),
      card(find('Who decides','من يقرر'), 2, 43, 4), card(find('Assumptions and risks','الافتراضات والمخاطر'), 2, 43, 4)]);
  } else if (doc.id === 'design') {
    for (const [en, arTitle, col] of [['Colors','الألوان',tr('Color','اللون')],['Fonts','الخطوط',tr('Font','الخط')]]) {
      const s = find(en, arTitle), t = tableAt(s, col);
      if (!t) continue;
      used.add(s);
      const rows = t.rows.map(row => row.map((value, i) =>
        t.head[i] === col ? designCell(value, en === 'Colors' ? 'color' : 'font', ctx) : esc(value)));
      main += tabulate(s.title, t.head, rows, en === 'Colors' ? 7 : 3, en === 'Colors' ? 15 : 8, equalWidths(t.head),
        kept => sourceCountOf(s.blocks) - kept.length);
    }
    main += grid([card(find('The feel','الإحساس'), 1, 43, 4),card(find('Shapes and spacing','الأشكال والمسافات'),2,43,4)]);
  } else if (doc.id === 'data') {
    const s = find('Sheets','الجداول');
    if (s) {
      const diagram = /^<figure class="schema-figure">[\s\S]*?<\/figure>/.exec(body)?.[0];
      const bounds = diagram && /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(diagram);
      const key = diagram?.match(/<figcaption>([\s\S]*?)<\/figcaption>/u)?.[1] || '';
      if (bounds && Number(bounds[1]) <= 1100 && Number(bounds[2]) <= 550
          && lineUnits(visible(key), 50) <= 9 && (key.match(/<(?:li|div)>/gu) || []).length <= 10) {
        used.add(s);
        // The drawing names the sheets. Their complete column records and notes stay in the source.
        main += diagram + omitted(sourceCountOf(s.blocks) - groupHeadings(s.blocks).groups.length);
      } else main += card(s, 8, 91, 27);
    }
    rail += (extras.match(/^<dl class="reader-facts">[\s\S]*?<\/dl>/u) || [''])[0];
    rail += card(find('What it saves','ما يحفظه'),2,27,5) + card(find('How the sheets link','كيف ترتبط الجداول'),2,27,5);
  } else if (doc.id === 'security') {
    const incident = find('If something goes wrong','إذا حدث خطأ');
    if (incident) {
      used.add(incident);
      if (entries(incident.blocks).some(i => i.t || i.sourceOnly || i.notes?.length || i.history)) main += card(incident, 3, 85, 6);
      else {
        const items = incident.blocks.map(itemText);
        if (items.some(i => !i)) main += card(incident, 3, 85, 6);
        else {
          const {kept, missing} = budget(items, 3, 13, value => lineUnits(value, 28));
          const list = !missing && isIncidentSequence(incident.blocks, ar) ? 'ol' : 'ul';
          main += panel(incident.title, '<' + list + ' class="print-response">' + kept.map(line => '<li>' + text(line) + '</li>').join('')
            + '</' + list + '>' + omitted(sourceCountOf(incident.blocks) - kept.length));
        }
      }
    }
    const privacy = find('Personal data','البيانات الشخصية');
    const privacyTable = privacy && entries(privacy.blocks).some(i => i.t);
    if (privacyTable) main += card(privacy, 4, 91, 10);
    main += grid([card(find('Who can get in','من يستطيع الدخول')), privacyTable ? '' : card(privacy),
      card(find('Outside services','الخدمات الخارجية')), card(find('Work rules','قواعد العمل'))]);
    rail += (extras.match(/^<dl class="reader-facts">[\s\S]*?<\/dl>/u) || [''])[0];
  } else if (doc.id === 'handover') {
    rail += card(find('Who receives it','من يستلمه'), 2, 27, 6);
    main += grid(doc.sections.filter(s => !used.has(s)).slice(0,6).map(s => card(s)));
  }
  if (!main.trim() || main === '<div class="print-grid"></div>') main = grid(doc.sections.filter(s => !used.has(s)).slice(0,6).map(s => card(s)));
  const unfeatured = doc.sections.filter(s => !used.has(s));
  const remainingSections = unfeatured.filter(s => s.title);
  const reference = tr('Full text, decisions and change history', 'النص الكامل والقرارات وسجلّ التغييرات');
  const fullSource = '<bdi>docs/read.html#' + doc.id + '</bdi> · <bdi>' + doc.file + '</bdi>';
  const other = budget(remainingSections, 6, 6, s => lineUnits(s.title, 22));
  const remainingDetails = unfeatured.reduce((n, s) => n + sourceCountOf(s.blocks), 0);
  const remaining = remainingSections.length || remainingDetails ? '<p>' + tr('Other sections','أقسام أخرى') + ' · '
    + other.kept.map(s => text(s.title)).join(' · ') + omitted(other.missing)
    + (remainingDetails ? ' · ' + tr('Document details','تفاصيل الوثيقة') + omitted(remainingDetails) : '') + '</p>' : '';
  const open = budget(doc.openItems, 3, 8, item => lineUnits(item.text, 27));
  const decisions = open.kept.map(item => '<li>' + esc(item.text) + '</li>').join('');
  const meta = (key, value) => '<div><dt>' + key + '</dt><dd>' + value + '</dd></div>';
  const shortValue = value => lineUnits(value, 16) <= 2 ? text(value) : omitted(1);
  const fileLabel = '<bdi>' + doc.file.split('/').map(text).join('/<wbr>') + '</bdi>';
  // The browser measures the preferred layout with its actual fonts. If the
  // complete pair of columns cannot fit above the footer, the page shows a
  // bounded section index instead. Its counts refer to whole source entries.
  const indexed = budget(doc.sections.filter(s => s.title), 6, 6, s => lineUnits(s.title, 28));
  const metaBox = '<dl class="print-meta">' + meta(tr('Project','المشروع'),shortValue(project))
    + meta(tr('File','الملف'),fileLabel) + meta(tr('Version','الإصدار'),shortValue(doc.version))
    + meta(tr('Open items','مسائل مفتوحة'),text(doc.openItems.length)) + '</dl>';
  const railHeader = '<header><small>' + tr('Print overview','ملخّص للطباعة') + '</small><h3>' + esc(name) + '</h3></header>';
  const sourceCount = doc.sections.reduce((count, s) => count + sourceCountOf(s.blocks), 0);
  const index = '<div class="print-index"><div class="index-body"><header><h2>' + esc(name) + '</h2><p>' + esc(lead)
    + '</p></header><section><h3>' + tr('Sections in the source','الأقسام في المصدر') + '</h3><ul>'
    + indexed.kept.map(s => '<li>' + text(s.title) + '</li>').join('') + '</ul>' + omitted(indexed.missing)
    + '</section><p>' + tr('Document details','تفاصيل الوثيقة') + omitted(sourceCount)
    + '</p></div><aside class="index-rail">' + railHeader + metaBox + '</aside></div>';
  return '<div class="print-sheet"><div class="print-fit"><div class="print-spare">' + index
    + '</div><div class="print-columns"><div class="print-main"><header><h2>' + label(doc.title || name, 40, name)
    + '</h2><p>' + esc(lead) + '</p></header>' + main + '</div><aside class="print-rail">' + railHeader + metaBox + rail
    + (doc.openItems.length ? panel(tr('Still to decide','ما بقي للحسم'),'<ol>' + decisions + '</ol>' + omitted(open.missing)) : '')
    + '</aside>' + (remaining ? '<div class="print-related">' + remaining + '</div>' : '')
    + '</div></div><footer><p>' + reference + ' · ' + fullSource + '</p></footer></div>';
}

module.exports = { renderPrint };
