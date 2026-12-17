import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import * as THREE from 'three';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === './closing.css') return { shortCircuit: true, url: 'data:text/javascript,' };
    if (context.parentURL?.includes('/src/sky/') && specifier.startsWith('.') && !specifier.endsWith('.ts')) {
      return next(specifier + '.ts', context);
    }
    return next(specifier, context);
  },
});
const { createSky } = await import('./index.ts');
const { inscription } = await import('./closing.ts');
hooks.deregister();

test('closing text is plain Vietnamese NFC without forbidden separators', () => {
  assert.equal(inscription('  Giáng sinh\u00b7an lành\u2014Ước  '.normalize('NFD')), 'Giáng sinh an lành Ước');
  assert.equal(inscription(undefined), '');
});

for (const tier of [0, 1, 2]) {
  async function setup(context) {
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
    const canvas = new EventTarget();
    canvas.getBoundingClientRect = () => ({ left: 12, top: 6, width: 844, height: 390 });
    const ctx = { scene, camera, bus, uniforms, base: '', canvas, quality: { tier }, interactive: [], world: { colliders: [] },
      emit(type, detail) { if (type === 'sound:sfx' && detail.name === 'firework') sounds.push(uniforms.uTime.value); },
    };
    const sky = await createSky(ctx);
    const phase = phase => bus.dispatchEvent(new CustomEvent('story:phase', { detail: { phase } }));
    const find = name => sky.object.getObjectByName(name);
    function tick(time) {
      uniforms.uTime.value = time;
      camera.updateMatrixWorld();
      sky.update(1 / 60, time);
    }
    phase('explore');
    return { sky, ctx, find, tick, phase, camera, media, sounds, model, moonDirection };
  }

  test('sky tier ' + tier + ': orbit, independent bursts, sound, replay and reduced motion', async context => {
    const { sky, ctx, find, tick, phase, camera, media, sounds, model, moonDirection } = await setup(context);
    const cues = [];
    ctx.bus.addEventListener('sound:cue', event => cues.push(event.detail.name));
    const shells = find('Pháo hoa');
    const { bursts, kinds } = shells.material.uniforms;
    const lamp = sky.object.children.find(child => child.isAmbientLight);
    for (let frame = 0; frame <= 17 * 60; frame++) {
      const now = frame / 60;
      camera.position.setFromCylindricalCoords(16.84, -.062 + .048 * Math.max(0, now - 5), 4.35);
      camera.lookAt(0, 4.2, 0);
      tick(now);
      assert.ok(!shells.visible);
      assert.equal(find('Chòm sao').visible, now >= 4.5 && now < 6.9);
    }
    const flight = find('Xe tuyết');
    assert.ok(flight.visible && !model.layers.test(camera.layers));
    assert.ok(Math.abs(17 - flight.material.uniforms.departure.value - 3.8) < .4);
    assert.ok(Math.abs(moonDirection.value.clone().add(camera.position).project(camera).x) < .9);
    camera.position.set(0, 5.7, 18.84);
    camera.lookAt(0, 3.5, 0);
    const initial = camera.position.clone();
    phase('finale');
    const times = new Map();
    for (let frame = 0; frame <= 54 * 60; frame++) {
      tick(17 + frame / 60);
      if (frame < 22 * 60) assert.ok(!shells.visible);
      if (frame === 34 * 60) {
        assert.ok(flight.visible && find('Bụi vàng').visible);
        const centre = moonDirection.value.clone().add(camera.position).project(camera);
        assert.ok(Math.abs(centre.x) < .01 && Math.abs(centre.y) < .5);
      }
      if (frame === 49 * 60) assert.ok(find('Cánh hoa').visible && !flight.visible);
      for (const [slot, burst] of bursts.value.entries()) {
        if (burst.w < 0 || times.has(burst.w)) continue;
        const point = new THREE.Vector3().copy(burst);
        const projected = point.clone().project(camera);
        assert.ok(Math.abs(projected.x) > .3 && Math.abs(projected.x) < .8 && projected.y > .4 && projected.y < .75);
        times.set(burst.w, { kind: kinds.value.getComponent(slot), echo: burst.w + point.distanceTo(camera.position) / 343 });
      }
      if (frame === 24 * 60 + 2) assert.ok(lamp.intensity > .5);
      if (frame === 600) {
        const sign = find('Chòm sao');
        assert.ok(sign.visible && sign.material.uniforms.sequence.value && sign.material.uniforms.crown.value.z > 0);
      }
    }
    assert.deepEqual(cues, ['finale']);
    assert.ok(camera.position.equals(initial) && !find('Cánh hoa').visible);
    assert.deepEqual(Array.from(times.values(), event => event.kind), [0, 2, 2, 2]);
    assert.equal(sounds.length, 4);
    [...times.values()].forEach(({ echo }, index) => assert.ok(sounds[index] >= echo && sounds[index] - echo < 1 / 60));
    phase('intro');
    media.matches = true;
    tick(72);
    phase('finale');
    tick(73);
    assert.ok(find('Chòm sao').visible && !shells.visible && !flight.visible);
    assert.equal(lamp.intensity, 0);
    tick(82);
    assert.ok(!find('Cánh hoa').visible && !flight.visible && !shells.visible);
    tick(86);
    assert.ok(camera.position.equals(initial));
    assert.deepEqual(cues, ['finale', 'finale']);
    assert.equal(sounds.length, 4);
    sky.dispose();
    assert.equal(sky.object.children.length, 0);
    assert.ok(model.layers.test(camera.layers));
  });

  test('sky tier ' + tier + ': dim village and dissolve snow without losing the live uniforms', async context => {
    const { sky, ctx, phase, tick } = await setup(context);
    const village = new THREE.Group();
    village.name = 'village';
    const lamps = { uReveal: ctx.uniforms.uReveal };
    const atmosphere = { value: 1 };
    const snow = { uAtmosphere: atmosphere };
    village.add(new THREE.Mesh(undefined, new THREE.ShaderMaterial({ uniforms: lamps })));
    ctx.scene.add(village, new THREE.Points(undefined, new THREE.ShaderMaterial({ uniforms: snow })));
    phase('finale');
    tick(12);
    assert.equal(ctx.uniforms.uReveal.value, 1);
    assert.ok(lamps.uReveal.value < .1);
    snow.uAtmosphere.value = .7;
    tick(46);
    assert.equal(snow.uAtmosphere.value, 0);
    phase('explore');
    assert.equal(snow.uAtmosphere, atmosphere);
    assert.equal(atmosphere.value, .7);
    assert.equal(lamps.uReveal, ctx.uniforms.uReveal);
    sky.dispose();
  });

  test('sky tier ' + tier + ': beat, stationary player, hug above tree and tier budget', async context => {
    const { sky, ctx, find, camera, tick, phase, media } = await setup(context);
    const light = find('Lụa cực quang').material;
    const motes = find('Đom đóm tuyết');
    const stars = find('Chòm sao');
    const crown = stars.material.uniforms.crown.value;
    const send = (key, detail) => ctx.bus.dispatchEvent(new CustomEvent(key, { detail }));
    assert.equal(!!motes, tier > 0);
    assert.equal(!!light.defines.MOON_SHAFTS, tier > 0);
    assert.equal(sky.object.children.filter(child => child.material).length, tier ? 10 : 9);
    const lanterns = find('Đèn trời');
    assert.ok(lanterns.material.premultipliedAlpha);
    const { uv } = lanterns.geometry.attributes;
    const halo = Array.from(lanterns.geometry.index.array.slice(-6));
    assert.equal(new Set(halo).size, 4);
    assert.ok(halo.every(vertex => uv.getY(vertex) === 3));
    assert.equal(find('Cánh hoa').visible, false);
    camera.position.set(0, 4, 16);
    camera.lookAt(0, 1, 0);
    ctx.player = { position: new THREE.Vector3(0, 0, 7), active: true };
    for (let frame = 0; frame <= 60; frame++) {
      ctx.player.position.z -= .02;
      tick(frame / 60);
    }
    if (tier) assert.equal(motes.material.uniforms.pull.value, 0);
    send('sound:beat', { beat: 0, bar: 3, bpm: 80 });
    assert.equal(light.uniforms.beatAt.value, 1);
    assert.equal(light.uniforms.accent.value, 1);
    send('vfx:cue', { kind: 'hug' });
    tick(1.1);
    assert.ok(!stars.visible);
    camera.lookAt(0, 6.5, 0);
    for (let frame = 70; frame <= 262; frame++) tick(frame / 60);
    assert.equal(stars.visible, tier > 0);
    if (tier) {
      assert.ok(crown.z > 0 && crown.y > .16 && Math.abs(crown.x) < .001);
      assert.ok(motes.material.uniforms.pull.value > .98);
      assert.ok(motes.material.uniforms.anchor.value.equals(ctx.player.position));
      camera.lookAt(1, 6.5, 0);
      ctx.player.position.z = 14;
      for (let frame = 263; frame < 345; frame++) tick(frame / 60);
      assert.ok(crown.x < -.04 && !stars.material.uniforms.meteor.value);
      assert.equal(motes.material.uniforms.pull.value, 0);
    }
    phase('intro');
    phase('explore');
    media.matches = true;
    tick(15);
    assert.ok(!stars.visible && !motes?.visible && light.uniforms.still.value);
    sky.dispose();
    send('sound:beat', { beat: 2 });
    assert.equal(light.uniforms.beatAt.value, 1);
  });

  test('sky tier ' + tier + ': meteor cadence, moving-camera tap, drag, focus and lantern', async context => {
    const { sky, ctx, camera, find, tick } = await setup(context);
    camera.position.set(0, 4, 16);
    camera.lookAt(0, 4.2, 0);
    const stars = find('Chòm sao');
    const { trail, frame, birth, meteor } = stars.material.uniforms;
    const wishes = find('Đèn trời').material.uniforms.wishes.value;
    const times = new Set();
    const cards = [];
    globalThis.document = { body: { appendChild: card => cards.push(card) },
      createElement: () => ({ style: {}, setAttribute() {}, animate: () => ({}), remove() { this.gone = true; } }) };
    context.after(() => { delete globalThis.document; });
    function tap(offset, drag = false) {
      const head = new THREE.Vector3(trail.value.x, trail.value.y, -1).applyMatrix3(frame.value).add(camera.position).project(camera);
      const clientX = 12 + 422 * (head.x + 1) + offset;
      const clientY = 6 + 195 * (1 - head.y);
      const pointer = (type, shift = 0) => ctx.canvas.dispatchEvent(Object.assign(new Event(type),
        { isPrimary: true, button: 0, pointerId: 1, clientX: clientX + shift, clientY }));
      pointer('pointerdown');
      if (drag) pointer('pointermove', 14);
      pointer('pointerup');
    }
    for (let step = 0; step < 3600; step++) {
      if (step === 315) camera.lookAt(-2.3, 4.2, 0);
      tick(step / 60);
      if (stars.visible && meteor.value) times.add(birth.value);
      if (step === 315) {
        tap(0, true);
        assert.equal(cards.length, 0);
        tap(0);
        assert.equal(cards.length, 1);
        assert.match(cards[0].textContent, /Ước/);
        assert.ok(wishes.every(wish => wish.w < 0));
        ctx.bus.dispatchEvent(new CustomEvent('memory:open'));
        assert.ok(cards[0].gone);
      }
      if (step === 354) {
        tap(-110);
        assert.ok(wishes.every(wish => wish.w < 0));
        ctx.bus.dispatchEvent(new CustomEvent('memory:close'));
        tap(-110);
        assert.equal(wishes[0].w, step / 60);
      }
    }
    assert.ok(times.size >= 2 && times.size <= 4);
    sky.dispose();
  });
}
