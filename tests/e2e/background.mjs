import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import puppeteer from 'puppeteer';
import { dev, output } from './harness.mjs';

const browser = await puppeteer.launch({ headless: true, executablePath: process.env.QA_CHROME });
try {
  const page = await browser.newPage();
  const data = { name: 'background', chromium: await browser.version(), checks: [], console: [] };
  page.on('console', message => {
    if (['warn', 'warning', 'error'].includes(message.type())) {
      data.console.push({ type: message.type(), tab: 1, text: message.text(), count: 1 });
    }
  });
  page.on('pageerror', error => data.console.push({ type: 'pageerror', tab: 1, text: error.message, count: 1 }));
  await page.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await page.goto(dev, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('html[data-ready="1"]');
  await page.keyboard.down('Control');
  await page.keyboard.down('Shift');
  await page.keyboard.press('KeyD');
  await page.keyboard.up('Shift');
  await page.keyboard.up('Control');
  await page.tap('.gs-envelope');
  await page.waitForSelector('.gs-mobile[open] [data-act="skip"]', { visible: true });
  await page.tap('[data-act="skip"]');
  await delay(750);
  await page.tap('.gs-walk');
  await page.waitForFunction(() => __ctx.player?.active);
  await page.evaluate(() => {
    window.qaTabs = [];
    document.addEventListener('visibilitychange', () => qaTabs.push({
      state: document.visibilityState, ms: Math.round(performance.now()), frame: __ctx.renderer.info.render.frame,
    }));
  });
  const cover = await browser.newPage();
  await cover.bringToFront();
  assert(await page.evaluate(() => document.hidden));
  await delay(2500);
  await page.bringToFront();
  await page.waitForFunction(() => !document.hidden && __ctx.player?.active && __ctx.renderer.info.render.frame > qaTabs.at(-1).frame);
  data.visibility = await page.evaluate(() => qaTabs);
  assert.deepEqual(data.visibility.map(event => event.state), ['hidden', 'visible']);
  await page.tap('.walk-jump');
  await page.waitForFunction(() => __ctx.player.velocity.y > .1);
  await page.screenshot({ path: `${output}/background.jpg`, type: 'jpeg', quality: 85 });
  assert(!data.console.some(item => item.type === 'pageerror'));
  data.checks.push('hidden, visible, walk and jump');
  data.completed = true;
  writeFileSync(`${output}/background.json`, JSON.stringify(data, null, 2) + '\n');
  console.log(data.visibility, data.checks);
} finally { await browser.close(); }
