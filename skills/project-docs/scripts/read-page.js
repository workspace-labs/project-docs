'use strict';
// node read-page.js [project folder] → docs/read.html (offline, Node.js 18+).
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { esc, inline, table, readDoc, renderBlocks } = require('./reader-markdown.js');
const { renderPrint } = require('./reader-print.js');
const { renderTrd } = require('./reader-trd.js');
const { decisionTrigger, headingLabel } = require('./reader-language.js');
const { agentBlock } = require('./reader-agents.js');
const { designFontCss } = require('./reader-design.js');
const { renderDocument } = require('./reader-sections.js');

const files = [
  ['prd','docs/prd.md'], ['trd','docs/trd.md'], ['design','DESIGN.md'], ['data','docs/data.md'],
  ['security','docs/security.md'], ['handover','docs/handover.md'], ['plan','docs/plan.md'], ['agents','AGENTS.md'],
];
// The reader is for the developer. Client documents (PRD, Handover, Plan) keep their own
// approved look; the PRD is still read for the people the TRD diagram draws.
const developer = new Set(['trd', 'design', 'data', 'security', 'agents']);
const en = {
  names: ['Product requirements', 'Technical requirements', 'Design', 'Data', 'Security', 'Handover', 'Plan', 'Agent rules'],
  links: ['PRD', 'TRD', 'Design', 'Data', 'Security', 'Handover', 'Plan', 'Agents'],
  leads: ['What the project will do, who it serves and how to check it.', 'What it is built with, where it runs, what it costs and the rules it must follow.',
    'The colours, type and ready values in this design.', 'What each sheet holds and how the records connect.',
    'Who can get in, how information is protected and what to do if something goes wrong.',
    'Who receives the project and how they can run and maintain it.', 'The build steps, the checks for each step and what is waiting.',
    'The rules every AI follows before it builds this project.'],
  document: 'Document', file: 'File', version: 'Version', project: 'Project', open: 'Open items',
  decisions: 'Still to decide', none: 'No open items', docs: 'Documents',
  titleBlock: 'Title block', missing: 'Unspecified', tbd: 'TBD',
  footer: f => 'Drawn from ' + f + '. The text file stays the source.',
};
const ar = {
  names: ['Product requirements', 'Technical requirements', 'Design', 'Data', 'Security', 'Handover', 'Plan', 'Agent rules'],
  links: ['PRD', 'TRD', 'Design', 'Data', 'Security', 'Handover', 'Plan', 'Agents'],
  leads: ['ما الذي يقدمه المشروع ولمن، وكيف نتحقق منه.', 'بماذا يُبنى المشروع وأين يعمل، وتكلفته والقواعد التي يتبعها.',
    'الألوان والخطوط والقيم الجاهزة للتصميم.', 'ما الذي يحفظه كل جدول وكيف ترتبط السجلات.',
    'من يستطيع الدخول، وكيف نحمي المعلومات ونتصرف عند وقوع مشكلة.',
    'من يستلم المشروع وكيف يشغّله ويتولى صيانته.', 'خطوات التنفيذ وفحص كل خطوة وما ينتظر قرارًا.',
    'The rules every AI follows before it builds this project.'],
  document: 'Document', file: 'File', version: 'Version', project: 'Project', open: 'Open items',
  decisions: 'Still to decide', none: 'No open items', docs: 'Documents',
  titleBlock: 'Title block', missing: 'Unspecified', tbd: 'TBD',
  footer: f => 'رُسمت هذه الصفحة من ' + f + '. يبقى الملف النصي هو المرجع.',
};
const header = lang => '<!doctype html>\n<html lang="' + lang + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') +
  '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<meta name="generator" content="project-docs read-page">\n';
const ending = '</main></body></html>\n';

function readProject(dir) {
  const docs = [];
  for (const [id,file] of files) {
    try {
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      const source = id === 'agents' ? agentBlock(raw) : raw;
      if (source) docs.push(readDoc(source, id, file));
    } catch (e) {
      if (e.code !== 'ENOENT') throw new Error(file + ': ' + e.message);
    }
  }
  if (!docs.length) throw new Error('No planning documents found in ' + dir);
  return {docs, hasPlanPage: fs.statSync(path.join(dir, 'docs/plan.html'), {throwIfNoEntry:false})?.isFile() === true};
}

function styles(arabic) {
  const css = ['reader.css','reader-trd.css','reader-sections.css','reader-print.css'].map(f => fs.readFileSync(path.join(__dirname,f),'utf8'));
  // Keep the distributed OFL notice with each standalone embedded font.
  if (arabic) {
    const fonts = path.join(__dirname,'../assets/preview/fonts');
    css.unshift('/* NotoNaskhArabic-OFL.txt (base64): ' + fs.readFileSync(path.join(fonts,'NotoNaskhArabic-OFL.txt')).toString('base64') + ' */');
    for (const [name,weight] of [['Regular',400],['Bold',700]]) {
      const font = fs.readFileSync(path.join(fonts,'NotoNaskhArabic-' + name + '.ttf')).toString('base64');
      css.push('@font-face{font-family:ReaderNaskh;src:url(data:font/ttf;base64,' + font + ') format("truetype");font-weight:' + weight + '}');
    }
  }
  return css.join('\n');
}

