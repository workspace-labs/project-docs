'use strict';
// node doc-page.js docs/prd.md, docs/handover.md, or docs/it.md [--form].
const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { esc, inline, readDoc, renderBlocks } = require('./reader-markdown.js');
const { language } = require('./reader-language.js');
const { labels, renderSections } = require('./doc-page-layout.js');
const { itLabels, itLayout, itFontCss } = require('./it-page.js');

const titles = {
  'prd.md': { en: 'PRD', ar: 'متطلبات المنتج (PRD)' },
  'handover.md': { en: 'Handover', ar: 'التسليم وما بعده' },
  'it.md': { en: itLabels.en.name, ar: itLabels.ar.name },
};
const generator = '<meta name="generator" content="project-docs doc-page">';
const ending = '</body></html>\n';
const changed = /^(?:Changed|تغيّر في) \d{4}-\d{2}-\d{2}:/u;
const withoutTbdStyle = text => inline(text).replace(/<span class="tbd">([^<]*)<\/span>/g, '$1');

function direction(html, lang) {
  // Preserve the written order of ISO date tokens among right-to-left words.
  return lang === 'ar' ? html.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '<bdi dir="ltr">$&</bdi>') : html;
}

function prose(text, lang) {
  const html = withoutTbdStyle(text);
  if (!language[lang].tbd.test(text)) return html;
  return html.replace(/^(<strong>)?([^<]+?):/u, '$1<span class="tbd">$2</span>:');
}

function stylesheet() {
  const dir = path.join(__dirname, '../assets/document/fonts');
  const licence = fs.readFileSync(path.join(dir, 'Alexandria-OFL.txt')).toString('base64');
  const files = ['doc-page.css', 'doc-page-paper.css'];
  const css = files.map(file => fs.readFileSync(path.join(__dirname, file), 'utf8')).join('\n');
  const fonts = { REGULAR: 'Regular', SEMIBOLD: 'SemiBold', BOLD: 'Bold', EXTRABOLD: 'ExtraBold' };
  return '/* Alexandria-OFL.txt (base64): ' + licence + ' */\n' + css.replace(/__ALEXANDRIA_(\w+)__/g,
    (_, weight) => fs.readFileSync(path.join(dir, 'Alexandria-' + fonts[weight] + '.ttf')).toString('base64'));
}

const hash = value => createHash('sha256').update(value).digest('base64');

function render(source, file, form) {
  const names = titles[file];
  const firstLine = source.split(/\r?\n/, 1)[0];
  const lang = Object.keys(names).find(key => firstLine.startsWith('# ' + names[key] + ': '));
  if (!lang || !firstLine.slice(names[lang].length + 4).trim()) {
    throw new Error(file + ' must start with its English or Arabic document title');
  }
  const kind = file.slice(0, -3);
  const doc = readDoc(source, kind, file);
  const projectName = doc.title.slice(names[lang].length + 2);
  if (kind === 'it') {
    const css = itFontCss(lang) + '\n' + fs.readFileSync(path.join(__dirname, 'it-page.css'), 'utf8');
    const print = fs.readFileSync(path.join(__dirname, 'it-page-print.js'), 'utf8');
    const title = form ? itLabels[lang].formName + ': ' + projectName : doc.title;
    return page(lang, title, css, print, itLayout(doc, lang, projectName, form));
  }
  if (kind === 'prd') {
    const { layout } = require('./prd-planner');
    const { fontCss } = require('./prd-planner-fonts');
    const css = fontCss(lang) + '\n' + fs.readFileSync(path.join(__dirname, 'prd-planner.css'), 'utf8');
    const body = layout(doc, lang, projectName);
    let print = fs.readFileSync(path.join(__dirname, 'prd-planner-print.js'), 'utf8');
    // Standalone pages embed and hash the script. Preserve the released bytes for
    // PRDs without a rendered development tag, including all existing examples.
    if (!body.includes('<span class="pill " data-development-mark')) {
      print = print.replace(/^ *\/\/ BEGIN DEVELOPMENT PRINT\r?\n[\s\S]*?^ *\/\/ END DEVELOPMENT PRINT\r?\n/gm, '');
    }
    return page(lang, doc.title, css, print, body);
  }
  const { name, purpose, project } = labels[lang][kind];
  const css = stylesheet();
  const print = fs.readFileSync(path.join(__dirname, 'doc-page-print.js'), 'utf8');
  const stamp = doc.version ? '<p class="stamp">' + esc(doc.version) + '</p>\n' : '';
  const format = text => prose(text, lang);
  const change = text => changed.test(text) ? '<p class="change">' + esc(text) + '</p>' : '<p>' + format(text) + '</p>';
  const blocks = nodes => renderBlocks(nodes, format, change)
    .replace(/<td>([+−-]?\p{Nd}+(?:[.,٫٬]\p{Nd}+)*)<\/td>/gu, '<td class="numeric">$1</td>');
  const sections = renderSections(doc.sections, kind, lang, withoutTbdStyle, format, blocks);
  return page(lang, doc.title, css, print,
    '<main class="project-document document" data-document-name="' + esc(name) + '">\n' +
    '<header class="document-heading"><h1 class="document-title">' + esc(name) + '</h1>' +
    '<span class="document-purpose">' + esc(purpose) + '</span></header>\n' +
    direction('<p class="document-project">' + esc(project) + ': <strong>' + withoutTbdStyle(projectName) +
      '</strong></p>\n' + stamp + sections, lang) + '\n<footer class="document-credit" dir="ltr">WorkSpace Labs</footer>\n</main>');
}

