import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { locomotion } from '../../src/character/physics.ts';
import { World } from '../../src/core/world.ts';

test('PF5: resting keeps floor and collision checks, including a new sub-millimetre overlap', context => {
  const world = new World();
  const position = new Vector3();
  const motion = locomotion(world, position);
  const step = () => motion.advance(1 / 60, 0, 0, false);
  motion.spawn();
  const resolve = context.mock.method(world, 'resolve');
  assert.equal(step().speed, 0);
  assert.equal(resolve.mock.callCount(), 0);
  world.addBox(.2755, 6, 1, 8, 1);
  step();
  assert.equal(resolve.mock.callCount(), 1);
  assert.ok(Math.abs(position.x + .0005) < 1e-9);
  world.colliders.length = 0;
  world.addCircle(0, 7, .55, .32);
  assert(step().grounded);
  assert.equal(position.y, .32);
  world.colliders.length = 0;
  assert(!step().grounded);
  for (let index = 0; index < 40; index++) step();
  assert.equal(position.y, 0);
  assert(motion.advance(1 / 60, 0, 0, true).jumped);
});
