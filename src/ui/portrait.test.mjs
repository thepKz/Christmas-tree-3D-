import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Group, PerspectiveCamera, Vector3 } from 'three';
import { World } from '../core/world.ts';
import { skeleton } from '../character/rig.ts';

const loader = registerHooks({
  resolve(request, context, next) {
    if (request.startsWith('.') && !/\.[a-z]+$/.test(request)) return next(request + '.ts', context);
    return next(request, context);
  },
});
const { portrait, poses, orbitInput } = await import('./portrait.ts');
loader.deregister();

for (const character of ['her', 'him']) {
  test('photograph both actors without leaking Euler flips or camera state: ' + character, async () => {
    const cast = new Group(), world = new World();
    for (const name of ['her', 'him']) {
      const body = new Group(), rig = new Group();
      body.name = name;
      body.rotation.y = Math.PI;
      body.visible = name === character;
      rig.add(skeleton(name === 'her').hips);
      body.add(rig);
      cast.add(body);
    }
    const camera = new PerspectiveCamera(59, 667 / 375, .1, 100);
    camera.position.set(0, 1.21, 10);
    const ctx = { world, camera, quality: { tier: 1 }, uniforms: { uTime: { value: 0 } } };
    const player = { character, position: new Vector3(0, 0, 7), velocity: new Vector3(), yaw: Math.PI };
    const view = { turn: 0, pitch: .1, radius: 2.86 };
    const stage = portrait(ctx, cast, player, view);
    for (const pose of Object.keys(poses)) for (const angle of [0, 1.5, Math.PI, -2]) {
      view.turn = angle;
      stage(pose, pose !== 'photo');
      cast.updateMatrixWorld(true);
      for (const body of cast.children) {
        assert.equal(body.visible, true);
        const point = body.getObjectByName('head').getWorldPosition(new Vector3());
        assert.ok(point.y > 1 && point.y < 2);
        point.project(camera);
        assert.ok(Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < 1);
      }
      await Promise.resolve();
      assert.deepEqual(camera.position.toArray(), [0, 1.21, 10]);
      assert.equal(camera.fov, 59);
      assert.deepEqual(player.position.toArray(), [0, 0, 7]);
      for (const body of cast.children) {
        assert.equal(body.visible, body.name === character);
        assert.deepEqual(body.rotation.toArray(), [0, Math.PI, 0, 'XYZ']);
      }
    }
  });
}

test('limit zoom and elevation and release captured input on cancellation', () => {
  const controller = new AbortController();
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  globalThis.innerWidth = 667;
  globalThis.innerHeight = 375;
  try {
    const area = new EventTarget();
    area.setPointerCapture = () => {};
    const { view, zoom, rotate } = orbitInput(area, controller.signal);
    const send = (type, pointerId, clientX) => area.dispatchEvent(Object.assign(new Event(type), { pointerId, clientX, clientY: 10, button: 0 }));
    send('pointerdown', 1, 100);
    send('pointerdown', 2, 200);
    send('pointermove', 2, 300);
    assert.equal(view.radius, 1.43);
    send('pointercancel', 2, 300);
    send('pointermove', 1, 170);
    assert.ok(view.turn < 0);
    const turn = view.turn;
    window.dispatchEvent(new Event('blur'));
    send('pointermove', 1, 400);
    assert.equal(view.turn, turn);
    rotate(0, 4);
    zoom(1e6);
    assert.equal(view.pitch, .94);
    assert.equal(view.radius, 5.4);
    rotate(0, -4);
    zoom(.001);
    assert.equal(view.pitch, -.32);
    assert.equal(view.radius, 1.25);
  } finally {
    controller.abort();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.innerWidth;
    delete globalThis.innerHeight;
  }
});
