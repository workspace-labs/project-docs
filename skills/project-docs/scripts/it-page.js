'use strict';
// Source rules and HTML for the IT brief and the form sent before the interview.
const fs = require('node:fs');
const path = require('node:path');
const { esc, inline, inlineText, table, renderBlocks } = require('./reader-markdown');

const itLabels = {
  en: {
    name: 'IT document', formName: 'Questions for IT',
    title: ['What the build needs', 'from IT.'],
    formTitle: ['Questions', 'for IT.'],
    project: 'Project', company: 'Company', version: 'Version',
    approved: 'Approved by', answered: 'Answered by', date: 'Date',
    glance: 'At a glance', answers: 'What IT told us', questions: 'The questions',
    tracking: 'Request tracking', open: 'Still open', openBadge: 'Open', when: 'Decided when',
    approval: 'Approval', notes: 'Anything else IT wants us to know',
    columns: ['What we need', 'Why', 'Who in IT', 'Asked on', 'Received on', 'Status'],
    statuses: ['waiting', 'received', 'refused'],
    instructions: ['Please answer each question in one line.',
      'Skip any question that does not apply, and write "not decided yet" when there is no answer today.'],
  },
  ar: {
    name: 'وثيقة تقنية المعلومات', formName: 'أسئلة لتقنية المعلومات',
    title: ['ما يحتاجه المشروع', 'من تقنية المعلومات.'],
    formTitle: ['أسئلة', 'لتقنية المعلومات.'],
    project: 'المشروع', company: 'الشركة', version: 'الإصدار',
    approved: 'اعتمده', answered: 'أجاب عنه', date: 'التاريخ',
    glance: 'نظرة سريعة', answers: 'ما أخبرتنا به تقنية المعلومات', questions: 'الأسئلة',
    tracking: 'متابعة الطلبات', open: 'ما زال مفتوحًا', openBadge: 'مفتوح', when: 'يُحسم عندما',
    approval: 'الاعتماد', notes: 'أي معلومات أخرى تودّ تقنية المعلومات إبلاغنا بها',
    columns: ['ما نحتاجه', 'السبب', 'المسؤول في تقنية المعلومات', 'تاريخ الطلب', 'تاريخ الاستلام', 'الحالة'],
    statuses: ['قيد الانتظار', 'تم الاستلام', 'مرفوض'],
    instructions: ['يرجى الإجابة عن كل سؤال في سطر واحد.',
      'اترك أي سؤال لا ينطبق، واكتب «لم يُحسم بعد» إذا لم تتوفر إجابة اليوم.'],
  },
};

const dash = '—';
const boldLine = /^\*\*(.+?)\*\*(?:\s+([\s\S]+))?$/u;
const questionLine = /^\*\*(.+?[?؟])\s*\*\*(?:\s+([\s\S]+))?$/u;
const guidance = /(?:Keep (?:\*\*)?one list of waiting times(?:\*\*)? here\.|Ask this once here and reuse the answer in the Handover\.)/gu;
const text = value => esc(inlineText(value).trim());

function itemText(block) {
  const first = block?.t === 'item' && /^[-+*]$/.test(block.marker) && block.kids[0];
  return first?.t === 'para' ? first.lines.join(' ') : '';
}

function stampFields(stamp, lang) {
  const pattern = lang === 'ar'
    ? /^(الإصدار \d+) · (مسودة|معتمد)(?: (\d{4}-\d{2}-\d{2})(?: من (.+))?)?$/u
    : /^(v\d+) · (Draft|Approved)(?: (\d{4}-\d{2}-\d{2})(?: by (.+))?)?$/u;
  const match = pattern.exec(stamp);
  if (!match) return [dash, dash, dash];
  const [, version, state, date = dash, approver = dash] = match;
  return [version + (lang === 'ar' ? '، ' : ', ') + state, approver, date];
}

function readGlance(section, L) {
  const [first, ...rest] = section?.blocks ?? [];
  const prefix = L.answered + ': ';
  const intro = itemText(first);
  const answeredBy = intro.startsWith(prefix) ? intro.slice(prefix.length).trim() : '';
  const points = (answeredBy ? rest : section?.blocks ?? []).flatMap(block => {
    const [, title, body] = boldLine.exec(itemText(block)) ?? [];
    return title && body ? [{ title, body }] : [];
  });
  return { answeredBy: answeredBy || dash, points: points.slice(0, 4) };
}

const kicker = (title, kind = '') => '<h2 class="it-kicker' + (kind ? ' ' + kind : '') + '">' + esc(title) + '</h2>';
const wordmark = '<span class="it-brand" dir="ltr">WorkSpace <em>Labs</em></span>';
const line = '<i class="it-line" aria-hidden="true"></i>';

