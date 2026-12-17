import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { build } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const output = 'assets-src/U-ui-art/r6/qa';
await mkdir(output, { recursive: true });
const files = new Map();
for (const original of [true, false]) {
  const built = await build({ logLevel: 'error', build: { write: false }, plugins: original ? [{
    name: 'u6-base', enforce: 'pre',
    load(id) {
      const before = file => execFileSync('git', ['show', 'bbaa591:src/ui/' + file], { encoding: 'utf8' });
      if (id.endsWith('/src/ui/index.ts')) return before('index.ts');
      if (id.endsWith('/src/mobile/mobile.css')) {
        return readFileSync(id, 'utf8').replace(/@import '[.][.]\/ui\/([^']+)';/g, (_, file) =>
          before(file).replace("@import './walk-hud.css';", before('walk-hud.css'))
            .replace('./hud-masks.webp', '../ui/hud-masks.webp'));
      }
    },
  }] : [] });
  assert.equal(built.output.some(file => file.fileName.endsWith('.css') && file.source.includes('.winter-tools')), !original);
  files.clear();
  for (const file of built.output) files.set(file.fileName, file.code ?? file.source);
  for (const ext of ['css', 'js']) console.log(original ? 'before' : 'now', ext,
    [...files].reduce((bytes, [file, data]) => bytes + (file.endsWith('.' + ext) ? Buffer.byteLength(data) : 0), 0));
}
const assets = path.resolve('public');
const config = JSON.parse(await readFile('public/gift/config.json', 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.QA_CHROME, args: ['--enable-gpu', '--enable-unsafe-swiftshader'] });
console.log(browser.version());
const failures = [];
async function check(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: width === 844 ? 'no-preference' : 'reduce', locale: 'vi-VN' });
  page.setDefaultTimeout(25000);
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => { if (message.text().includes('[boot]')) console.log(message.text().slice(0, 140)); });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue();
    if (url.hostname !== 'ui.test') return route.abort();
    const file = decodeURIComponent(url.pathname).slice(1) || 'index.html';
    if (file === 'gift/config.json') {
      return route.fulfill({ json: { ...config, passcode: '', herName: 'Công Túa', hisName: 'Anh' } });
    }
    const contentType = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css' }[file.split('.').pop()];
    if (files.has(file)) return route.fulfill({ body: files.get(file), contentType });
    const target = path.resolve(assets, file);
    if (!target.startsWith(assets + path.sep)) return route.abort();
    const range = route.request().headers().range;
    if (file.endsWith('.mp4') && range) {
      const video = await readFile(target);
      const [, start, end] = /^bytes=(\d+)-(\d*)$/.exec(range);
      const last = end ? Math.min(Number(end), video.length - 1) : video.length - 1;
      return route.fulfill({ status: 206, contentType: 'video/mp4', body: video.subarray(Number(start), last + 1),
        headers: { 'Accept-Ranges': 'bytes', 'Content-Range': 'bytes ' + start + '-' + last + '/' + video.length } });
    }
    try { await route.fulfill({ path: target }); } catch {
      if (file.startsWith('ui/')) failures.push('Missing ' + file);
      await route.fulfill({ status: 404 });
    }
  });

  const tap = selector => page.locator(selector).first().tap();
  const visible = selector => page.locator(selector).first().waitFor({ state: 'visible' });
  const pathFor = name => output + '/' + width + '-' + name + '.png';
  const shot = async name => {
    await page.screenshot({ path: pathFor(name), scale: 'css' });
    console.log(width, name);
  };
  const hint = async step => {
    const selector = '.winter-hint[data-step=' + step + ']';
    await visible(selector);
    assert.equal(await page.locator(selector).evaluate(node => getComputedStyle(node).pointerEvents), 'none');
    await shot(step);
  };
  const gone = step => page.locator('.winter-hint[data-step=' + step + ']').waitFor({ state: 'hidden', timeout: 3000 });
  const session = await page.context().newCDPSession(page);
  const drag = async (east, south, dx, dy, delay) => {
    for (const type of ['touchStart', 'touchMove', 'touchEnd']) {
      const point = type === 'touchStart' ? { x: east, y: south } : { x: east + dx, y: south + dy };
      await session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [point] });
      if (type === 'touchMove') await page.waitForTimeout(delay);
    }
  };
  async function controls(selector) {
    const rects = await page.locator(selector).evaluateAll(nodes => nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { name: node.ariaLabel || node.innerText, x, y, width, height,
        clear: node.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
    }));
    for (const rect of rects) {
      if (!rect.clear || Math.min(rect.width, rect.height) < 46 || rect.x < 0 || rect.y < 0 ||
          rect.x + rect.width > width || rect.y + rect.height > height) failures.push([width, rect]);
      for (const other of rects.slice(rects.indexOf(rect) + 1)) {
        if (rect.x < other.x + other.width && rect.x + rect.width > other.x &&
            rect.y < other.y + other.height && rect.y + rect.height > other.y) failures.push([width, 'overlap', rect, other]);
      }
    }
    console.log(width, rects.length, 'targets', Math.min(...rects.flatMap(rect => [rect.width, rect.height])));
  }
  try {
    await page.addInitScript(() => localStorage.setItem('gift:visit:1:/?r=', JSON.stringify({ opened: true })));
    await page.goto('https://ui.test/?debug=hud&tier=1', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForSelector('.gs-start:enabled', { timeout: 90000 });
    await page.evaluate(() => document.fonts.ready);
    await tap('.gs-start');
    await visible('.walk-controls');
    await hint('walk');
    await drag(96, height - 84, 0, -21, 240);
    await gone('walk');
    await hint('jump');
    await tap('.walk-jump');
    await gone('jump');
    await hint('heart');
    await tap('.qs-together');
    await visible('.qs-arc');
    await gone('heart');
    await tap('.qs-together');
    await hint('trail');
    await drag(96, height - 84, 0, -36, 680);
    await gone('trail');
    assert.equal(await page.evaluate(() => localStorage.getItem('winter:first-steps:1')), 'walk,jump,heart,trail');
    await tap('.winter-menu');
    await visible('.winter-tools');
    await shot('menu');
    await controls('.winter-tools button, #gs-map:visible button');
    await tap('.winter-replay');
    await visible('.winter-hint[data-step=walk]');
    assert.equal(await page.evaluate(() => localStorage.getItem('winter:first-steps:1')), 'walk');
    await shot('replay');
    await page.evaluate(() => {
      const { scene, camera } = __ctx;
      const previous = scene.onAfterRender;
      const cast = scene.getObjectByName('character');
      const actors = ['her', 'him'].map(id => cast.getObjectByName(id));
      window.samples = { count: 0, invalid: 0, min: 10, max: 0 };
      scene.onAfterRender = function (...args) {
        previous.apply(this, args);
        if (args[2] !== camera || !document.querySelector('.winter-camera[open]')) return;
        const sample = window.samples;
        for (const body of actors) {
          const height = body.getObjectByName('head').matrixWorld.elements[13] - body.matrixWorld.elements[13];
          if (!body.visible || !(height > 1 && height < 2)) sample.invalid++;
          sample.min = Math.min(height, sample.min);
          sample.max = Math.max(height, sample.max);
        }
        sample.count++;
      };
    });
    await tap('.winter-menu');
    await tap('.winter-shoot');
    await visible('.winter-camera[open]');
    await page.waitForFunction(() => document.querySelector('.winter-camera canvas')?.width > 300);
    await page.waitForTimeout(550);
    await controls('.winter-camera button');
    assert.equal(await page.locator('.walk-controls').isVisible(), false);
    await drag(width / 2, height / 2, -32, 9, 100);
    const choice = async id => {
      const selector = '[data-choice=' + id + ']';
      await tap(selector);
      assert.equal(await page.locator(selector).getAttribute('aria-pressed'), 'true');
    };
    for (const [frame, pose] of [['gold', 'photo'], ['polaroid','hands'], ['globe','hug'], ['plain','photo']]) {
      await choice(pose);
      await choice(frame);
      if (frame === 'plain') await tap('.cam-date');
      await page.waitForTimeout(270);
      await shot(frame);
      const [download] = await Promise.all([page.waitForEvent('download'), tap('.cam-save')]);
      assert.ok(download.suggestedFilename().endsWith(frame + '.png'));
      const name = pathFor(frame + '-print');
      await download.saveAs(name);
      const png = await readFile(name);
      assert.equal(png.subarray(1, 4).toString(), 'PNG');
      assert.ok(png.length > 30000);
      console.log(width, frame, png.readUInt32BE(16), png.readUInt32BE(20), png.length);
    }
    await tap('.cam-zoom button:first-child');
    await tap('.cam-zoom button:first-child');
    await shot('close');
    await page.keyboard.press('ArrowUp');
    if (width === 667) await tap('.cam-exit');
    else await page.keyboard.press('Escape');
    await visible('.walk-controls');
    await visible('.walk-jump');
    await page.waitForTimeout(350);
    await shot('return');
    await tap('.walk-jump');
    assert.equal(await page.locator('.winter-camera').count(), 0);
    const samples = await page.evaluate(() => window.samples);
    console.log(width, JSON.stringify(samples));
    assert.ok(samples.count > 10);
    assert.equal(samples.invalid, 0);
  } catch (error) {
    console.log(width, error.message, failures.slice(0, 5));
    await shot('failure');
    throw error;
  } finally { await page.close(); }
}
try {
  await check(667, 375);
  await check(844, 390);
  assert.deepEqual(failures, []);
  console.log('OK: 2 viewports, 8 hints, 8 PNG downloads');
} finally { await browser.close(); }
