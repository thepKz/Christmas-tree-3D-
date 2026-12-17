import assert from 'node:assert/strict';
import { run, ready, enter, startWalk, shot } from '../../tests/e2e/harness.mjs';
import { visitRooms } from '../../tests/e2e/doors.mjs';

async function checkAttic(page, data) {
  const dialog = page.locator('.memories-view[open]');
  const entries = await page.evaluate(() => {
    window.atticEvents = [];
    for (const name of ['memory:open', 'memory:close']) {
      __ctx.bus.addEventListener(name, ({ detail }) => atticEvents.push([name, detail.index]));
    }
    return __ctx.scene.getObjectByName('attic-keepsakes').children
      .filter(node => node.visible && node.userData.memoryIndex != null)
      .map(node => ({ name: node.name, index: node.userData.memoryIndex }));
  });
  assert.equal(entries.filter(item => item.name === 'attic-cinema').length, 1);
  assert.equal(entries.length, 6);
  data.taps = [];
  const sample = () => dialog.locator('video').evaluate(video => ({
    time: video.currentTime, frames: video.getVideoPlaybackQuality().totalVideoFrames,
  }));
  for (let pass = 1; pass <= 5; pass++) {
    for (const { name, index } of entries) {
      await page.waitForFunction(() => __ctx.player.active && !document.querySelector('.walk-controls').hidden);
      const point = await page.evaluate(name => {
        const { scene, camera, player } = __ctx;
        const target = scene.getObjectByName(name);
        const projected = target.getWorldPosition(target.position.clone()).project(camera);
        const left = innerWidth * (1 + projected.x) / 2;
        const top = innerHeight * (1 - projected.y) / 2;
        return { left, top, from: player.position.toArray() };
      }, name);
      const record = { pass, name, ...point };
      data.taps.push(record);
      await page.touchscreen.tap(point.left, point.top);
      await dialog.waitFor({ state: 'visible' });
      if (name === 'attic-cinema') {
        await page.waitForFunction(() => document.querySelector('.memories-view[data-projecting] video')?.currentTime > .15);
        record.before = await sample();
        if (pass === 1) await shot(page, data.name + '-playing');
        await page.waitForFunction(({ time, frames }) => {
          const video = document.querySelector('.memories-view[open] video');
          return video && !video.paused && video.currentTime > time + .4 && video.getVideoPlaybackQuality().totalVideoFrames > frames;
        }, record.before);
        record.after = await sample();
        if (pass === 1) await shot(page, data.name + '-later');
      } else {
        await dialog.locator('img').evaluate(image => image.decode());
        assert(await dialog.locator('img').evaluate((image, id) =>
          image.src.endsWith('/' + __ctx.config.memories[id].src), index));
        if (pass === 1 && index === 0) {
          await page.waitForTimeout(700);
          await shot(page, data.name + '-photo');
        }
      }
      if (name === 'attic-cinema' && pass === 5) await page.touchscreen.tap(point.left, point.top);
      else await dialog.locator('.memories-close').tap();
      await dialog.waitFor({ state: 'detached' });
      const result = await page.evaluate(() => ({ events: atticEvents.splice(0), to: __ctx.player.position.toArray() }));
      assert.deepEqual(result.events, [['memory:open', index], ['memory:close', index]]);
      assert(Math.hypot(point.from[0] - result.to[0], point.from[2] - result.to[2]) < .001, 'tap moved player');
    }
    data.checks.push('pass ' + pass + ': 5 photos and 1 advancing projection, touch only');
  }
}

await run(Object.fromEntries([[667, 375], [844, 390]].map(([width, height]) => [
  'f4-' + width, async (open, data) => {
    const page = await open(width, height, true);
    await ready(page);
    await enter(page, { mobile: true });
    await startWalk(page);
    await visitRooms(page, data, data.name + '-', { only: '06', inside: () => checkAttic(page, data) });
  },
])));
