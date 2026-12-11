const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');

const checker = path.join(__dirname, '..', 'tools', 'page-fill.js');
const source = '<!doctype html><style>body { color: black }</style><p>Plan</p>';

function scratch(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-page-fill-cleanup-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'plan.html'), source);
  fs.writeFileSync(path.join(dir, '.page-fill-foreign-plan.html'), 'foreign');
  return dir;
}

const survivors = ['.page-fill-foreign-plan.html', 'plan.html'];

test('page-fill removes outstanding copies on exit and forgets copies already removed', (t) => {
  const dir = scratch(t);
  const copy = execFileSync(process.execPath, ['-e', `
    const fs = require('node:fs');
    const { a4Copy, removeCopy } = require(process.argv[1]);
    const removed = a4Copy('plan.html', 10);
    removeCopy(removed);
    fs.renameSync('.page-fill-foreign-plan.html', removed);
    a4Copy('plan.html', 10);
    a4Copy('plan.html', 15);
    console.log(removed);
  `, checker], { cwd: dir, encoding: 'utf8' }).trim();
  assert.deepEqual(fs.readdirSync(dir).sort(), [path.basename(copy), 'plan.html']);
  assert.equal(fs.readFileSync(copy, 'utf8'), 'foreign');
});

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  test(`page-fill cleans its copy and exits on ${signal} while the printer is running`, { skip: process.platform === 'win32' }, async (t) => {
    const dir = scratch(t);
    const bin = path.join(dir, 'bin');
    fs.mkdirSync(bin);
    for (const tool of ['pdfinfo', 'pdftoppm', 'pdftotext', 'pdftohtml']) {
      fs.writeFileSync(path.join(bin, tool), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    }
    const ready = path.join(bin, 'ready');
    const chrome = path.join(bin, 'chrome');
    fs.writeFileSync(chrome, '#!/bin/sh\nprintf "%s\\n" "$$" > "$PRINT_READY"\nexec sleep 30\n', { mode: 0o755 });
    const child = spawn(process.execPath, [checker, '--margin', '10', 'plan.html'], {
      cwd: dir, stdio: 'ignore', env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`,
        TMPDIR: bin, CHROME: chrome, PRINT_READY: ready },
    });
    let printerPid;
    t.after(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
      if (printerPid) {
        try { process.kill(printerPid, 'SIGTERM'); }
        catch (error) { if (error.code !== 'ESRCH') throw error; }
      }
    });
    const deadline = Date.now() + 6000;
    while (!fs.existsSync(ready) && child.exitCode === null && child.signalCode === null && Date.now() < deadline) await delay(20);
    assert.ok(fs.existsSync(ready), 'the printer has started');
    printerPid = Number(fs.readFileSync(ready, 'utf8'));
    assert.equal(fs.readdirSync(dir).filter((name) => name.startsWith('.page-fill-')).length, 2);
    const exited = once(child, 'exit', { signal: AbortSignal.timeout(6000) });
    assert.ok(child.kill(signal));
    assert.deepEqual(await exited, [128 + os.constants.signals[signal], null]);
    assert.deepEqual(fs.readdirSync(dir).sort(), [...survivors, 'bin'].sort());
    assert.equal(fs.readFileSync(path.join(dir, survivors[0]), 'utf8'), 'foreign');
  });
}
