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

function phone(tier = 1, search = '') {
  const controller = new AbortController();
  const quality = { tier, scale: 1, isMobile: true };
  Object.assign(globalThis, { window: new EventTarget(), innerWidth: 915, innerHeight: 412 });
  window.location = { search };
  const pacing = mobilePacing(quality, () => quality.tier ? 1.6 : 1.25, controller.signal);
  const changes = [];
  window.addEventListener('resize', () => changes.push(quality.tier));
  let now = 0;
  function run(frames, interval, resources = 0) {
    for (let tick = 0; tick < frames; tick++) pacing.render(now += interval, true, resources);
  }
  return { quality, pacing, run, changes, controller };
}

test('8 s of grace then 10 s above 22 ms lowers one tier; recovery takes 30 stable seconds', () => {
  const { quality, run, changes } = phone();
  run(720, 25);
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

test('a slow intro, reveal or previous camera cannot spend the new scene grace', () => {
  const { pacing, run, changes } = phone();
  pacing.scene(false);
  run(1500, 40);
  pacing.scene(true);
  run(680, 25);
  pacing.scene(true);
  run(720, 25);
  assert.deepEqual(changes, []);
  run(1, 25);
  assert.deepEqual(changes, [0]);
});

test('the resize handler registered before mobile reads the new scale floor immediately', () => {
  const controller = new AbortController();
  const quality = { tier: 1, scale: 1, isMobile: true };
  Object.assign(globalThis, { window: new EventTarget(), innerWidth: 915, innerHeight: 412 });
  const dpr = () => quality.tier ? 1.6 : 1.25;
  const ratios = [];
  window.addEventListener('resize', () => ratios.push(quality.scale * dpr()));
  const pacing = mobilePacing(quality, dpr, controller.signal);
  quality.scale = .7;
  for (let time = 0; time <= 18000; time += 25) pacing.render(time, true);
  assert.equal(ratios.at(-1), .8 * 1.25);
  for (let tick = 1; tick <= 1800; tick++) pacing.render(18000 + tick * 17, true);
  assert.equal(ratios.at(-1), .75 * 1.6);
  controller.abort();
});

test('a loading hitch discards partial evidence and restarts the entire grace, even during warm-up', () => {
  const { run, changes } = phone();
  run(680, 25);
  run(1, 180);
  run(240, 25);
  run(1, 650);
  run(719, 25);
  assert.deepEqual(changes, []);
  run(1, 25);
  assert.deepEqual(changes, [0]);
});

test('slow bursts separated by normal frames never add up to a downgrade', () => {
  const { run, changes } = phone();
  run(321, 25);
  for (let burst = 0; burst < 5; burst++) {
    run(360, 25);
    run(100, 20);
  }
  assert.deepEqual(changes, []);
});

test('a 75 ms frame uploading new resources re-arms grace; decisions log only for debug=perf', context => {
  const logger = context.mock.method(console, 'info', () => {});
  phone(1, '?debug=other').run(800, 25);
  assert.equal(logger.mock.callCount(), 0);
  const { run, changes } = phone(1, '?debug=perf');
  run(680, 25, 10);
  run(1, 75, 12);
  run(719, 25, 12);
  assert.deepEqual(changes, []);
  run(1, 25, 12);
  run(1800, 17, 12);
  assert.deepEqual(changes, [0, 1]);
  const logs = logger.mock.calls.map(call => call.arguments.join(' '));
  assert.ok(logs.some(message => message.includes('load tier=1 gap=75ms until=25075')));
  assert.ok(logs.some(message => message.includes('down 1->0')));
  assert.ok(logs.some(message => message.includes('up 0->1')));
});

test('continuous stutter is not an endless series of independent loading hitches', () => {
  const { run, changes } = phone();
  for (let second = 0; second < 20; second++) {
    run(4, 100, second);
    run(15, 40, second);
    if (second < 13) assert.deepEqual(changes, []);
  }
  assert.deepEqual(changes, [0]);
});

test('severe sustained overload steps 2 to 1 to 0 within 20 s, never skipping a tier', () => {
  const { run, changes } = phone(2);
  run(201, 40);
  assert.deepEqual(changes, []);
  run(150, 40);
  assert.deepEqual(changes, [1]);
  run(150, 40);
  assert.deepEqual(changes, [1, 0]);
  run(1800, 17);
  assert.deepEqual(changes, [1, 0, 1]);
  run(1800, 17);
  assert.deepEqual(changes, [1, 0, 1, 2]);
});

test('intentional 15/30 fps, suspension, hitches and 90/120 Hz cadence are not overheating', () => {
  const { pacing, run, changes } = phone();
  run(1000, 22);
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
