import assert from 'node:assert/strict';
import { mkdtemp, readdir, unlink, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { build, preview } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';
import { run, ready, enter, shot, startWalk, output, back } from './harness.mjs';
import { visitRooms } from './doors.mjs';
import { journey, offlineFonts, recheck } from './round5.mjs';
import { peers } from './peers.mjs';

const port = Number(process.env.QA_PREVIEW_PORT ?? 5191);
const origin = 'http://localhost:' + port;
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
  const heart = page => page.getByRole('button', { name: /^Cùng nhau, gợi ý:/ });
  await second.setViewportSize({ width: 667, height: 375 });
  data.arc = [];
  for (const page of tabs) {
    const { width, height } = page.viewportSize();
    await heart(page).waitFor();
    for (const state of ['near', 'wheel']) {
      if (state === 'wheel') {
        await heart(page).tap();
        const dial = page.locator('.qs-arc');
        await dial.evaluate(async arc => Promise.all(arc.getAnimations().map(animation => animation.finished)));
        const rim = await dial.boundingBox();
        assert(rim.x + rim.width < (await heart(page).boundingBox()).x, 'dial clears the close button');
      }
      await shot(page, `${data.name}-${state}-${width}`);
      if (width === 667) await page.screenshot({ path: `${output}/${data.name}-${state}-detail.png`,
        clip: { x: width - 320, y: height - 240, width: 320, height: 240 } });
      const boxes = await page.locator('.walk-act:visible,.qs-together:visible,.qs-arc button:visible').evaluateAll(buttons => buttons.map(button => {
        const { x, y, width, height } = button.getBoundingClientRect();
        return { name: button.dataset.action || button.getAttribute('aria-label'), x, y, width, height,
          medallion: getComputedStyle(button).backgroundImage !== 'none',
          reachable: button.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
      }));
      data.arc.push({ width, height, state, boxes });
      assert.equal(boxes.length, state === 'near' ? 3 : 8);
      assert.equal(boxes.filter(box => box.medallion).length, state === 'near' ? 3 : 2);
      if (state === 'wheel') assert.deepEqual(boxes.slice(1).map(box => box.name), ['hug', 'hands', 'dance', 'sit', 'throw', 'photo', 'more']);
      for (const [index, box] of boxes.entries()) {
        assert(box.reachable && box.width >= 46 && box.height >= 46, box.name);
        assert(box.x >= .46 * width && box.y > 60 && box.x + box.width <= width && box.y + box.height <= height, box.name);
        for (const other of boxes.slice(index + 1)) {
          assert(box.x + box.width <= other.x || other.x + other.width <= box.x ||
            box.y + box.height <= other.y || other.y + other.height <= box.y, `${box.name} overlaps ${other.name}`);
        }
      }
    }
    data.checks.push(`compact arc ${width}x${height}`);
  }
  await first.locator('.qs-arc [data-action=more]').tap();
  assert.equal(await first.locator('.qs-menu > button:visible').count(), 3);
  await first.keyboard.press('Escape');
  await second.locator('.qs-arc [data-action=photo]').tap();
  await second.locator('.qs-menu').getByText('Chụp ảnh', { exact: true }).waitFor();
  await second.keyboard.press('Escape');
  await first.locator('.walk-wave').tap();
  await second.waitForFunction(() => qaEvents.some(event => event[1]?.emote === 'wave' && event[1].partner));
  await shot(second, `${data.name}-wave`);
  data.checks.push('two players, wave');
  await first.waitForTimeout(1600);
  await heart(second).tap();
  const hug = page => page.getByRole('button', { name: 'Ôm nhau', exact: true });
  await hug(second).tap();
  await first.locator('.qs-detail').getByText('Ôm nhau?', { exact: true }).waitFor();
  await shot(first, `${data.name}-invite`);
  await first.locator('.qs-yes').tap();
  await Promise.all(tabs.map(page => page.locator('.qs-lock .qs-stop').waitFor()));
  await first.waitForTimeout(1400);
  await shot(first, `${data.name}-hug`);
  await Promise.all(tabs.map(page => heart(page).waitFor({ timeout: 10000 })));
  await second.setViewportSize({ width: 915, height: 412 });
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
  await first.getByRole('button', { name: 'Đóng trò chuyện' }).tap();
  await second.setViewportSize({ width: 667, height: 375 });
  await Promise.all(tabs.map((page, index) => page.evaluate(offset => {
    __ctx.player.position.set(6.68 + offset, 0, -6.95);
  }, index)));
  await Promise.all(tabs.map(page => page.locator('.qs-together[data-suggestion=sit]').waitFor()));
  await Promise.all(tabs.map(page => page.locator('.qs-speech').first().waitFor({ state: 'hidden', timeout: 25000 })));
  await shot(second, `${data.name}-bench-667`);
  await heart(first).tap();
  await first.locator('.qs-arc [data-action=sit]').waitFor();
  await first.waitForTimeout(250);
  await shot(first, `${data.name}-bench-844`);
  await first.locator('.qs-arc [data-action=sit]').tap();
  await second.locator('.qs-detail').getByText('Ngồi bên nhau?', { exact: true }).waitFor();
  await second.getByRole('button', { name: 'Để sau', exact: true }).tap();
  await Promise.all(tabs.map(page => heart(page).waitFor()));
  data.checks.push('bench suggestion, sit invite declined, controls restored');
  await second.setViewportSize({ width: 932, height: 430 });
  await heart(second).tap();
  await second.locator('.qs-arc').waitFor();
  await second.setViewportSize({ width: 932, height: 431 });
  await heart(second).waitFor({ state: 'hidden' });
  await hug(second).waitFor();
  await second.setViewportSize({ width: 667, height: 375 });
  await heart(second).waitFor();
  await hug(second).waitFor({ state: 'hidden' });
  data.checks.push('430 compact, 431 direct, 375 collapsed');
}

async function welcome(page, stage) {
  const response = await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  const load = await ready(page, null);
  await page.locator('.gs-welcome').waitFor();
  assert.equal(await page.locator('.gs-label').innerText(), 'Vào làng');
  await page.locator('.gs-reread').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const script = await page.evaluate(() => {
    const recipient = document.querySelector('.gs-recipient');
    const style = getComputedStyle(recipient);
    return { loaded: [...document.fonts].some(font => font.family.includes('Great Vibes') && font.status === 'loaded'),
      width: recipient.getBoundingClientRect().width, size: style.fontSize };
  });
  await shot(page, stage + '-welcome');
  await page.locator('.gs-start').tap();
  await page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);
  await page.locator('.gs-mobile[open]').waitFor({ state: 'hidden' });
  await page.waitForTimeout(900);
  await shot(page, stage + '-walk');
  return { ...load, script, fromWorker: response.fromServiceWorker(), ...await player(page) };
}

