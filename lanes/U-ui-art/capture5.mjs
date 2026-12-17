import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { build } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const run = process.argv[2] ?? 'after';
assert.match(run, /^[a-z0-9-]+$/);
const output = 'assets-src/U-ui-art/r5/' + run;
await mkdir(output, { recursive: true });
const baseline = run === 'before' || run === 'before-v16';
const closeups = run.endsWith('-v16');
const bundle = await build({ logLevel: 'error', build: { write: false }, plugins: baseline ? [{
  name: 'u5-original-skin', enforce: 'pre',
  load(id) {
    const original = file => execFileSync('git', ['show', 'a00254c:src/' + file], { encoding: 'utf8' });
    if (id.endsWith('/src/ui/index.ts')) return original('ui/index.ts');
    if (id.endsWith('/src/ui/prompts.ts')) return original('ui/prompts.ts');
    if (!id.endsWith('/src/mobile/mobile.css')) return;
    return original('mobile/mobile.css').replace(/@import '[.][.]\/(ui\/[^']+)';/g, (_, file) =>
      original(file).replace("@import './walk-hud.css';", original('ui/walk-hud.css'))
        .replace('./hud-masks.webp', '../ui/hud-masks.webp'));
  },
}] : [] });
const files = new Map(bundle.output.map(file => [file.fileName, file.code ?? file.source]));
assert.equal(bundle.output.some(file => file.fileName.endsWith('.css') && file.source.includes('--winter-north')), !baseline);
for (const ext of ['css', 'js']) console.log(ext, [...files].reduce((bytes, [file, data]) => bytes + (file.endsWith('.' + ext) ? Buffer.byteLength(data) : 0), 0));
const assets = path.resolve('public');
const config = JSON.parse(await readFile('public/gift/config.json', 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.QA_CHROME, args: ['--enable-gpu', '--enable-unsafe-swiftshader'] });
console.log(browser.version(), { run });
const failures = [];

