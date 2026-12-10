'use strict';
// The table and columns follow the named forms. Everything else uses the ordinary block reader.
const { esc } = require('./reader-markdown.js');

const labels = {
  en: {
    prd: { name: 'Product Requirements (PRD)', purpose: 'What and why', project: 'Project' },
    handover: { name: 'Handover', purpose: 'Handover and what follows', project: 'Project' },
    today: 'How it works today', after: 'How it will work',
    requirements: 'What it must do', check: 'Check:', requirementHead: 'Requirement and how we check it',
    fields: {
      prd: {
        'Assumptions and risks': { head: 'Type', names: ['Assumption', 'Risk'] },
        'Dates and budget': { head: 'Item', names: ['Dates', 'Budget'] },
      },
      handover: {
        'Maintenance and updates': {
          head: 'Item', names: ['Light visit rhythm', 'Full visit rhythm', 'Serious security fix deadline', 'Visit results go to'],
        },
      },
    },
    details: 'Details',
  },
  ar: {
    prd: { name: 'وثيقة المتطلبات (PRD)', purpose: 'ماذا ولماذا', project: 'المشروع' },
    handover: { name: 'وثيقة التسليم وما بعده', purpose: 'التسليم وما بعده', project: 'المشروع' },
    today: 'كيف يسير العمل اليوم', after: 'كيف سيسير العمل معه',
    requirements: 'ما يجب أن يفعله', check: 'الفحص:', requirementHead: 'المتطلب، وكيف نفحصه',
    fields: {
      prd: {
        'الافتراضات والمخاطر': { head: 'النوع', names: ['افتراض', 'خطر'] },
        'المواعيد والميزانية': { head: 'البند', names: ['المواعيد', 'الميزانية'] },
      },
      handover: {
        'الصيانة والتحديثات': {
          head: 'البند', names: ['وتيرة الزيارات الخفيفة', 'وتيرة الزيارات الشاملة',
            'مهلة معالجة الثغرات الأمنية الخطيرة', 'تُرسل نتائج كل زيارة إلى'],
        },
      },
    },
    details: 'التفاصيل',
  },
};

function firstParagraph(block) {
  const paragraph = block?.t === 'item' && /^[-+*]$/.test(block.marker) && block.kids[0];
  return paragraph?.t === 'para' ? paragraph.lines.join(' ') : '';
}

function requirementRow(block, checkLabel, format, render) {
  const requirement = /^\*\*(M[1-9]\d*\.)\*\* +(.+)/u.exec(firstParagraph(block));
  const check = requirement && block.kids[1];
  const checkText = firstParagraph(check);
  if (!checkText.startsWith(checkLabel + ' ')) return '';
  return '<tr><td class="requirement-id" dir="ltr">' + requirement[1] + '</td>\n' +
    '<td><strong class="requirement-text">' + format(requirement[2]) + '</strong>\n' +
    '<div class="requirement-check">' + render(check.kids) + '</div>' +
    render(block.kids.slice(2)) + '</td></tr>';
}

function fieldRow(block, names, render) {
  const match = /^\*\*([^*]+:)\*\*(?: +(.+))?$/u.exec(firstParagraph(block));
  if (!match || !names.includes(match[1].slice(0, -1))) return '';
  const details = match[2] ? [{ t: 'para', lines: [match[2]] }, ...block.kids.slice(1)] : block.kids.slice(1);
  return '<tr><td class="field-label">' + esc(match[1]) + '</td>\n<td>' + render(details) + '</td></tr>';
}

function tablesAmongBlocks(blocks, klass, heads, row, render) {
  const parts = [];
  let run = [], isTable = false;
  const addRun = () => {
    if (!run.length) return;
    parts.push(isTable ? '<table class="' + klass + '"><thead><tr>' +
      heads.map(head => '<th scope="col">' + esc(head) + '</th>').join('') +
      '</tr></thead><tbody>' + run.join('\n') + '</tbody></table>' : render(run));
  };
  for (const block of blocks) {
    const html = row(block);
    if (Boolean(html) !== isTable) {
      addRun();
      run = [];
      isTable = Boolean(html);
    }
    run.push(html || block);
  }
  addRun();
  return parts.join('\n');
}

function renderSections(sections, kind, lang, heading, format, render) {
  const L = labels[lang];
  const head = section => section.title ? '<h2>' + heading(section.title) + '</h2>\n' : '';
  const plain = section => head(section) + render(section.blocks);
  const output = [];
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (kind === 'prd' && section.title === L.today && sections[i + 1]?.title === L.after) {
      const column = value => '<section class="document-column">' + plain(value) + '</section>';
      output.push('<div class="document-pair">' + column(section) + '\n' + column(sections[++i]) + '</div>');
    } else if (kind === 'prd' && section.title === L.requirements) {
      output.push(head(section) + tablesAmongBlocks(section.blocks, 'document-requirements', ['#', L.requirementHead],
        block => requirementRow(block, L.check, format, render), render));
    } else if (Object.hasOwn(L.fields[kind] ?? {}, section.title)) {
      const { head: fieldHead, names } = L.fields[kind][section.title];
      output.push(head(section) + tablesAmongBlocks(section.blocks, 'document-fields', [fieldHead, L.details],
        block => fieldRow(block, names, render), render));
    } else output.push(plain(section));
  }
  return output.join('\n');
}

module.exports = { labels, renderSections };
