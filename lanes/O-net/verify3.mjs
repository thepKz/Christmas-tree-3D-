import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { enter, ready, startWalk, output } from '../../tests/e2e/harness.mjs';

const json = async path => JSON.parse(await readFile(path, 'utf8'));
const gift = await json('dist/gift/config.json');
const release = JSON.parse((await readFile('dist/sw.js', 'utf8')).match(/^const release = (.+);/)[1]);
const [slow, offline, social] = await Promise.all(['slow', 'offline', 'social'].map(name => json(`${output}/${name}.json`)));
assert(slow.completed && offline.completed && social.completed);
assert.deepEqual(offline.cache.names, [`giang-sinh:/:${release.id}`]);
assert.equal(offline.cache.count, release.paths.length + 1);
assert(offline.fromWorker && !offline.cache.hasSocket && offline.onlineGLB > 0);
assert.equal(offline.offlineGLB, offline.onlineGLB);
assert.equal(slow.letter, [...gift.letter, gift.fromName].join('\n\n').replace(/[\u00b7\u2014]/g, ' '));
console.log('3G: exact letter + signature', slow.letter.length, 'chars; skip / ready ms:', slow.atSkip.ms, slow.recovery.readyMs);
console.log('SW:', release.id, offline.cache.count, 'entries;', offline.cache.models.length, 'GLBs; houses:', offline.onlineGLB, '->', offline.offlineGLB);

const { chromium } = createRequire(import.meta.url)('playwright');
const web = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const url = `http://localhost:${web.httpServer.address().port}/?debug=perf`;
const folder = 'assets-src/O-net/r3';
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
  for (const mobile of [true, false]) {
    const viewport = mobile ? { width: 667, height: 375 } : { width: 1366, height: 768 };
    const context = await browser.newContext({ viewport, screen: viewport, deviceScaleFactor: mobile ? 2 : 1,
      locale: 'vi-VN', isMobile: mobile, hasTouch: true, serviceWorkers: mobile ? 'allow' : 'block' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => {
      if (new URL(request.url()).origin === new URL(url).origin) errors.push(`${request.method()} ${new URL(request.url()).pathname}`);
    });
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => addEventListener('scene-ready', () => { window.qaReady = performance.now(); }));
    const name = mobile ? gift.herName : 'Mây';
    if (!mobile) await page.route('**/gift/config.json', route => route.fulfill({ json: { ...gift, herName: ' Ma\u0302y ' } }));
    await ready(page, url);
    if (mobile) {
      await page.waitForFunction(async () => !!navigator.serviceWorker.controller && !!await caches.match('/wardrobe/winter.webp'), null, { timeout: 45000 });
      await context.setOffline(true);
      assert((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await ready(page, null);
      const probe = await page.evaluate(async () => {
        const path = '/models/village/houses.glb';
        const head = await fetch(path, { method: 'HEAD' });
        const model = await fetch(path);
        const range = await fetch('/gift/v1.mp4', { headers: { Range: 'bytes=1024-1279' } });
        return [head.status, (await head.arrayBuffer()).byteLength, model.status,
          new TextDecoder().decode((await model.arrayBuffer()).slice(0, 4)), range.status, (await range.arrayBuffer()).byteLength];
      });
      assert.deepEqual(probe, [200, 0, 200, 'glTF', 206, 256]);
      console.log('Offline HEAD, GET, Range:', probe);
    }
    const shot = label => page.screenshot({ path: `${folder}/${label}-${viewport.width}.jpg`, quality: 94, scale: 'css' });
    await enter(page, { mobile });
    await page.evaluate(() => document.fonts.ready);
    const title = `Thư gửi ${name}`;
    assert.equal((await page.locator('.gs-read').textContent()).trim(), title);
    assert.equal(await page.locator('.gs-letter').getAttribute('aria-label'), title);
    assert.equal(await page.locator('[data-role=her]').getAttribute('aria-label'), `Chơi ${name}`);
    const gap = await page.evaluate(() => document.querySelector('.gs-read').getBoundingClientRect().left - document.querySelector('.gs-walk').getBoundingClientRect().right);
    assert(gap > 0 && await page.locator('.gs-read span').evaluate(span => span.scrollWidth <= span.clientWidth + 1));
    await shot('dock');
    await startWalk(page);
    for (const who of ['her', 'him']) {
      if (who === 'him') await page.locator('.walk-switch [data-role=him]').tap();
      await page.locator('.wardrobe-trigger').tap();
      const heading = page.locator('#wardrobe-title');
      await page.locator('.wardrobe[open] .wardrobe-apply:enabled').waitFor();
      assert.equal(await heading.innerText(), `Tủ đồ của ${who === 'her' ? name : 'Anh'}`);
      await page.evaluate(() => Promise.all([...document.querySelectorAll('.wardrobe img')].map(image => image.decode())));
      if (mobile && who === 'her') {
        await page.locator('[data-slot=outfit][data-value=snow]').tap();
        await page.locator('.wardrobe-apply:enabled').waitFor();
      }
      await page.waitForTimeout(600);
      const margin = await heading.evaluate(element => element.nextElementSibling.getBoundingClientRect().left - element.getBoundingClientRect().right);
      assert(margin > 0 && await heading.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
      await shot(`wardrobe-${who}`);
      console.log(viewport.width, title, await heading.innerText(), 'gaps:', Math.floor(gap), Math.floor(margin));
      await page.locator('.wardrobe header button').tap();
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser?.close();
  await web.close();
}
