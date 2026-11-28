/**
 * Capture live demo screenshots for Mesh, SFU, and Dashboard (all major UI cases).
 * Requires servers already running on default ports.
 *
 *   node demo/capture-demo-screenshots.mjs
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'package.json'));
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'demo', 'screenshots');
const CHROME = process.env.PUPPETEER_EXECUTABLE_PATH
  || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const MESH = 'http://127.0.0.1:5173';
const SFU = 'http://127.0.0.1:5174';
const DASH = 'http://127.0.0.1:5181';

fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shot(page, name) {
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log('  ✓', name);
  return file;
}

async function dismissSplash(page) {
  // Splash skips on click/key; wait for React to flip app-shell to is-revealed
  await page.mouse.click(700, 450).catch(() => {});
  for (let i = 0; i < 40; i++) {
    const revealed = await page.evaluate(() => {
      const shell = document.getElementById('app-shell');
      return !!shell?.classList.contains('is-revealed')
        && !shell.classList.contains('is-behind-splash');
    });
    if (revealed) break;
    await sleep(100);
  }
  await sleep(500);
}

async function setTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.setAttribute('data-theme', t);
    try {
      localStorage.setItem('mesh-call-theme', t);
      localStorage.setItem('sfu-call-theme', t);
    } catch {}
    const buttons = Array.from(document.querySelectorAll('button'));
    const label = t === 'blue-steel' ? /blue/i : /obsidian/i;
    const btn = buttons.find((b) => label.test(b.textContent || ''));
    if (btn) btn.click();
  }, theme);
  await sleep(400);
}

async function fillJoin(page, { room, peer, video = false }) {
  await page.evaluate(
    ({ room, peer, video }) => {
      const inputs = Array.from(document.querySelectorAll('input'));
      const roomInput =
        inputs.find((i) => /room/i.test(i.name || i.id || i.placeholder || '')) ||
        inputs[0];
      const peerInput =
        inputs.find((i) => /peer|identity|name/i.test(i.name || i.id || i.placeholder || '')) ||
        inputs[1];
      if (roomInput) {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        setter?.call(roomInput, room);
        roomInput.dispatchEvent(new Event('input', { bubbles: true }));
        roomInput.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (peerInput) {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        setter?.call(peerInput, peer);
        peerInput.dispatchEvent(new Event('input', { bubbles: true }));
        peerInput.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const toggles = Array.from(document.querySelectorAll('input[type="checkbox"], button, label'));
      const videoToggle = toggles.find((el) => /video/i.test(el.textContent || el.getAttribute('aria-label') || ''));
      // Prefer checkbox associated with video
      const cb = document.querySelector('input[type="checkbox"]');
      if (cb && cb.checked !== video) cb.click();
      else if (videoToggle && video) videoToggle.click();
    },
    { room, peer, video },
  );
  await sleep(300);
}

async function clickJoin(page) {
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) =>
      /^join/i.test((b.textContent || '').trim()),
    );
    if (btn) btn.click();
  });
}

async function waitConnected(page, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ok = await page.evaluate(() => {
      const badge = document.getElementById('connection-badge');
      const text = (badge?.textContent || '').toLowerCase();
      return text.includes('live') || text.includes('connected');
    });
    if (ok) return true;
    await sleep(400);
  }
  return false;
}

async function openMesh(browser, qs = '') {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  await page.goto(`${MESH}/${qs}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await sleep(1200);
  return page;
}

async function openSfu(browser, qs = '') {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  await page.goto(`${SFU}/${qs}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await sleep(1200);
  return page;
}

async function captureMeshCases(browser) {
  console.log('\n== Mesh ==');

  // Splash
  {
    const page = await openMesh(browser, '?roomId=demo&peerId=p1');
    await sleep(800);
    await shot(page, '01-mesh-splash');
    await dismissSplash(page);
    await shot(page, '02-mesh-idle-join-form-obsidian');
    await setTheme(page, 'blue-steel');
    await shot(page, '03-mesh-idle-join-form-blue-steel');
    await setTheme(page, 'obsidian-glass');
    await page.close();
  }

  // Solo connected (audio)
  {
    const page = await openMesh(
      browser,
      '?roomId=demo-mesh&peerId=solo&autojoin=1',
    );
    await waitConnected(page);
    await sleep(2000);
    await shot(page, '04-mesh-connected-solo-audio');
    await page.close();
  }

  // 2-party audio
  {
    const p1 = await openMesh(browser, '?roomId=demo-mesh2&peerId=p1&autojoin=1');
    const p2 = await openMesh(browser, '?roomId=demo-mesh2&peerId=p2&autojoin=1');
    await waitConnected(p1);
    await waitConnected(p2);
    await sleep(4000);
    await shot(p1, '05-mesh-connected-2peers-audio-p1');
    await shot(p2, '06-mesh-connected-2peers-audio-p2');
    await p1.close();
    await p2.close();
  }

  // 3-party audio
  {
    const pages = [];
    for (const id of ['p1', 'p2', 'p3']) {
      pages.push(await openMesh(browser, `?roomId=demo-mesh3&peerId=${id}&autojoin=1`));
    }
    for (const p of pages) await waitConnected(p);
    await sleep(5000);
    await shot(pages[0], '07-mesh-connected-3peers-audio');
    for (const p of pages) await p.close();
  }

  // Video enabled 2-party
  {
    const p1 = await openMesh(
      browser,
      '?roomId=demo-mesh-vid&peerId=p1&autojoin=1&video=1',
    );
    const p2 = await openMesh(
      browser,
      '?roomId=demo-mesh-vid&peerId=p2&autojoin=1&video=1',
    );
    await waitConnected(p1);
    await waitConnected(p2);
    await sleep(5000);
    await shot(p1, '08-mesh-connected-2peers-video');
    await setTheme(p1, 'blue-steel');
    await shot(p1, '09-mesh-connected-2peers-video-blue-steel');
    await p1.close();
    await p2.close();
  }

  // Manual join flow (no autojoin) then leave → idle
  {
    const page = await openMesh(browser, '');
    await dismissSplash(page);
    await fillJoin(page, { room: 'demo-manual', peer: 'host', video: false });
    await shot(page, '10-mesh-form-filled-before-join');
    await clickJoin(page);
    await waitConnected(page);
    await sleep(2000);
    await shot(page, '11-mesh-after-manual-join');
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        /leave/i.test(b.textContent || ''),
      );
      btn?.click();
    });
    await sleep(1500);
    await shot(page, '12-mesh-after-leave-idle');
    await page.close();
  }
}

async function captureSfuCases(browser) {
  console.log('\n== SFU ==');

  {
    const page = await openSfu(browser, '?roomName=demo&identity=p1');
    await sleep(800);
    await shot(page, '13-sfu-splash');
    await dismissSplash(page);
    await shot(page, '14-sfu-idle-join-form-obsidian');
    await setTheme(page, 'blue-steel');
    await shot(page, '15-sfu-idle-join-form-blue-steel');
    await page.close();
  }

  {
    const page = await openSfu(
      browser,
      '?roomName=demo-sfu&identity=solo&autojoin=1',
    );
    await waitConnected(page);
    await sleep(2500);
    await shot(page, '16-sfu-connected-solo-audio');
    await page.close();
  }

  {
    const p1 = await openSfu(
      browser,
      '?roomName=demo-sfu2&identity=p1&autojoin=1',
    );
    const p2 = await openSfu(
      browser,
      '?roomName=demo-sfu2&identity=p2&autojoin=1',
    );
    await waitConnected(p1);
    await waitConnected(p2);
    await sleep(5000);
    await shot(p1, '17-sfu-connected-2peers-audio');
    await shot(p2, '18-sfu-connected-2peers-audio-p2');
    await p1.close();
    await p2.close();
  }

  {
    const pages = [];
    for (const id of ['p1', 'p2', 'p3']) {
      pages.push(
        await openSfu(browser, `?roomName=demo-sfu3&identity=${id}&autojoin=1`),
      );
    }
    for (const p of pages) await waitConnected(p);
    await sleep(6000);
    await shot(pages[0], '19-sfu-connected-3peers-audio');
    for (const p of pages) await p.close();
  }

  {
    const p1 = await openSfu(
      browser,
      '?roomName=demo-sfu-vid&identity=p1&autojoin=1&video=1',
    );
    const p2 = await openSfu(
      browser,
      '?roomName=demo-sfu-vid&identity=p2&autojoin=1&video=1',
    );
    await waitConnected(p1);
    await waitConnected(p2);
    await sleep(5000);
    await shot(p1, '20-sfu-connected-2peers-video');
    await p1.close();
    await p2.close();
  }

  {
    const page = await openSfu(browser, '');
    await dismissSplash(page);
    await fillJoin(page, { room: 'demo-sfu-manual', peer: 'host', video: false });
    await shot(page, '21-sfu-form-filled-before-join');
    await clickJoin(page);
    await waitConnected(page);
    await sleep(2500);
    await shot(page, '22-sfu-after-manual-join');
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        /leave/i.test(b.textContent || ''),
      );
      btn?.click();
    });
    await sleep(1500);
    await shot(page, '23-sfu-after-leave-idle');
    await page.close();
  }
}

async function captureDashboard(browser) {
  console.log('\n== Dashboard ==');
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  await page.goto(DASH, { waitUntil: 'networkidle2', timeout: 30000 }).catch(() =>
    page.goto(DASH, { waitUntil: 'domcontentloaded' }),
  );
  await sleep(2500);
  await shot(page, '24-dashboard-overview');

  // Click Compare tab
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) =>
      /compare/i.test(b.textContent || ''),
    );
    btn?.click();
  });
  await sleep(1500);
  await shot(page, '25-dashboard-compare');

  // Run detail
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) =>
      /run detail/i.test(b.textContent || ''),
    );
    btn?.click();
  });
  await sleep(2000);
  await shot(page, '26-dashboard-run-detail');

  // Back to overview + filter mesh
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) =>
      /^overview$/i.test((b.textContent || '').trim()),
    );
    btn?.click();
  });
  await sleep(800);
  await page.evaluate(() => {
    const selects = Array.from(document.querySelectorAll('select'));
    const mode = selects.find((s) => /mode|mesh|sfu/i.test(s.name || s.id || s.outerHTML));
    if (mode) {
      mode.value = 'mesh';
      mode.dispatchEvent(new Event('change', { bubbles: true }));
    }
    // try option buttons
    const opt = Array.from(document.querySelectorAll('option, button, [role="option"]')).find(
      (el) => (el.textContent || '').trim().toLowerCase() === 'mesh',
    );
    if (opt && opt.tagName === 'OPTION' && opt.parentElement) {
      /** @type {HTMLSelectElement} */ (opt.parentElement).value = opt.value;
      opt.parentElement.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await sleep(1500);
  await shot(page, '27-dashboard-overview-filter-mesh');

  await page.evaluate(() => {
    const selects = Array.from(document.querySelectorAll('select'));
    for (const s of selects) {
      const hasSfu = Array.from(s.options).some((o) => o.value === 'sfu');
      if (hasSfu) {
        s.value = 'sfu';
        s.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  });
  await sleep(1500);
  await shot(page, '28-dashboard-overview-filter-sfu');

  await page.close();
}

async function main() {
  console.log('OUT =', OUT);
  for (const u of [
    'http://127.0.0.1:5173/',
    'http://127.0.0.1:5174/',
    'http://127.0.0.1:5181/',
    'http://127.0.0.1:3000/health',
    'http://127.0.0.1:3001/health',
  ]) {
    const r = await fetch(u).catch((e) => ({ ok: false, status: e.message }));
    console.log('check', u, r.status ?? r);
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
      '--no-sandbox',
    ],
    defaultViewport: { width: 1400, height: 900 },
  });

  try {
    await captureMeshCases(browser);
    await captureSfuCases(browser);
    await captureDashboard(browser);
  } finally {
    await browser.close();
  }

  const files = fs.readdirSync(OUT).filter((f) => f.endsWith('.png')).sort();
  console.log(`\nWrote ${files.length} screenshots → ${OUT}`);
  for (const f of files) console.log(' ', f);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
