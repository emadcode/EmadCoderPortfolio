/**
 * Automated individual verification of ALL 36 per-model laptop GLBs in local headless Chrome (SwiftShader WebGL).
 * Uses Node.js built-in WebSocket + fetch (zero external packages).
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const MANIFEST_PATH = path.join(REPO_ROOT, 'apps', 'web', 'public', 'models', 'laptops', 'manifest.json');
const BASE_URL = 'http://127.0.0.1:4173';
const SHOTS_DIR = process.env.SHOTS_DIR || path.join(os.tmpdir(), 'wavei-shots');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const CDP_PORT = 9337;

fs.mkdirSync(SHOTS_DIR, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

const SHOWCASE_3D = new Set([
  'lap-rog-strix-g16-g614',
  'lap-legion-slim-5-16aph8',
  'lap-alienware-m16-r2',
  'lap-macbook-pro-14-m3-pro',
  'lap-omen-16-wd0',
  'lap-predator-helios-neo-16-phn16',
  'lap-thinkpad-e14-g5',
  'lap-xps-13-9340',
  'lap-proart-p16-h7606',
  'lap-msi-cyborg-15-a13vf',
  'lap-macbook-air-m3-13',
  'lap-latitude-5440',
]);

const SHOWCASE_DISASSEMBLY = [
  'lap-rog-strix-g16-g614',
  'lap-macbook-air-m3-13',
  'lap-msi-cyborg-15-a13vf',
  'lap-legion-slim-5-16aph8',
];

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    };
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || 'Eval failed');
    return res.result?.value;
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForTab(labelSubstring, cdp, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const found = await cdp.eval(`(() => {
      const tabs = [...document.querySelectorAll('button[role="tab"]')];
      const t = tabs.find(b => b.textContent && b.textContent.includes(${JSON.stringify(labelSubstring)}));
      if (!t) return null;
      return { disabled: t.disabled, selected: t.getAttribute('aria-selected') };
    })()`);
    if (found) return found;
    await sleep(250);
  }
  return null;
}

async function clickButtonByText(text, cdp) {
  return await cdp.eval(`(() => {
    const btns = [...document.querySelectorAll('button')];
    const b = btns.find(x => x.textContent && x.textContent.trim().includes(${JSON.stringify(text)}) && !x.disabled);
    if (!b) return false;
    b.scrollIntoView({ block: 'center', behavior: 'instant' });
    b.click();
    return true;
  })()`);
}

async function scrollViewerToTop(cdp) {
  await cdp.eval(`(() => {
    const el = document.querySelector('[role="tablist"]');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
    window.scrollBy(0, -80);
  })()`);
  await sleep(300);
}

async function main() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-wavei-'));
  const chrome = spawn(CHROME_PATH, [
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${userDataDir}`,
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--window-size=1440,900',
    'about:blank',
  ], { stdio: 'ignore' });

  let cdp;
  try {
    // Wait for Chrome DevTools endpoint
    let target;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
        if (res.ok) {
          const list = await res.json();
          target = list.find((t) => t.type === 'page');
          if (target) break;
        }
      } catch {}
      await sleep(300);
    }
    if (!target) throw new Error('Chrome DevTools failed to start');

    cdp = new CDPClient(target.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    const networkLog = [];
    const jsErrors = [];
    cdp.on('Network.responseReceived', (p) => {
      networkLog.push({ url: p.response.url, status: p.response.status });
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      jsErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
    });
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') {
        const txt = (p.args || []).map((a) => a.value || a.description || '').join(' ');
        if (!txt.includes('/api/v1/')) jsErrors.push(txt);
      }
    });

    const results = [];
    const frameHashes = new Set();

    console.log(`Verifying ALL ${manifest.length} laptops individually on ${BASE_URL}...`);
    for (let i = 0; i < manifest.length; i++) {
      const entry = manifest[i];
      const netStart = networkLog.length;
      const errStart = jsErrors.length;

      await cdp.send('Page.navigate', { url: `${BASE_URL}/services?previewLaptop=${encodeURIComponent(entry.modelId)}` });
      const tab = await waitForTab('3D Preview', cdp, 18000);
      if (!tab || tab.disabled) {
        results.push({ id: entry.modelId, ok: false, reason: '3D tab missing or disabled' });
        console.log(`  FAIL [${i + 1}/36] ${entry.modelId}: 3D tab missing/disabled`);
        continue;
      }

      await clickButtonByText('3D Preview', cdp);

      // Wait for exact GLB HTTP 200
      const glbSuffix = `/models/laptops/${entry.modelId}.glb`;
      let glbStatus = null;
      const t0 = Date.now();
      while (Date.now() - t0 < 20000) {
        const recent = networkLog.slice(netStart);
        const hit = recent.find((r) => r.url.endsWith(glbSuffix));
        if (hit) {
          glbStatus = hit.status;
          break;
        }
        await sleep(250);
      }
      // Wait for WebGL canvas to draw and settle camera
      await sleep(1600);
      await scrollViewerToTop(cdp);
      await sleep(600);

      const recentNet = networkLog.slice(netStart);
      const badLegacy = recentNet.some((r) => /laptop-gaming\.glb|laptop-pro\.glb/.test(r.url));
      const badEco = recentNet.some((r) => /\/api\/v1\/assistant|elevenlabs|gemini/i.test(r.url));
      const recentErrs = jsErrors.slice(errStart);
      const canvasRect = await cdp.eval(`(() => {
        const c = document.querySelector('canvas');
        if (!c) return null;
        const r = c.getBoundingClientRect();
        return { x: Math.max(0, Math.round(r.x)), y: Math.max(0, Math.round(r.y)), width: Math.round(r.width), height: Math.round(r.height) };
      })()`);

      let shotHash = null;
      if (canvasRect && canvasRect.width > 100 && canvasRect.height > 100) {
        const shot = await cdp.send('Page.captureScreenshot', {
          format: 'png',
          clip: {
            x: canvasRect.x,
            y: canvasRect.y,
            width: Math.min(canvasRect.width, 1440 - canvasRect.x),
            height: Math.min(canvasRect.height, 900 - canvasRect.y),
            scale: 1,
          },
        });
        const buf = Buffer.from(shot.data, 'base64');
        shotHash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
        frameHashes.add(shotHash);

        if (SHOWCASE_3D.has(entry.modelId)) {
          const full = await cdp.send('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(SHOTS_DIR, `3d-${entry.modelId}.png`), Buffer.from(full.data, 'base64'));
        }
      }

      const ok = glbStatus === 200 && !badLegacy && !badEco && recentErrs.length === 0 && Boolean(canvasRect);
      results.push({
        id: entry.modelId,
        archetype: entry.archetype,
        fans: entry.fanCount,
        glbStatus,
        badLegacy,
        badEco,
        errors: recentErrs,
        shotHash,
        ok,
      });
      console.log(
        `  ${ok ? 'OK  ' : 'FAIL'} [${String(i + 1).padStart(2, ' ')}/36] ${entry.modelId.padEnd(34)} glb=${glbStatus} hash=${shotHash} errs=${recentErrs.length}`
      );
    }

    // Disassembly + Explode showcase captures
    console.log('\nCapturing Disassembly & Explode showcase views...');
    for (const id of SHOWCASE_DISASSEMBLY) {
      await cdp.send('Page.navigate', { url: `${BASE_URL}/services?previewLaptop=${encodeURIComponent(id)}` });
      await waitForTab('3D Disassembly', cdp, 18000);
      await clickButtonByText('3D Disassembly', cdp);
      await sleep(2200);
      await scrollViewerToTop(cdp);
      // Capture clean internals top-down view
      const shotIn = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SHOTS_DIR, `internals-${id}.png`), Buffer.from(shotIn.data, 'base64'));
      // Click Explode button for exploded 3D layers shot
      await clickButtonByText('Explode', cdp);
      await sleep(1400);
      const shotEx = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SHOTS_DIR, `exploded-${id}.png`), Buffer.from(shotEx.data, 'base64'));
      console.log(`  OK disassembly + exploded: ${id}`);
    }

    // Light Mode + Arabic RTL capture on ROG Strix G16
    await cdp.send('Page.navigate', { url: `${BASE_URL}/services?previewLaptop=lap-rog-strix-g16-g614` });
    await waitForTab('3D Preview', cdp, 15000);
    await cdp.eval(`localStorage.setItem('emadcoder-theme', 'light');`);
    await cdp.send('Page.reload');
    await waitForTab('3D Preview', cdp, 15000);
    await clickButtonByText('3D Preview', cdp);
    await sleep(2000);
    // Toggle Light Mode via header button if still dark, then Arabic
    await cdp.eval(`(() => {
      const html = document.documentElement;
      if (html.classList.contains('dark')) {
        const tb = [...document.querySelectorAll('header button')].find(b => /theme|light|dark/i.test(b.getAttribute('aria-label')||''));
        tb?.click();
      }
      const lb = [...document.querySelectorAll('header button')].find(b => /arabic|AR/i.test((b.getAttribute('aria-label')||'') + b.textContent));
      lb?.click();
    })()`);
    await sleep(1800);
    await scrollViewerToTop(cdp);
    const shotArLight = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SHOTS_DIR, 'light-ar-rog-strix-g16.png'), Buffer.from(shotArLight.data, 'base64'));
    console.log('  OK light-ar-rog-strix-g16.png');

    // Mobile 390x844 overflow check & capture
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.eval(`localStorage.removeItem('emadcoder-theme');`);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/services?previewLaptop=lap-legion-slim-5-16aph8` });
    await waitForTab('3D Preview', cdp, 15000);
    await clickButtonByText('3D Preview', cdp);
    await sleep(2200);
    const overflow = await cdp.eval(`document.documentElement.scrollWidth - window.innerWidth`);
    await scrollViewerToTop(cdp);
    const shotMob = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SHOTS_DIR, 'mobile-390-legion-slim-5.png'), Buffer.from(shotMob.data, 'base64'));
    console.log(`  OK mobile-390-legion-slim-5.png (horizontal overflow: ${overflow}px)`);

    const passed = results.filter((r) => r.ok).length;
    const summary = {
      total: results.length,
      passed,
      failed: results.length - passed,
      uniqueFrameHashes: frameHashes.size,
      mobileOverflowPx: overflow,
      shotsDir: SHOTS_DIR,
      results,
    };
    const reportPath = path.join(SHOTS_DIR, 'verify-36-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2));
    console.log(`\nSUMMARY: ${passed}/${results.length} PASSED | unique frame hashes: ${frameHashes.size} | report: ${reportPath}`);
    if (passed !== results.length) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    chrome.kill();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
