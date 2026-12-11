#!/usr/bin/env node
// Builder's check for printed pages. Prints a page to A4 (with a local Chrome,
// or measures a PDF made elsewhere, such as by WebKit) and checks every page against the owner's rule: no page
// may leave more than a quarter of its printable height empty, except the first and last page of a Plan and the
// last page of a meeting form or filled project document. An IT form's last writing area is checked
// against its reserved folio band. It also refuses titles left alone at a page foot,
// gaps inside Plan and project-document pages, split entries and document table rows, and misplaced credits.
//
//   node tools/page-fill.js [--kind plan|form|document] [--margin 10] file.html …
//   node tools/page-fill.js --pdf out.pdf --source file.html --margin 10 [--kind plan|form|document]
//
// Text decides for a Plan or project document. A form's empty boxes and lines are writing space,
// so its ink decides, and a page whose ink looks full but whose text is sparse is reported for a person to look
// at (REVIEW), never passed silently. Uses Poppler (pdfinfo, pdftoppm, pdftotext and pdftohtml) and the source's print engine.
// Exit 0 = every page passes, 1 = a page fails or needs review, 2 = a tool is missing or printing failed.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { promisify } = require('node:util');
const { markSource, checkBoundaries } = require('./print-boundaries.js');
const { execFile, execFileSync } = require('node:child_process');

const copies = new Set();
const printing = new AbortController();
const exec = promisify(execFile);
// The event loop must stay free to handle an interruption while a copy is on disk.
const runPrinter = (file, args, timeout) => exec(file, args, { timeout, signal: printing.signal });

function removeCopy(copy) {
  if (!copies.has(copy)) return;
  fs.rmSync(copy, { force: true });
  copies.delete(copy);
}

function cleanCopiesOnExit() {
  for (const copy of copies) {
    try { removeCopy(copy); }
    catch (error) { console.error(`page-fill: could not remove ${copy}: ${error.message}`); }
  }
}

let cleanupRegistered = false;
function registerCleanup() {
  if (cleanupRegistered) return;
  cleanupRegistered = true;
  process.once('exit', cleanCopiesOnExit);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.once(signal, () => {
      printing.abort();
      process.exit(128 + os.constants.signals[signal]);
    });
  }
}

const LIMIT = 0.25;
const FOLIO_RESERVE = 10; // millimetres, including the allowance for paper rounding
const MM = 72 / 25.4;
const A4 = { w: 595.28, h: 841.89 };
const CHROMES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
];
const has = (cmd, arg) => { try { execFileSync(cmd, [arg], { stdio: 'ignore' }); return true; } catch { return false; } };
function tools() {
  const chrome = (process.env.CHROME && fs.existsSync(process.env.CHROME) && process.env.CHROME) || CHROMES.find((p) => fs.existsSync(p)) || null;
  const missing = ['pdfinfo', 'pdftoppm', 'pdftotext', 'pdftohtml'].filter((cmd) => !has(cmd, '-v'));
  return { chrome, poppler: missing.length === 0, missing };
}
const fail = (code, msg) => Object.assign(new Error(msg), { code });

// The page's own @page margin (top, right, bottom, left in mm), or null.
function ownMargins(htmlText) {
  const m = htmlText.match(/@page\s*\{[^}]*?margin:\s*([\d.]+mm(?:\s+[\d.]+mm){0,3})/);
  if (!m) return null;
  const v = m[1].split(/\s+/).map(parseFloat);
  const [t, r = t, b = t, l = r] = v;
  return { t, r, b, l };
}

// A copy that prints on A4 with the given margins. The page's own stylesheet is kept: the rule is added inside
// it, and a Content-Security-Policy hash for that stylesheet is updated to match, so the browser still applies it.
function a4Copy(src, margin) {
  return styledCopy(src, fs.readFileSync(src, 'utf8'), pageRule(margin));
}
const pageRule = (margin) => `@page{size:A4${margin != null ? `;margin:${margin}mm` : ''}}`;

