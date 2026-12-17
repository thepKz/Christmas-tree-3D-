import assert from 'node:assert/strict';
import { test } from 'node:test';
import { measureUpdates } from './updates.ts';

test('PF4 CPU: retain overlay and receiver, record only the last 220 complete frames', context => {
  let now = 0;
  context.mock.method(performance, 'now', () => now);
  const perf = { report() { assert.equal(this, perf); return { fps: 60 }; } };
  const scene = { name: 'test', update(dt, time) {
    assert.equal(this, scene);
    assert.equal(dt, .016);
    now += time === 0 ? 1000 : 1;
  } };
  const post = { render(dt) { assert.equal(this, post); assert.equal(dt, .016); now += 4; } };
  measureUpdates([scene, { name: 'idle' }], post, perf);
  assert.equal(perf.report().cpu.count, 0);
  for (let frame = 0; frame <= 220; frame++) {
    scene.update(.016, frame);
    post.render(.016);
  }
  assert.deepEqual(perf.report(), { fps: 60, cpu: {
    count: 220, updateMs: { test: 1, idle: null }, totalMs: 1, p95Ms: 1, renderMs: 4,
  } });
});
