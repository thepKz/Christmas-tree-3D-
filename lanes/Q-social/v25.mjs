import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, readdir, rmdir, unlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';
import { createRoomServer, invite } from '../../server/room.mjs';
import { enter, hud, startWalk } from '../../tests/e2e/harness.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const label = process.argv[2] ?? 'after';
assert(['before', 'after'].includes(label));
const output = 'assets-src/social/r10/' + label;
await mkdir(output, { recursive: true });
const port = 5279, origin = 'http://localhost:' + port;
const directory = await mkdtemp(join(tmpdir(), 'q10-'));
const room = createRoomServer({ directory, origin });
const viewport = { width: 667, height: 375 };
const errors = [];

function measure() {
  const { camera, scene, canvas, uniforms } = __ctx;
  const cast = scene.getObjectByName('character');
  const heads = ['her', 'him'].map(name => cast.getObjectByName(name).getObjectByName('head'));
  const hearts = scene.getObjectByName('Chuyện hai ta').children.find(child => child.isInstancedMesh && child.material.map?.image?.src?.includes('gem.webp'));
  if (!hearts || !heads.every(Boolean)) throw Error('Expected both heads and gem batch');
  const screen = point => {
    point.project(camera);
    return [(1 + point.x) * innerWidth / 2, (1 - point.y) * innerHeight / 2];
  };
  const gap = (first, second) => Math.hypot(first[0] - second[0], first[1] - second[1]);
  const marks = [[.039,.094,.100],[-.039,.094,.100],[0,.060,.127],[0,.034,.115],[0,-.013,.088]];
  const matrix = hearts.matrix.clone(), point = camera.position.clone();
  const previous = scene.onAfterRender;
  const frames = [], pictures = [];
  const targets = [1.96, 2.14, 2.75, 4.60];
  let start;
  const observer = new MutationObserver(() => {
    if (start === undefined && document.querySelector('.qs-stop')) start = uniforms.uTime.value;
  });
  observer.observe(document.querySelector('.qs-detail'), {childList: true});
  scene.onAfterRender = function (...args) {
    previous.apply(this, args);
    const time = uniforms.uTime.value - start;
    if (args[2] !== camera || start === undefined || frames.at(-1)?.time === time || time > 5 || !hearts.visible) return;
    const faces = heads.map(head => marks.map(mark => screen(point.set(...mark).applyMatrix4(head.matrixWorld))));
    const gaps = [Infinity, Infinity];
    let count = 0;
    for (let index = 0; index < hearts.count; index++) {
      if (hearts.geometry.attributes.color?.getW(index) === 0) continue;
      hearts.getMatrixAt(index, matrix);
      if (matrix.getMaxScaleOnAxis() < .00001) continue;
      const center = screen(point.setFromMatrixPosition(matrix));
      let radius = 0;
      for (const left of [-.5,.5]) for (const top of [-.5,.5]) {
        radius = Math.max(radius, gap(center, screen(point.set(left, top, 0).applyMatrix4(matrix))));
      }
      count++;
      faces.forEach((face, role) => {
        for (const mark of face) gaps[role] = Math.min(gaps[role], gap(center, mark) - radius);
      });
    }
    frames.push({ time, count, gaps });
    if (time >= targets[0]) {
      const target = targets.shift();
      queueMicrotask(() => {
        const copy = document.createElement('canvas');
        copy.width = innerWidth;
        copy.height = innerHeight;
        copy.getContext('2d').drawImage(canvas, 0, 0, innerWidth, innerHeight);
        pictures.push({ time, target, faces, camera: camera.position.toArray(), image: copy.toDataURL() });
      });
    }
  };
  window.finishV25 = () => {
    observer.disconnect();
    scene.onAfterRender = previous;
    return { frames, pictures, tier: __ctx.quality.tier, role: __ctx.player.character };
  };
}