function fields(kind, names, values) {
  return '<div class="' + kind + '">' + names.map((name, i) =>
    '<div><span>' + esc(name) + '</span>' + (values ? '<b>' + inline(values[i]) + '</b>' : '<i></i>') +
    '</div>').join('') + '</div>';
}

function questionTable(group, rows) {
  return '<table class="it-questions"><colgroup><col><col></colgroup><thead><tr><th colspan="2" scope="colgroup">' +
    inline(group) + '</th></tr></thead><tbody>' + rows.join('\n') + '</tbody></table>';
}

function sectionContent(section, form, hidden) {
  const output = [];
  let rows = [];
  let other = [];
  const pushRows = () => {
    if (rows.length) output.push(questionTable(section.title, rows));
    rows = [];
  };
  const pushOther = () => {
    if (other.length) output.push(renderBlocks(other));
    other = [];
  };

  for (const block of section.blocks) {
    if (hidden.has(block.line)) continue;
    const source = itemText(block);
    const [, question, answer = ''] = questionLine.exec(form ? source.replace(guidance, '').trim() : source) ?? [];
    if (question) {
      pushOther();
      const body = form ? text(answer) : inline(answer) + renderBlocks(block.kids.slice(1));
      const prompt = form ? text(question) : inline(question);
      const cell = body ? '<td>' + body + '</td>' : '<td class="it-answer-box"></td>';
      rows.push('<tr><td class="it-question">' + prompt + '</td>' + cell + '</tr>');
    } else if (!form) {
      pushRows();
      other.push(block);
    }
  }
  pushRows();
  pushOther();
  if (!form && output.length && !output.some(part => part.startsWith('<table class="it-questions">')) && section.title) {
    output.unshift('<h3 class="it-group">' + inline(section.title) + '</h3>');
  }
  return output.join('\n');
}

function trackingTable(L, rows) {
  const headings = L.columns.map(label => '<th scope="col">' + esc(label) + '</th>').join('');
  return '<table class="it-tracking"><thead><tr>' + headings + '</tr></thead><tbody>' +
    rows.join('\n') + '</tbody></table>';
}

function trackingSections(sections, L, hidden) {
  return sections.map(section => {
    const blocks = section.blocks.filter(block => !hidden.has(block.line));
    const statusColumn = L.columns.length - 1;
    let first;
    for (const [index, block] of blocks.entries()) {
      if (block.t !== 'para' || block.lines.length < 2) continue;
      const match = table(block.lines);
      const delimiter = block.lines[1];
      // A changed width can leave a valid delimiter even when the header no longer parses.
      if (!match && !table([delimiter, delimiter])) continue;
      if (!match || match.head.length !== L.columns.length ||
          !match.head.every((label, n) => label === L.columns[n])) {
        throw new Error('line ' + block.line + ': expected the ' + L.tracking + ' table columns: ' + L.columns.join(' | '));
      }
      for (const [rowIndex, row] of match.rows.entries()) {
        if (!L.statuses.includes(row[statusColumn])) {
          throw new Error('line ' + (block.line + 2 + rowIndex) + ': expected ' + L.columns[statusColumn] +
            ' to be one of: ' + L.statuses.join(', '));
        }
      }
      first ??= { index, rows: match.rows };
    }
    if (!first) return blocks.length ? kicker(L.tracking) + renderBlocks(blocks) : '';

    const classes = ['waiting', 'received', 'refused'];
    const rows = first.rows.map(row => '<tr>' + row.map((cell, column) => {
      const value = inline(cell);
      if (column === 3 || column === 4) return '<td class="tracking-date">' + value + '</td>';
      if (column !== statusColumn) return '<td>' + value + '</td>';
      return '<td><span class="tracking-status ' + classes[L.statuses.indexOf(cell)] + '">' + value + '</span></td>';
    }).join('') + '</tr>');
    return kicker(L.tracking) + renderBlocks(blocks.slice(0, first.index)) + trackingTable(L, rows) +
      renderBlocks(blocks.slice(first.index + 1));
  }).join('\n');
}

function openBoxes(doc, L) {
  if (!doc.openItems.length) return '';
  const source = new Map(doc.sections.flatMap(section => section.blocks.map(block => [block.line, block])));
  const boxes = doc.openItems.map(({ what, when, line }) =>
    '<div class="it-open"><span class="tracking-status waiting">' + esc(L.openBadge) +
    '</span><div><b>' + esc(what) + '</b>' +
    (when ? '<p>' + esc(L.when + ' ' + when) + '</p>' : '') +
    renderBlocks(source.get(line)?.kids?.slice(1) ?? []) + '</div></div>');
  return kicker(L.open) + boxes.join('\n');
}

