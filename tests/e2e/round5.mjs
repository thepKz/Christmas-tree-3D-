import assert from 'node:assert/strict';
import { activate, enter, hud, perf, ready, shot, startWalk } from './harness.mjs';
import { approach, visitRooms } from './doors.mjs';

async function firstVisit(page, url, prefix) {
  const load = await ready(page, url);
  await page.locator('.gs-envelope').waitFor();
  assert(!await page.locator('.gs-welcome').isVisible());
  await shot(page, `${prefix}first`);
  await enter(page, { mobile: load.width < 1000 });
  return load;
}

async function santa(page, data, prefix) {
  await page.evaluate(() => __ctx.bus.addEventListener('inventory:add', () => qaEvents.push(['gift'])));
  await approach(page, [['a', -3.6], ['w', 5.35]]);
  const prompt = page.locator('.winter-prompt[data-kind=santa]');
  await prompt.waitFor();
  await shot(page, prefix + 'santa');
  await activate(page, prompt);
  await page.locator('.noel-talk[open]').waitFor();
  data.santa = [];
  data.overlap = [];
  for (const [step, label] of ['Tiếp', 'Tiếp', 'Nhận quà'].entries()) {
    assert.equal(await page.locator('.noel-next').innerText(), label);
    await page.waitForTimeout(step === 0 ? 1600 : 450);
    data.santa.push(await page.locator('#noel-line').innerText());
    data.overlap.push(await page.evaluate(() => {
      const chat = document.querySelector('.qs-bar button').getBoundingClientRect();
      const hits = [];
      for (const tag of document.querySelectorAll('.gs-nameplate:not([hidden])')) {
        const box = tag.getBoundingClientRect();
        const width = Math.min(box.right, chat.right) - Math.max(box.left, chat.left);
        const height = Math.min(box.bottom, chat.bottom) - Math.max(box.top, chat.top);
        if (width > 0 && height > 0) hits.push({ name: tag.innerText, x: chat.x, y: chat.y, width, height });
      }
      return hits;
    }));
    await shot(page, prefix + 'talk-' + step);
    await activate(page, '.noel-next');
  }
  assert.equal(new Set(data.santa).size, 3);
  await page.waitForFunction(() => qaEvents.some(([key]) => key === 'gift'), null, { timeout: 15000 });
  await page.locator('.noel-pocket').getByText('Đã cất vào túi quà').waitFor();
  await shot(page, prefix + 'gift');
  const count = () => page.evaluate(() => ({
    total: __ctx.world.colliders.length,
    santa: __ctx.world.colliders.filter(item => item.tag === 'santa').length,
  }));
  data.gift = await count();
  await page.waitForFunction(() => document.querySelector('.noel-talk[open] .noel-next')?.innerText === 'Lên xe' ||
    !__ctx.world.colliders.some(item => item.tag === 'santa'), null, { timeout: 18000 });
  if (await page.locator('.noel-talk[open]').isVisible()) {
    data.ride = await page.locator('#noel-line').innerText();
    await shot(page, prefix + 'ride');
    await activate(page, '.noel-talk[open] .noel-close');
  }
  await page.waitForFunction(() => !__ctx.world.colliders.some(item => item.tag === 'santa'), null, { timeout: 18000 });
  data.departure = await count();
  assert.equal(data.gift.total - data.gift.santa, data.departure.total);
  data.checks.push('3 lines and inventory:add');
}

