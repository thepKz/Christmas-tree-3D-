import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const output = 'assets-src/U-ui-art/r3/after';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.QA_CHROME, args: ['--enable-gpu', '--enable-unsafe-swiftshader'] });
const server = await preview({ preview: { host: 'localhost', port: 0, open: false } });
try {
  for (const dpr of [1, 2]) {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true,
      isMobile: true, deviceScaleFactor: dpr, reducedMotion: 'reduce', locale: 'vi-VN' });
    page.setDefaultTimeout(30000);
    await page.goto(`http://localhost:${server.httpServer.address().port}/?debug=hud`, { waitUntil: 'domcontentloaded' });
    await page.locator('.gs-start:enabled').waitFor({ timeout: 90000 });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.waitForFunction(async () => !!await caches.match('/gift/v1.mp4') && !!await caches.match('/index.html'));
    console.log('Cached:', await page.evaluate(async () => (await caches.keys()).length));
    await page.context().setOffline(true);
    const response = await page.reload({ waitUntil: 'domcontentloaded' });
    assert(response.fromServiceWorker());
    await page.locator('.gs-start:enabled').tap({ timeout: 90000 });
    await page.locator('.gift-story[data-phase=explore]').waitFor();
    const skip = page.locator('.gs-mobile[open] [data-act=skip]');
    if (await skip.isVisible()) await skip.tap();
    await page.locator('.memories-enter').focus();
    await page.keyboard.press('Enter');
    await page.locator('.memories-view[open]').waitFor();
    const count = page.locator('.memories-count');
    const next = page.locator('.memories-view nav button:last-child');
    for (let step = 0; step < 3; step++) {
      const prior = await count.innerText();
      await next.tap();
      await page.waitForFunction(text => document.querySelector('.memories-count').innerText !== text, prior);
    }
    await page.locator('.memories-view video').waitFor();
    await page.waitForTimeout(350);
    const icons = await page.locator('.memories-view :is(.gs-sound, .memories-close, nav button) svg').evaluateAll(nodes =>
      nodes.filter(node => getComputedStyle(node).maskImage.includes('data:image/webp')).length);
    assert.equal(icons, 4);
    await page.screenshot({ path: `${output}/offline-${dpr}.jpg`, quality: 95, scale: 'css' });
    const prior = await count.innerText();
    await page.locator('.memories-view nav button:first-child').tap();
    await page.waitForFunction(text => document.querySelector('.memories-count').innerText !== text, prior);
    const sound = page.locator('.gs-sound');
    const old = await sound.getAttribute('aria-pressed');
    await sound.tap();
    assert.notEqual(await sound.getAttribute('aria-pressed'), old);
    await page.locator('.memories-close').tap();
    await page.locator('.memories-view[open]').waitFor({ state: 'hidden' });
    console.log(`DPR ${dpr}: first offline reload SW, ${prior}, ${icons} masks, next/prev/mute/close OK`);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
