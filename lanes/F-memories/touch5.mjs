import assert from 'node:assert/strict';
import { run, ready, enter, startWalk, shot, hud } from '../../tests/e2e/harness.mjs';

async function face(page, name, lateral, distance) {
  await hud(page, '[data-role="home"]');
  await page.waitForTimeout(600);
  const angle = await page.evaluate(({ name, lateral, distance }) => {
    const { scene, camera, player, world } = __ctx;
    const target = scene.getObjectByName(name);
    const normal = target.getWorldDirection(player.position.clone()).setY(0).normalize();
    const right = normal.clone().set(normal.z, 0, -normal.x);
    const point = target.getWorldPosition(player.position.clone()).addScaledVector(normal, distance).addScaledVector(right, lateral);
    point.y = world.groundHeight(point.x, point.z);
    player.position.copy(point);
    const facing = camera.getWorldDirection(point.clone());
    const delta = Math.atan2(-normal.x, -normal.z) - Math.atan2(facing.x, facing.z);
    return Math.atan2(Math.sin(delta), Math.cos(delta));
  }, { name, lateral, distance });
  const { width, height } = page.viewportSize();
  const session = await page.context().newCDPSession(page);
  const start = width * .79;
  const move = (type, offset) => session.send('Input.dispatchTouchEvent', { type,
    touchPoints: offset == null ? [] : [{ x: start + offset, y: height * .42 }],
  });
  await move('touchStart', 0);
  for (let step = 1; step <= 8; step++) await move('touchMove', -angle * step / (.0054 * 8));
  await move('touchEnd');
  await session.detach();
  await page.waitForTimeout(1100);
}

async function check(page, data) {
  data.load = await ready(page);
  await enter(page, { mobile: true });
  await startWalk(page);
  const entries = await page.evaluate(() => __ctx.config.memories);
  const viewer = page.locator('dialog.memories-view[open]');
  const album = page.locator('dialog.memories-album[open]');
  async function verify(index, section) {
    await viewer.waitFor();
    const item = entries[index];
    const text = await viewer.evaluate(dialog => ['.memories-caption', '.memories-details span:first-child',
      '.memories-details span:last-child'].map(selector => dialog.querySelector(selector).textContent));
    assert.deepEqual(text, [item.caption, item.date || '', item.place || '']);
    if (item.type === 'video') {
      await page.waitForFunction(() => {
        const video = document.querySelector('dialog.memories-view[open] video');
        return video && !video.paused && video.currentTime > .45 && video.getVideoPlaybackQuality().totalVideoFrames > 2;
      });
    } else await viewer.locator('img').evaluate(image => image.decode());
    assert(await viewer.locator('img,video').evaluate((media, file) => media.currentSrc.endsWith('/' + file), item.src));
    if (item.type === 'video' || index === 0) {
      await page.waitForTimeout(690);
      await shot(page, data.name + '-' + section + '-' + index);
    }
    await viewer.locator('.memories-close').tap();
    await viewer.waitFor({ state: 'detached' });
  }
  await page.locator('.winter-menu').tap();
  await shot(page, data.name + '-menu');
  await page.locator('.memories-book').tap();
  const thumbs = album.locator('[data-memory]');
  await album.waitFor();
  assert.equal(await thumbs.count(), entries.length);
  await shot(page, data.name + '-album');
  for (const [index] of entries.entries()) {
    await thumbs.nth(index).tap();
    await verify(index, 'album');
    assert(await album.isVisible());
  }
  await album.getByRole('button', { name: 'Đóng album' }).tap();
  data.checks.push('all thumbnails, captions, dates, locations, advancing film');
  data.taps = [];
  for (const [anchor, offset, distance] of [['market-keepsakes', -1.32, 1.12], ['memory-0', 1, 1.34]]) {
    await face(page, anchor, offset, distance);
    const targets = await page.evaluate(anchor => {
      const group = __ctx.scene.getObjectByName(anchor);
      return (anchor === 'memory-0' ? [group] : group.children.filter(child => child.name.startsWith('market-print-')))
        .map(child => ({ name: child.name, index: child.userData.memoryIndex }));
    }, anchor);
    assert.equal(targets.length, anchor === 'memory-0' ? 1 : Math.min(6, entries.filter(item => item.type === 'image').length));
    await shot(page, data.name + '-' + anchor);
    for (const { name, index } of targets) {
      const point = await page.evaluate(name => {
        const { scene, camera, player } = __ctx;
        const projected = scene.getObjectByName(name).getWorldPosition(player.position.clone()).project(camera);
        return { name, x: innerWidth * (1 + projected.x) / 2, y: innerHeight * (1 - projected.y) / 2,
          from: player.position.toArray() };
      }, name);
      data.taps.push(point);
      await page.touchscreen.tap(point.x, point.y);
      await verify(index, anchor);
      const position = await page.evaluate(() => __ctx.player.position.toArray());
      assert(Math.hypot(point.from[0] - position[0], point.from[2] - position[2]) < .001);
    }
    data.checks.push(anchor + ': tap visible centres, no drift');
  }
}

await run(Object.fromEntries([[667, 375], [844, 390]].map(([width, height]) => [
  'f5-' + width, async (open, data) => check(await open(width, height, true), data),
])));
