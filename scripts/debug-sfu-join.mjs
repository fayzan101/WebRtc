import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'package.json'));
const puppeteer = require('puppeteer-core');
const chrome =
  process.env.PUPPETEER_EXECUTABLE_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = [
  '--use-fake-device-for-media-stream',
  '--use-fake-ui-for-media-stream',
  '--autoplay-policy=no-user-gesture-required',
  '--no-sandbox',
];

const room = `sfuok-${Date.now()}`;
const b1 = await puppeteer.launch({ executablePath: chrome, headless: true, args });
const b2 = await puppeteer.launch({ executablePath: chrome, headless: true, args });
const p1 = await b1.newPage();
const p2 = await b2.newPage();
await p1.goto(`http://127.0.0.1:5174/?roomId=${room}&peerId=p1&autojoin=1`);
await p2.goto(`http://127.0.0.1:5174/?roomId=${room}&peerId=p2&autojoin=1`);

for (let i = 0; i < 30; i += 1) {
  const a = await p1.evaluate(() => ({
    ready: window.__webrtcReady,
    d: window.__sfuDebug?.(),
  }));
  const b = await p2.evaluate(() => ({
    ready: window.__webrtcReady,
    d: window.__sfuDebug?.(),
  }));
  console.log(i, 'p1', a, 'p2', b);
  if ((a.d?.remoteCount ?? 0) >= 1 && (b.d?.remoteCount ?? 0) >= 1) break;
  await new Promise((r) => setTimeout(r, 500));
}

try {
  await Promise.all([
    p1.evaluate(async () => window.__waitUntilConnected(1)),
    p2.evaluate(async () => window.__waitUntilConnected(1)),
  ]);
  console.log('WAIT_OK');
} catch (e) {
  console.log('WAIT_FAIL', e instanceof Error ? e.message : e);
}

await b1.close();
await b2.close();
