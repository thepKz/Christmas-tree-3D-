import test from 'node:test';
import assert from 'node:assert/strict';
import { frameGate, renderLimits, mobilePacing } from './pacing.ts';

test('60, 90, 120 and 144 Hz callbacks respect the selected cap without drifting', () => {
  for (const refresh of [60, 90, 120, 144]) {
    for (const rate of [15, 30, 60]) {
      const due = frameGate();
      let frames = 0;
      for (let tick = 0; tick < refresh * 60; tick++) {
        if (due(tick * 1000 / refresh, rate)) frames++;
      }
      assert.equal(frames, rate * 60);
    }
  }
});

test('no hidden frames, backlog or delayed first frame after suspension', () => {
  const due = frameGate();
  assert.ok(due(0, 60));
  assert.equal(due(5, 60), false);
  assert.equal(due(60000, 0), false);
  assert.ok(due(60001, 30));
  assert.ok(due(65900, 30));
  assert.equal(due(65901, 30), false);
  assert.ok(due(65902, 60));
  assert.ok(due(65902 + 1000 / 30, 60));
  assert.equal(due(65902 + 1000 / 30 + 8, 60), false);
});

function phone(tier = 1) {
  const controller = new AbortController();
  const quality = { tier, scale: 1, isMobile: true };
  Object.assign(globalThis, { window: new EventTarget(), innerWidth: 915, innerHeight: 412 });
  const pacing = mobilePacing(quality, () => quality.tier ? 1.6 : 1.25, controller.signal);
  const changes = [];
  window.addEventListener('resize', () => changes.push(quality.tier));
  let now = 0;
  function run(frames, interval) {
    for (let tick = 0; tick < frames; tick++) pacing.render(now += interval, true);
  }
  return { quality, pacing, run, changes, controller };
}

test('10 s above 22 ms lowers the actual tier once; recovery requires 30 stable seconds', () => {
  const { quality, run, changes } = phone();
  run(400, 25);
  assert.equal(quality.tier, 1);
  run(1, 25);
  assert.equal(quality.tier, 0);
  assert.equal(quality.scale, renderLimits(0, 915, 412, 1.25).ceiling);
  run(600, 25);
  run(1600, 17);
  run(110, 20);
  run(1600, 17);
  assert.deepEqual(changes, [0]);
  run(300, 17);
  run(600, 17);
  assert.deepEqual(changes, [0, 1]);
  assert.equal(quality.scale, renderLimits(1, 915, 412, 1.6).ceiling);
});

test('intentional 15/30 fps, suspension, hitches and 90/120 Hz cadence are not overheating', () => {
  const { pacing, run, changes } = phone();
  run(600, 22);
  run(360, 25);
  pacing.pause();
  run(360, 25);
  run(1, 62000);
  run(360, 25);
  pacing.rest(true);
  run(800, 17);
  pacing.rest(false);
  pacing.togglePower();
  run(800, 17);
  pacing.togglePower();
  for (const refresh of [90, 120]) run(refresh * 65, 1000 / refresh);
  assert.ok(changes.every(tier => tier === 1));
  const low = phone(0);
  low.pacing.togglePower();
  low.run(2200, 17);
  assert.equal(low.quality.tier, 0);
});

test('drawing buffers stay within tier budget in either orientation', () => {
  for (const [tier, dpr, budget, floor] of [[0, 1.25, 450000, .8], [1, 1.6, 800000, .75], [2, 2, 1150000, .8]]) {
    for (const [width, height] of [[667,375], [844,390], [915,412], [1366,1024]]) {
      const limits = renderLimits(tier, width, height, dpr);
      assert.deepEqual(limits, renderLimits(tier, height, width, dpr));
      assert.equal(limits.floor, Math.min(floor, limits.ceiling));
      assert.ok(Math.floor(width * dpr * limits.ceiling) * Math.floor(height * dpr * limits.ceiling) <= budget);
    }
  }
});

test('deliberate slow cadence preserves adaptive scale and storage is optional', () => {
  const controller = new AbortController();
  const quality = { tier: 1, scale: 1, isMobile: true };
  Object.assign(globalThis, { window: new EventTarget(), innerWidth: 667, innerHeight: 375 });
  const pacing = mobilePacing(quality, 1.6, controller.signal);
  quality.scale = .9;
  pacing.togglePower();
  assert.equal(quality.scale, .75);
  quality.scale = .7;
  pacing.togglePower();
  pacing.rest(true);
  quality.scale = .8;
  pacing.rest(false);
  assert.equal(quality.scale, .9);
  quality.scale = .7;
  assert.equal(quality.scale, .75);
  controller.abort();
  assert.equal(Object.getOwnPropertyDescriptor(quality, 'scale').writable, true);
});
