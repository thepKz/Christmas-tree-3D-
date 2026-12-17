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
  await first.waitForTimeout(1200);
  await first.locator('.walk-wave').tap();
  await second.waitForFunction(() => qaEvents.some(event => event[1]?.emote === 'wave' && event[1].partner));
  await shot(second, `${data.name}-wave`);
  data.checks.push('two players, wave');
  await first.waitForTimeout(1600);
  if (data.name !== 'control') {
    await second.locator('.net-emotes button').last().tap();
    await first.waitForFunction(() => qaEvents.some(event => event[1]?.emote === 'hug' && event[1].partner));
    await shot(first, `${data.name}-hug`);
    data.checks.push('hug');
    await first.waitForTimeout(2400);
  }
  await shot(first, `${data.name}-hud`);
  data.chatButtons = await Promise.all(tabs.map(page => page.getByRole('button', { name: 'Trò chuyện' }).count()));
  if (data.chatButtons.some(count => !count)) {
    data.checks.push('chat unavailable');
    assert.equal(data.name, 'social', 'Missing chat in control build');
    return;
  }
  for (const page of tabs) await page.getByRole('button', { name: 'Trò chuyện' }).tap();
  for (const [sender, receiver, text] of [[first, second, 'Mình tới rồi!'], [second, first, 'Cùng ngắm tuyết nhé!']]) {
    await sender.locator('.qs-log input').fill(text);
    await sender.locator('.qs-log [aria-label="Gửi"]').tap();
    await receiver.locator('.qs-history').getByText(text, { exact: true }).waitFor();
  }
  await shot(second, `${data.name}-chat`);
  data.checks.push('chat in both directions');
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
  const countHouses = () => page.evaluate(() => {
    const houses = __ctx.scene.getObjectByName('village').children.filter(mesh => mesh.name.startsWith('house_'));
    const count = suffix => houses.filter(mesh => mesh.name.endsWith(suffix)).reduce((total, mesh) => total + mesh.count, 0);
    return { full: count('/glb'), reduced: count('/glb-lod'), fallback: count('/lod') + count('/craft') };
  });
  await enter(page, { mobile: true });
  data.online = await countHouses();
  await shot(page, 'offline-baseline');
  await page.context().setOffline(true);
  const documentResponse = await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  data.fromWorker = documentResponse.fromServiceWorker();
  data.second = await ready(page, null);
  assert(data.fromWorker && data.second.memories === data.load.memories && data.second.memories > 0);
  await enter(page, { mobile: true });
  data.offline = await countHouses();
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
  data.video = await page.locator('.memories-view video').evaluate(video => {
    const before = video.currentTime, target = video.duration * .6;
    video.currentTime = target;
    return { before, target };
  });
  await page.waitForFunction(target => {
    const video = document.querySelector('.memories-view video');
    return !video.seeking && video.readyState >= 2 && video.currentTime >= target;
  }, data.video.target);
  data.video.after = await page.locator('.memories-view video').evaluate(video => video.currentTime);
  await shot(page, 'offline-video');
  data.checks.push('offline video and seek');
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
  const letter = await page.locator('.net-letter p').textContent();
  await shot(page, 'slow-letter');
  data.checks.push('3G loading, skip, quick letter response');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await page.locator('.net-letter button[type="button"]').tap();
  data.recovery = await ready(page, null);
  const matches = await page.evaluate(message => __ctx.config.letter.length > 0 &&
    __ctx.config.letter.every(line => message.includes(line.replace(/[\u00b7\u2014]/g, ' '))), letter);
  data.letterStatus = matches ? 'matched' : 'unavailable';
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
          assert(code.includes('createNet,'), 'Check the social control insertion point');
          return `import { createSocial } from './social';\n` + code.replace('createNet,', 'createNet, createSocial,');
        }
        if (id.endsWith('/src/net/index.ts') && !code.includes('socialDial')) {
          assert(code.includes('state: ui.state,'), 'Check the social control dial hook');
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
