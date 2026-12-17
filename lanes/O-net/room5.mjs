import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, readdir, rmdir, unlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const output = 'lanes/O-net/proof5';
const viewport = { width: 667, height: 375 };
const port = Number(process.env.QA_PORT || 5275);
const origin = `http://localhost:${port}`;
const directory = await mkdtemp(join(tmpdir(), 'room5-'));
const server = createRoomServer({ origin, directory });
const url = new URL(await invite(directory, origin));
url.searchParams.set('debug', 'room5');
const wire = [], errors = [], pages = [];
let browser, web;
const shot = (page, name) => page.screenshot({ path: `${output}/${name}.jpg`, quality: 94 });
const prompt = (page, text) => page.locator('.winter-prompt[data-kind=market]').filter({ hasText: text });
const hang = (page, count) => prompt(page, `Treo châu ${count}/5`);
const both = action => Promise.all(pages.map(action));

async function phone(role) {
  const context = await browser.newContext({ viewport, screen: viewport, isMobile: true, hasTouch: true,
    locale: 'vi-VN', reducedMotion: 'reduce', serviceWorkers: 'block',
    userAgent: `Mozilla/5.0 (Android) AppleWebKit/537.36 Mobile Safari/537.36 ${role}` });
  await context.addInitScript(character => {
    window.visit = `gift:visit:1:/?r=${new URL(location.href).searchParams.get('r')}`;
    if (!localStorage.getItem(visit)) localStorage.setItem(visit, JSON.stringify({ opened: true, character, muted: true, hideGuide: true }));
    window.rewards = [];
    window.received = [];
    addEventListener('boot-progress', () => {
      __ctx.bus.addEventListener('inventory:add', event => rewards.push(event.detail));
      __ctx.bus.addEventListener('net:event', ({ detail }) => {
        if (detail.action === 'baubles') received.push(detail);
      });
    }, { once: true });
  }, role);
  const page = await context.newPage();
  page.setDefaultTimeout(16000);
  page.on('pageerror', error => errors.push(error.name));
  page.on('websocket', socket => {
    for (const direction of ['framesent', 'framereceived']) socket.on(direction, ({ payload }) => {
      const packet = JSON.parse(payload);
      if (packet.action === 'baubles') wire.push({ role, direction, ...packet });
    });
  });
  return page;
}

async function enter(page, role, replay) {
  if (replay) await page.reload({ waitUntil: 'domcontentloaded' });
  else await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
  await page.locator('.net-dot[data-state=connected]').waitFor({ state: 'attached' });
  if (replay) {
    await page.waitForFunction(() => received.length);
    const first = await page.evaluate(() => received[0]);
    assert.deepEqual(first, { action: 'baubles', ...replay, self: false });
    console.log(role, 'replay before walk', first);
  }
  await page.locator('.gs-start:enabled').tap();
  await page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);
  assert.equal(await page.evaluate(() => __ctx.player.character), role);
}

async function position(page, east, south) {
  await page.evaluate(([east, south]) => {
    __ctx.player.position.set(east, __ctx.world.groundHeight(east, south), south);
  }, [east, south]);
  await page.waitForTimeout(650);
}

async function market(page, index) {
  await position(page, index ? -12.65 : -13.9, 14.9);
}

async function pick(page, index, name) {
  const [east, south] = await page.evaluate(index => {
    const tree = __ctx.scene.getObjectByName('market/baubles');
    const seat = tree.material.uniforms.mounts.value[index];
    return [tree.position.x + seat.x, tree.position.z + seat.z];
  }, index);
  await position(page, east + .64, south + 1.1);
  const button = prompt(page, 'Nhặt châu');
  await button.waitFor();
  if (name) await shot(page, name);
  await button.tap();
}

async function hanging(mask) {
  await both(page => page.waitForFunction(expected => {
    const mounts = __ctx.scene.getObjectByName('market/baubles').material.uniforms.mounts.value;
    return mounts.reduce((bits, seat, index) => seat.w === 2 ? bits | (1 << index) : bits, 0) === expected;
  }, mask));
  console.log('both rendered hang masks', mask);
}

async function gift(page) {
  await page.locator('.qs-together').tap();
  await page.locator('[data-action=more]').tap();
  await page.locator('.qs-menu [data-action=gift]').tap();
}

async function verifyGift(page) {
  const state = await page.evaluate(() => ({ rewards, santa: JSON.parse(localStorage.getItem(visit)).moments?.includes('santa') ?? false }));
  assert.deepEqual(state, { rewards: [{ id: 'market-starlight', name: 'Ánh sao chợ Noel' }], santa: false });
  return state;
}

