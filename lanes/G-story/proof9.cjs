const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { gzipSync } = require('node:zlib');
const { chromium } = require('playwright');

const dist = path.resolve('dist');
const dir = process.env.STORY_PROOF_DIR || path.join(__dirname, 'proof9');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const compressed = new Map();
let denyGift = false;
const server = createServer((request, response) => {
  const relative = decodeURIComponent(new URL(request.url, 'http://localhost').pathname.slice(1));
  if (denyGift && relative.startsWith('gift/')) return response.writeHead(403).end();
  const file = path.resolve(dist, relative || 'index.html');
  const stat = file.startsWith(dist + path.sep) && fs.statSync(file, { throwIfNoEntry: false });
  if (!stat?.isFile()) return response.writeHead(404).end();
  const ext = path.extname(file);
  const headers = { 'Content-Type': types[ext] || 'application/octet-stream', 'Content-Length': stat.size };
  if (['.js', '.css', '.html'].includes(ext)) {
    if (!compressed.has(file)) compressed.set(file, gzipSync(fs.readFileSync(file)));
    const body = compressed.get(file);
    return response.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Content-Length': body.length }).end(body);
  }
  response.writeHead(200, headers);
  fs.createReadStream(file).pipe(response);
});

const landscape = { width: 667, height: 375 };
const portrait = { width: 375, height: 667 };
const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1';
const droid = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/132.0.0.0 Mobile Safari/537.36';
const log = (key, value) => console.log(key, JSON.stringify(value));

