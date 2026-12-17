import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { enter, ready, startWalk } from '../../tests/e2e/harness.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const source = await readFile('dist/sw.js', 'utf8');
const release = JSON.parse(source.match(/^const release = (.+);/)[1]);
const media = new Set(release.paths.filter(path => /^(models|textures|characters|sound|wardrobe)\/|^assets\/.*\.webp$/.test(path)).map(path => '/' + path));
const houses = '/models/village/houses.glb';
const previous = `giang-sinh:/:${release.id}`, updated = previous + '-next';
const hits = [], responses = [], errors = [];
let nextRelease = false;
const web = await preview({ preview: { host: '127.0.0.1', port: 0 }, plugins: [{
  name: 'measure-walk-cache',
  configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      const path = request.url.split('?')[0];
      if (media.has(path)) hits.push(`${request.method} ${path}`);
      if (path === houses) response.setHeader('X-Probe-Release', nextRelease ? 'second' : 'first');
      if (path !== '/sw.js') return next();
      response.setHeader('Content-Type', 'application/javascript');
      response.setHeader('Cache-Control', 'no-cache');
      response.end(nextRelease ? source.replace(release.id, release.id + '-next') : source);
    });
  },
}] });
const origin = `http://localhost:${web.httpServer.address().port}`;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, locale: 'vi-VN' });
  await context.addInitScript(() => addEventListener('scene-ready', () => { window.qaReady = performance.now(); }));
  async function visit() {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      const path = new URL(response.url()).pathname;
      if (media.has(path)) responses.push({ path, worker: response.fromServiceWorker(), status: response.status() });
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await ready(page, `${origin}/?debug=perf`);
    return { page, cdp };
  }
  const { page: first } = await visit();
  await first.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 });
  const warm = await first.evaluate(async key => (await (await caches.open(key)).keys()).map(req => new URL(req.url).pathname), previous);
  assert.deepEqual([...media].filter(path => !warm.includes(path)), []);
  assert(hits.length >= media.size);
  console.log('First install: media cached', media.size, 'total cached', warm.length, 'server requests', hits.length);
  await first.close();
  hits.length = responses.length = 0;
  const { page: second } = await visit();
  await enter(second, { mobile: true });
  await startWalk(second);
  const report = label => {
    console.log(label, 'SW', responses.filter(row => row.worker).length, '/', responses.length, 'unique', new Set(responses.map(row => row.path)).size, 'server', hits.length);
    assert(responses.length > 0);
    assert.deepEqual(hits, []);
    assert.deepEqual(responses.filter(row => !row.worker || row.status !== 200), []);
  };
  report('Second visit to walk');
  hits.length = responses.length = 0;
  await second.evaluate(async paths => {
    for (const path of paths) {
      if (path.endsWith('.glb') && !(await fetch(path, { method: 'HEAD' })).ok) throw Error(path);
      const result = await fetch(path);
      if (!result.ok || !(await result.arrayBuffer()).byteLength) throw Error(path);
    }
  }, [...media]);
  report('Explicit GET all + HEAD GLBs');
  assert.equal(new Set(responses.map(row => row.path)).size, media.size);
  await second.evaluate(async () => { await caches.open('other-site'); });
  nextRelease = true;
  const [worker] = await Promise.all([
    context.waitForEvent('serviceworker', { predicate: sw => sw.url().endsWith('?build=next'), timeout: 90000 }),
    second.evaluate(async () => { await navigator.serviceWorker.register('/sw.js?build=next', { updateViaCache: 'none' }); }),
  ]);
  await second.waitForFunction(async () => (await navigator.serviceWorker.ready).waiting?.state === 'installed', null, { timeout: 60000 });
  const before = await second.evaluate(() => caches.keys());
  console.log('Waiting:', before);
  assert(before.includes(previous) && before.includes(updated));
  await second.close();
  const after = await worker.evaluate(async oldKey => {
    for (let attempt = 0; attempt < 180; attempt++) {
      if (!self.registration.waiting && self.registration.active?.state === 'activated' && !(await caches.has(oldKey))) break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const keys = await caches.keys();
    return [self.registration.active?.state, keys, self.registration.waiting?.state,
      await Promise.all(keys.map(async key => (await (await caches.open(key)).keys()).length))];
  }, previous);
  console.log('Worker lifecycle:', after);
  assert.equal(after[0], 'activated');
  assert.equal(after[2], undefined);
  assert.deepEqual(after[1].sort(), [updated, 'other-site'].sort());
  const { page: third, cdp } = await visit();
  const keys = await third.evaluate(() => caches.keys());
  assert.deepEqual(keys.sort(), [updated, 'other-site'].sort());
  const marker = await third.evaluate(async path => (await caches.match(path)).headers.get('X-Probe-Release'), houses);
  assert.equal(marker, 'second');
  console.log('After activation:', keys.join(', '), 'model marker:', marker);
  await cdp.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: 1024 });
  const quota = await third.evaluate(async path => {
    const cache = await caches.open('other-site');
    try { await cache.put('/quota-probe', new Response(new Uint8Array(1024 * 1024))); }
    catch (error) { return [error.name, (await fetch(path + '?quota-probe')).status]; }
  }, houses);
  assert.deepEqual(quota, ['QuotaExceededError', 200]);
  await enter(third, { mobile: true });
  await startWalk(third);
  assert(!await third.evaluate(async path => !!await caches.match(path + '?quota-probe'), houses));
  assert.deepEqual(errors, []);
  console.log('Quota:', quota, 'uncached GET usable, walk active, no page errors');
} finally {
  await browser?.close();
  await web.close();
}