async function unobstructed(page, selector, overlay) {
  const clear = await page.evaluate(([selector, overlay]) => {
    const target = document.querySelector(selector).getBoundingClientRect();
    return [...document.querySelectorAll(overlay)].every(node => {
      const box = node.getBoundingClientRect();
      return !box.width || getComputedStyle(node).visibility === 'hidden' || box.top >= target.bottom ||
        box.bottom <= target.top || box.left >= target.right || box.right <= target.left;
    });
  }, [selector, overlay]);
  assert.ok(clear, `${overlay} covers ${selector}`);
}

try {
  await mkdir(output, { recursive: true });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const proxy = { '/ws': { target: `ws://127.0.0.1:${server.address().port}`, ws: true } };
  web = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port, strictPort: true, proxy } });
  browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
  console.log('Chromium', browser.version(), viewport);
  pages.push(await phone('her'), await phone('him'));
  const [her, him] = pages;
  await Promise.all([enter(her, 'her'), enter(him, 'him')]);
  await both(market);
  await gift(her);
  await her.locator('.qs-toast').filter({ hasText: '5 quả châu' }).waitFor();
  await unobstructed(her, '.qs-toast', '.gs-nameplate');
  await shot(her, 'locked');
  await her.locator('.qs-toast').waitFor({ state: 'hidden' });
  console.log('Trao quà locked before win');
  await Promise.all([pick(her, 0, 'pick-her'), pick(him, 1, 'pick-him')]);
  await both(market);
  await hang(her, 0).tap();
  await hanging(1);
  await hang(him, 1).waitFor();
  await shot(him, 'before-reload');
  await enter(him, 'him', { picked: 3, hung: 1 });
  await market(him, 1);
  await hanging(1);
  await hang(him, 1).waitFor();
  await shot(him, 'rejoined');
  await hang(him, 1).tap();
  await hanging(3);
  await Promise.all([pick(her, 2), pick(him, 3)]);
  await pick(her, 4);
  await position(him, -8, 8);
  await him.locator('.market-guide').filter({ hasText: '5/5' }).waitFor();
  await shot(him, 'basket');
  await both(market);
  await hang(him, 2).tap();
  await hanging(7);
  await hang(her, 3).tap();
  await hanging(15);
  await hang(him, 4).waitFor();
  await unobstructed(him, '.winter-prompt', '.winter-hint');
  await shot(him, 'last');
  await hang(him, 4).tap();
  await hanging(31);
  await both(page => page.locator('.market-guide.won').waitFor());
  await both(page => unobstructed(page, '.market-guide.won', '.gs-nameplate, .net-waiting'));
  await both((page, index) => shot(page, index ? 'won-him' : 'won-her'));
  const players = await both(verifyGift);
  await gift(her);
  await him.locator('.qs-yes').tap();
  await both(page => page.waitForFunction(() => document.querySelector('.qs-stop') &&
    __ctx.scene.getObjectByName('Ánh trăng đêm Noel')?.visible && document.querySelector('.qs-toast').textContent));
  const views = await both(page => page.evaluate(() => {
    const tree = __ctx.scene.getObjectByName('market/baubles').position;
    const box = __ctx.scene.getObjectByName('Ánh trăng đêm Noel').position;
    const eye = __ctx.camera.position;
    return { eye: eye.toArray(), clear: eye.distanceTo(tree) > box.distanceTo(tree) };
  }));
  assert.ok(views.every(view => view.clear), 'gift camera behind the market fir');
  await shot(her, 'gift');
  await both(verifyGift);
  await enter(her, 'her', { picked: 31, hung: 31 });
  await hanging(31);
  await both(verifyGift);
  assert.deepEqual(errors, []);
  for (const role of ['her', 'him']) {
    assert.ok(wire.some(packet => packet.role === role && packet.direction === 'framesent' && packet.picked && !packet.hung));
    const direction = role === 'him' ? 'framesent' : 'framereceived';
    assert.ok(wire.some(packet => packet.role === role && packet.direction === direction && packet.hung === 31));
  }
  for (const { role, direction, ...packet } of wire) {
    const { picked, hung } = packet;
    const received = direction === 'framereceived';
    assert.deepEqual(packet, { type: 'event', action: 'baubles', picked, hung, ...(received ? { self: false } : {}) });
  }
  const report = { chromium: browser.version(), viewport, players, views, errors, wire };
  await writeFile(`${output}/results.json`, JSON.stringify(report, null, 2) + '\n');
  console.log('PASS: both earned one market gift, Q9 accepted, no Santa milestone, no page errors;', wire.length, 'bauble frames');
} catch (error) {
  console.error('Last frames:', wire.slice(-4), errors);
  await both((page, index) => page.screenshot({ path: `assets-src/O-net/failed5-${index}.jpg` }).catch(() => {}));
  console.error(error.stack.replace(/([?#&](?:r|k)=)[\w-]+/g, '$1…'));
  process.exitCode = 1;
} finally {
  await browser?.close();
  await web?.close();
  server.close();
  for (const file of await readdir(directory)) await unlink(join(directory, file));
  await rmdir(directory);
}
