import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, Points, Scene, Sprite } from 'three';
import { playOpening, warmReveal } from './opening.ts';

function record() {
  const events = [];
  const opening = playOpening(10, {
    launch: () => events.push('fly'),
    fly: (progress, light) => events.push([progress, light]),
    dock: instant => events.push(instant ? 'cut' : 'dock'),
  });
  return { opening, events };
}

test('a frame dropped across the card still lands on the original deadline', () => {
  const { opening, events } = record();
  opening.update(11.15);
  assert.deepEqual(events, []);
  opening.update(13.95);
  assert.equal(events[0], 'fly');
  assert.ok(events[1][0] > .8 && events[1][1] > .8);
  opening.update(14.4);
  opening.update(18);
  assert.deepEqual(events.slice(2), [[1, 1], 'dock']);
});

test('lights rise bottom-up over 2.4 seconds, ending at the same pose as skip', () => {
  const { opening, events } = record();
  for (const time of [11.7, 13.1, 14.35, 14.5]) opening.update(time);
  assert.equal(events[1][1], 0);
  assert.ok(Math.abs(events[2][1] - .5) < 1e-6);
  assert.equal(events[3][1], 1);
  assert.deepEqual(events.slice(4), [[1, 1], 'dock']);
});

test('skipping during seal, lift, dedication or flight hands off once', () => {
  for (const time of [10.1, 10.8, 11.45, 13.2]) {
    const { opening, events } = record();
    opening.update(time);
    const count = events.length;
    opening.finish();
    opening.finish();
    opening.update(30);
    assert.deepEqual(events.slice(count), [[1, 1], 'cut']);
  }
});

test('no render ticks: the fallback lands, but never after disposal', context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const live = record();
  const disposed = record();
  disposed.opening.cancel();
  context.mock.timers.tick(5000);
  assert.deepEqual(live.events, [[1, 1], 'cut']);
  assert.deepEqual(disposed.events, []);
});

test('warm hidden FX only, without reparenting them or leaving the renderer bound', async () => {
  const scene = new Scene();
  const dust = new Points();
  const glint = new Sprite();
  dust.visible = glint.visible = false;
  scene.add(dust, glint, new Points(), new Group());
  const initial = {};
  let active = initial;
  const renderer = {
    getRenderTarget: () => active,
    setRenderTarget: value => { active = value; },
    compileAsync(effects) {
      assert.notEqual(active, initial);
      assert.deepEqual(effects.children.map(child => child.material), [dust.material, glint.material]);
      throw new Error('offline');
    },
  };
  await assert.rejects(warmReveal({ scene, renderer }), /offline/);
  assert.equal(active, initial);
  assert.equal(dust.parent, scene);
  assert.equal(glint.parent, scene);
});