async function attic(page, data, prefix) {
  await page.evaluate(() => {
    if (window.qaTouch) return;
    window.qaTouch = [];
    const track = (type, name) => qaTouch.push([type, name, Math.round(performance.now())]);
    for (const key of ['pointerdown', 'pointerup', 'click', 'playing']) {
      document.addEventListener(key, event => track(key, event.target.className || event.target.tagName), true);
    }
    for (const key of ['memory:open', 'memory:close']) {
      __ctx.bus.addEventListener(key, event => track(key, event.detail.index));
    }
  });
  const targets = () => page.evaluate(() => {
    const { camera, scene, config } = __ctx;
    return scene.getObjectByName('attic-keepsakes').children.filter(node => node.userData.memoryIndex != null).map(node => {
      const projected = node.getWorldPosition(node.position.clone()).project(camera);
      const x = (1 + projected.x) * innerWidth / 2, y = (1 - projected.y) * innerHeight / 2;
      const hit = document.elementFromPoint(x, y);
      return { name: node.name, src: config.memories[node.userData.memoryIndex].src, x, y, depth: projected.z,
        hit: hit?.tagName === 'CANVAS' ? 'CANVAS' : hit?.className || hit?.tagName };
    });
  });
  const pick = async (name, offset = 0, mouse = false) => {
    const point = (await targets()).find(target => target.name === name);
    point.y += offset;
    point.hit = await page.evaluate(({ x, y }) => {
      qaTouch.length = 0;
      const hit = document.elementFromPoint(x, y);
      return hit?.tagName === 'CANVAS' ? 'CANVAS' : hit?.className || hit?.tagName;
    }, point);
    assert(point.hit && Math.abs(point.depth) < 1, `off screen: ${JSON.stringify(point)}`);
    point.input = data.load.width < 1000 && !mouse ? 'tap' : 'click';
    if (point.input === 'tap') await page.touchscreen.tap(point.x, point.y);
    else await page.mouse.click(point.x, point.y);
    await page.waitForTimeout(550);
    point.open = await page.locator('.memories-view[open]').isVisible();
    point.events = await page.evaluate(() => qaTouch);
    return point;
  };
  const close = async () => {
    await activate(page, '.memories-close');
    await page.locator('.memories-view').waitFor({ state: 'hidden' });
    await page.waitForTimeout(500);
    assert(await page.evaluate(() => !!__ctx.scene.getObjectByName('attic-cinema') && __ctx.player.active));
  };
  data.targets = await targets();
  const photos = data.targets.filter(target => target.name.startsWith('attic-print-'));
  assert.equal(photos.length, data.load.memories - 1);
  await shot(page, prefix + 'attic');
  data.prints = [];
  for (const photo of photos) {
    const point = await pick(photo.name);
    point.match = false;
    data.prints.push(point);
    if (point.open) {
      const image = page.locator('.memories-mat img');
      await image.evaluate(node => node.decode());
      point.match = (await image.getAttribute('src')).endsWith('/' + photo.src);
      if (!data.photo && point.match) {
        data.photo = point;
        await page.waitForTimeout(400);
        await shot(page, prefix + 'lightbox');
      }
      await close();
    } else {
      await shot(page, prefix + 'miss-' + photo.name);
      point.upper = await pick(photo.name, -14);
      if (point.upper.open) {
        const image = page.locator('.memories-mat img');
        await image.evaluate(node => node.decode());
        point.upper.match = (await image.getAttribute('src')).endsWith('/' + photo.src);
        await shot(page, prefix + 'upper-' + photo.name);
        await close();
      }
    }
  }
  assert(data.photo, 'No print opens the correct lightbox');
  data.screen = await pick('attic-cinema');
  if (!data.screen.open && data.screen.input === 'tap') {
    await shot(page, prefix + 'tap-projector');
    data.retry = await pick('attic-cinema');
    if (!data.retry.open) data.mouse = await pick('attic-cinema', 0, true);
  }
  assert(data.screen.open || data.retry?.open || data.mouse?.open, 'No projector dialog');
  const video = page.locator('.memories-view[data-projecting] video');
  const sample = () => video.evaluate(node => ({ src: new URL(node.currentSrc).pathname, controls: node.controls,
    time: node.currentTime, width: node.videoWidth, height: node.videoHeight, frames: node.getVideoPlaybackQuality().totalVideoFrames }));
  await page.waitForFunction(() => document.querySelector('.memories-view video')?.currentTime > .15);
  data.movie = [await sample()];
  await shot(page, prefix + 'projecting');
  await page.waitForTimeout(850);
  data.movie.push(await sample());
  const [start, end] = data.movie;
  assert(start.src.endsWith('/' + data.screen.src) && !start.controls && end.frames > start.frames && end.time > start.time);
  await shot(page, prefix + 'movie');
  await close();
  data.checks.push('attic photo decoded, projector playing, back to room');
}

async function dress(page, data, prefix) {
  const card = '.wardrobe[open] [data-slot=outfit][data-value=snow]';
  await hud(page, '.wardrobe-trigger');
  await activate(page, card);
  await page.locator('.wardrobe-apply:enabled').waitFor();
  await page.waitForTimeout(850);
  await shot(page, prefix + 'wardrobe');
  await activate(page, '.wardrobe-apply');
  await page.locator('.wardrobe').waitFor({ state: 'hidden' });
  await hud(page, '.wardrobe-trigger');
  await page.locator(card + '[aria-pressed=true]').waitFor();
  await activate(page, '.wardrobe header button');
  data.checks.push('snow selected after reopening wardrobe');
}