function page(lang, title, css, print, body) {
  const policy = `default-src 'none'; style-src 'sha256-${hash(css)}'; script-src 'sha256-${hash(print)}'; font-src data:; base-uri 'none'; form-action 'none'`;
  return '<!doctype html>\n<html lang="' + lang + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') +
    '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    generator + '\n<meta http-equiv="Content-Security-Policy" content="' + policy + '">\n' +
    '<title>' + esc(title) + '</title><style>' + css + '</style></head>\n' +
    '<body>' + body + '\n' +
    '<script>' + print + '</script>\n' + ending;
}

function canReplace(file) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return false;
  if (stat.isFile() && stat.nlink === 1) {
    const html = fs.readFileSync(file, 'utf8');
    if (html.startsWith('<!doctype html>\n') && html.includes(generator) && html.endsWith(ending)) return true;
  }
  throw new Error(path.basename(file) + ' already exists and was not generated by doc-page.js');
}

function generate(input, { form = false } = {}) {
  const file = path.basename(input);
  const folder = path.dirname(path.resolve(input));
  if (!Object.hasOwn(titles, file) || path.basename(folder) !== 'docs') {
    throw new Error('expected docs/prd.md, docs/handover.md or docs/it.md');
  }
  if (form && file !== 'it.md') throw new Error('--form requires docs/it.md');
  if (!fs.lstatSync(folder, { throwIfNoEntry: false })?.isDirectory() ||
      !fs.lstatSync(input, { throwIfNoEntry: false })?.isFile()) {
    throw new Error('expected a regular ' + file + ' file in a plain docs folder');
  }
  const dest = path.join(folder, form ? 'it-form.html' : file.replace(/\.md$/, '.html'));
  const html = render(fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, ''), file, form);
  const exists = canReplace(dest);
  const scratch = path.join(folder, '.doc-page-' + randomUUID() + '.tmp');
  const fd = fs.openSync(scratch, 'wx');
  try {
    try { fs.writeFileSync(fd, html); } finally { fs.closeSync(fd); }
    if (exists && canReplace(dest)) fs.renameSync(scratch, dest);
    else fs.linkSync(scratch, dest);
  } finally {
    try { fs.unlinkSync(scratch); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return dest;
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 1 && !(args.length === 2 && args[1] === '--form')) {
      throw new Error('usage: node doc-page.js docs/prd.md | docs/handover.md | docs/it.md [--form]');
    }
    console.log('Wrote ' + generate(args[0], { form: args.length === 2 }));
  } catch (error) {
    console.error('Document page not written: ' + error.message);
    process.exitCode = 1;
  }
}

module.exports = { generate };
