'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const md = require('../skills/project-docs/scripts/reader-markdown');
const { renderDocument } = require('../skills/project-docs/scripts/reader-sections');

for (const ar of [false, true]) {
  const clinic = ar ? 'cedar-clinic-ar' : 'cedar-clinic';
  const fixture = file => fs.readFileSync(path.join(__dirname, '../skills/project-docs/examples', clinic, file), 'utf8');
  function body(id, source) {
    const doc = md.readDoc(source, id, id + '.md');
    return renderDocument(doc, { ...md, ar, box: (_, html) => '<section>' + html + '</section>' }).body;
  }
  function change(old, current) {
    return ar ? 'تغيّر في 2026-12-01: من ' + old + ' إلى ' + current + '، لأن العيادة وافقت عليه.'
      : 'Changed 2026-12-01: ' + old + ' → ' + current + ', because the clinic approved it.';
  }
  function visibleNote(html, note) {
    assert.ok(html.includes('<p class="change">' + md.esc(note) + '</p>'), note);
  }

  test(clinic + ' protection: current design choices and their notes survive table and list changes', () => {
    const main = ar ? 'اللون الرئيسي' : 'Main color';
    const heading = ar ? 'العناوين' : 'Headings';
    const oldFont = ar ? 'Noto Naskh Arabic' : 'Lora';
    const font = ar ? 'Amiri' : 'Instrument Sans';
    const corners = ar ? 'الزوايا' : 'Corners';
    const colourNote = change(main + ' #1F6B4A', '#0B4F9E');
    const fontNote = change(heading + ' ' + oldFont, font);
    const cornersNote = change('12 px', '16 px');
    const source = fixture('DESIGN.md')
      .replaceAll('#1F6B4A', '#0B4F9E')
      .replace(/(^\| (?:Error|الخطأ) \|.*)/m, '$1\n\n- ' + colourNote)
      .replace('| ' + heading + ' | ' + oldFont, '| ' + heading + ' | ' + font)
      .replace(/--font-heading: "[^"]+"/, '--font-heading: "' + font + '"')
      .replace(/(^\| (?:Arabic|النص) \|[^\n]*Noto Naskh Arabic[^\n]*)/m, '$1\n\n- ' + fontNote)
      .replace(/(\*\*(?:Corners|الزوايا):\*\* )12( px.*)/, (_, label, rest) => label + '16' + rest + '\n  - ' + cornersNote)
      .replace('--radius: 12px;', '--radius: 16px;');

    const html = body('design', source);
    const swatches = [...html.matchAll(/class="design-swatch"><i style="background:([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(swatches, ['#F7FAF8','#FFFFFF','#14231C','#4A5D54','#0B4F9E','#FFFFFF','#D5E2DB','#B42318']);
    assert.ok(html.includes('<div class="design-piece" style="background:#0B4F9E;color:#FFFFFF'));
    assert.doesNotMatch(html, /style="[^"]*#1F6B4A/);
    assert.ok(html.includes('<td>' + heading + '</td><td><span class="font-specimen" style="font-family:&quot;' + font + '&quot;'));
    assert.ok(html.includes('<strong>' + corners + ':</strong> <span>16 px'));
    const ready = html.match(/<pre><code>([^]*?)<\/code><\/pre>/)[1];
    assert.ok(ready.includes('--color-main: #0B4F9E;') && ready.includes('--font-heading: &quot;' + font + '&quot;'));
    assert.ok(ready.includes('--radius: 16px;'));
    for (const note of [colourNote, fontNote, cornersNote]) visibleNote(html, note);
  });

  test(clinic + ' protection: a Visits change preserves every column row, its current example and its history', () => {
    const note = change(ar ? 'مثال status booked' : 'status example booked', 'moved');
    const source = fixture('docs/data.md')
      .replace(/(^\| status \|.*\| )booked( \|)/m, '$1moved$2')
      .replace(/(^\| reminder_sent_at \|.*)/m, '$1\n\n- ' + note);
    const html = body('data', source);
    const tables = html.match(/<table>[^]*?<\/table>/g);
    const visits = tables.find(t => t.includes('<td>status</td>'));
    assert.deepEqual([...visits.matchAll(/<tr><td>([^<]*)<\/td>/g)].map(m => m[1]),
      ['id','patient_id','doctor_id','starts_at','status','reminder_sent_at']);
    assert.match(visits, /<td>status<\/td><td>[^<]+<\/td><td>moved<\/td>/);
    visibleNote(html, note);
  });

  test(clinic + ' protection: the Security drawing uses the current staff sign-in and keeps its note in the text', () => {
    const label = ar ? 'موظفو الاستقبال' : 'Front desk staff';
    const oldRule = ar ? 'يدخلون بحساب Microsoft 365 الخاص بالعيادة، ويرون كل المواعيد.'
      : 'sign in with their clinic Microsoft 365 account, and see every visit.';
    const rule = ar ? 'يدخلون بمفتاح مرور العيادة.' : 'sign in with a clinic passkey.';
    const note = change(oldRule, rule);
    const html = body('security', fixture('docs/security.md').replace(oldRule, rule + '\n  - ' + note));
    const svg = html.match(/<svg[^]*?<\/svg>/)[0];
    assert.ok(svg.includes('>' + label + '</text>') && svg.includes('>' + rule + '</text>'));
    assert.doesNotMatch(svg, /clinic Microsoft|يدخلون بحساب/);
    visibleNote(html, note);
  });
}