function player(page) {
  return page.evaluate(() => ({
    online: navigator.onLine, character: __ctx.player.character,
    muted: document.querySelector('.gs-sound').getAttribute('aria-pressed') === 'true',
    position: [__ctx.player.position.x, __ctx.player.position.z],
    direct: performance.getEntriesByName('story:direct').length,
  }));
}

async function tryOutfit(page, outfit) {
  await page.locator('.wardrobe-trigger').tap();
  const dialog = page.locator('.wardrobe[open]');
  const card = dialog.locator('[data-slot="outfit"][data-value="' + outfit + '"]');
  await card.tap();
  await dialog.locator('.wardrobe-apply:enabled').waitFor();
  await dialog.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await page.waitForTimeout(550);
  await shot(page, 'outfit-' + outfit);
  const thumbnails = await dialog.locator('img').count();
  await dialog.locator('.wardrobe-apply').tap();
  await page.locator('.wardrobe-trigger').tap();
  assert.equal(await card.getAttribute('aria-pressed'), 'true');
  await dialog.locator('header button').tap();
  return { outfit, thumbnails };
}

async function greetSanta(page) {
  await page.waitForFunction(() => !!__ctx.scene.getObjectByName('Xe trượt tuyết'));
  await page.locator('[data-role="home"]').tap();
  for (const key of ['a', 'w']) {
    await page.keyboard.down(key);
    try {
      await page.waitForFunction(key => key === 'a' ? __ctx.player.position.x < -3.45 : __ctx.player.position.z < 4.45, key);
    } finally { await page.keyboard.up(key); }
  }
  await page.mouse.move(660, 155);
  await page.mouse.down();
  await page.mouse.move(510, 155, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await shot(page, 'santa-arrival');
  await page.waitForFunction(() => __ctx.scene.getObjectByName('Quà Noel')?.visible, null, { timeout: 12000 });
  await shot(page, 'santa-give');
  await page.waitForFunction(() => qaEvents.some(([, detail]) => detail?.name === 'santa'));
  await page.waitForTimeout(1000);
  await shot(page, 'santa-received');
  return page.evaluate(() => ({
    position: __ctx.player.position.toArray(), gift: __ctx.scene.getObjectByName('Quà Noel').visible,
    signals: qaEvents.filter(([, detail]) => detail?.name === 'santa').length,
  }));
}

async function offline(open, data) {
  const page = await open(844, 390);
  data.load = await ready(page, url);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  await page.waitForFunction(async () => Boolean(await caches.match('/gift/v1.mp4')), null, { timeout: 30000 });
  await shot(page, 'first-visit');
  await enter(page, { mobile: true });
  data.cache = await page.evaluate(async () => {
    const names = await caches.keys();
    const requests = (await Promise.all(names.map(async name => (await caches.open(name)).keys()))).flat();
    return { names, count: requests.length, hasSocket: requests.some(req => new URL(req.url).pathname === '/ws'),
      assets: requests.map(req => new URL(req.url).pathname).filter(path => /\/(rooms-|visit-|signs)/.test(path)).sort(),
      models: requests.map(req => new URL(req.url).pathname).filter(path => path.endsWith('.glb')).sort() };
  });
  assert(!data.cache.hasSocket);
  data.checks.push('SW and media cached');
  const countHouses = () => page.evaluate(() => {
    const houses = __ctx.scene.getObjectByName('village').children.filter(mesh => mesh.name.startsWith('house_'));
    const count = suffix => houses.filter(mesh => mesh.name.endsWith(suffix)).reduce((total, mesh) => total + mesh.count, 0);
    return { full: count('/glb'), reduced: count('/glb-lod'), fallback: count('/lod') + count('/craft') };
  });
  data.online = await countHouses();
  await shot(page, 'offline-baseline');
  await startWalk(page);
  await page.locator('[data-role="him"]').tap();
  await page.waitForFunction(() => __ctx.player.character === 'him');
  await page.locator('.gs-sound').tap();
  await page.keyboard.down('d');
  try { await page.waitForFunction(() => __ctx.player.position.x > 2); }
  finally { await page.keyboard.up('d'); }
  await page.waitForTimeout(750);
  data.first = await player(page);
  await shot(page, 'first-walk');
  data.returning = await welcome(page, 'return');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.context().setOffline(true);
  await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  data.second = await welcome(page, 'offline');
  const probe = page.waitForEvent('requestfailed', req => req.url() === origin + '/qa-outside-cache');
  await page.evaluate(() => fetch('/qa-outside-cache', { cache: 'no-store' }).catch(() => {}));
  data.probe = (await probe).failure().errorText;
  assert(data.probe === 'net::ERR_INTERNET_DISCONNECTED' && data.second.fromWorker);
  assert(data.second.memories === data.load.memories && data.second.memories > 0);
  data.checks.push('welcome twice, offline direct walk');
  data.outfits = [await tryOutfit(page, 'snow')];
  await page.locator('[data-role="her"]').tap();
  await page.waitForFunction(() => __ctx.player.character === 'her');
  data.outfits.push(await tryOutfit(page, 'star'));
  data.santa = await greetSanta(page);
  data.checks.push('offline wardrobe and Santa');
  await page.getByRole('button', { name: /^Trò chuyện/ }).tap();
  await page.locator('.qs-log input').fill('Quà Noel đây rồi!');
  await page.locator('.qs-log [aria-label="Gửi"]').tap();
  await page.locator('.qs-history').getByText('Quà Noel đây rồi!', { exact: true }).waitFor();
  await shot(page, 'offline-chat');
  await page.getByRole('button', { name: 'Đóng trò chuyện' }).tap();
  data.checks.push('offline local chat');
  await visitRooms(page, data, 'offline-');
  await back(page, data);
  data.offline = await countHouses();
  await shot(page, 'offline-explore');
  data.checks.push('offline back to story');
  data.icons = await gallery(page, 'offline');
  data.checks.push('offline video and seek');
}

async function offline1x(open, data) {
  const page = await open(1366, 768);
  data.load = await ready(page, url);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  await enter(page);
  await page.context().setOffline(true);
  data.second = await welcome(page, 'desktop');
  assert(data.second.fromWorker && data.second.dpr === 1);
  await back(page, data);
  data.icons = await gallery(page, 'desktop');
  data.checks.push('offline direct walk, sound, gallery and close at DPR 1');
}

async function gallery(page, stage) {
  const sound = page.locator('.gs-sound');
  const muted = await sound.getAttribute('aria-pressed');
  await sound.tap();
  assert.notEqual(await sound.getAttribute('aria-pressed'), muted);
  await page.locator('.memories-enter').focus();
  await page.keyboard.press('Enter');
  await page.locator('.memories-view[open]').waitFor();
  const count = await page.evaluate(() => __ctx.config.memories.length);
  for (let index = 0; index < count; index++) {
    if (await page.locator('.memories-view video').count()) break;
    await page.locator('.memories-view nav button').last().tap();
    await page.waitForTimeout(500);
  }
  await page.waitForFunction(() => document.querySelector('.memories-view video')?.currentTime > .2);
  const seek = await page.locator('.memories-view video').evaluate(video => {
    const before = video.currentTime, target = video.duration * .6;
    video.currentTime = target;
    return { before, target };
  });
  await page.waitForFunction(target => {
    const video = document.querySelector('.memories-view video');
    return !video.seeking && video.readyState >= 2 && video.currentTime >= target;
  }, seek.target);
  seek.after = await page.locator('.memories-view video').evaluate(video => video.currentTime);
  await shot(page, stage + '-video');
  await page.locator('.memories-close').tap();
  await page.locator('.memories-view[open]').waitFor({ state: 'detached' });
  const signs = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(entry => entry.name.includes('/ui/signs'))
    .map(entry => ({ path: new URL(entry.name).pathname, status: entry.responseStatus, bytes: entry.decodedBodySize })));
  return { signs, video: seek };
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
const options = { host: '127.0.0.1', port, strictPort: true, proxy };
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
    if (process.argv[2] === 'r6-peers') {
      await run({ 'r6-peers': (open, data) => peers(open, data, server, () => invite(directory, origin)) }, { twoBrowsers: true });
    } else if (process.argv[2]?.startsWith('r6-')) {
      const cases = {};
      for (const [width, height] of [[667, 375], [844, 390], [1366, 768]]) {
        for (const kind of ['attic', 'labels']) {
          cases['r6-' + kind + '-' + width] = async (open, data) => {
            const room = new URL(await invite(directory, origin));
            room.searchParams.set('debug', 'perf');
            await recheck(open, data, width, height, room.href, kind === 'attic');
          };
        }
        cases['r6-font-' + width] = (open, data) => offlineFonts(open, data, width, height, url);
      }
      assert(process.argv.slice(2).every(name => Object.hasOwn(cases, name)), 'Unknown round 6 case');
      await run(cases);
    } else if (process.argv[2]?.startsWith('r5-')) {
      const cases = {};
      for (const [width, height] of [[667, 375], [844, 390], [1366, 768]]) {
        cases[`r5-${width}`] = async (open, data) => {
          const room = new URL(await invite(directory, origin));
          room.searchParams.set('debug', 'perf');
          await journey(open, data, width, height, room.href);
        };
        cases[`r5-font-${width}`] = (open, data) => offlineFonts(open, data, width, height, url);
      }
      assert(process.argv.slice(2).every(name => Object.hasOwn(cases, name)), 'Unknown round 5 case');
      await run(cases);
    } else await run({ social, offline, offline1x, slow });
  }
} finally {
  await web?.close();
  server.close();
  for (const file of await readdir(directory)) await unlink(join(directory, file));
  await rmdir(directory);
}
