import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, unlink, rmdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { createServer } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const directory = await mkdtemp(join(tmpdir(), 'q-social-'));
const host = '127.0.0.1', port = 54627, origin = 'http://' + host + ':' + port;
const room = createRoomServer({ directory, origin });
const link = await invite(directory, origin);
const record = join(directory, new URL(link).searchParams.get('r'));
const pages = [], errors = [];
const click = (page, selector) => page.locator(selector).first().click();
const arc = page => page.locator('.qs-together:visible, .qs-arc [data-action=hug]:visible').waitFor();
const shot = (page, name) => page.screenshot({ type: 'jpeg', quality: 90,
  path: 'lanes/Q-social/shots/' + name + '-' + page.viewportSize().width + '.jpg' });
const pair = name => Promise.all(pages.map(page => shot(page, name)));
let browser, vite;

async function enter(width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch });
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.name));
  pages.push(page);
  await page.goto(link, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.locator('.gs-start:not(:disabled)').click({ timeout: 45000 });
  await page.waitForFunction(() => document.querySelector('.gs-explore')?.inert === false, null, { timeout: 30000 });
  await wait(600);
  const skip = page.locator('dialog[open] [data-act=skip]');
  if (await skip.isVisible()) await skip.click();
  await click(page, '.gs-walk');
  await arc(page);
  console.log('walk', width);
  return page;
}

async function measure(page) {
  const result = await page.evaluate(() => {
    const selector = '.qs button,.qs a,.walk-controls button,.walk-zone,.walk-keys,.gs-sound,.gs-expand,.qs-speech';
    const boxes = [...document.querySelectorAll(selector)].filter(node => node.checkVisibility({ checkOpacity: true }))
      .map(node => ({ rect: node.getBoundingClientRect(), social: !!node.closest('.qs'), name: node.dataset.action || node.className }));
    const conflicts = [];
    boxes.forEach(({ rect, social, name }, index) => {
      for (const other of boxes.slice(index + 1)) {
        const box = other.rect;
        if ((social || other.social) && Math.min(rect.right, box.right) > Math.max(rect.left, box.left) &&
          Math.min(rect.bottom, box.bottom) > Math.max(rect.top, box.top)) conflicts.push([name, other.name]);
      }
    });
    return { width: innerWidth, measured: boxes.length, conflicts };
  });
  console.log(result);
  assert.deepEqual(result.conflicts, []);
}

async function chat(page, text) {
  await click(page, '.qs-bar button');
  const input = page.locator('.qs-log input');
  await input.fill(text);
  await input.press('Enter');
  await click(page, '.qs-log header button');
}

async function activity(kind, delay) {
  const [mobile, desktop] = pages;
  const extra = ['build', 'lantern', 'write'].indexOf(kind);
  await click(mobile, '.qs-together');
  await click(mobile, '.qs-arc [data-action=' + (extra < 0 ? kind : 'more') + ']');
  if (extra >= 0) await mobile.locator('.qs-menu > button').nth(extra).click();
  if (extra > 0) {
    const field = mobile.locator('.qs-menu input');
    await field.fill(kind === 'write' ? 'Mùa đông bên nhau' : 'Ước mình luôn có nhau.');
    await field.press('Enter');
  }
  if (kind === 'photo') await click(mobile, '.qs-menu > button');
  if (kind === 'lantern') {
    const field = desktop.locator('.qs-detail input');
    await field.fill('Mùa sau lại về đây nhé!');
    await field.press('Enter');
  } else {
    await desktop.locator('.qs-yes').waitFor();
    if (kind === 'hug') await pair('invite');
    await click(desktop, '.qs-yes');
  }
  const control = kind === 'photo' ? '.qs-frame' : '.qs-stop';
  await Promise.all(pages.map(page => page.locator(control).waitFor()));
  await wait(delay);
  await pair(kind);
  if (kind === 'photo') {
    for (const page of pages) {
      const save = page.locator('.qs-download:visible');
      await save.waitFor();
      const size = await save.evaluate(async node => {
        const blob = await (await fetch(node.href)).blob();
        const image = await createImageBitmap(blob);
        return [image.width, image.height, blob.size];
      });
      console.log('PNG', size);
      assert.ok(size[2] > 100000);
    }
  }
  if (await desktop.locator('.qs-stop').isVisible()) await click(desktop, '.qs-stop');
  await Promise.all(pages.map(arc));
  console.log(kind, 'ok');
  await wait(430);
}

