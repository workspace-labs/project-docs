// Reproduce Chrome's PDF API paper settings when the headless command rounds margins differently.
// Chrome DevTools uses two child-process pipes here. No server, browser package or open port.
'use strict';
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

async function print(executable, profile, src, dest, margins) {
  const browser = spawn(executable, ['--headless=new', '--disable-gpu', '--disable-background-networking',
    '--remote-debugging-pipe', '--user-data-dir=' + profile, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const pending = new Map();
  let id = 0, buffer = '', onLoad;
  function send(method, params = {}, sessionId) {
    const key = ++id;
    return new Promise((resolve, reject) => {
      pending.set(key, { resolve, reject });
      browser.stdio[3].write(JSON.stringify({ id: key, method, params, sessionId }) + '\0');
    });
  }
  function stop(error) {
    for (const request of pending.values()) request.reject(error);
    if (onLoad) onLoad.reject(error);
  }
  browser.once('error', stop);
  browser.once('exit', () => stop(new Error('Chrome closed before printing finished')));
  browser.stdio[4].setEncoding('utf8').on('data', (chunk) => {
    const messages = (buffer + chunk).split('\0');
    buffer = messages.pop();
    for (const message of messages) {
      const reply = JSON.parse(message), request = pending.get(reply.id);
      if (request) {
        pending.delete(reply.id);
        if (reply.error) request.reject(new Error(reply.error.message));
        else request.resolve(reply.result);
      }
      if (reply.method === 'Page.loadEventFired' && onLoad?.session === reply.sessionId) onLoad.resolve();
    }
  });
  const timeout = setTimeout(() => { stop(new Error('Chrome timed out printing the reference copy')); browser.kill(); }, 45000);
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.enable', {}, sessionId);
    const loaded = new Promise((resolve, reject) => { onLoad = { session: sessionId, resolve, reject }; });
    await Promise.all([loaded, send('Page.navigate', { url: pathToFileURL(src).href }, sessionId)]);
    await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true }, sessionId);
    const [t, r, b, l] = margins.map((mm) => Number(mm) / 25.4);
    const { data } = await send('Page.printToPDF', { paperWidth: 210 / 25.4, paperHeight: 297 / 25.4,
      marginTop: t, marginRight: r, marginBottom: b, marginLeft: l, scale: 1, printBackground: true,
      displayHeaderFooter: false, preferCSSPageSize: true }, sessionId);
    fs.writeFileSync(dest, Buffer.from(data, 'base64'));
  } finally {
    clearTimeout(timeout);
    browser.kill();
  }
}
const [executable, profile, src, dest, ...margins] = process.argv.slice(2);
print(executable, profile, src, dest, margins).catch((err) => { console.error(err.message); process.exitCode = 1; });
