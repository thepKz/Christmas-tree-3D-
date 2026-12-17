const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const dist = path.resolve('dist');
const dir = path.join(__dirname, 'proof8');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((request, response) => {
  const relative = decodeURIComponent(new URL(request.url, 'http://localhost').pathname.slice(1));
  const file = path.resolve(dist, relative || 'index.html');
  const stat = file.startsWith(dist + path.sep) && fs.statSync(file, { throwIfNoEntry: false });
  if (!stat || !stat.isFile()) return response.writeHead(404).end();
  response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Length': stat.size });
  fs.createReadStream(file).pipe(response);
});

async function visit(browser, width, height) {
  const viewport = { width, height };
  const context = await browser.newContext({ viewport, screen: viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'vi-VN' });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  for (const domain of ['Network', 'DOM', 'CSS']) await cdp.send(domain + '.enable');
  const errors = [], missing = new Set(), fonts = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    const url = new URL(response.url());
    if (response.status() >= 400) missing.add(`${response.status()} ${url.pathname}`);
    if (url.pathname.endsWith('.woff2') && url.hostname === 'localhost') fonts.push([path.basename(url.pathname), response.fromServiceWorker()]);
  });
  page.on('requestfailed', request => missing.add(`${request.method()} ${new URL(request.url()).pathname}`));
  const tap = selector => page.locator(selector).tap({ timeout: 10000 });
  const wait = delay => page.waitForTimeout(delay);
  const ready = () => page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
  const move = async (east, south) => {
    await page.evaluate(([east, south]) => {
      const { player, world } = __ctx;
      player.position.set(east, world.groundHeight(east, south), south);
      player.velocity.setScalar(0);
    }, [east, south]);
    await wait(600);
  };
  let mode = 'first';
  const log = (label, data) => console.log(width, mode, label, JSON.stringify(data));
  const shot = label => page.screenshot({ path: path.join(dir, `${width}-${mode}-${label}.jpg`), type: 'jpeg', quality: 93, scale: 'css' });
  const plates = async label => {
    const state = await page.evaluate(() => {
      const { camera, scene, player } = __ctx;
      const vector = value => value.toArray().map(component => +component.toFixed(2));
      const visible = node => Boolean(node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
      const names = [...document.querySelectorAll('.gs-nameplate')];
      const speech = [...document.querySelectorAll('.qs-stack:not(.qs-mine) .qs-speech')];
      const actor = scene.getObjectByName('character').children.find(child => child.name === 'him');
      const head = actor.getObjectByName('head').getWorldPosition(actor.position.clone());
      return { eye: vector(camera.position), feet: vector(player.position), head: vector(head), ndc: vector(head.project(camera)),
        body: actor.visible, plates: names.filter(node => !node.hidden).map(node => node.textContent),
        speech: speech.length, bubbles: speech.filter(visible).length, history: document.querySelectorAll('.qs-history p').length,
        shown: names.filter(visible).map(node => node.textContent), hud: [...document.querySelectorAll('.gs-ribbon')].map(node => node.textContent),
        room: scene.children.find(node => node.name.startsWith('interior_'))?.name };
    });
    log(label, state);
    await shot(label);
    assert.deepEqual(state.hud, ['Công Túa', 'Anh']);
    return state;
  };
  const welcome = async () => {
    fonts.length = 0;
    const response = await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    await page.locator('.gs-welcome').waitFor();
    const info = await page.locator('.gs-recipient').evaluate(async node => {
      await document.fonts.ready;
      const style = getComputedStyle(node);
      const faces = await document.fonts.load(`${style.fontSize} "Great Vibes"`, 'Gửi Đặng Ước ' + node.innerText);
      const entries = (await Promise.all((await caches.keys()).map(async key => (await caches.open(key)).keys()))).flat();
      return { online: navigator.onLine, text: node.innerText, width: node.getBoundingClientRect().width,
        loaded: faces.filter(face => face.status === 'loaded').length, cached: entries.filter(entry => entry.url.endsWith('.woff2')).length };
    });
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.gs-recipient' });
    const platform = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
    const script = fonts.filter(([name]) => name.startsWith('greatvibes-'));
    log('welcome', { ...info, worker: response.fromServiceWorker(), local: script, ...platform });
    await shot('welcome');
    assert.equal(info.online, mode === 'online');
    assert.equal(info.text, 'Công Túa');
    assert.ok(info.loaded >= 2 && info.cached === 10);
    assert.ok(platform.fonts.length && platform.fonts.every(face => face.familyName === 'Great Vibes' && face.isCustomFont));
    if (mode === 'offline') {
      assert.ok(response.fromServiceWorker());
      assert.equal(script.filter(([, worker]) => worker).length, 2);
      const probe = page.waitForEvent('requestfailed', request => request.url().endsWith('/qa-outside-cache'));
      await page.evaluate(() => fetch('/qa-outside-cache', { cache: 'no-store' }).catch(() => {}));
      const error = (await probe).failure().errorText;
      log('offline probe', error);
      assert.equal(error, 'net::ERR_INTERNET_DISCONNECTED');
    }
    await tap('.gs-start');
    await page.waitForFunction(() => __ctx.player.active && !document.querySelector('.walk-controls').hidden);
    return info.width;
  };
  const home = () => page.locator('[data-role=home]').evaluate(button => button.click());
  const door = '.winter-prompt[data-kind=door]';
  const approach = async route => {
    await home();
    await page.waitForFunction(() => __ctx.player.position.length() < 7.1 && document.querySelector('.winter-prompt').hidden);
    await page.keyboard.down('Shift');
    try {
      for (const [key, target] of route) {
        const axis = 'ad'.includes(key) ? 'x' : 'z';
        const direction = 'ds'.includes(key) ? 1 : -1;
        await page.keyboard.down(key);
        try {
          await page.waitForFunction(({ axis, target, direction, door }) =>
            (__ctx.player.position[axis] - target) * direction >= -.28 || document.querySelector(door + ':not([hidden])'),
          { axis, target, direction, door });
        } finally { await page.keyboard.up(key); }
      }
    } finally { await page.keyboard.up('Shift'); }
    await wait(320);
  };
  const rooms = async () => {
    for (const [number, route] of [
      ['02', [['s', 15.6], ['d', 9.5], ['w', 12.35], ['d', 13.1]]],
      ['04', [['d', 6], ['w', 0], ['d', 16], ['w', -6.3], ['d', 18.55]]],
    ]) {
      await approach(route);
      await tap(door);
      await page.waitForFunction(key => __ctx.scene.getObjectByName('interior_' + key) && document.querySelector('.village-curtain').hidden, number);
      await wait(350);
      const state = await plates(number);
      assert.equal(state.room, 'interior_' + number);
      assert.ok(state.body && state.ndc.every(value => Math.abs(value) < 1));
      assert.ok(!state.plates.includes('Anh'));
      assert.equal(state.bubbles, 0);
      if (state.speech) assert.ok(state.history >= state.speech);
      if (number === '04') {
        await page.evaluate(() => {
          const { player, bus } = __ctx;
          const position = player.position.clone();
          position.x += 1.32;
          position.z -= .55;
          bus.dispatchEvent(new CustomEvent('net:partner', { detail: { position, velocity: { x: 0, y: 0, z: 0 },
            yaw: 0, character: 'him', anim: 'idle', opacity: 1, emote: null } }));
        });
        await wait(450);
        assert.ok((await plates('same-room')).shown.includes('Anh'));
        await page.evaluate(() => __ctx.bus.dispatchEvent(new CustomEvent('net:partner', { detail: null })));
      }
      const [exitX, , exitZ] = await page.evaluate(() => __ctx.scene.getObjectByName('exit_door').getWorldPosition(__ctx.player.position.clone()).toArray());
      await move(exitX, exitZ);
      await tap(door);
      await page.waitForFunction(() => !__ctx.scene.getObjectByName('exit_door') && document.querySelector('.village-curtain').hidden);
    }
    await home();
    await page.waitForFunction(() => [...document.querySelectorAll('.gs-nameplate:not([hidden])')].some(node => node.textContent === 'Anh' && getComputedStyle(node).visibility === 'visible'));
    await wait(350);
    assert.ok((await plates('return')).shown.includes('Anh'));
    const host = await page.evaluate(() => __ctx.world.colliders.find(item => item.tag === 'santa' && item.r === .48));
    await move(host.x + 1.6, host.z + .96);
    await tap('.winter-prompt[data-kind=santa]');
    for (let step = 1; step <= 3; step++) {
      await page.locator('.noel-talk[open]').waitFor();
      await wait(500);
      assert.equal(await page.locator('.gs-nameplate:not([hidden])').count(), 0);
      if (step === 2) assert.deepEqual((await plates('talk')).shown, []);
      await tap('.noel-next');
    }
    await page.locator('.noel-talk[open]').waitFor({ state: 'detached' });
    await home();
    await page.locator('.qs-bar button').first().waitFor();
    await page.locator('.gs-nameplate:visible').first().waitFor();
  };
  try {
    await page.goto('http://localhost:' + server.address().port + '/?debug=story&tier=1', { waitUntil: 'domcontentloaded' });
    await ready();
    await tap('.gs-start');
    await page.locator('.gift-story[data-phase=explore]').waitFor();
    const skip = page.locator('.gs-mobile[open] [data-act=skip]');
    if (await skip.isVisible()) await skip.tap();
    await tap('.gs-walk');
    await page.waitForFunction(() => navigator.serviceWorker.controller && __ctx.player.active);
    mode = 'online';
    const before = await welcome();
    await rooms();
    mode = 'offline';
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await context.setOffline(true);
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    assert.equal(await welcome(), before);
    await rooms();
    assert.deepEqual(errors, []);
  } catch (error) {
    await page.screenshot({ path: path.join(dir, 'failure.png'), scale: 'css' });
    throw error;
  } finally {
    log('page errors', errors);
    log('network exceptions', [...missing]);
    await context.close();
  }
}

fs.mkdirSync(dir, { recursive: true });
server.listen(0, '127.0.0.1', async () => {
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--mute-audio'] });
    console.log('Chrome', browser.version());
    await visit(browser, 667, 375);
    await visit(browser, 844, 390);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.close();
  }
});