async function check(width, height) {
  const phone = width < 1000;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone,
    deviceScaleFactor: phone ? 2 : 1, serviceWorkers: 'block', reducedMotion: closeups ? 'no-preference' : 'reduce', locale: 'vi-VN' });
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => { if (message.text().includes('[boot]')) console.log(message.text().slice(0, 140)); });
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue();
    if (url.hostname !== 'ui.test') return route.abort();
    const file = decodeURIComponent(url.pathname).slice(1) || 'index.html';
    if (file === 'gift/config.json') {
      await gate;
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

  const results = {};
  const tap = selector => page.locator(selector).first()[phone ? 'tap' : 'click']();
  const visible = selector => page.locator(selector).first().waitFor({ state: 'visible' });
  const move = async (east, south) => {
    await page.evaluate(([east, south]) => {
      __ctx.player.position.set(east, __ctx.world.groundHeight(east, south), south);
      __ctx.player.velocity.setScalar(0);
    }, [east, south]);
    await page.waitForTimeout(750);
  };
  const file = name => output + '/' + width + '-' + name;
  const screenshot = name => page.screenshot({ path: file(name + '.png'), scale: 'css' });
  async function shot(name, selector, cutout = false) {
    if (selector) await visible(selector);
    const style = cutout && await page.addStyleTag({ content:
      'html:root { --safe-left:44px; --safe-right:44px; --safe-top:6px; --safe-bottom:21px }' });
    if (name === 'letter-cutout') await page.locator('.gs-sheet').evaluate(el => { el.scrollTop = el.scrollHeight; });
    await page.waitForTimeout(330);
    const data = await page.evaluate(ins => {
      const root = document.querySelector('dialog[open]') ?? document;
      const controls = [], issues = [];
      for (const node of root.querySelectorAll('button,a[href],input,textarea,.walk-stick i')) {
        if (node.matches('.memories-enter:not(:focus-visible)') || node.closest('[hidden],[inert]') ||
            !node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const { left, top, right, bottom, width, height } = node.getBoundingClientRect();
        if (!width || !height) continue;
        const label = node.dataset.role || node.dataset.action || node.ariaLabel || node.innerText || node.className || node.tagName;
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        const outside = left < (ins ? 43.5 : -.5) || top < (ins ? 5.5 : -.5) ||
          right > innerWidth - (ins ? 43.5 : -.5) || bottom > innerHeight - (ins ? 20.5 : -.5);
        if (width < 43.99 || height < 43.99) issues.push('small: ' + label);
        if (outside) issues.push('edge: ' + label);
        if (!node.matches(':disabled,.walk-stick i') && !node.contains(hit)) issues.push('covered: ' + label + '/' + hit?.className);
        for (const prev of controls) {
          if (Math.min(prev.right, right) - Math.max(left, prev.left) > .5 && Math.min(prev.bottom, bottom) - Math.max(top, prev.top) > .5)
            issues.push('overlap: ' + label + '/' + prev.label);
        }
        controls.push({ label, left, top, width, height, right, bottom });
      }
      const labels = root.querySelectorAll('.ui-card, .ui-tab, .gs-ribbon, .winter-name, .gs-route, .gs-hide, .noel-talk p, .gs-recipient, .memories-caption, .gs-label');
      let checked = 0;
      for (const label of labels) {
        if (!label.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || label.closest('[inert]')) continue;
        const clip = label.closest('.wardrobe-scroll, .wardrobe nav, #gs-map');
        const range = document.createRange();
        range.selectNodeContents(label);
        const box = clip?.getBoundingClientRect();
        if (box && [...range.getClientRects()].some(rect => rect.left < box.left - 1 || rect.right > box.right + 1 ||
          rect.top < box.top - 1 || rect.bottom > box.bottom + 1)) issues.push('clip: ' + label.innerText);
        if (label.scrollWidth > label.clientWidth + 1) issues.push('wide: ' + label.innerText);
        checked++;
      }
      const motion = document.getAnimations().filter(item => item.playState === 'running').map(item => item.animationName ?? item.transitionProperty);
      return { controls, issues, motion, checked };
    }, cutout);
    console.log(width, name, data.controls.length, data.issues.join('; '), data.motion.join(','));
    results[name] = data;
    if (!baseline) failures.push(...[...data.issues, ...data.motion].map(issue => width + ' ' + name + ': ' + issue));
    await screenshot(name);
    if (style) await style.evaluate(node => node.remove());
  }
  async function focus(selector) {
    await page.keyboard.press('Tab');
    const target = page.locator(selector).first();
    await target.focus();
    const marked = await target.evaluate(node => node.matches(':focus-visible') && parseFloat(getComputedStyle(node).outlineWidth) >= 2);
    console.log(width, 'focus', selector, marked);
    if (!baseline && !marked) failures.push(width + ' missing focus ' + selector);
  }
  const ready = async () => {
    await page.waitForSelector('.gs-start:enabled', { timeout: 90000 });
    console.log(width, await page.evaluate(async () => {
      await document.fonts.ready;
      return [...new Set([...document.fonts].filter(font => font.status === 'loaded').map(font => font.family))];
    }));
  };
  async function santaCloseups() {
    release();
    await page.addInitScript(() => localStorage.setItem('gift:visit:1:/?r=', JSON.stringify({ opened: true })));
    await page.goto('https://ui.test/?debug=hud&tier=' + (phone ? 1 : 2), { waitUntil: 'domcontentloaded', timeout: 45000 });
    await ready();
    await tap('.gs-start');
    await visible('.walk-controls');
    await move(-3.6, 5.35);
    await visible('.winter-prompt[data-kind=santa]');
    await page.waitForFunction(() => !!document.querySelector('.qs-stack .qs-speech'), null, { timeout: 20000 });
    await page.waitForFunction(() => !document.querySelector('.qs-stack .qs-speech'), null, { timeout: 20000 });
    await page.evaluate(() => {
      window.gifts = 0;
      __ctx.bus.addEventListener('inventory:add', () => window.gifts++);
    });
    const checkLayer = async name => {
      const layer = await page.evaluate(() => {
        const shown = node => node.checkVisibility({opacityProperty: true, visibilityProperty: true});
        const chat = document.querySelector('.qs-bar button');
        const bounds = chat.getBoundingClientRect();
        const tags = [...document.querySelectorAll('.gs-nameplate:not([hidden])')];
        const overlaps = [];
        for (const tag of tags) {
          const rect = tag.getBoundingClientRect();
          const overlapX = Math.min(rect.right,bounds.right) - Math.max(rect.left,bounds.left);
          const overlapY = Math.min(rect.bottom,bounds.bottom) - Math.max(rect.top,bounds.top);
          if (overlapX > 0 && overlapY > 0) overlaps.push([tag.textContent,overlapX,overlapY]);
        }
        return {chat:shown(chat), names:tags.filter(shown).map(node=>node.innerText),overlaps, gifts:window.gifts,
          line:document.querySelector('.noel-talk[open] .noel-next')?.innerText, fov:Math.round(__ctx.camera.fov)};
      });
      results[name] = layer;
      console.log(width, name, JSON.stringify(layer));
      await screenshot(name);
      if (!baseline && layer.line && (layer.chat || layer.names.length || layer.overlaps.length)) failures.push(width + name);
    };
    await checkLayer('near');
    await tap('.winter-prompt');
    await visible('.noel-talk[open]');
    for (const step of [1,2,3]) {
      await page.waitForTimeout(step === 1 ? 1800 : 500);
      await checkLayer('line' + step);
      await tap('.noel-next');
    }
    await page.waitForFunction(() => window.gifts === 1, null, {timeout:18000});
    await page.waitForTimeout(950);
    await checkLayer('return');
    assert.equal(results.return.chat, true);
    assert.equal(results.return.gifts, 1);
    assert.equal(results.near.names.length, 2);
    assert.equal(results.line3.line, 'Nhận quà');
    assert.ok(results.line3.fov < results.near.fov);
    assert.deepEqual(results.return.names.sort(), results.near.names.sort());
    await tap('.qs-bar button');
    await visible('.qs-log');
    await tap('.qs-log header button');
    console.log(width, 'gift + chat reopened OK');
  }
  try {
    if (closeups) return await santaCloseups();
    await page.goto('https://ui.test/?debug=hud&tier=' + (phone ? 1 : 2), { waitUntil: 'domcontentloaded', timeout: 45000 });
    await visible('.gs-loader');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    await shot('loader');
    release();
    await ready();
    await shot('envelope');
    await tap('.gs-start');
    await visible('.gs-walk');
    if (phone) {
      await shot('fullscreen', '.gs-mobile[open] [data-step=fullscreen]');
      await tap('.gs-mobile [data-act=skip]');
    }
    await shot('explore');
    await page.locator('.memories-enter').focus();
    await page.keyboard.press('Enter');
    await shot('polaroid', '.memories-mat img');
    await focus('.memories-close');
    await shot('photo-cutout', null, true);
    await tap('.memories-close');
    await visible('.gs-explore:not([inert])');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    await shot('welcome', '.gs-reread');
    await tap('.gs-start');
    await shot('walk', '.walk-controls');
    if (phone) await tap('.qs-together');
    await shot('pair', '.qs-arc');
    await shot('pair-cutout', null, true);
    if (phone) await tap('.qs-together');
    await tap('.qs-bar button');
    await shot('chat', '.qs-log');
    await shot('chat-cutout', null, true);
    await tap('.qs-log header button');
    const menu = () => tap(phone ? '.winter-menu' : '.gs-guide-toggle');
    await menu();
    await shot('map', '#gs-map');
    await focus('.gs-route');
    await shot('map-cutout', null, true);
    await tap('.gs-route');
    await shot('letter', '.gs-wish');
    await focus('.gs-wish');
    await shot('letter-cutout', null, true);
    await tap('.gs-close');
    if (phone) await menu();
    await tap('.wardrobe-trigger');
    await shot('wardrobe', '.wardrobe[open] .ui-card');
    await shot('wardrobe-cutout', null, true);
    for (const section of ['head', 'wings', 'dye']) {
      await tap('[data-tab=' + section + ']');
      await focus('.wardrobe .ui-card');
      await shot(section, '.wardrobe-scroll[data-category=' + section + ']');
    }
    await tap('.wardrobe header button');
    if (phone) {
      await page.setViewportSize({ width: height, height: width });
      await shot('rotate', '.gs-mobile[open] [data-step=rotate]');
      await page.setViewportSize({ width, height });
      await page.waitForSelector('.gs-mobile[open]', { state: 'hidden' });
    }
    await move(-3.25, 5.65);
    await shot('prompt', '.winter-prompt[data-kind=santa]');
    await focus('.winter-prompt');
    await tap('.winter-prompt');
    await shot('santa', '.noel-talk[open]');
    await focus('.noel-close');
    await shot('santa-cutout', null, true);
    await tap('.noel-close');
    await move(6.35, -18.5);
    await shot('door', '.winter-prompt[data-kind=door]');
    await tap('.winter-prompt');
    await page.waitForFunction(() => !!__ctx.scene.getObjectByName('attic-cinema'));
    await page.waitForSelector('.village-curtain', { state: 'hidden' });
    await shot('attic');
    const [screenX, screenY] = await page.evaluate(() => {
      const { scene, camera } = __ctx;
      const screen = scene.getObjectByName('attic-cinema');
      const center = screen.getWorldPosition(camera.position.clone()).project(camera);
      return [(1 + center.x) * innerWidth / 2, (1 - center.y) * innerHeight / 2];
    });
    if (phone) await page.touchscreen.tap(screenX, screenY);
    if (!phone || baseline) {
      if (phone) {
        await page.waitForTimeout(500);
        console.log(width, 'initial tap kept screen', await page.locator('[data-projecting]').isVisible());
      }
      if (!await page.locator('[data-projecting]').isVisible()) await page.mouse.click(screenX, screenY);
    }
    await page.waitForFunction(() => document.querySelector('[data-projecting] video')?.currentTime > .5);
    console.log(width, 'playing', await page.locator('[data-projecting] video').evaluate(video => video.currentTime));
    await shot('projector');
    await shot('cinema-cutout', null, true);
    await tap('.memories-close');
    await visible('.walk-controls');
    if (phone && !baseline) {
      await page.touchscreen.tap(screenX, screenY);
      await page.waitForFunction(() => document.querySelector('[data-projecting] video')?.currentTime > .2);
      await page.touchscreen.tap(screenX, screenY);
      await visible('.walk-controls');
      assert.equal(await page.locator('[data-projecting]').count(), 0);
      console.log(width, 'replay and tap-to-dismiss OK');
    }
  } catch (error) {
    release();
    await screenshot('error');
    throw error;
  } finally {
    await writeFile(file('data.json'), JSON.stringify(results, null, 2));
    await page.close();
  }
}
try {
  for (const [width, height] of [[667,375],[844,390],[932,430],[1366,768]]) {
    if (process.argv.length < 4 || process.argv.slice(3).includes(String(width))) await check(width, height);
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