async function keyboard(page) {
  await click(page, '.qs-bar button');
  await page.locator('.qs-log input').fill('Mình cùng ngắm tuyết nhé!');
  const resize = height => page.evaluate(height => {
    for (const [key, value] of Object.entries({ height, offsetTop: 12 })) {
      if (height) Object.defineProperty(visualViewport, key, { value, configurable: true });
      else delete visualViewport[key];
    }
    visualViewport.dispatchEvent(new Event('resize'));
  }, height);
  await resize(156);
  await page.waitForSelector('html[data-keyboard]');
  const bottom = await page.locator('.qs-log input').evaluate(input => input.getBoundingClientRect().bottom);
  console.log('keyboard simulation: input bottom', bottom, 'viewport bottom 168');
  assert.ok(bottom <= 168);
  await shot(page, 'keyboard-sim');
  await resize(0);
  await click(page, '.qs-log header button');
}

async function prove() {
  const mobile = await enter(844, 390, true);
  await click(mobile, '.walk-wave');
  await wait(1100);
  await shot(mobile, 'companion');
  const desktop = await enter(1366, 768, false);
  await click(desktop, 'button[data-role=him]');
  await mobile.locator('.qs-bar button').nth(1).waitFor();
  await arc(mobile);
  await wait(700);
  await pair('near');
  for (const page of pages) await measure(page);
  const cdp = await mobile.context().newCDPSession(mobile);
  const rect = await mobile.locator('.qs-bar button').first().boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x + 22, y: rect.y + 22 }] });
  await wait(470);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await desktop.keyboard.press('t');
  for (const page of pages) await page.locator('.qs-wheel').waitFor();
  await pair('phrases');
  for (const page of pages) await page.keyboard.press('Escape');
  await chat(mobile, 'Tuyết đẹp quá, anh nhỉ?');
  await chat(desktop, 'Mình đi dạo nhé!');
  await wait(920);
  for (const page of pages) {
    assert.equal(await page.locator('.qs-speech:visible').count(), 2);
    await measure(page);
  }
  await pair('chat');
  await keyboard(mobile);
  await wait(4800);
  for (const [kind, delay] of Object.entries({ hug: 1640, hands: 920, sit: 1300, dance: 1700, throw: 1030,
    lantern: 3140, write: 3080, build: 3900, photo: 1470 })) await activity(kind, delay);
  await desktop.keyboard.down('d');
  await mobile.locator('.qs-together').waitFor({ state: 'hidden' });
  await desktop.keyboard.up('d');
  await wait(350);
  await pair('far');
  assert.deepEqual(errors, []);
  console.log('far: hidden; page errors:', errors.length);
}

try {
  room.listen(0, host);
  await once(room, 'listening');
  const target = 'http://' + host + ':' + room.address().port;
  vite = await createServer({ configFile: 'src/social/vite.social.mjs', logLevel: 'error',
    cacheDir: 'assets-src/social/vite', server: { host, port, strictPort: true, hmr: false, proxy: { '/ws': { target, ws: true } } } });
  await vite.listen();
  browser = await chromium.launch({ headless: true, executablePath: process.env.Q_CHROME,
    args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  console.log('Chromium', browser.version());
  await prove();
} catch (error) {
  console.error(error.message.replaceAll(link, '[room]'));
  process.exitCode = 1;
} finally {
  await browser?.close();
  await vite?.close();
  room.close();
  await unlink(record);
  await unlink(record + '.snow').catch(error => { if (error.code !== 'ENOENT') throw error; });
  await rmdir(directory);
}
