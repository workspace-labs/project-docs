'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { readProject } = require('../skills/project-docs/scripts/read-page');
const { esc, inline, table, renderBlocks, readDoc } = require('../skills/project-docs/scripts/reader-markdown');
const { renderPrint } = require('../skills/project-docs/scripts/reader-print');
const { renderTrd } = require('../skills/project-docs/scripts/reader-trd');
const { renderDocument } = require('../skills/project-docs/scripts/reader-sections');

function printDocs(example, edit = doc => doc.source) {
  const project = readProject(path.join(__dirname, '../skills/project-docs/examples', example));
  const docs = project.docs.map(doc => readDoc(edit(doc), doc.id, doc.file));
  const developer = ['trd', 'design', 'data', 'security', 'agents'];
  return Object.fromEntries(docs.filter(doc => developer.includes(doc.id)).map(doc => {
    const ctx = { docs, ar: doc.ar, esc, inline, table, renderBlocks, box: (title, html) => '<section>' + html + '</section>', openItems: doc.openItems };
    const screen = doc.id === 'trd' ? renderTrd(doc, ctx) : renderDocument(doc, ctx);
    const paper = renderPrint(doc, ctx, { ...screen, name: doc.id, project: doc.title, lead: '' });
    return [doc.id, paper];
  }));
}

