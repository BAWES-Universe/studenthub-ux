#!/usr/bin/env node
// Keyboard check for Tabs in the built Storybook. English uses ArrowRight to move
// forward. Arabic uses ArrowLeft, because the tab list is right to left.
//
//   npm run build-storybook
//   npm run test-tabs

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../storybook-static');
if (!existsSync(join(root, 'iframe.html'))) {
  console.error('Build Storybook first: npm run build-storybook');
  process.exit(2);
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  let file = join(root, decodeURIComponent(url.pathname));
  if (url.pathname.endsWith('/')) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404);
    res.end('missing');
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const { port } = server.address();

const chromePath =
  process.env.CHROME_PATH ||
  ['/usr/local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium'].find((path) =>
    existsSync(path),
  );
if (!chromePath) {
  console.error('No Chrome or Chromium found for the Tabs keyboard test.');
  process.exit(2);
}

const debugPort = 9222 + Math.floor(Math.random() * 1000);
const profile = mkdtempSync(join(tmpdir(), 'tabs-keyboard-'));
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);

async function waitForDebugger() {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${debugPort}/json/version`);
      if (response.ok) return response.json();
    } catch {
      // Chrome is still starting.
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 100));
  }
  throw new Error('Chrome did not open a debugging port.');
}

class Cdp {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 0;
    this.pending = new Map();
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

async function openPage() {
  const version = await waitForDebugger();
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve);
    socket.addEventListener('error', reject);
  });
  const browser = new Cdp(socket);
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const page = {
    async send(method, params = {}) {
      const id = ++browser.nextId;
      browser.socket.send(JSON.stringify({ id, method, params, sessionId }));
      return new Promise((resolve, reject) => browser.pending.set(id, { resolve, reject }));
    },
  };
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  return { browser, page, socket };
}

async function evaluate(page, expression) {
  const result = await page.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'evaluate failed');
  return result.result.value;
}

async function press(page, key) {
  const codes = {
    ArrowRight: { code: 'ArrowRight', windowsVirtualKeyCode: 39 },
    ArrowLeft: { code: 'ArrowLeft', windowsVirtualKeyCode: 37 },
    Home: { code: 'Home', windowsVirtualKeyCode: 36 },
    End: { code: 'End', windowsVirtualKeyCode: 35 },
  };
  const meta = codes[key];
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, ...meta });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, ...meta });
}

async function runCase(page, name, storyId, forwardKey) {
  await page.send('Page.navigate', { url: `http://127.0.0.1:${port}/iframe.html?id=${storyId}` });
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    const count = await evaluate(page, 'document.querySelectorAll("[role=tab]").length');
    if (count >= 2) break;
    await new Promise((resolveWait) => setTimeout(resolveWait, 100));
  }
  await evaluate(page, 'document.querySelector("[role=tab]").focus()');
  const first = await evaluate(page, 'document.querySelector("[role=tab][aria-selected=true]")?.textContent?.trim()');
  await press(page, forwardKey);
  const afterForward = await evaluate(page, 'document.querySelector("[role=tab][aria-selected=true]")?.textContent?.trim()');
  const focused = await evaluate(page, 'document.activeElement?.textContent?.trim()');
  if (!afterForward || afterForward === first || focused !== afterForward) {
    throw new Error(`${name}: ${forwardKey} left selection on "${afterForward}" and focus on "${focused}"`);
  }
  const backKey = forwardKey === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
  await press(page, backKey);
  if ((await evaluate(page, 'document.querySelector("[role=tab][aria-selected=true]")?.textContent?.trim()')) !== first) {
    throw new Error(`${name}: ${backKey} did not move back to the first tab`);
  }
  await press(page, 'Home');
  if ((await evaluate(page, 'document.querySelector("[role=tab][aria-selected=true]")?.textContent?.trim()')) !== first) {
    throw new Error(`${name}: Home did not return to the first tab`);
  }
  await press(page, 'End');
  const last = await evaluate(
    page,
    'document.querySelectorAll("[role=tab]")[document.querySelectorAll("[role=tab]").length - 1]?.textContent?.trim()',
  );
  if ((await evaluate(page, 'document.querySelector("[role=tab][aria-selected=true]")?.textContent?.trim()')) !== last) {
    throw new Error(`${name}: End did not select the last tab`);
  }
  console.log(`${name}: ${forwardKey}, Home and End moved selection and focus.`);
}

let socket;
try {
  const opened = await openPage();
  socket = opened.socket;
  await runCase(opened.page, 'English LTR', 'components-navigation--tabs-default', 'ArrowRight');
  await runCase(opened.page, 'Arabic RTL', 'components-navigation--arabic', 'ArrowLeft');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  socket?.close();
  chrome.kill('SIGKILL');
  server.close();
  rmSync(profile, { recursive: true, force: true });
}
