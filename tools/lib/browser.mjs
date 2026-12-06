// Tiny Chrome DevTools Protocol driver (no npm packages) for screenshots and PDF export.
// Works with Microsoft Edge or Google Chrome, headless, with a throw-away profile folder.
// Needs Node 20+ (the WebSocket client is enabled with --experimental-websocket on Node 20;
// ensureWebSocket() restarts the calling script with that flag when necessary).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function ensureWebSocket() {
  if (typeof WebSocket !== 'undefined') return;
  const run = spawnSync(process.execPath, ['--experimental-websocket', '--no-warnings', ...process.argv.slice(1)], { stdio: 'inherit' });
  process.exit(run.status ?? 1);
}

export function findBrowser() {
  const candidates = [
    process.env.BROWSER_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error('No Edge/Chrome found. Set BROWSER_PATH to the browser executable.');
  return found;
}

/** Start a headless browser. Returns { newPage, close, version }. */
export async function launch() {
  const executable = findBrowser();
  const profile = mkdtempSync(path.join(os.tmpdir(), 'cdp-profile-'));
  const child = spawn(
    executable,
    ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
    { stdio: 'ignore' },
  );

  let endpoint;
  for (let i = 0; i < 150 && !endpoint; i += 1) {
    const file = path.join(profile, 'DevToolsActivePort');
    if (existsSync(file)) {
      const [port, wsPath] = readFileSync(file, 'utf8').trim().split('\n');
      if (port && wsPath) endpoint = `ws://127.0.0.1:${port}${wsPath}`;
    }
    if (!endpoint) await sleep(100);
  }
  if (!endpoint) {
    child.kill();
    throw new Error('Browser did not expose a DevTools endpoint');
  }

  const ws = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error('DevTools connection failed'));
  });

  let nextId = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
      else resolve(msg.result);
    } else if (msg.method) {
      for (const l of listeners) l(msg);
    }
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = (nextId += 1);
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });

  const version = await send('Browser.getVersion');

  async function newPage({ width = 1280, height = 900, mobile = false, scheme = 'light', reducedMotion = true, scale = 1 } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    await call('Page.enable');
    await call('Runtime.enable');
    await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
    await call('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-color-scheme', value: scheme },
        { name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference' },
      ],
    });
    const waitFor = (method, timeout = 20000) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          listeners.delete(listener);
          reject(new Error(`timeout waiting for ${method}`));
        }, timeout);
        const listener = (msg) => {
          if (msg.method === method && msg.sessionId === sessionId) {
            clearTimeout(timer);
            listeners.delete(listener);
            resolve(msg.params);
          }
        };
        listeners.add(listener);
      });

    return {
      async goto(url) {
        const loaded = waitFor('Page.loadEventFired');
        const nav = await call('Page.navigate', { url });
        if (nav.errorText) throw new Error(`${url}: ${nav.errorText}`);
        await loaded;
        await sleep(350);
      },
      async eval(expression) {
        const res = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
        return res.result.value;
      },
      async contentSize() {
        const m = await call('Page.getLayoutMetrics');
        return { width: Math.ceil(m.cssContentSize.width), height: Math.ceil(m.cssContentSize.height) };
      },
      async screenshot(file, { fullPage = false, maxHeight = 4000 } = {}) {
        const params = { format: 'png', fromSurface: true };
        if (fullPage) {
          const size = await this.contentSize();
          params.captureBeyondViewport = true;
          params.clip = { x: 0, y: 0, width: width, height: Math.min(size.height, maxHeight), scale: 1 };
        }
        const { data } = await call('Page.captureScreenshot', params);
        writeFileSync(file, Buffer.from(data, 'base64'));
        return file;
      },
      async pdf(file, options = {}) {
        const { data } = await call('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, ...options });
        writeFileSync(file, Buffer.from(data, 'base64'));
        return file;
      },
      async close() {
        await send('Target.closeTarget', { targetId }).catch(() => {});
      },
    };
  }

  async function close() {
    await send('Browser.close').catch(() => {});
    ws.close();
    await sleep(300);
    child.kill();
    for (let i = 0; i < 10; i += 1) {
      try {
        rmSync(profile, { recursive: true, force: true });
        break;
      } catch {
        await sleep(300);
      }
    }
  }

  return { newPage, close, version: version.product, executable };
}