async function visit(browser, kind, userAgent = droid) {
  const mobile = kind !== 'desktop', apple = userAgent.includes('iPhone');
  const cached = kind === 'safari';
  denyGift = ['wrong', 'expired'].includes(kind);
  const viewport = mobile ? (cached ? portrait : landscape) : { width: 1366, height: 768 };
  const context = await browser.newContext({ viewport, screen: viewport, hasTouch: mobile, isMobile: mobile,
    deviceScaleFactor: mobile ? 2 : 1, locale: 'vi-VN', userAgent: mobile ? userAgent : undefined,
    serviceWorkers: cached ? 'allow' : 'block', reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [], priorities = [], responses = [];
  const absent = new Set();
  const session = await context.newCDPSession(page);
  await session.send('Network.enable');
  session.on('Network.requestWillBeSent', ({ request }) => {
    const name = new URL(request.url).pathname.split('/').pop();
    if (/^(seal|envelope)\.webp$|^config.json$|^index-.*\.(js|css)$/.test(name)) priorities.push([name, request.initialPriority]);
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    const name = new URL(response.url()).pathname;
    if ([404, 503].includes(response.status()) && /^\/characters\/vrm\/(her|him)\.vrm$/.test(name)) {
      absent.add(name + ':' + response.status());
      return;
    }
    if (response.status() >= 400 && !(denyGift && name.startsWith('/gift/'))) errors.push(name + ':' + response.status());
    if (/\.(js|css|woff2)$/.test(name)) responses.push(response.fromServiceWorker());
  });
  await context.routeWebSocket('**/ws', socket => socket.close({ code: kind === 'expired' ? 4403 : 1000 }));
  await page.addInitScript(({ apple, kind }) => {
    if (apple) {
      Object.defineProperty(Document.prototype, 'fullscreenEnabled', { value: false });
      Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined });
      Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { value: false });
      Object.defineProperty(Element.prototype, 'webkitRequestFullscreen', { value: undefined });
    }
    if (kind === 'battery') localStorage.setItem('gift:fps', '30');
    if (kind === 'installed') Object.defineProperty(navigator, 'standalone', { value: true });
    Object.defineProperty(navigator, 'clipboard', { value: { async writeText(text) {
      if (kind === 'instagram') throw Error('fixture: clipboard denied');
      window.copied = text === location.href && text.includes('#k=');
    } } });
    const start = new MutationObserver(() => {
      if (!document.querySelector('.gift-story')) return;
      window.storyAt = performance.now();
      start.disconnect();
    });
    start.observe(document, { childList: true, subtree: true });
    addEventListener('scene-ready', () => { window.readyAt = performance.now(); });
  }, { apple, kind });
  const shot = async label => {
    const file = path.join(dir, page.viewportSize().width + '-' + label + '.jpg');
    await page.screenshot({ path: file, type: 'jpeg', quality: 94, scale: 'css', timeout: 20000 });
  };
  const ready = () => page.locator('html[data-ready="1"]').waitFor({ timeout: 120000 });
  const tap = selector => page.locator(selector).tap({ timeout: 15000 });
  const visible = selector => page.locator(selector).waitFor({ state: 'visible', timeout: 25000 });
  const state = () => page.evaluate(() => {
    const round = value => Math.round(value ?? 0);
    const timing = performance.getEntriesByType('navigation')[0];
    return { online: navigator.onLine, html: round(timing.responseEnd), dom: round(timing.domInteractive), fcp: round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
      ttfb: round(timing.responseStart), story: round(window.storyAt), ready: round(window.readyAt),
      bytes: document.querySelector('.gs-meter')?.dataset.bytes, status: document.querySelector('.net-dot')?.dataset.state,
      screen: document.querySelector('.gs-mobile[open]')?.dataset.view, phase: document.querySelector('.gift-story')?.dataset.phase };
  });
  try {
    const url = new URL('http://localhost:' + server.address().port + '/');
    url.search = '?debug&tier=' + (mobile ? '1' : '2');
    if (mobile) {
      url.searchParams.set('r', 'R'.repeat(22));
      url.hash = '#k=' + (kind === 'wrong' ? 'short' : 'F'.repeat(43));
    }
    if (kind === 'slow') {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      await session.send('Network.emulateNetworkConditions', { offline: false, latency: 1500,
        downloadThroughput: 50000, uploadThroughput: 50000, connectionType: 'cellular3g' });
    }
    await page.goto(url.href, { waitUntil: 'commit' });
    if (kind === 'slow') {
      await visible('#gs-postcard figure');
      await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length);
      const first = await state();
      log('cold-3g', first);
      log('early requests', await page.evaluate(() => performance.getEntriesByType('resource').map(entry => [new URL(entry.name).pathname, Math.round(entry.startTime), Math.round(entry.responseEnd)])));
      await shot('3g-first');
      await page.waitForFunction(() => Number(document.querySelector('#gs-postcard [role=progressbar]')?.getAttribute('aria-valuenow')) > 1);
      await shot('3g-progress');
      log('3g-progress', await page.locator('#gs-postcard span').textContent());
      await session.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await page.waitForFunction(() => Number(document.querySelector('.gs-meter')?.dataset.bytes) > 100000);
      await shot('3g-handoff');
      log('after-unthrottle', await state());
      log('priorities', priorities);
      log('under-2s-from-navigation', first.fcp <= 2000);
      assert.ok(first.fcp > 0 && first.fcp <= 2000);
    } else if (['messenger', 'zalo', 'instagram'].includes(kind)) {
      await visible('.gs-mobile[open][data-view=browser]');
      await ready();
      assert.equal(await page.locator('#mobile-browser').innerText(), 'Mở bằng trình duyệt');
      await shot(kind);
      await tap('[data-copy]');
      if (kind === 'instagram') {
        assert.ok(await page.locator('.gs-mobile input').evaluate(field => !field.hidden && field.value === location.href));
      } else {
        await page.waitForFunction(() => window.copied === true);
        if (kind === 'messenger') await shot('copied');
      }
      await tap('[data-act=browser]');
      await visible('.gs-start');
      await tap('.gs-start');
      await visible('[data-phase=explore]');
      log(kind, { ...await state(), completeLink: true, manual: kind === 'instagram' });
    } else {
      await ready();
      await page.evaluate(() => document.fonts.ready);
      log(kind, await state());
      if (cached) {
        await visible('.gs-rotate');
        await shot('portrait');
        await page.setViewportSize(landscape);
        await page.locator('.gs-rotate').waitFor({ state: 'hidden' });
        await page.waitForTimeout(500);
        await shot('rotated');
        await tap('.gs-start');
        await visible('.gs-mobile[open][data-view=install]');
        await shot('ios-install');
        await tap('[data-act=install]');
        assert.equal(await page.evaluate(() => localStorage.getItem('gift:home-guide')), '1');
        await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 120000 });
        for (const offline of [false, true]) {
          responses.length = 0;
          await context.setOffline(offline);
          if (offline) {
            await session.send('Network.setCacheDisabled', { cacheDisabled: true });
            await session.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
            const probe = page.waitForEvent('requestfailed', request => request.url().endsWith('/qa-outside-cache'));
            await page.evaluate(() => fetch('/qa-outside-cache', { cache: 'no-store' }).catch(() => {}));
            const code = (await probe).failure()?.errorText;
            log('offline probe', code);
            assert.equal(code, 'net::ERR_INTERNET_DISCONNECTED');
          }
          const response = await page.reload({ waitUntil: 'commit' });
          await visible('.gs-welcome');
          await ready();
          await page.evaluate(() => document.fonts.ready);
          await shot(offline ? 'offline' : 'welcome');
          const metrics = await state();
          log(offline ? 'offline' : 'welcome', { ...metrics, sw: response.fromServiceWorker(),
            assets: responses.length, fromWorker: responses.filter(Boolean).length });
          assert.equal(metrics.online, !offline);
          assert.ok(response.fromServiceWorker());
          assert.ok(responses.length > 2 && responses.every(Boolean));
          assert.equal(await page.locator('.gs-recipient').innerText(), 'Công Túa');
          if (offline) log('cached return', await page.evaluate(async () => {
            const keys = await caches.keys();
            const entries = await Promise.all(keys.map(async key => (await caches.open(key)).keys()));
            return { paths: entries.flat().length, fonts: entries.flat().filter(item => item.url.endsWith('.woff2')).length };
          }));
          await tap('.gs-start');
          await visible('[data-walk]');
          assert.equal(await page.locator('.gs-mobile[open]').count(), 0);
          if (offline) await shot('offline-walk');
        }
      } else if (denyGift) {
        await visible('.gs-alone');
        await shot(kind);
        assert.equal(await page.locator('.gs-label').innerText(), 'Chơi một mình');
        assert.equal(await page.locator('.net-message').isVisible(), false);
        await tap('.gs-start');
        await visible('[data-walk]');
        assert.equal(await page.locator('.net-waiting').isVisible(), false);
        if (kind === 'expired') await shot('alone');
      } else if (kind === 'battery') {
        await visible('.gs-power');
        await shot(kind);
        await tap('.gs-start');
        await tap('[data-act=skip]');
        await tap('.gs-expand');
        await visible('[data-view=settings][open]');
        assert.equal(await page.locator('[data-act=power]').getAttribute('aria-checked'), 'true');
        await shot('battery-settings');
      } else if (kind === 'installed') {
        await tap('.gs-start');
        await visible('[data-phase=explore]');
        assert.equal(await page.locator('.gs-mobile[open]').count(), 0);
        await shot(kind);
      } else await shot(kind);
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    log('failure ' + kind, { ...await state(), errors });
    await page.screenshot({ path: path.resolve('assets-src/G-story/failure-' + kind + '.jpg'), scale: 'css' });
    throw error;
  } finally {
    if (absent.size) log('optional ' + kind, [...absent]);
    await context.close();
  }
}

(async () => {
  fs.mkdirSync(dir, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--mute-audio', '--host-resolver-rules=MAP localhost 127.0.0.1'] });
    log('Chrome', browser.version());
    const cases = { slow: droid, safari: phone, messenger: phone + ' [FBAN/MessengerForiOS;FBAV/480]',
      zalo: droid + ' Zalo/24.4', instagram: phone + ' Instagram 355.0', installed: phone,
      battery: droid, wrong: droid, expired: droid, desktop: undefined };
    const selected = process.argv.slice(2);
    const failures = [];
    for (const [name, ua] of Object.entries(cases)) {
      if (!selected.length || selected.includes(name)) {
        try { await visit(browser, name, ua); }
        catch (error) { console.error(name, error); failures.push(name); }
      }
    }
    assert.deepEqual(failures, []);
    console.log('Proof OK');
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
