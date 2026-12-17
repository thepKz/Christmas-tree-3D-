import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { World } from '../core/world.ts';
import { boomLimit, locomotion } from './physics.ts';

function fixture() {
  const world = new World(), position = new Vector3();
  const body = locomotion(world,position);
  body.spawn();
  function frames(count,east=0,north=0) {
    let step;
    for (let frame = 0; frame < count; frame++) step = body.advance(1/60,east,north,false);
    return step;
  }
  return { body, world, position, frames };
}

test('exactly centred circle escapes at 0.5s even when World.resolve has no normal', () => {
  const { world, position, frames } = fixture();
  world.addCircle(0,0,1);
  position.setScalar(0);
  frames(29);
  assert.equal(position.length(),0);
  frames(1);
  assert.ok(position.length() > 1.27);
});

test('deep overlap uses shallowest box exit, impossible squeeze rolls back', () => {
  const { world, position, frames } = fixture();
  world.addBox(-2,-2,1,2);
  position.setScalar(0);
  frames(30);
  assert.ok(position.x > 1.27 && position.z === 0);
  world.addBox(1.28,-2,5,2);
  position.setScalar(0);
  frames(30);
  assert.equal(position.z,7);
});

test('1.5s held against wall backs away and does not pass through', () => {
  const { world, position, frames } = fixture();
  world.addBox(-4,5,4,6);
  position.z = 6.276;
  frames(89,0,-2);
  assert.ok(Math.abs(position.z-6.276)<.0001);
  frames(1,0,-2);
  assert.ok(position.z > 6.33);
});

test('35 cm inclusive, taller step blocked, slopes tracked', () => {
  for (const height of [.35,.351]) {
    const { world, position, frames } = fixture();
    world.addBox(-1,4,1,6,height);
    frames(60,0,-1.8);
    if (height === .35) assert.equal(position.y,height);
    else assert.ok(position.z > 6.27 && position.y === 0);
  }
  const { world, position, frames } = fixture();
  world.groundHeight = east => east * .17;
  frames(90,1.8);
  assert.equal(position.y,position.x*.17);
});

test('coyote after ledge and jump buffer before landing, no second mid-air impulse', () => {
  const { body, world, position, frames } = fixture();
  world.groundHeight = east => east > .01 ? -.45 : 0;
  assert.equal(frames(4,2).grounded,false);
  assert.ok(body.advance(1/60,2,0,true).jumped);
  assert.ok(!body.advance(1/60,2,0,true).jumped);
  frames(35,2);
  assert.ok(position.y > -.45);
  body.advance(1/60,2,0,true);
  assert.ok(Array.from({length:9},() => frames(1,2).jumped).includes(true));
});

test('fall and invalid position respawn; boundary eases back', () => {
  const { position, frames } = fixture();
  for (const height of [-3,NaN]) {
    position.set(20,height,20);
    frames(1);
    assert.deepEqual(position.toArray(),[0,0,7]);
  }
  position.set(71,0,0);
  frames(120,4.35);
  assert.ok(position.x < 70 && position.x > 67);
  frames(40);
  assert.ok(position.x < 68.5);
});

test('camera boom hits box, circle and clears a low obstacle', () => {
  const world = new World(), pivot = new Vector3(0,1,0), ray = new Vector3(0,0,1);
  world.addBox(-1,1,1,2,.2);
  assert.equal(boomLimit(world,pivot,ray,5),5);
  world.addBox(-1,3,1,4,3);
  assert.ok(Math.abs(boomLimit(world,pivot,ray,5)-2.815)<.001);
  world.addCircle(0,2,.4,2);
  assert.ok(Math.abs(boomLimit(world,pivot,ray,5)-1.415)<.001);
});
