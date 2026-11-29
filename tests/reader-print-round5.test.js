'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { render } = require('../skills/project-docs/scripts/read-page');
const { readDoc } = require('../skills/project-docs/scripts/reader-markdown');

function views(id, markdown) {
  const [screen, paper] = render({docs:[readDoc(markdown, id, id === 'design' ? 'DESIGN.md' : 'docs/' + id + '.md')]}).split('<div class="print-sheet">');
  return {screen, paper:paper.slice(paper.indexOf('<div class="print-columns">'))};
}

test('F06 counts the two unprinted children of the numbered incident response', () => {
  const {paper} = views('security', '# Security: Test archive\n## If something goes wrong\n'
    + '- **Tell first:** the archivist.\n  - Confirm the callback number.\n  - Record the incident ID.\n'
    + '- **Do first:** pause imports.\n- **Tell the people affected:** notify the owner.');
  assert.match(paper, /<ol class="print-response">[\s\S]*?<\/ol><small[^>]*>2 more in the source/);
});

test('F06 counts the Design instruction and each row after its featured color table', () => {
  const {paper} = views('design', '# DESIGN.md: Log book\n## Colors\n'
    + '| Name | Color | Used for |\n|---|---|---|\n| Ledger | #123456 | Ink |\n\nAsk the owner before changing ink.\n\n'
    + '| Name | Color | Used for |\n|---|---|---|\n| Alert | #AB3434 | Date |');
  assert.match(paper, /<td>Ledger<\/td>[\s\S]*?<\/table><small[^>]*>2 more in the source/);
});

test('F06 counts entries in unfeatured sections, including untitled introductory text', () => {
  const {paper} = views('security', '# Security: Archive\nIntroductory text.\n## Work rules\n- Rule\n## Audit\n- Entry\n  - Detail');
  assert.match(paper, /print-related[\s\S]*Audit[\s\S]*3 more in the source/);
});