room.listen(0, '127.0.0.1');
await once(room, 'listening');
let web, browser;
try {
  const proxy = { '/ws': { target: 'ws://127.0.0.1:' + room.address().port, ws: true } };
  web = await preview({ preview: { host: '127.0.0.1', port, strictPort: true, proxy } });
  browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
  console.log('Chromium', browser.version());
  const url = new URL(await invite(directory, origin));
  url.searchParams.set('debug', 'qa');
  url.searchParams.set('tier', '1');
  const pages = await Promise.all(['her','him'].map(async () => {
    const page = await browser.newPage({ viewport, screen: viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'vi-VN' });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text().split('?')[0]); });
    page.on('response', response => { if (response.status() >= 400) errors.push(response.status()); });
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
    await page.locator('.net-dot[data-state=connected]').waitFor({ state: 'attached' });
    await enter(page, { mobile: true });
    await startWalk(page);
    return page;
  }));
  const [her, him] = pages;
  const both = action => Promise.all(pages.map(action));
  if (await him.evaluate(() => __ctx.player.character !== 'him')) await hud(him, '[data-role=him]');
  for (const look of ['winter','ice']) {
    if (look === 'ice') {
      await hud(her, '.wardrobe-trigger');
      for (const option of ['[data-slot=outfit][data-value=star]', '[data-tab=wings]', '[data-slot=wings][data-value=ice]', '.wardrobe-apply:enabled']) {
        await her.locator('.wardrobe ' + option).tap();
      }
      await her.locator('.walk-jump[aria-label*="bay lên"]').waitFor();
    }
    await both(page => hud(page, '[data-role=home]'));
    await both(page => page.locator('.qs-together').waitFor());
    await her.waitForTimeout(900);
    assert.deepEqual(await both(page => page.evaluate(() => __ctx.player.character)), ['her','him']);
    for (const action of ['hands', 'hug']) {
      if (action === 'hug') await both(page => page.evaluate(measure));
      await her.locator('.qs-together').tap();
      await her.locator('.qs-arc [data-action=' + action + ']').tap();
      await him.locator('.qs-yes').tap();
      await both(page => page.locator('.qs-stop').waitFor());
      if (action === 'hands') {
        await her.waitForTimeout(1600);
        await her.locator('.qs-stop').tap();
      }
      await both(page => page.locator('.qs-together').waitFor());
      await her.waitForTimeout(600);
    }
    for (const data of await both(page => page.evaluate(() => finishV25()))) {
      const stem = output + '/' + look + '-' + data.role;
      for (const picture of data.pictures) {
        await writeFile(stem + '-' + picture.target + '.png', Buffer.from(picture.image.split(',')[1], 'base64'));
        delete picture.image;
      }
      await writeFile(stem + '.json', JSON.stringify(data));
      const hold = data.frames.filter(frame => frame.time >= 1.6 && frame.time <= 3.8);
      const hits = frames => [0,1].map(index => frames.filter(frame => frame.gaps[index] <= 0).length);
      console.log(stem, 'frames', data.frames.length, hits(data.frames), 'hold', hold.length, hits(hold),
        'shots', data.pictures.map(picture => picture.time.toFixed(3)));
      assert.equal(data.pictures.length, 4);
      assert.equal(data.tier, 1);
      assert(hold.length > 50 && data.frames[0].time < .2 && data.frames.at(-1).time > 4.7);
      assert(data.frames.every(frame => frame.count > 0 && frame.gaps.every(Number.isFinite)));
      if (label === 'after') assert.deepEqual(hits(data.frames), [0,0]);
      else assert(hits(hold)[0] > 0);
    }
  }
  await both(page => page.goto('about:blank'));
  assert.deepEqual(errors, []);
} finally {
  console.log('errors:', errors.length);
  await browser?.close();
  await web?.close();
  room.close();
  for (const file of await readdir(directory)) await unlink(join(directory, file));
  await rmdir(directory);
}
