import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { production } from '../../tests/e2e/production.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const output = 'assets-src/PF-perf/r9';
mkdirSync(output, { recursive: true });

await production(async (url, args) => {
  const browser = await chromium.launch({ executablePath: process.env.QA_CHROME, args });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 },
      hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'vi-VN' });
    const failures = [];
    page.on('pageerror', error => failures.push(error.name));
    const gift = { herName: 'Mây', fromName: 'Anh', letter: ['Gửi Mây,', 'Mùa tuyết đầu tiên'], passcode: '0321', memories: [] };
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    let blocked = false;
    await page.route('**/assets/index-*.js', async route => {
      blocked = true;
      await gate;
      await route.continue();
    });
    await page.route('**/gift/config.json', route => route.fulfill({ json: gift }));
    await page.goto(url, { waitUntil: 'commit' });
    const passcode = page.locator('.gs-lock input');
    const start = page.locator('.gs-start:enabled');
    const copy = page.locator('.gs-copy');
    const shot = name => page.screenshot({ path: output + '/' + name + '.jpg', quality: 92, scale: 'css' });
    await start.waitFor();
    assert(blocked && !await page.evaluate(() => !!window.__ctx));
    await passcode.fill('1234');
    await start.tap();
    assert.equal(await passcode.getAttribute('aria-invalid'), 'true');
    assert.equal(await copy.textContent(), '');
    await page.evaluate(() => document.fonts.ready);
    await shot('portrait');
    await passcode.fill(gift.passcode);
    await passcode.press('Enter');
    await page.locator('[data-lighting] .gs-lighting').waitFor();
    assert((await copy.innerText()).includes(gift.letter[1]));
    assert(!await page.evaluate(() => !!window.__ctx));
    await page.keyboard.press('Escape');
    assert.equal(await start.evaluate(button => document.activeElement === button), true);
    await page.setViewportSize({ width: 667, height: 375 });
    await passcode.fill(gift.passcode);
    await start.tap();
    await page.waitForFunction(() => document.querySelector('[data-lighting]') &&
      getComputedStyle(document.querySelector('.gs-stock')).opacity === '1');
    await shot('unlocked');
    await page.locator('.gs-letter .gs-close').tap();
    release();
    await page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
    assert.equal(await page.locator('.gift-story').count(), 1);
    assert.equal(await page.locator('.gift-story').getAttribute('data-phase'), 'intro');
    assert.equal(await page.locator('.gs-meter').count(), 0);
    await passcode.fill(gift.passcode);
    await start.tap();
    await page.locator('.gs-mobile[open] [data-act=skip]').tap();
    await page.locator('.gs-walk').waitFor();
    const marks = await page.evaluate(() => performance.getEntriesByType('mark').map(mark => mark.name));
    for (const cue of ['story:card', 'story:fly', 'story:dock']) assert.equal(marks.filter(mark => mark === cue).length, 1);
    assert.deepEqual(failures, []);
    console.log('PASS: blocked 3D, passcode, Enter, Escape, reopen, cancel, normal reveal once');
  } finally { await browser.close(); }
});
