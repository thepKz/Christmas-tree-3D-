import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import * as THREE from 'three';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/src/sky/') && specifier.startsWith('.') && !specifier.endsWith('.ts')) {
      return next(specifier + '.ts', context);
    }
    return next(specifier, context);
  },
});
const { createSky } = await import('./index.ts');
hooks.deregister();

for (const tier of [0, 1, 2]) {
  test('sky tier ' + tier + ': orbit, independent bursts, sound, replay and reduced motion', async context => {
    const media = { matches: false };
    globalThis.matchMedia = () => media;
    context.after(() => { delete globalThis.matchMedia; });
    context.mock.method(THREE.TextureLoader.prototype, 'load', (path, ready) => {
      const texture = new THREE.Texture();
      ready(texture);
      return texture;
    });
    const bus = new EventTarget();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, tier === 2 ? 1366 / 768 : 844 / 390, .05, 400);
    const uniforms = { uTime: { value: 0 }, uReveal: { value: 1 }, uWind: { value: .35 } };
    const moonDirection = { value: new THREE.Vector3(-.114, .193, -1).normalize() };
    const moonRadius = { value: .073 };
    const dome = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial({ uniforms: { moonDirection, moonRadius } }));
    const model = new THREE.Mesh(new THREE.BoxGeometry());
    model.name = 'Chuyến xe qua trăng';
    scene.add(dome, model);
    const sounds = [];
    const sky = await createSky({ scene, camera, bus, uniforms, base: '', canvas: new EventTarget(), quality: { tier },
      emit(type, detail) { if (type === 'sound:sfx' && detail.name === 'firework') sounds.push(uniforms.uTime.value); },
    });
    const phase = phase => bus.dispatchEvent(new CustomEvent('story:phase', { detail: { phase } }));
    const find = name => sky.object.getObjectByName(name);
    const shells = find('Pháo hoa');
    const { bursts, kinds } = shells.material.uniforms;
    const lamp = sky.object.children.find(child => child.isAmbientLight);
    function tick(time) {
      uniforms.uTime.value = time;
      camera.updateMatrixWorld();
      sky.update(1 / 60, time);
    }
    phase('explore');
    for (let frame = 0; frame <= 17 * 60; frame++) {
      const now = frame / 60;
      camera.position.setFromCylindricalCoords(16.84, -.062 + .048 * Math.max(0, now - 5), 4.35);
      camera.lookAt(0, 4.2, 0);
      tick(now);
      assert.ok(!shells.visible && !find('Chòm sao').visible);
    }
    const flight = find('Xe tuyết');
    assert.ok(flight.visible && !model.layers.test(camera.layers));
    assert.ok(Math.abs(17 - flight.material.uniforms.departure.value - 3.8) < .4);
    assert.ok(Math.abs(moonDirection.value.clone().add(camera.position).project(camera).x) < .9);
    camera.position.set(0, 5.7, 18.84);
    camera.lookAt(0, 3.5, 0);
    phase('finale');
    const times = new Map();
    for (let frame = 0; frame < 16 * 60; frame++) {
      tick(17 + frame / 60);
      assert.ok(!flight.visible);
      for (const [slot, burst] of bursts.value.entries()) {
        if (burst.w < 0 || times.has(burst.w)) continue;
        const point = new THREE.Vector3().copy(burst);
        const projected = point.clone().project(camera);
        assert.ok(Math.abs(projected.x) > .3 && Math.abs(projected.x) < .8 && projected.y > .7 && projected.y < .9);
        times.set(burst.w, { kind: kinds.value.getComponent(slot), echo: burst.w + point.distanceTo(camera.position) / 343 });
      }
      if (frame === 74) assert.ok(lamp.intensity > .5);
      if (frame === 600) assert.ok(find('Chòm sao').visible);
    }
    assert.deepEqual(Array.from(times.values(), event => event.kind), [0, 1, 3, 2]);
    assert.equal(sounds.length, 4);
    [...times.values()].forEach(({ echo }, index) => assert.ok(sounds[index] >= echo && sounds[index] - echo < 1 / 60));
    phase('intro');
    media.matches = true;
    tick(34);
    phase('finale');
    tick(35);
    assert.ok(find('Chòm sao').visible && !shells.visible && !flight.visible);
    assert.equal(lamp.intensity, 0);
    assert.equal(sounds.length, 4);
    sky.dispose();
    assert.equal(sky.object.children.length, 0);
    assert.ok(model.layers.test(camera.layers));
  });
}
