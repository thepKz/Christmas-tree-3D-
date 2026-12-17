import assert from 'node:assert/strict';
import { run, ready, dev, enter, perf, phase, shot, startWalk, back } from './harness.mjs';

async function memories(page, data) {
  const frame = await page.evaluate(() => {
    const { scene, camera } = __ctx;
    const frames = scene.getObjectByName('memories').children.slice(0, __ctx.config.memories.length);
    return frames.map(obj => {
      const pos = obj.position.clone().setFromMatrixPosition(obj.matrixWorld);
      const distance = pos.distanceTo(camera.position);
      pos.project(camera);
      return { distance, x: (1 + pos.x) * innerWidth / 2, y: (1 - pos.y) * innerHeight / 2 };
    }).filter(point => point.x > 0 && point.x < innerWidth && point.y > 0 && point.y < innerHeight)
      .sort((left, right) => left.distance - right.distance)[0];
  });
  assert(frame, 'No frame on screen');
  await page.touchscreen.tap(frame.x, frame.y);
  await page.locator('.memories-view[open]').waitFor();
  data.media = [];
  for (let step = 0; step < data.load.memories; step++) {
    if (step) await page.locator('.memories-view nav button').last().tap();
    await page.waitForFunction(previous => {
      const caption = document.querySelector('.memories-caption').textContent;
      const items = __ctx.config.memories;
      const index = items.findIndex(memory => memory.caption === caption);
      if (index < 0 || previous.includes(index)) return false;
      const media = document.querySelector('.memories-view img, .memories-view video');
      return media?.currentSrc.endsWith(items[index].src) && (media.naturalWidth > 0 || media.currentTime > .15);
    }, data.media.map(memory => memory.index), { timeout: 9000 });
    const item = await page.evaluate(() => {
      const media = document.querySelector('.memories-view img, .memories-view video');
      return { index: __ctx.config.memories.findIndex(memory => media.currentSrc.endsWith(memory.src)),
        width: media.naturalWidth || media.videoWidth, height: media.naturalHeight || media.videoHeight,
        playback: media.currentTime };
    });
    data.media.push(item);
    await page.waitForTimeout(480);
    if (item.playback || !item.index) await shot(page, `${data.name}-media-${item.index}`);
  }
  assert(data.media.some(memory => memory.playback > 0));
  await page.locator('.memories-close').tap();
  await page.waitForFunction(() => !document.querySelector('.gs-explore').inert);
  data.checks.push('3D tap, gallery, playback');
}

async function controls(page, data) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: points.map(([left, top], id) => ({ x: left, y: top, id })) });
  const pos = () => page.evaluate(() => {
    const { player, camera } = __ctx;
    return { x: player.position.x, z: player.position.z, yaw: camera.rotation.y,
      distance: camera.position.distanceTo(player.position), t: __ctx.uniforms.uTime.value };
  });
  const zone = await page.locator('.walk-zone').boundingBox();
  if (zone && zone.width > 0) {
    const centerX = zone.x + zone.width / 2, centerY = zone.y + zone.height / 2;
    await touch('touchStart', [centerX, centerY]);
    for (const [mode, offset] of [['walk', 30], ['run', 61]]) {
      await touch('touchMove', [centerX + offset, centerY]);
      await page.waitForTimeout(190);
      const before = await pos();
      await page.waitForTimeout(510);
      const after = await pos();
      const speed = Math.hypot(after.x - before.x, after.z - before.z) / (after.t - before.t);
      data[mode] = +speed.toFixed(2);
    }
    await touch('touchEnd');
    assert(data.walk > .1 && data.run > data.walk);
    await page.locator('.walk-jump').tap();
  } else {
    const initial = await pos();
    await page.keyboard.down('Shift');
    await page.keyboard.down('d');
    await page.waitForTimeout(600);
    await page.keyboard.up('d');
    await page.keyboard.up('Shift');
    const end = await pos();
    data.keyboardDistance = Math.hypot(end.x - initial.x, end.z - initial.z);
    assert(data.keyboardDistance > .1);
    await page.keyboard.press('Space');
  }
  await page.waitForFunction(() => qaEvents.some(event => event[1]?.name === 'jump'));
  await page.waitForTimeout(1100);
  const { width, height } = page.viewportSize();
  const cx = width * .60, cy = height * .48;
  const initial = await pos();
  await touch('touchStart', [cx, cy]);
  for (let step = 1; step <= 8; step++) await touch('touchMove', [cx + 13 * step, cy - 2 * step]);
  await touch('touchEnd');
  await page.waitForTimeout(550);
  const drag = await pos();
  await touch('touchStart', [cx - 25, cy], [cx + 25, cy]);
  for (let spread = 35; spread < 130; spread += 10) await touch('touchMove', [cx - spread, cy], [cx + spread, cy]);
  await touch('touchEnd');
  await page.waitForTimeout(550);
  data.dragRadians = +(drag.yaw - initial.yaw).toFixed(3);
  data.pinchDelta = +((await pos()).distance - drag.distance).toFixed(3);
  assert(Math.abs(data.dragRadians) > .02 && Math.abs(data.pinchDelta) > .05);
  data.checks.push('move, run, jump, drag, pinch');
}

async function gift(open, data) {
  const [width, height] = data.name.split('x').map(Number);
  const page = await open(width, height);
  const portrait = height > width;
  data.load = await ready(page, dev);
  assert.deepEqual([data.load.width, data.load.height], [width, height]);
  await shot(page, `${data.name}-intro`);
  const sound = page.locator('.gs-sound');
  for (const state of ['true', 'false']) {
    await sound.tap();
    assert.equal(await sound.getAttribute('aria-pressed'), state);
  }
  const fullscreen = width === 915;
  await enter(page, { mobile: data.load.mobile, fullscreen, name: data.name });
  if (portrait) {
    await page.locator('#mobile-rotate').waitFor();
    await shot(page, `${data.name}-rotate`);
    data.portraitPerf = await perf(page);
    await page.setViewportSize({ width: height, height: width });
    await page.locator('.gs-mobile[open]').waitFor({ state: 'detached' });
    await page.waitForFunction(() => Math.abs(__ctx.camera.aspect - innerWidth / innerHeight) < .001);
    data.checks.push('portrait, rotate');
  }
  data.checks.push('mute, envelope, reveal', fullscreen ? 'fullscreen' : 'explore');
  data.explore = await perf(page);
  await shot(page, `${data.name}-explore`);
  await memories(page, data);
  await startWalk(page);
  data.village = await perf(page);
  await shot(page, `${data.name}-village`);
  await controls(page, data);
  await back(page, data);
  await page.locator('.gs-read').tap();
  await phase(page, 'letter');
  await page.locator('.gs-skip').tap();
  await page.locator('.gs-wish').waitFor();
  await page.waitForTimeout(550);
  await shot(page, `${data.name}-letter`);
  await page.locator('.gs-wish').tap();
  await phase(page, 'finale');
  await page.locator('.gs-replay').waitFor({ timeout: 15000 });
  await page.waitForTimeout(950);
  await shot(page, `${data.name}-finale`);
  await page.locator('.gs-replay').tap();
  await phase(page, 'intro');
  data.events = await page.evaluate(() => qaEvents);
  data.checks.push('back, letter, wish, finale, replay');
}

const sizes = ['844x390', '915x412', '667x375', '390x844', '1366x768', '1920x1080'];
await run(Object.fromEntries(sizes.map(size => [size, gift])));
