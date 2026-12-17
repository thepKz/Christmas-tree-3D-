import assert from 'node:assert/strict';
import { mkdtemp, readdir, unlink, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { build, preview } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';
import { run, ready, enter, shot, startWalk, output } from './harness.mjs';

const origin = 'http://localhost:5191';
const url = origin + '/?debug=perf';

async function social(open, data) {
  const room = new URL(await invite(directory, origin));
  room.searchParams.set('debug', 'perf');
  const first = await open(844, 390), second = await open(915, 412);
  const tabs = [first, second];
  data.loads = await Promise.all(tabs.map(page => ready(page, room.href)));
  await Promise.all(tabs.map(page => page.locator('.net-dot[data-state="connected"]').waitFor({ state: 'attached' })));
  await Promise.all(tabs.map(page => enter(page, { mobile: true })));
  await Promise.all(tabs.map(startWalk));
  await second.locator('button[data-role=him]').tap();
  await first.waitForTimeout(1200);
  const chat = page => page.getByRole('button', { name: /^Trò chuyện/ });
  await shot(first, `${data.name}-hud`);
  data.chatButtons = await Promise.all(tabs.map(page => chat(page).count()));
  data.voiceButtons = await Promise.all(tabs.map(page => page.getByRole('button', { name: /Bật hoặc tắt mic/ }).count()));
  assert.deepEqual(data.chatButtons, [1, 1]);
  assert.deepEqual(data.voiceButtons, [1, 1]);
  data.checks.push('chat and mic on both pages');
  await first.locator('.walk-wave').tap();
  await second.waitForFunction(() => qaEvents.some(event => event[1]?.emote === 'wave' && event[1].partner));
  await shot(second, `${data.name}-wave`);
  data.checks.push('two players, wave');
  await first.waitForTimeout(1600);
  const hug = page => page.getByRole('button', { name: 'Ôm nhau', exact: true });
  await hug(second).tap();
  await first.locator('.qs-detail').getByText('Ôm nhau?', { exact: true }).waitFor();
  await shot(first, `${data.name}-invite`);
  await first.locator('.qs-yes').tap();
  await Promise.all(tabs.map(page => page.locator('.qs-lock .qs-stop').waitFor()));
  await first.waitForTimeout(1400);
  await shot(first, `${data.name}-hug`);
  await Promise.all(tabs.map(page => hug(page).waitFor({ timeout: 10000 })));
  data.checks.push('hug accepted and controls restored');
  for (const page of tabs) await chat(page).tap();
  for (const [sender, receiver, text] of [[first, second, 'Mình tới rồi!'], [second, first, 'Cùng ngắm tuyết nhé!']]) {
    await sender.locator('.qs-log input').fill(text);
    await sender.locator('.qs-log [aria-label="Gửi"]').tap();
    await receiver.locator('.qs-history').getByText(text, { exact: true }).waitFor();
  }
  await shot(first, `${data.name}-chat-844`);
  await shot(second, `${data.name}-chat`);
  data.checks.push('chat in both directions');
  for (const page of tabs) await page.getByRole('button', { name: 'Đóng trò chuyện' }).tap();
  await first.locator('.qs-stack:not(.qs-mine)').getByText('Cùng ngắm tuyết nhé!', { exact: true }).waitFor();
  await shot(first, `${data.name}-bubbles`);

  const touch = await first.context().newCDPSession(first);
  const button = await chat(first).boundingBox();
  const point = { x: button.x + button.width / 2, y: button.y + button.height / 2 };
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  const wheel = first.getByRole('dialog', { name: 'Nói nhanh' });
  await wheel.waitFor();
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await touch.detach();
  await shot(first, `${data.name}-phrases`);
  await wheel.getByRole('button', { name: 'Đẹp quá' }).tap();
  await second.locator('.qs-stack:not(.qs-mine)').getByText('Đẹp quá', { exact: true }).waitFor();
  await shot(second, `${data.name}-phrase-received`);
  data.checks.push('touch hold and quick phrase delivered');

  await chat(first).tap();
  await first.locator('.qs-history').getByText('Đẹp quá', { exact: true }).waitFor();
  const input = first.locator('.qs-log input');
  const reply = 'Mình cùng ngắm tuyết nhé!';
  await input.fill(reply);
  await first.evaluate(() => {
    Object.defineProperties(visualViewport, { height: { value: 156, configurable: true }, offsetTop: { value: 12, configurable: true } });
    visualViewport.dispatchEvent(new Event('resize'));
  });
  await first.locator('html[data-keyboard]').waitFor();
  await shot(first, `${data.name}-keyboard-sim`);
  data.keyboardSim = await input.evaluate(field => {
    const log = document.querySelector('.qs-history');
    const box = log.getBoundingClientRect(), last = log.lastElementChild.getBoundingClientRect();
    return { focused: field === document.activeElement, viewportBottom: visualViewport.offsetTop + visualViewport.height,
      formBottom: field.form.getBoundingClientRect().bottom, historyBottom: box.bottom, lastBottom: last.bottom,
      latestVisible: last.top >= box.top && last.bottom <= box.bottom };
  });
  assert(data.keyboardSim.focused && data.keyboardSim.formBottom <= data.keyboardSim.viewportBottom);
  assert(data.keyboardSim.latestVisible, 'Latest message clipped by the keyboard layout');
  await input.press('Enter');
  await second.locator('.qs-stack:not(.qs-mine)').getByText(reply, { exact: true }).waitFor();
  await first.evaluate(() => {
    delete visualViewport.height;
    delete visualViewport.offsetTop;
    visualViewport.dispatchEvent(new Event('resize'));
  });
  await first.locator('html[data-keyboard]').waitFor({ state: 'detached' });
  data.checks.push('latest message visible and Enter delivered above simulated keyboard');
}

async function offline(open, data) {
  const page = await open(844, 390);
  data.load = await ready(page, url);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  await page.waitForFunction(async () => Boolean(await caches.match('/gift/v1.mp4')), null, { timeout: 30000 });
  await page.waitForTimeout(4500);
  data.cache = await page.evaluate(async () => {
    const names = await caches.keys();
    const requests = (await Promise.all(names.map(async name => (await caches.open(name)).keys()))).flat();
    return { names, count: requests.length, hasSocket: requests.some(req => new URL(req.url).pathname === '/ws'),
      models: requests.map(req => new URL(req.url).pathname).filter(path => path.endsWith('.glb')) };
  });
  assert(!data.cache.hasSocket);
  data.checks.push('SW and media cached');
  const countHouses = () => page.evaluate(() => __ctx.scene.getObjectByName('village').children
    .filter(mesh => mesh.name.startsWith('house_') && mesh.name.endsWith('/glb')).reduce((total, mesh) => total + mesh.count, 0));
  await enter(page, { mobile: true });
  data.onlineGLB = await countHouses();
  await shot(page, 'offline-baseline');
  await page.context().setOffline(true);
  const documentResponse = await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  data.fromWorker = documentResponse.fromServiceWorker();
  data.second = await ready(page, null);
  assert(data.fromWorker && data.second.memories === data.load.memories && data.second.memories > 0);
  await enter(page, { mobile: true });
  data.offlineGLB = await countHouses();
  await shot(page, 'offline-explore');
  data.checks.push('offline reload and reveal');
  await page.locator('.memories-enter').focus();
  await page.keyboard.press('Enter');
  await page.locator('.memories-view[open]').waitFor();
  for (let index = 0; index < data.second.memories; index++) {
    if (await page.locator('.memories-view video').count()) break;
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(500);
  }
  await page.waitForFunction(() => document.querySelector('.memories-view video')?.currentTime > .2);
  await shot(page, 'offline-video');
  data.checks.push('offline video');
}

async function slow(open, data) {
  const page = await open(844, 390, true, 'block');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  data.profile = { offline: false, latency: 400, downloadThroughput: 50000, uploadThroughput: 50000, connectionType: 'cellular3g' };
  await cdp.send('Network.emulateNetworkConditions', data.profile);
  const skip = page.locator('.net-loader button');
  await page.goto(url, { waitUntil: 'commit', timeout: 45000 });
  await page.waitForFunction(() => window.qaReady || document.querySelector('.net-loader button:not([hidden])'), null, { timeout: 125000 });
  if (await page.evaluate(() => Boolean(window.qaReady))) {
    data.load = await ready(page, null);
    data.checks.push('3G scene ready before skip');
    await shot(page, 'slow-ready');
    return;
  }
  data.atSkip = await page.evaluate(() => ({ ms: Math.round(performance.now()), progress: document.querySelector('progress')?.value }));
  await shot(page, 'slow-skip');
  await skip.tap();
  await page.locator('.net-letter[open]').waitFor();
  await page.waitForFunction(() => !document.querySelector('.net-letter p')?.textContent.includes('Đang mở'), null, { timeout: 12000 });
  data.letter = await page.locator('.net-letter p').innerText();
  await shot(page, 'slow-letter');
  data.checks.push('3G loading, skip, quick letter response');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await page.locator('.net-letter button[type="button"]').tap();
  data.recovery = await ready(page, null);
  await shot(page, 'slow-recovered');
  data.checks.push('network recovery');
}

const directory = await mkdtemp(join(tmpdir(), 'gift-v-qa-'));
const server = createRoomServer({ directory, origin });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const proxy = { '/ws': { target: `ws://127.0.0.1:${server.address().port}`, ws: true } };
const options = { host: '127.0.0.1', port: 5191, strictPort: true, proxy };
const control = process.argv[2] === 'control';
let web;
try {
  if (control) {
    const outDir = `${output}/social-control`;
    await build({ logLevel: 'error', build: { outDir, emptyOutDir: false }, plugins: [{
      name: 'qa-social-control', enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/main.ts') && !code.includes('createSocial')) {
          return `import { createSocial } from './social';\n` + code.replace('createCharacter, createNet,', 'createCharacter, createNet, createSocial,');
        }
        if (id.endsWith('/src/net/index.ts') && !code.includes('socialDial')) {
          return `import { socialDial } from '../social/channel';\n` + code.replace('state: ui.state,', 'state: ui.state, dial: socialDial(ctx),');
        }
      },
    }] });
    web = await preview({ preview: options, build: { outDir } });
    await run({ control: social });
  } else {
    web = await preview({ preview: options });
    await run({ social, offline, slow });
  }
} finally {
  await web?.close();
  server.close();
  for (const file of await readdir(directory)) await unlink(join(directory, file));
  await rmdir(directory);
}