function wrapTableTokens(content) {
  // The renderer has already escaped the source. Visit only text within table
  // cells, including inline code and cells of tables nested in answers.
  let cells = 0;
  return content.replace(/<[^>]+>|[^<]+/gu, part => {
    if (part.startsWith('<')) {
      if (/^<t[dh][\s>]/u.test(part)) cells++;
      if (/^<\/t[dh]>/u.test(part)) cells--;
      return part;
    }
    if (!cells) return part;
    return part.replace(/[\p{L}\p{N}-]+(?:[._][\p{L}\p{N}-]+)+/gu, token =>
      '<span class="it-token">' + token.replace(/[._]/gu, '$&<wbr>') + '</span>');
  });
}

function itLayout(doc, lang, project, form) {
  const L = itLabels[lang];
  const name = form ? L.formName : L.name;
  const [title, subtitle] = form ? L.formTitle : L.title;
  const mast = '<div class="it-mast"><div class="it-top"><div>' + wordmark + line +
    '</div><span class="it-pill">' + esc(L.name) + '</span></div>' +
    (form ? '' : '<div class="it-project">' + inline(project) + '</div>') + '</div>';
  const heading = '<h1 class="it-title">' + esc(title) + '<em>' + esc(subtitle) + '</em></h1>';
  const end = '<footer class="it-credit document-credit">' + wordmark + line + '</footer>';
  const groups = doc.sections.filter(section => section.title !== L.glance && section.title !== L.tracking);
  const hidden = new Set(doc.openItems.map(item => item.line));
  const questions = groups.map(section => sectionContent(section, form, hidden)).filter(Boolean).join('\n');
  let body;
  if (form) {
    const [instruction, detail] = L.instructions;
    body = '<p class="it-instructions">' + esc(instruction) + '<span>' + esc(detail) + '</span></p>' +
      fields('it-facts', [L.project, L.company, L.answered, L.date]) +
      (questions ? kicker(L.questions) + questions : '') + kicker(L.tracking, 'it-tracking-title') +
      trackingTable(L, ['<tr class="it-blank-row">' + '<td></td>'.repeat(L.columns.length) + '</tr>']) +
      kicker(L.notes, 'it-notes-title') + '<div class="it-notes"><i></i></div>' + fields('it-sign', [L.answered, L.approved, L.date]);
  } else {
    const [version, approver, date] = stampFields(doc.version, lang);
    const { answeredBy, points } = readGlance(doc.sections.find(section => section.title === L.glance), L);
    const glance = points.length ? kicker(L.glance) + '<ol class="it-glance">' + points.map(({ title, body }) =>
      '<li><b>' + inline(title) + '</b><span>' + inline(body) + '</span></li>').join('') + '</ol>' : '';
    const tracking = trackingSections(doc.sections.filter(section => section.title === L.tracking), L, hidden);
    body = fields('it-facts', [L.version, L.approved, L.answered, L.date], [version, approver, answeredBy, date]) +
      glance + (questions ? kicker(L.answers) + questions : '') + tracking + openBoxes(doc, L) +
      kicker(L.approval) + fields('it-sign', [L.approved, L.answered, L.date], [approver, answeredBy, date]);
  }
  const content = mast + heading + wrapTableTokens(body) + end;
  // Wrap dates in text nodes only. The project's name can itself contain a date.
  const bidi = lang === 'ar' ? content.replace(/>[^<]+(?=<)/g,
    fragment => fragment.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '<bdi dir="ltr">$&</bdi>')) : content;
  return '<main class="it-document project-document" data-document-kind="it" data-it-form="' + form +
    '" data-document-name="' + esc(name) + '" data-project-name="' + text(project) + '">\n' +
    bidi + '\n</main>';
}

function itFontCss(lang) {
  const dir = path.join(__dirname, '../assets/document/fonts');
  const families = [{
    file: 'PlusJakartaSans', family: 'Plus Jakarta Sans',
    weights: { Medium: 500, SemiBold: 600, Bold: 700, ExtraBold: 800 },
  }];
  if (lang === 'ar') families.push({
    file: 'Alexandria', family: 'Alexandria',
    weights: { Regular: 400, SemiBold: 600, Bold: 700, ExtraBold: 800 },
  });
  const encode = name => fs.readFileSync(path.join(dir, name)).toString('base64');
  return families.map(({ file, family, weights }) =>
    '/* ' + file + '-OFL.txt (base64): ' + encode(file + '-OFL.txt') + ' */\n' +
    Object.entries(weights).map(([face, weight]) => '@font-face{font-family:"' + family +
      '";font-weight:' + weight + ';src:url(data:font/ttf;base64,' + encode(file + '-' + face + '.ttf') +
      ') format("truetype")}').join('\n')).join('\n');
}

module.exports = { itLabels, itLayout, itFontCss };
