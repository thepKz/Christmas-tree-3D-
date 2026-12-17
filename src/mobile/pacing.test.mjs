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
