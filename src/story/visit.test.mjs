import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { World } from '../core/world.ts';
import { visitFor } from './visit.ts';

const link = new URL('https://example.org/gift/?r=one&debug#k=private');
function setup(context) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const data = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key), setItem: (key, value) => data.set(key, value),
  } });
  context.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  return data;
}

test('separates rooms and paths, not viewport flags; no private key', context => {
  const data = setup(context);
  const first = visitFor(link);
  first.save({ muted: true });
  assert.equal(visitFor(link).state.opened, false);
  first.save({ opened: true, character: 'him' });
  assert.deepEqual(visitFor(new URL('?r=one', link)).state, first.state);
  for (const path of ['?r=two', '?', '/other/?r=one']) {
    assert.deepEqual(visitFor(new URL(path, link)).state, { opened: false, muted: false, character: 'her' });
  }
  assert.ok(!JSON.stringify([...data]).includes('private'));
});

test('corrupt or unavailable storage keeps the first visit usable', context => {
  const data = setup(context);
  visitFor(link).save({ opened: true });
  data.set([...data.keys()][0], '{broken');
  assert.equal(visitFor(link).state.opened, false);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error(); } });
  const visit = visitFor(link);
  visit.save({ muted: true });
  assert.equal(visit.state.muted, true);
  assert.equal(visit.state.opened, false);
});

test('land at the current floor; unsafe or expired snapshots keep the tree spawn', context => {
  setup(context);
  const world = new World();
  world.groundHeight = () => .25;
  const position = new Vector3(8, 5, 11);
  const player = { active: true, position };
  const visit = visitFor(link);
  visit.save({ opened: true });
  visit.remember(player);
  const check = expected => {
    position.set(0, 0, 7);
    visitFor(link).restore({ world, player });
    assert.deepEqual(position.toArray(), expected);
  };
  check([8, .25, 11]);
  world.addBox(7, 10, 9, 12);
  check([0, 0, 7]);
  world.addCircle(0, 0, 1);
  visit.save({ spot: { x: 0, z: 0, time: Date.now() } });
  check([0, 0, 7]);
  for (const [east, age] of [[9, 3600001], [99, 0], [4, -60000], [NaN, 0]]) {
    visit.save({ spot: { x: east, z: 2, time: Date.now() - age } });
    check([0, 0, 7]);
  }
});