function sheet(doc, project, docs, hasPlanPage) {
  const {ar: rtl, id, openItems} = doc;
  const L = rtl ? ar : en;
  const index = files.findIndex(([key]) => key === id);
  const name = L.names[index];
  const agents = id === 'agents';
  const box = (title,html) => '<section class="box">' + (title ? '<h2>' + inline(headingLabel(title)) + '</h2>' : '') + html + '</section>';
  const ctx = {ar:rtl, docs, openItems, hasPlanPage, box, esc, inline, renderBlocks, table};
  const {body,extras} = id === 'trd' ? renderTrd(doc, ctx) : renderDocument(doc, ctx);
  const kv = (label,value) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  const links = docs.filter(d => developer.has(d.id)).map(d => {
    const label = L.links[files.findIndex(([k])=>k === d.id)];
    return d.id === id ? '<span aria-current="page">' + label + '</span>' : '<a href="#' + d.id + '">' + label + '</a>';
  }).join(' ');
  const nav = '<nav aria-label="' + L.docs + '">' + links + '</nav>';
  const pending = openItems.map(item => {
    const cut = decisionTrigger.exec(item.text);
    if (!cut) return '<li><b>' + esc(item.text) + '</b></li>';
    return '<li><b>' + esc(item.text.slice(0, cut.index + 1)) + '</b>' + cut[1] + '<span>' + esc(item.text.slice(cut.index + 1 + cut[1].length)) + '</span></li>';
  }).join('');
  return '<article class="sheet" tabindex="-1" id="' + id + '" lang="' + (rtl ? 'ar' : 'en') +
    '" dir="' + (rtl ? 'rtl' : 'ltr') + '" aria-labelledby="heading-' + id + '">' +
    '<div class="draw"><header><h1 id="heading-' + id + '">' + inline(doc.title || name) + '</h1><p class="lead">' + L.leads[index] +
    '</p>' + (doc.version ? '<p class="phone-version">' + inline(doc.version) + '</p>' : '') + '<details class="phone-nav"><summary>' + L.docs + '</summary>' + nav + '</details></header>' + body + '</div>' +
    '<aside class="title-block" aria-label="' + L.titleBlock + '"><div class="rail"><header><small>' + L.document +
    '</small><strong>' + name + '</strong></header><dl class="kv">' + kv(L.file, '<bdi>' + doc.file + '</bdi>') +
    // The agent rules have no version stamp and no decisions of their own.
    (agents ? '' : kv(L.version,inline(doc.version || L.missing))) + kv(L.project,inline(project || L.missing)) +
    (agents ? '' : kv(L.open,'<bdi><span class="open-count">' + openItems.length + '</span> ' + L.tbd + '</bdi>')) +
    '</dl>' + extras + (agents ? '' : '<section class="decision-list"><h2>' + L.decisions + '</h2>' +
    (pending ? '<ul>' + pending + '</ul>' : '<p>' + L.none + '</p>') + '</section>') +
    '<section class="sheet-links"><h2>' + L.docs + '</h2>' + nav + '</section>' +
    '<footer>' + L.footer('<bdi>' + doc.file + '</bdi>') + '</footer></div></aside>' + renderPrint(doc,ctx,{name,project,lead:L.leads[index],body,extras}) + '</article>';
}

function render({docs, hasPlanPage}) {
  const sheets = docs.filter(d => developer.has(d.id));
  if (!sheets.length) throw new Error('No developer documents found (TRD, DESIGN.md, Data or Security)');
  const rtl = sheets[0].ar;
  const L = rtl ? ar : en;
  const project = docs.map(d => /^.+?[:：]\s*(.+)$/.exec(d.title)?.[1]).find(Boolean);
  for (const d of sheets) if (d.id === 'agents' && project) d.title = 'AGENTS.md: ' + project;
  return header(rtl ? 'ar' : 'en') + '<title>' + esc(project ? project + ' · ' + L.docs : L.docs) +
    '</title><style>\n' + styles(docs.some(d => d.ar)) + '\n' + designFontCss(docs.find(d => d.id === 'design')) + '\n</style></head><body><main>\n' +
    sheets.map(d => sheet(d,project,docs,hasPlanPage)).join('\n') + '\n' + ending;
}

// A refresh replaces only a recognizable reader. Stage the complete new page beside
// its destination, so a write failure leaves the previous reader intact.
function generate(dir) {
  const project = readProject(dir);
  const html = render(project);
  const folder = path.join(dir, 'docs');
  fs.mkdirSync(folder, {recursive:true});
  if (!fs.lstatSync(folder).isDirectory()) throw new Error('docs must be a plain folder');
  const dest = path.join(folder, 'read.html');
  function owned() {
    const st = fs.lstatSync(dest,{throwIfNoEntry:false});
    if (!st) return false;
    if (st.isFile() && st.nlink === 1) {
      const old = fs.readFileSync(dest,'utf8');
      if (['en','ar'].some(lang => old.startsWith(header(lang))) && old.endsWith(ending)) return true;
    }
    throw new Error(dest + ': already exists and is not an owned reader file; left untouched');
  }
  const exists = owned();
  const tmp = path.join(folder, '.read-' + randomUUID() + '.tmp');
  const fd = fs.openSync(tmp, 'wx');
  try {
    try { fs.writeFileSync(fd,html); } finally { fs.closeSync(fd); }
    if (exists && owned()) fs.renameSync(tmp,dest);
    else fs.linkSync(tmp,dest); // exclusive creation also protects a newly appeared file
  } finally {
    try { fs.unlinkSync(tmp); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  return dest;
}
if (require.main === module) {
  try {
    if (process.argv.length > 3) throw new Error('usage: node read-page.js [project folder]');
    console.log('Wrote ' + generate(path.resolve(process.argv[2] || '.')));
  } catch (e) { console.error('Refused: ' + e.message); process.exitCode = 1; }
}
module.exports = {readProject, render, generate};
