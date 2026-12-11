const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const skill = path.join(__dirname, '..', 'skills', 'project-docs');

function pageFillCopies(folder) {
  const copies = [];
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.name.startsWith('.page-fill-')) copies.push(file);
    else if (entry.isDirectory()) copies.push(...pageFillCopies(file));
  }
  return copies;
}

test('the skill package contains no temporary page-fill copies', () => {
  const copies = pageFillCopies(skill).map((file) => path.relative(skill, file)).sort();
  assert.deepEqual(copies, [], 'temporary .page-fill-* copies in skills/project-docs');
});
