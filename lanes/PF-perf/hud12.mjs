import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const viewport = { width:667, height:375 };
const server = await preview({ build:{ outDir:process.argv[2] ?? 'dist' },
  preview:{ host:'127.0.0.1', port:5287, strictPort:true } });
try {
  const browser = await chromium.launch({ executablePath:process.env.QA_CHROME });
  try {
    const page = await browser.newPage({ viewport, screen:viewport, hasTouch:true, isMobile:true,
      deviceScaleFactor:2, locale:'vi-VN', serviceWorkers:'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(server.resolvedUrls.local[0]+'?debug=perf&tier=0',{ waitUntil:'domcontentloaded' });
    await page.locator('[data-j]').waitFor();
    await page.keyboard.press('Control+Shift+d');
    for (const selector of ['.gs-envelope','.gs-mobile[open] [data-act=skip]','.gs-walk']) await page.locator(selector).tap();
    await page.waitForFunction(() => __ctx.player?.active && __ctx.scene.getObjectByName('santa')?.children.length);
    const states = () => page.evaluate(() => ['#scene','.walk-controls','.winter-menu','.qs'].map(selector =>
      getComputedStyle(document.querySelector(selector)).visibility));
    const initial = await states();
    assert.deepEqual(initial,['visible','visible','visible','visible']);
    for (const [button,dialog,close] of [['.winter-adjust','.winter-settings','.ws-close'],
      ['.winter-shoot','.winter-camera','.cam-exit']]) {
      if (!await page.locator(button).isVisible()) await page.locator('.winter-menu').tap();
      await page.locator(button).tap();
      await page.locator(dialog+'[open]').waitFor();
      assert.deepEqual(await states(),['visible','hidden','hidden','hidden']);
      await page.locator(close).tap();
      await page.locator(dialog+'[open]').waitFor({ state:'hidden' });
      assert.deepEqual(await states(),initial);
      console.log(dialog,'canvas visible, HUD hidden then restored');
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
} finally { await server.close(); }