test('each English print overview includes its document facts, source and full reader reference', () => {
  const print = printDocs('cedar-clinic');
  assert.equal(Object.keys(print).length, 4);
  for (const [id, html] of Object.entries(print)) {
    assert.ok(html.includes('docs/read.html#' + id));
    assert.ok(html.includes(id === 'design' ? 'DESIGN.md' : 'docs/' + id + '.md'));
    assert.match(html, /Print overview/);
  }
  assert.match(print.trd, /<svg.*?role="img"/s);
  assert.match(print.trd, /id="print-trd-arrow-ink"/);
  assert.doesNotMatch(print.trd, /id="trd-arrow-ink"/);
  assert.match(print.design, /colour-chip/);
  assert.match(print.data, /<svg class="sheets-diagram"[^>]*visits.patient_id references patients.id/);
  assert.match(print.design, /class="font-specimen" style="font-family:&quot;Plus Jakarta Sans&quot;/);
  assert.match(print.data, /audit_events/);
  assert.match(print.security, /Tell the people affected/);
});

test('print excerpts say what was omitted and identify the source in Arabic', () => {
  const print = printDocs('cedar-clinic-ar');
  assert.match(print.trd, /تغيّر في 2026-10-08/);
  // The text stays Arabic; engineering labels are English on both pages.
  assert.match(print.trd, /more in the source/);
  assert.match(print.trd, /Print overview/);
  assert.match(print.trd, /Full text, decisions and change history/);
});

test('unstructured and unusually long documents keep bounded paper excerpts and report skipped sections', () => {
  const title = 'Long title '.repeat(500);
  const sections = Array.from({ length:150 }, (_,i) => ({title:'Section '+i, blocks:[{t:'para', lines:[title]}]}));
  const doc = {id:'plan', title, source:'# Plan', version:'', file:'docs/plan.md', openItems:[], sections};
  const html = renderPrint(doc,{ar:false,esc},{name:'Plan',project:title,lead:'Plan overview',body:'',extras:''});
  assert.ok(html.length < 4800);
  assert.match(html, /138 more in the source/);
  assert.doesNotMatch(html, /…|Long title/);
  assert.match(html, /<footer>.*docs\/read.html#plan.*docs\/plan.md.*<\/footer><\/div>$/s);
});

test('incident numbering is reserved for the verified source sequence in both languages', () => {
  for (const example of ['cedar-clinic', 'cedar-clinic-ar']) {
    const original = printDocs(example).security;
    assert.match(original, /<ol class="print-response">/);
    const swapped = printDocs(example, doc => doc.id !== 'security' ? doc.source : doc.source.replace(
      /(## (?:If something goes wrong|إذا حدث خطأ)\n)([^\n]+)\n([^\n]+)/u, '$1$3\n$2')).security;
    assert.doesNotMatch(swapped, /<ol class="print-response">/);
    assert.match(swapped, /<ul class="print-response"><li>(?:Do first|افعل أولًا)/u);
  }
});

function onePaper(id, markdown) {
  const doc = readDoc(markdown,id,'docs/' + id + '.md');
  const ctx = { docs:[doc], ar:doc.ar, esc, inline, table, renderBlocks, openItems:doc.openItems,
    box:(title,html) => '<section>' + html + '</section>' };
  const screen = id === 'trd' ? renderTrd(doc,ctx) : renderDocument(doc,ctx);
  return renderPrint(doc, ctx, {...screen, name:id, project:'Example', lead:''});
}

test('a privacy table retains entire fields, marks, access and retention cells on paper', () => {
  const rows = ['| patients.phone | 🔒 personal | Clerk | One day |','| accounts.secret | 🔐 secret | Nobody | One hour |'];
  const md = '# Security: Example\n## Personal data\n| Column | Mark | Who sees it | How long kept |\n|---|---|---|---|\n';
  const html = onePaper('security', md + rows.join('\n'));
  assert.match(html, /<tr><td>patients.phone<\/td><td>🔒 personal<\/td><td>Clerk<\/td><td>One day<\/td><\/tr>/);
  assert.match(html, /<tr><td>accounts.secret<\/td><td>🔐 secret<\/td><td>Nobody<\/td><td>One hour<\/td><\/tr>/);
  assert.doesNotMatch(html, /\|---|\| Clerk|Clerk…/);
  const many = onePaper('security', md + [rows[0].replace('Clerk','oversized'.repeat(1000)), ...Array(60).fill(rows[1])].join('\n'));
  assert.doesNotMatch(many,/patients.phone|oversized/);
  assert.match(many,/57 more in the source/);
  assert.equal((many.match(/<td>accounts.secret/g) || []).length,4);
});

test('generic nested Markdown tables use the same whole-row paper budget', () => {
  const table = ['| A | B |','|---|---|','| Yes | Left \\| right |','| Too long | ' + 'W'.repeat(800) + ' |'];
  for (const prefix of ['', '> ']) {
    const html = onePaper('security','# Security: Example\n## Instructions\n' + table.map(line => prefix + line).join('\n'));
    assert.match(html, /<td>Yes<\/td><td>Left \| right<\/td>/);
    assert.match(html, /1 more in the source/);
    assert.doesNotMatch(html, /\|---|Too long|W{4}/);
  }
});

test('large deployments and schemas use bounded paper views and retain both source pointers last', () => {
  const services = Array.from({length:60},(_,i) =>
    '- TBD: the regional service ' + i + ' approved by the clinic and its operations managers to send private appointment reminders. Decided when a quote arrives.');
  const trd = printDocs('cedar-clinic', doc => doc.id === 'trd' ? doc.source.replace(/## Outside services[\s\S]*?(?=## AI part)/u,
    '## Outside services\n' + services.join('\n') + '\n\n') : doc.source).trd;
  assert.ok((trd.match(/data-part="pending"/g) || []).length <= 2);
  assert.match(trd,/class="trd-host"/);
  assert.match(trd,/\d+ more in the source/);
  assert.doesNotMatch(trd,/service 59/);
  const sheet = i => '### Sheet '+i+'\n| Column | Type | Mark | Meaning |\n|---|---|---|---|\n' +
    Array.from({length:22}, (_,j) => '| column_'+ j +' | text | Normal | Field |').join('\n');
  const data = onePaper('data','# Data: Example\n## Sheets\n' + Array.from({length:50},(_,i) => sheet(i)).join('\n'));
  assert.match(data,/Sheet 0/);
  assert.doesNotMatch(data,/Sheet 49|column_21/);
  assert.match(data,/\d+ more in the source/);
  for (const [id,html] of [['trd',trd],['data',data]]) {
    assert.match(html,new RegExp('<footer>.*docs/read.html#' + id + '.*docs/' + id + '.md.*</footer></div>$','s'));
  }
});

test('specialized overviews keep nested source tables out of prose and drawing labels', () => {
  const table = '- Choice | Value\n  ---|---\n  Active | Confirmed';
  const trd = onePaper('trd','# TRD: Example\n## Screen\n'+ table +'\n\n## Running cost\n'+table);
  assert.match(trd, /See the table in the source/);
  assert.doesNotMatch(trd, /<svg|---\||\|---|Choice \| Value/);
  const incident = onePaper('security','# Security: Example\n## If something goes wrong\n'+table);
  assert.match(incident, /<td>Active<\/td><td>Confirmed<\/td>/);
  assert.doesNotMatch(incident,/---\||\|---|Choice \| Value/);
});


