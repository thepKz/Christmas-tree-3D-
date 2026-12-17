import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three';
import { nearbyPhoto } from './walk.ts';

function target(index, x, z) {
  const frame = new Mesh(new PlaneGeometry(.5, .5));
  frame.userData.memoryIndex = index;
  frame.position.set(x, 1.5, z);
  frame.updateMatrixWorld();
  return frame;
}

function setup(...interactive) {
  const camera = new PerspectiveCamera(43, 844 / 390, .05, 400);
  camera.position.set(0, 1.5, 7);
  camera.updateMatrixWorld();
  const player = { active: true, position: new Vector3(0, 0, 3) };
  return { interactive, player, camera };
}

test('nearest visible hanging print wins, including index zero and transformed frames', () => {
  const left = target(0, -1, 1.4), right = target(2, 1.25, 1.4);
  const ctx = setup(right, left);
  const photos = nearbyPhoto(ctx);
  assert.equal(photos.nearest(), left);
  ctx.player.position.x = 1;
  assert.equal(photos.nearest(), right);
  right.visible = false;
  assert.equal(photos.nearest(), undefined);
});

test('no prompt at spawn, without a player, or when the memory module is absent', () => {
  const ctx = setup(target(0, 0, 1.5));
  const photos = nearbyPhoto(ctx);
  ctx.player.position.z = 7;
  assert.equal(photos.nearest(), undefined);
  ctx.player.position.z = 3;
  ctx.player.active = false;
  assert.equal(photos.nearest(), undefined);
  ctx.player = null;
  assert.equal(photos.nearest(), undefined);
  assert.equal(nearbyPhoto(setup()).nearest(), undefined);
});

test('an ornament in front, a rear-facing print and a frame behind the camera cannot be selected', () => {
  const frame = target(0, 0, 1.5);
  assert.equal(nearbyPhoto(setup(frame, target(undefined, 0, 1.8))).nearest(), undefined);
  const ctx = setup(frame);
  const photos = nearbyPhoto(ctx);
  frame.rotation.y = Math.PI;
  assert.equal(photos.nearest(), undefined);
  frame.rotation.y = 0;
  ctx.camera.rotation.y = Math.PI;
  ctx.camera.updateMatrixWorld();
  assert.equal(photos.nearest(), undefined);
});
