import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { build } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const baseline = process.argv.includes('--before');
const wire = process.argv.includes('--wire');
const cssOnly = process.argv.includes('--css');
const enhanced = !baseline && !cssOnly;
const output = `assets-src/U-ui-art/r4/${baseline ? 'before' : cssOnly ? 'css' : 'after'}`;
await mkdir(output, { recursive: true });
const bundle = await build({ logLevel: 'error', build: { write: false }, plugins: [{
  name: 'preview-coordinator-hook', enforce: 'pre',
  async load(id) {
    if (!baseline || !id.endsWith('/src/mobile/mobile.css')) return;
    let mobile = await readFile(id, 'utf8');
    for (const match of mobile.matchAll(/@import '[.][.]\/(ui\/[^']+)';/g)) {
      const css = execFileSync('git', ['show', `5fd9fbb:src/${match[1]}`], { encoding: 'utf8' });
      mobile = mobile.replace(match[0], css);
    }
    return mobile;
  },
  transform(source, id) {
    if (!wire || !id.endsWith('/src/main.ts') || source.includes('createWalkHud')) return;
    assert(source.includes('createSocial, createSound'));
    return `import { createWalkHud } from './ui';\n` + source.replace('createSocial, createSound', 'createSocial, createSound, createWalkHud');
  },
}] });
const files = new Map(bundle.output.map(file => [file.fileName, file.code ?? file.source]));
if (baseline) assert(![...files].some(([name, source]) => name.endsWith('.css') && source.includes('--hud-crew')));
for (const ext of ['css', 'js']) console.log(ext, [...files].reduce((bytes, [file, data]) => bytes + (file.endsWith('.' + ext) ? Buffer.byteLength(data) : 0), 0));
const assets = path.resolve('public');
const config = JSON.parse(await readFile('public/gift/config.json', 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.QA_CHROME, args: ['--enable-gpu', '--enable-unsafe-swiftshader'] });
console.log(browser.version(), { baseline, wire });
const failures = [];