export async function chat(first, second, data, prefix) {
  for (const page of [first, second]) {
    await page.locator('.net-dot[data-state=connected]').waitFor({ state: 'attached' });
    await activate(page, page.getByRole('button', { name: /^Trò chuyện/ }));
    await page.locator('.qs-log input').waitFor();
  }
  data.received = [];
  for (const [sender, receiver, text] of [[first, second, 'Em vừa xem ảnh trên gác!'], [second, first, 'Anh lên cùng Em nhé!']]) {
    await sender.locator('.qs-log input').fill(text);
    await activate(sender, '.qs-log [aria-label="Gửi"]');
    const message = receiver.locator('.qs-history').getByText(text, { exact: true });
    await message.waitFor();
    data.received.push(await message.innerText());
  }
  await shot(first, prefix + 'chat-her');
  await shot(second, prefix + 'chat-him');
  data.checks.push('messages received by both peers');
}

export async function recheck(open, data, width, height, url, atticOnly) {
  const page = await open(width, height, width < 1000);
  const prefix = data.name + '-';
  data.load = await firstVisit(page, url, prefix);
  await startWalk(page);
  if (atticOnly) {
    data.rounds = [];
    await visitRooms(page, data, prefix, { only: '06', async inside() {
      for (let pass = 1; pass <= 5; pass++) {
        const trial = { pass, load: data.load, checks: [] };
        data.rounds.push(trial);
        await attic(page, trial, prefix + pass + '-');
        if (!trial.screen.open || !trial.prints.every(print => print.match)) break;
      }
    } });
  } else {
    for (const only of ['02', '04']) {
      await visitRooms(page, data, prefix, { only, async inside(visit) {
        await page.waitForFunction(() => !document.querySelector('.qs-speech'), null, { timeout: 12000 });
        await page.waitForTimeout(450);
        visit.afterSpeech = await page.locator('.gs-nameplate:visible').allInnerTexts();
        await shot(page, prefix + 'quiet-' + only);
      } });
    }
    await santa(page, data, prefix);
    await shot(page, prefix + 'after');
  }
}

export async function journey(open, data, width, height, url) {
  const prefix = data.name + '-';
  const first = await open(width, height, width < 1000);
  data.load = await firstVisit(first, url, prefix);
  data.explore = await perf(first);
  await shot(first, prefix + 'tree');
  await startWalk(first);
  data.walk = await perf(first);
  await shot(first, prefix + 'walk');
  await visitRooms(first, data, prefix);
  await santa(first, data, prefix);
  await visitRooms(first, data, prefix + 'again-', { only: '06', inside: () => attic(first, data, prefix) });
  await dress(first, data, prefix);
  const second = await open(width, height, width < 1000);
  data.peer = await firstVisit(second, url, prefix + 'peer-');
  await startWalk(second);
  if (await second.evaluate(() => __ctx.player.character !== 'him')) await hud(second, '[data-role=him]');
  await second.waitForFunction(() => __ctx.player.character === 'him');
  await chat(first, second, data, prefix);
}

export async function offlineFonts(open, data, width, height, url) {
  const page = await open(width, height, width < 1000);
  const prefix = data.name + '-';
  data.load = await firstVisit(page, url, prefix);
  await startWalk(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  const welcome = async stage => {
    const response = await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await ready(page, null);
    await page.locator('.gs-welcome').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const info = await page.locator('.gs-recipient').evaluate(async node => {
      const style = getComputedStyle(node);
      const faces = await document.fonts.load(`${style.fontSize} "Great Vibes"`, node.innerText).catch(() => []);
      return { online: navigator.onLine, name: node.innerText, width: node.getBoundingClientRect().width,
        family: style.fontFamily, loaded: faces.some(face => face.status === 'loaded'),
        cached: (await Promise.all((await caches.keys()).map(async key => (await caches.open(key)).keys())))
          .flat().filter(request => /font|woff/.test(request.url)).length };
    });
    await shot(page, prefix + stage);
    await activate(page, '.gs-start');
    await page.waitForFunction(() => __ctx.player?.active && !document.querySelector('.walk-controls').hidden);
    return { ...info, fromWorker: response.fromServiceWorker() };
  };
  data.online = await welcome('online');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.context().setOffline(true);
  await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  data.offline = await welcome('offline');
  const probe = page.waitForEvent('requestfailed', request => request.url().endsWith('/qa-outside-cache'));
  await page.evaluate(() => fetch('/qa-outside-cache', { cache: 'no-store' }).catch(() => {}));
  data.probe = (await probe).failure().errorText;
  assert.equal(data.probe, 'net::ERR_INTERNET_DISCONNECTED');
  assert(data.online.online && !data.offline.online && data.offline.fromWorker);
  assert.equal(data.online.name, data.offline.name);
  data.checks.push('welcome and direct entry online then SW only');
}