function styledCopy(src, text, rule) {
  const m = text.match(/<style>([\s\S]*?)<\/style>/);
  if (!m) throw fail('NOSTYLE', `${src} has no <style> element`);
  const before = m[1], after = before + '\n' + rule;
  const hash = (s) => `'sha256-${crypto.createHash('sha256').update(s, 'utf8').digest('base64')}'`;
  if (text.includes(hash(before))) text = text.replace(hash(before), hash(after));
  else if (/Content-Security-Policy/i.test(text) && /style-src[^"]*sha256/.test(text)) throw fail('CSP', `${src}: its stylesheet hash was not found, so a changed copy would print unstyled`);
  text = text.replace(m[0], () => `<style>${after}</style>`);
  const copy = path.resolve(path.dirname(src), `.page-fill-${crypto.randomUUID()}-${path.basename(src)}`);
  registerCleanup();
  const fd = fs.openSync(copy, 'wx');
  copies.add(copy);
  try {
    try { fs.writeFileSync(fd, text); }
    finally { fs.closeSync(fd); }
  } catch (error) {
    removeCopy(copy);
    throw error;
  }
  return copy;
}

async function printChrome(src, pdf, work, chrome) {
  if (!chrome) throw fail('NOTOOLS', 'Google Chrome is needed to print');
  for (let attempt = 0; attempt < 2 && !fs.existsSync(pdf); attempt++) {
    try {
      await runPrinter(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--user-data-dir=${path.join(work, 'profile' + attempt)}`,
        '--virtual-time-budget=4000', `--print-to-pdf=${pdf}`, pathToFileURL(src).href], 60000);
    } catch { /* retry once with a fresh profile */ }
  }
  if (!fs.existsSync(pdf)) throw fail('NOPRINT', `Chrome printed no PDF for ${src}`);
}

let webkit;
async function compileWebKit() {
  if (process.platform !== 'darwin' || !has('swiftc', '--version')) throw fail('NOTOOLS', 'macOS and swiftc are needed to print with WebKit');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-fill-webkit-'));
  process.once('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  const binary = path.join(dir, 'print-webkit');
  try { await runPrinter('swiftc', ['-O', path.join(__dirname, 'print-webkit.swift'), '-o', binary]); }
  catch (e) { throw fail('NOPRINT', `swiftc could not compile the WebKit printer: ${e.stderr || e.message}`); }
  return binary;
}

async function printWebKit(src, pdf, margins) {
  webkit ??= compileWebKit().catch((error) => { webkit = null; throw error; });
  const binary = await webkit;
  try { await runPrinter(binary, [src, pdf, String(margins.t), String(margins.b), String(margins.l)], 90000); }
  catch (e) { throw fail('NOPRINT', `WebKit could not print the source: ${e.stderr || e.message}`); }
}

// Text lines per page from pdftotext's layout boxes: [{ w, h, lines: [{ y0, y1, text }] }] in points.
function textPages(pdf) {
  const xml = execFileSync('pdftotext', ['-bbox-layout', pdf, '-'], { maxBuffer: 64 << 20 }).toString();
  return xml.split('<page ').slice(1).map((p) => {
    const w = parseFloat(p.match(/width="([\d.]+)"/)[1]), h = parseFloat(p.match(/height="([\d.]+)"/)[1]);
    const lines = [...p.matchAll(/<line xMin="[\d.]+" yMin="([\d.]+)" xMax="[\d.]+" yMax="([\d.]+)">([\s\S]*?)<\/line>/g)]
      .map((l) => ({ y0: +l[1], y1: +l[2], text: [...l[3].matchAll(/>([^<]*)<\/word>/g)].map((x) => x[1]).join(' ') }))
      .sort((a, b) => a.y0 - b.y0);
    return { w, h, lines };
  });
}

// Inked row positions inside each printable area, leaving out IT form folios.
function inkFills(pdf, pages, margins, work, itForm = false) {
  execFileSync('pdftoppm', ['-r', itForm ? '72' : '40', '-gray', pdf, path.join(work, 'p')]);
  return fs.readdirSync(work).filter((f) => /^p-\d+\.pgm$/.test(f)).sort((a, b) => parseInt(a.slice(2), 10) - parseInt(b.slice(2), 10)).map((f, page) => {
    const pgm = fs.readFileSync(path.join(work, f));
    let i = 0; const fields = [];
    while (fields.length < 4) {
      while (/\s/.test(String.fromCharCode(pgm[i]))) i++;
      if (pgm[i] === 35) { while (pgm[i] !== 10) i++; continue; }
      let t = ''; while (!/\s/.test(String.fromCharCode(pgm[i]))) t += String.fromCharCode(pgm[i++]);
      fields.push(t);
    }
    i++;
    const [, w, h] = fields.map(Number), px = pgm.subarray(i), s = h / pages[page].h;
    const reserve = itForm ? FOLIO_RESERVE : 0;
    const top = Math.round(margins.t * MM * s), bottom = h - Math.round((margins.b + reserve) * MM * s);
    let last = top;
    let gap = 0;
    for (let y = top; y < bottom; y++) for (let x = 0; x < w; x++) if (px[y * w + x] < 230) {
      gap = Math.max(gap, y - last);
      last = y;
      break;
    }
    return { fill: (last - top) / (bottom - top), gap: gap / (bottom - top) };
  });
}

// pdfinfo normally describes only the first sheet. Request the physical media box of every page.
function check(pdf, { kind = 'plan', margins, work, furniture = false, itForm = false }) {
  const pages = textPages(pdf);
  const info = execFileSync('pdfinfo', ['-f', '1', '-l', String(pages.length), '-box', pdf], { encoding: 'utf8', maxBuffer: 16 << 20 });
  const boxes = new Map();
  for (const m of info.matchAll(/^Page\s+(\d+) MediaBox:\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)/gm)) {
    boxes.set(+m[1], { width: +m[4] - +m[2], height: +m[5] - +m[3] });
  }
  const inks = inkFills(pdf, pages, margins, work, itForm);
  const out = pages.map((p, k) => {
    const problems = [], reviews = [], size = boxes.get(k + 1);
    const a4 = Boolean(size && Math.abs(size.width - A4.w) < 1.5 && Math.abs(size.height - A4.h) < 1.5
      && Math.abs(p.w - A4.w) < 1.5 && Math.abs(p.h - A4.h) < 1.5);
    if (!a4) problems.push(size ? `is not printed on portrait A4 (${size.width} × ${size.height} pt)` : 'has no readable paper dimensions');
    const top = margins.t * MM, bottom = p.h - margins.b * MM, height = bottom - top;
    // The generated A4 view reserves its last ten millimetres for folios.
    // Count only body text there so a low folio cannot satisfy a fill check.
    const bodyEnd = furniture ? bottom - FOLIO_RESERVE * MM : bottom;
    const lines = p.lines.filter((l) => /[\p{L}\p{N}]/u.test(l.text) && (l.y0 + l.y1) / 2 >= top - 1 && (l.y0 + l.y1) / 2 <= bodyEnd + 1);
    let end = top, gap = 0;
    for (const line of lines) {
      gap = Math.max(gap, (line.y0 - end) / height);
      end = Math.max(end, Math.min(line.y1, bottom));
    }
    const leading = lines.length ? Math.max(0, (lines[0].y0 - top) / height) : 0;
    const textFill = (end - top) / height;
    const last = k === pages.length - 1;
    const exempt = (last && !itForm) || (kind === 'plan' && k === 0);
    const ink = inks[k];
    if (itForm) {
      const blank = 1 - ink.fill;
      if (last) {
        // The writing lines grow in increments up to 8.4 mm. Allow the
        // last increment and raster rounding, with the folio excluded.
        const blankMm = blank * (height / MM - FOLIO_RESERVE);
        if (blankMm > 10) problems.push(`leaves ${Math.round(blankMm)} mm empty between the form body and the folio`);
      } else if (blank > LIMIT) problems.push(`leaves ${Math.round(blank * 100)}% empty below its writing area`);
      if (ink.gap > LIMIT) problems.push(`has a ${Math.round(ink.gap * 100)}% gap inside the form body`);
    } else if (!exempt) {
      if (kind === 'plan' || kind === 'document') {
        if (1 - textFill > LIMIT) problems.push(`leaves ${Math.round((1 - textFill) * 100)}% empty below its text`);
        if (leading > LIMIT) problems.push(`leaves ${Math.round(leading * 100)}% empty above its first text`);
        else if (gap > LIMIT) problems.push(`has a ${Math.round(gap * 100)}% gap inside the page`);
      } else {
        if (1 - ink.fill > LIMIT) problems.push(`leaves ${Math.round((1 - ink.fill) * 100)}% empty`);
        else if (1 - textFill > LIMIT || gap > LIMIT) reviews.push(`looks full, but its text ends ${Math.round((1 - textFill) * 100)}% above the foot (largest gap ${Math.round(gap * 100)}%): look at it`);
      }
    }
    const result = { page: k + 1, a4, size, text: Math.round(textFill * 100), ink: Math.round(ink.fill * 100), exempt, problems, reviews };
    if (kind === 'document') result.maxGap = Math.max(gap, 1 - textFill);
    return result;
  });
  return { a4: out.every((p) => p.a4), pages: out, producer: info.match(/^Producer:\s+(.+)$/m)?.[1] || '' };
}

function kindOf(html) {
  const main = html.match(/<main\b[^>]*\sclass="([^"]*)"/i);
  if (main?.[1].split(/\s+/).includes('project-document')) return 'document';
  return /class="sheet"/.test(html) ? 'plan' : 'form';
}
async function inspect(src, { margin, kind, pdf }) {
  const { chrome, missing } = tools();
  if (missing.length) throw fail('NOTOOLS', `missing Poppler command(s): ${missing.join(', ')}`);
  const html = fs.readFileSync(src, 'utf8'), own = ownMargins(html);
  const used = margin ?? (own ? null : 10);
  const margins = used == null ? own : { t: used, r: used, b: used, l: used };
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'page-fill-'));
  async function renderCopy(text, css, dest, engine) {
    const copy = styledCopy(src, text, css);
    try {
      if (engine === 'webkit') await printWebKit(copy, dest, margins);
      else if (engine === 'chrome-paper') {
        try {
          await runPrinter(process.execPath, [path.join(__dirname, 'print-chrome-paper.js'), chrome, path.join(work, 'paper-profile'),
            copy, dest, ...[margins.t, margins.r, margins.b, margins.l].map(String)], 55000);
        } catch (e) { throw fail('NOPRINT', `Chrome could not print with the saved paper settings: ${e.stderr || e.message}`); }
      }
      else await printChrome(copy, dest, work, chrome);
    } finally { removeCopy(copy); }
  }
  try {
    if (!pdf) {
      pdf = path.join(work, 'original.pdf');
      await renderCopy(html, pageRule(used), pdf, 'chrome');
    }
    const type = kind || kindOf(html), document = type === 'document';
    const it = document && /<main\b[^>]*\bdata-document-kind="it"/.test(html);
    const itForm = it && /<main\b[^>]*\bdata-it-form="true"/.test(html);
    const furniture = document && html.includes('data-document-name=') && (it || html.includes('.document-sheet-footer'));
    const result = check(pdf, { kind: type, margins, work, furniture, itForm });
    const planner = document && /<main class="project-document planner"/.test(html);
    const marks = markSource(html, { document, planner, it, itForm });
    if (result.pages.every((p) => p.size) && (document || (result.pages.length > 1 && marks.groups.some((g) => g.role !== 'body')))) {
      const native = /Quartz|WebKit/i.test(result.producer);
      const painted = path.join(work, 'marked.pdf');
      // WKPrintOperation takes its paper and margins from NSPrintInfo; Chrome uses the page rule.
      const override = own && margin != null ? pageRule(margin) : '';
      await renderCopy(marks.html, (native ? override : pageRule(used)) + marks.css, painted, native ? 'webkit' : 'chrome');
      let matched = checkBoundaries(pdf, painted, marks.groups, result.pages, margins, { document, native, planner, it, itForm });
      if (!matched && native && override) {
        // A native caller may have specified only NSPrintInfo margins and kept the source CSS.
        const unchangedCSS = path.join(work, 'native-paper.pdf');
        await renderCopy(marks.html, marks.css, unchangedCSS, 'webkit');
        matched = checkBoundaries(pdf, unchangedCSS, marks.groups, result.pages, margins, { document, native, planner, it, itForm });
      } else if (!matched && !native) {
        // A saved Chrome PDF can get its paper and margins from the print settings instead of CSS.
        const paper = path.join(work, 'paper.pdf');
        await renderCopy(marks.html, override + marks.css, paper, 'chrome-paper');
        matched = checkBoundaries(pdf, paper, marks.groups, result.pages, margins, { document, planner, it, itForm });
      }
      if (!matched) result.pages[0].reviews.push(document
        ? 'the source reprint has different pagination; check headings, table rows and the credit visually'
        : 'the source reprint has different pagination; check heading and entry boundaries visually');
    }
    return result;
  } finally { fs.rmSync(work, { recursive: true, force: true }); }
}
function measure(file, { margin = null, kind = null } = {}) {
  return inspect(path.resolve(file), { margin, kind });
}
function measurePdf(pdf, { source, margin = null, kind = null }) {
  return inspect(path.resolve(source), { pdf: path.resolve(pdf), margin, kind });
}
const failures = (r) => r.pages.filter((p) => p.problems.length || p.reviews.length);
module.exports = { measure, measurePdf, failures, tools, check, LIMIT, ownMargins, a4Copy, removeCopy, printWebKit };

async function main() {
  const args = process.argv.slice(2), opt = {};
  while (args[0] && args[0].startsWith('--')) { const k = args.shift().slice(2); opt[k] = args.shift(); }
  const show = (name, r) => {
    const bad = failures(r);
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}${r.a4 ? '' : ' (not A4)'}: ` + r.pages.map((p) => `p${p.page} text ${p.text}% ink ${p.ink}%`).join(' · '));
    for (const p of bad) for (const m of [...(p.problems || []), ...(p.reviews || []).map((x) => 'REVIEW ' + x)]) console.log(`     page ${p.page} ${m}`);
    return bad.length > 0;
  };
  try {
    let failed = false;
    if (opt.pdf) failed = show(opt.pdf, await measurePdf(opt.pdf, { source: opt.source, margin: opt.margin == null ? null : Number(opt.margin), kind: opt.kind }));
    else {
      if (!args.length) { console.error('usage: node tools/page-fill.js [--kind plan|form|document] [--margin mm] file.html …'); process.exit(2); }
      for (const f of args) failed = show(f + (opt.margin ? ` (margin ${opt.margin} mm)` : ''), await measure(f, { margin: opt.margin != null ? Number(opt.margin) : null, kind: opt.kind })) || failed;
    }
    process.exitCode = failed ? 1 : 0;
  } catch (e) {
    if (['NOTOOLS', 'NOPRINT', 'CSP', 'NOSTYLE'].includes(e.code)) { console.error('page-fill: ' + e.message + '; nothing was passed.'); process.exitCode = 2; return; }
    throw e;
  }
}

if (require.main === module) main();
