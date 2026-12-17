import assert from 'node:assert/strict';
import { test } from 'node:test';
import { World } from '../core/world.ts';
import { visitFor } from './visit.ts';
import { journey, itinerary } from './journey.ts';
import { snowPath } from './path.ts';

function setup(context) {
  const stored = new Map();
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value),
  } });
  context.after(() => {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved);
    else delete globalThis.localStorage;
  });
  const url = new URL('https://local.test/?r=first');
  const visit = visitFor(url);
  const bus = new EventTarget();
  const player = { active: true, position: { x: 0, z: 5.5 } };
  const controller = new AbortController();
  const history = [];
  const next = () => itinerary(visit.state.moments).next;
  const tracker = journey({ bus, player }, visit, controller.signal, () => history.push(next()));
  const emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
  return { url, visit, player, controller, history, tracker, emit, next, stored };
}

test('six linked moments: an album and the moonlit room share one star', context => {
  const { url, visit, history, tracker, emit, next } = setup(context);
  visit.save({ opened: true });
  assert.equal(next(), 'letter');
  emit('story:letter-read');
  emit('inventory:add', { id: 'santa-moonlight' });
  tracker.applying(true);
  emit('net:send', { action: 'wardrobe' });
  tracker.applying(false);
  emit('world:enter', { house: 'house_06' });
  emit('memory:open', { index: 0 });
  emit('world:exit');
  emit('social:active', { kind: 'dance', active: true });
  emit('finale:heart');
  assert.deepEqual(history, ['santa', 'outfit', 'attic', 'memory', 'dance', 'finale', null]);
  assert.equal(itinerary(visitFor(url).state.moments).lit.filter(Boolean).length, 6);
});

test('no false awards on refresh, incidental publishes, wrong room, rejected invite, abort or dance far away', context => {
  const { player, controller, visit, history, tracker, emit } = setup(context);
  emit('story:letter-read');
  visit.save({ opened: true });
  emit('story:phase', { phase: 'letter' });
  emit('inventory:add', { id: 'anything-else' });
  emit('net:send', { action: 'wardrobe' });
  tracker.applying(true);
  tracker.applying(false);
  emit('net:send', { action: 'wardrobe' });
  emit('world:enter', { house: 'house_05' });
  emit('social:active', { kind: 'dance', active: true });
  emit('world:exit');
  emit('memory:open', { index: -1 });
  emit('social:active', { kind: 'dance', active: false });
  player.position.z = 12;
  emit('social:active', { kind: 'dance', active: true });
  controller.abort();
  emit('finale:heart');
  assert.deepEqual(history, []);
});

test('hidden, out-of-order and repeated moments survive reload, isolate rooms and tolerate an empty album', context => {
  const { url, visit, history, emit, stored } = setup(context);
  visit.save({ opened: true, hideGuide: true });
  emit('inventory:add', { id: 'santa-moonlight' });
  emit('inventory:add', { id: 'santa-moonlight' });
  emit('wardrobe:applied');
  emit('story:letter-read');
  emit('world:enter', { house: 'house_06' });
  assert.deepEqual(history, ['letter', 'letter', 'attic', 'memory']);
  const restored = visitFor(url).state;
  assert.equal(restored.hideGuide, true);
  assert.equal(itinerary(restored.moments, false).next, 'dance');
  assert.equal(visitFor(new URL('?r=other', url)).state.hideGuide, undefined);
  stored.set([...stored.keys()][0], JSON.stringify({ opened: true, moments: ['alien', 'letter', 'letter'], hideGuide: 'true' }));
  assert.deepEqual(visitFor(url).state.moments, ['letter']);
  assert.equal(visitFor(url).state.hideGuide, undefined);
});

test('route reaches a destination beyond a trunk and a wall without walking through either', () => {
  const world = new World();
  world.addCircle(0, 0, .9, 8, 'tree');
  world.addBox(-4, -6, 2, -5);
  const target = { x: 0, z: -12 };
  const step = snowPath(world, target);
  let point = { x: 0, z: 8 };
  for (let count = 0; count < 60 && Math.hypot(point.x, point.z + 12) > .5; count++) {
    point = step(point);
    assert.ok(point && Math.hypot(point.x, point.z) > 3.4);
    assert.deepEqual(world.resolve(point.x, point.z, 0, .28), point);
  }
  assert.deepEqual(point, target);
});