async function check(width, height, missing = 0) {
  const phone = width < 1000;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone,
    deviceScaleFactor: missing || (phone ? 2 : 1), serviceWorkers: 'block', reducedMotion: 'reduce', locale: 'vi-VN' });
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => { if (message.text().includes('[boot]')) console.log(message.text().slice(0, 140)); });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue();
    if (url.hostname !== 'ui.test') return route.abort();
    const file = decodeURIComponent(url.pathname).slice(1) || 'index.html';
    if (missing && file.startsWith('ui/')) return route.fulfill({ status: 503 });
    if (file === 'gift/config.json') return route.fulfill({ json: { ...config, passcode: '', herName: 'Công Túa', hisName: 'Anh' } });
    const contentType = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css' }[file.split('.').pop()];
    if (files.has(file)) return route.fulfill({ body: files.get(file), contentType });
    const target = path.resolve(assets, file);
    if (!target.startsWith(assets + path.sep)) return route.abort();
    try { await route.fulfill({ path: target }); } catch {
      if (file.startsWith('ui/')) failures.push('Missing ' + file);
      await route.fulfill({ status: 404 });
    }
  });
  await page.addInitScript(() => {
    localStorage.setItem('gift:visit:1:/?r=', JSON.stringify({ opened: true }));
    window.pulses = [];
    Object.defineProperty(navigator, 'vibrate', { value: ms => { pulses.push(ms); return true; } });
  });
  const results = {};
  const tap = selector => page.locator(selector).first()[phone ? 'tap' : 'click']();
  const visible = selector => page.locator(selector).first().waitFor({ state: 'visible' });
  const move = async (east, south) => {
    await page.evaluate(([east, south]) => {
      __ctx.player.position.set(east, __ctx.world.groundHeight(east, south), south);
      __ctx.player.velocity.setScalar(0);
    }, [east, south]);
    await page.waitForTimeout(650);
  };
  async function shot(name, insets = [0, 0, 0, 0]) {
    await page.waitForTimeout(250);
    const data = await page.evaluate(([left, top, insetRight, insetBottom]) => {
      const root = document.querySelector('dialog[open]') ?? document;
      const rects = [], issues = [], tags = [];
      for (const node of root.querySelectorAll('button, a[href], input, .walk-stick i, .winter-name, .gs-ribbon')) {
        if (node.matches('.memories-enter:not(:focus-visible)') || node.closest('[hidden], [inert]') ||
            !node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const { x, y, right, bottom, width, height } = node.getBoundingClientRect();
        if (!width || !height) continue;
        const label = node.dataset.role || node.dataset.action || node.ariaLabel || node.innerText || 'stick';
        if (x < left - .5 || y < top - .5 || right > innerWidth - insetRight + .5 || bottom > innerHeight - insetBottom + .5) issues.push(`bounds: ${label}`);
        const tag = node.matches('.winter-name,.gs-ribbon');
        if (!tag && (width < 43.99 || height < 43.99)) issues.push(`small: ${label}`);
        if (tag && node.scrollWidth > node.clientWidth) issues.push(`clipped: ${label}`);
        for (const rect of [...rects, ...tags]) {
          if (Math.min(rect.right, right) - Math.max(rect.x, x) > .5 && Math.min(rect.bottom, bottom) - Math.max(rect.y, y) > .5) issues.push(`${rect.label} / ${label}`);
        }
        (tag ? tags : rects).push({ label, x, y, right, bottom, width, height });
      }
      return { rects, issues, tags, position: __ctx.player.position.toArray() };
    }, insets);
    results[name] = data;
    if (enhanced && ['menu', 'menu-santa', 'notch'].includes(name)) {
      const [her, him] = data.tags;
      assert.deepEqual(data.tags.map(tag => tag.label), ['Công Túa', 'Anh']);
      assert.equal(her.y, him.y);
      assert(him.x - her.right >= 8);
      for (const [role, tag] of [['her', her], ['him', him]]) {
        const crest = data.rects.find(rect => rect.label === role);
        assert.equal(tag.x + tag.width / 2, crest.x + crest.width / 2);
      }
    }
    if (enhanced && phone && name === 'walk' && data.rects.length > 5) failures.push(`${width}: too many buttons`);
    if (!baseline && ['menu', 'notch', 'walk'].includes(name)) {
      const row = data.rects.filter(rect => rect.y === insets[1] + 12).sort((first, second) => first.x - second.x);
      for (const [index, rect] of row.entries()) {
        if (index && rect.x - row[index - 1].right < 12) failures.push(`${width}: gap before ${rect.label}`);
      }
      assert.equal(data.tags[0]?.label, 'Công Túa');
    }
    console.log(width, name, data.rects.length, data.issues.join('; '));
    for (const issue of data.issues) failures.push(`${width} ${name}: ${issue}`);
    await page.screenshot({ path: `${output}/${width}-${name}.jpg`, quality: 93, scale: 'css' });
  }
  try {
    await page.goto(`https://ui.test/?debug=hud&tier=${phone ? 1 : 2}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForSelector('.gs-start:enabled', { timeout: 90000 });
    await page.evaluate(() => document.fonts.ready);
    await tap('.gs-start');
    await visible('.walk-controls');
    const skip = '.gs-mobile[open] [data-act=skip]';
    if (await page.locator(skip).isVisible()) await tap(skip);
    if (missing) {
      if (enhanced) await tap('.winter-menu');
      await tap('.gs-back');
      await page.locator('.memories-enter').focus();
      await page.keyboard.press('Enter');
      await visible('.memories-view[open]');
      const controls = '.memories-view nav button';
      const count = page.locator('.memories-count');
      const first = await count.innerText();
      await tap(`${controls}:last-child`);
      await page.waitForFunction(text => document.querySelector('.memories-count').innerText !== text, first);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${output}/missing-${missing}.jpg`, quality: 95, scale: 'css' });
      await tap(`${controls}:first-child`);
      await page.waitForFunction(text => document.querySelector('.memories-count').innerText === text, first);
      const sound = page.locator('.gs-sound');
      const muted = await sound.getAttribute('aria-pressed');
      await tap('.gs-sound');
      assert.notEqual(await sound.getAttribute('aria-pressed'), muted);
      await tap('.memories-close');
      await page.locator('.memories-view[open]').waitFor({ state: 'hidden' });
      console.log('UI 503, DPR', missing, 'next/prev/mute/close OK');
      return;
    }
    if (enhanced && phone) await visible('.winter-menu');
    await shot('walk');
    await visible(phone ? '.qs-together' : '.qs-arc');
    if (phone) await tap('.qs-together');
    await shot('partner');
    if (phone) await tap('.qs-together');
    if (enhanced && phone) {
      await tap('.winter-menu');
      await shot('menu');
      const cutout = await page.addStyleTag({ content: 'html:root { --safe-left:44px; --safe-right:44px; --safe-top:6px; --safe-bottom:21px }' });
      await shot('notch', [44, 6, 44, 21]);
      const voice = page.locator('.qs-bar button:not(:first-child)');
      await voice.evaluateAll(buttons => buttons.forEach(button => { button.hidden = false; }));
      await shot('voice-fixture', [44, 6, 44, 21]);
      await voice.evaluateAll(buttons => buttons.forEach(button => { button.hidden = true; }));
      await page.keyboard.press('Escape');
      await shot('folded', [44, 6, 44, 21]);
      await cutout.evaluate(node => node.remove());
      assert.deepEqual(await page.evaluate(() => pulses), []);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await tap('.winter-menu');
      assert.deepEqual(await page.evaluate(() => pulses), [8]);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await tap('[data-role=him]');
      await visible('.winter-menu[data-character=him]');
      assert.equal(await page.locator('.winter-menu').innerText(), 'Anh');
      await tap('.winter-menu');
      await tap('[data-role=her]');
      await visible('.winter-menu[data-character=her]');
      await tap('.winter-menu');
    }
    await tap('.wardrobe-trigger');
    await visible('.wardrobe[open] .ui-card');
    await shot('wardrobe');
    await tap('.wardrobe header button');
    await tap('.qs-bar button');
    await visible('.qs-log');
    await shot('chat');
    await tap('.qs-log header button');
    const chip = page.locator('.winter-prompt');
    async function one(kind, label, key) {
      await visible('.winter-prompt[data-kind=' + kind + ']');
      assert.equal(await page.locator('.winter-prompt, .village-door, .noel-meet').count(), 1);
      assert.equal(await page.getByRole('button', { name: label, exact: true }).count(), 1);
      assert.equal(await chip.getAttribute('aria-keyshortcuts'), key);
      assert(await chip.evaluate(button => {
        const { left, top, width, height } = button.getBoundingClientRect();
        return width >= 46 && height >= 46 && !button.inert && !button.disabled &&
          button.contains(document.elementFromPoint(left + width / 2, top + height / 2));
      }));
    }
    async function inactive(label) {
      await chip.waitFor({ state: 'hidden' });
      assert.equal(await page.getByRole('button', { name: label, exact: true }).count(), 0);
      assert(await chip.evaluate(button => {
        button.focus();
        button.click();
        button.dispatchEvent(new Event('click'));
        return button.hidden && button.inert && button.disabled && !button.hasAttribute('aria-keyshortcuts') &&
          document.activeElement !== button;
      }));
    }
    const meet = 'Gặp ông già Noel';
    await move(-3.25, 5.65);
    await one('santa', meet, 'G');
    await shot('santa');
    if (width === 667) {
      await tap('.winter-menu');
      await inactive(meet);
      await page.keyboard.press('g');
      assert.equal(await page.locator('.winter-menu').getAttribute('aria-expanded'), 'true');
      assert.equal(await page.locator('.noel-talk[open], .gs-nameplate:visible').count(), 0);
      await shot('menu-santa');
      await page.keyboard.press('Escape');
      await one('santa', meet, 'G');
      await page.evaluate(() => {
        const show = (id, priority) => __ctx.bus.dispatchEvent(new CustomEvent('prompt:show', {
          detail: { id, priority, icon: 'bench', label: id, key: 'B', action() {} },
        }));
        show('high', 40);
        show('low', 1);
      });
      await one('high', 'high', 'B');
      await page.keyboard.press('g');
      assert.equal(await page.locator('.noel-talk[open]').count(), 0);
      for (const id of ['high', 'low']) {
        await page.evaluate(id => __ctx.bus.dispatchEvent(new CustomEvent('prompt:hide', { detail: { id } })), id);
        await one('santa', meet, 'G');
      }
      console.log('667 priority, menu inert, hidden key, focus and script OK');
    }
    for (const key of width === 667 ? ['', 'g'] : ['']) {
      await one('santa', meet, 'G');
      if (key) await page.keyboard.press(key);
      else await tap('.winter-prompt');
      await visible('.noel-talk[open]');
      assert.match(await page.locator('#noel-line').innerText(), /Công Túa/);
      await inactive(meet);
      if (key) await shot('talk');
      await tap('.noel-close');
      await page.locator('.noel-talk').waitFor({ state: 'hidden' });
      console.log(width, 'Santa dialog', key || (phone ? 'tap' : 'click'));
    }
    await move(7.42, 7.42);
    await one('bench', 'Ngồi', 'B');
    await shot('bench');
    const seat = page.locator('.qs-arc [data-action=sit]');
    await seat.waitFor({ state: 'hidden' });
    assert(await seat.evaluate(button => button.inert && button.disabled));
    if (width === 667) {
      await tap('.qs-together');
      await inactive('Ngồi');
      await seat.waitFor({ state: 'visible' });
      assert(await seat.isEnabled());
      await page.keyboard.press('b');
      assert.equal(await page.locator('.qs-stop').count(), 0);
      await tap('.qs-together');
      await one('bench', 'Ngồi', 'B');
      console.log('667 seat yields to wheel and returns OK');
    }
    for (const key of width === 667 ? ['', 'b'] : ['']) {
      await one('bench', 'Ngồi', 'B');
      if (key) await page.keyboard.press(key);
      else await tap('.winter-prompt');
      await visible('.qs-lock .qs-stop');
      await inactive('Ngồi');
      if (key) {
        await page.waitForFunction(() => !document.querySelector('.qs-stack .qs-speech'), null, { timeout: 45000 });
        await shot('sit');
        assert(await page.locator('.qs-lock .qs-stop').isVisible());
      }
      await tap('.qs-stop');
      console.log(width, 'bench sit/stop', key || (phone ? 'tap' : 'click'));
    }
    const door = page.locator('.winter-prompt[data-kind=door]');
    const center = () => door.evaluate(button => {
      const rect = button.getBoundingClientRect();
      return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('button')?.ariaLabel;
    });
    for (const [number, east, south] of [['01', 6.25, 18.3], ['04', 18.55, -6.3], ['07', -6.1, -17.65]]) {
      if (width !== 667 && number !== '01') continue;
      await move(east, south);
      const key = baseline || number === '04';
      const label = { '01': 'Vào nhà', '04': 'Vào tiệm bánh', '07': 'Vào nhà mình' }[number];
      await one('door', label, 'E');
      await shot(number === '01' ? 'door' : 'door-' + number);
      const hit = await center();
      assert.equal(hit, label);
      if (key) await page.keyboard.press('e');
      else await tap('.winter-prompt');
      await page.waitForFunction(id => !!__ctx.scene.getObjectByName(`interior_${id}`), number);
      await page.waitForSelector('.village-curtain', { state: 'hidden' });
      if (number === '01') await shot('inside');
      if (width !== 667) break;
      await page.evaluate(() => {
        const { scene, player } = __ctx;
        const exit = scene.getObjectByName('exit_door').getWorldPosition(player.position.clone());
        player.position.lerp(exit, .85);
      });
      await one('door', 'Ra quảng trường', 'E');
      await shot(`exit-${number}`);
      const target = await center();
      assert.equal(target, 'Ra quảng trường');
      if (key) await page.keyboard.press('e');
      else await tap('.winter-prompt');
      await page.waitForFunction(() => !__ctx.scene.getObjectByName('exit_door'));
      await page.waitForSelector('.village-curtain', { state: 'hidden' });
      console.log(number, hit, target, key ? 'E' : 'tap');
    }
  } catch (error) {
    console.error(width, error.message.slice(0, 700), await page.evaluate(() => window.__ctx?.player?.position.toArray()));
    await page.screenshot({ path: `${output}/${width}-failure.jpg`, scale: 'css' });
    throw error;
  } finally {
    if (!missing) await writeFile(`${output}/${width}.json`, JSON.stringify(results, null, 2));
    await page.close();
  }
}

try {
  for (const [width, height] of [[667, 375], [844, 390], [932, 430], [1366, 768]]) await check(width, height);
  for (const dpr of [1, 2]) await check(844, 390, dpr);
  if (!baseline) assert.deepEqual(failures, []);
  console.log(baseline ? `baseline: ${failures.length} observations` : '4 viewports: OK');
} finally { await browser.close(); }
