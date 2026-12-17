import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import * as THREE from 'three';
import { cost } from './forest.ts';
import { skyLayers } from '../sky/layers.ts';
import { aurora } from '../sky/aurora.ts';
import { silk } from '../santa/silk.ts';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    const local = ['./flurry', './assets', '../tree/profile'].includes(specifier);
    return next(local ? specifier + '.ts' : specifier, context);
  },
});
const { weather } = await import('./weather.ts');
const { createSnow } = await import('../particles/snow.ts');
hooks.deregister();

function fixture(tier = 1) {
  const ctx = {
    scene: new THREE.Scene(), bus: new EventTarget(), quality: { tier }, base: '/', canvas: { height: 375 },
    uniforms: { uTime: { value: 0 }, uWind: { value: .35 }, uReveal: { value: 1 } },
  };
  const group = new THREE.Group();
  const light = { uFlurry: { value: 0 }, uClear: { value: 0 } };
  const cycle = weather(ctx, group, light);
  ctx.scene.add(group);
  function tick(seconds) {
    ctx.uniforms.uTime.value = seconds;
    cycle.update();
    return [light.uFlurry.value, light.uClear.value, ctx.uniforms.uWind.value];
  }
  const emit = (name, phase) => ctx.bus.dispatchEvent(new CustomEvent(name, { detail: { phase } }));
  return { ctx, tick, emit, cycle, group, veil: group.getObjectByName('snow/spindrift'), light };
}

for (const tier of [0, 1, 2]) {
  test('weather tier ' + tier + ': bounded ramps, steady clock, storm budget and solo fallback', () => {
    const { ctx, tick, cycle, group, veil } = fixture(tier);
    const wind = ctx.uniforms.uWind;
    assert.deepEqual(tick(0), [0, 0, .35]);
    assert.equal(veil.material.uniforms.density.value, .26);
    assert.equal(veil.geometry.attributes.position.count, [2100, 5200, 8200][tier]);
    assert.equal(veil.material.uniforms.uWind, wind);
    let calm = 0, snow = 0, clear = 0, previous = .35;
    for (let sample = 0; sample < 9000; sample++) {
      const [flakes, silk, gust] = tick(sample / 10);
      if (flakes) snow++;
      else if (silk) clear++;
      else calm++;
      assert(flakes * silk === 0 && flakes + silk <= 1);
      assert(gust >= .16 && gust <= .91 && Math.abs(previous - gust) < .014);
      previous = gust;
    }
    assert(calm >= 6000 && snow === 1799 && clear === 1199);
    assert.deepEqual(tick(219), tick(1119));
    assert(veil.visible && wind.value > .85);
    assert.deepEqual(cost(group), { draws: 1, triangles: 0 });
    assert.equal(tick(388)[1], 1);
    assert.equal(veil.visible, false);
    assert.deepEqual(tick(900), [0, 0, .35]);
    cycle.dispose();
  });
}

test('real particle and silk materials: no duplicated snow, isolated focus and no time-scaled gust on ribbons', context => {
  context.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());
  const { ctx, tick, cycle, veil, emit } = fixture();
  const shared = { ...ctx.uniforms, uAtmosphere: { value: .68 }, uViewport: { value: new THREE.Vector3() } };
  const { flurry, ice } = createSnow(ctx, shared);
  const original = ice.material.uniforms;
  const particles = new THREE.Group().add(flurry, ice);
  const sky = skyLayers(ctx);
  aurora(sky, { moonDirection: { value: new THREE.Vector3() }, moonRadius: { value: .073 } });
  const santa = new THREE.Group(), journey = new THREE.Group();
  santa.name = 'santa';
  ctx.scene.add(particles, sky.group, santa);
  santa.add(journey);
  const curtain = silk(ctx);
  journey.add(curtain);
  tick(48);
  assert(!veil.visible);
  tick(219);
  assert(veil.visible && ctx.uniforms.uWind.value > .85);
  for (const layer of [curtain, sky.group.children[0]]) assert.equal(layer.material.uniforms.uWind.value, .35);
  tick(388);
  assert.equal(flurry.material.uniforms.uAtmosphere.value, 0);
  assert.equal(ice.material.uniforms.uAtmosphere.value, 0);
  assert.equal(shared.uAtmosphere.value, .68);
  shared.uAtmosphere.value = .2;
  emit('story:phase', 'finale');
  assert.equal(ice.material.uniforms.uAtmosphere.value, .2);
  particles.removeFromParent();
  assert.equal(flurry.material.uniforms, shared);
  assert.equal(ice.material.uniforms, original);
  curtain.removeFromParent();
  assert.equal(curtain.material.uniforms.uWind, ctx.uniforms.uWind);
  ctx.scene.add(particles);
  cycle.dispose();
  assert.equal(ice.material.uniforms, original);
  assert.equal(sky.group.children[0].material.uniforms.uWind, ctx.uniforms.uWind);
  sky.dispose();
});

test('finale hands back baseline synchronously, holds through a full cycle, then rejoins gently', () => {
  const { ctx, tick, cycle, veil, emit, light } = fixture();
  for (const time of [211, 388]) {
    tick(time);
    emit('story:phase', 'finale');
    assert(!veil.visible && !light.uFlurry.value && !light.uClear.value);
    assert.equal(ctx.uniforms.uWind.value, .35);
    for (const stamp of [218, 366, 900, 1119]) assert.deepEqual(tick(stamp), [0, 0, .35]);
    emit('story:phase', 'explore');
    assert.deepEqual(tick(1119), [0, 0, .35]);
    assert.equal(tick(1123)[0], .5);
    assert.equal(tick(1127)[0], 1);
  }
  cycle.dispose();
  assert.equal(ctx.uniforms.uWind.value, .35);
});

test('reading, interiors, memories and reduced motion suppress the added layer', context => {
  const motion = { matches: false };
  globalThis.matchMedia = () => motion;
  context.after(() => { delete globalThis.matchMedia; });
  const { ctx, tick, cycle, veil, emit } = fixture();
  for (const [start, end] of [['memory:open','memory:close'], ['world:enter','world:exit']]) {
    tick(219);
    assert(veil.visible);
    emit(start);
    tick(219);
    assert(!veil.visible);
    emit(end);
  }
  emit('story:phase', 'letter');
  tick(228);
  assert(!veil.visible);
  emit('story:phase', 'explore');
  tick(228);
  assert(veil.visible);
  motion.matches = true;
  tick(229);
  assert(!veil.visible && ctx.uniforms.uWind.value === .35);
  cycle.dispose();
});

function room(context, fetch) {
  globalThis.location = { search: '?r=' + 'A'.repeat(22) };
  context.after(() => { delete globalThis.location; });
  context.mock.method(globalThis, 'fetch', fetch);
}

test('one room, different join times and tiers: same gust, clear spell and loop without sending the room URL', async context => {
  const requests = [];
  room(context, async (url, options) => {
    requests.push([url, options]);
    const date = requests.length === 1 ? 'Thu, 17 Dec 2026 00:02:05 GMT' : 'Thu, 17 Dec 2026 00:02:35 GMT';
    return new Response(null, { headers: { Date: date } });
  });
  const first = fixture(0), second = fixture(2);
  first.tick(50);
  second.tick(0);
  await Promise.resolve();
  assert.deepEqual(first.tick(50), [0, 0, .35]);
  for (const delta of [10, 23, 80, 151, 198, 700, 881]) {
    const sample = first.tick(80 + delta);
    assert.deepEqual(sample, second.tick(delta));
    if (delta === 10) assert.equal(sample[0], 1);
    if (delta === 151) assert.equal(sample[1], 1);
  }
  assert.equal(requests.length, 3);
  for (const [url, options] of requests) {
    assert.equal(url, '/index.html');
    assert.equal(options.method, 'HEAD');
    assert.equal(options.referrerPolicy, 'no-referrer');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.cache, 'no-store');
  }
  first.cycle.dispose();
  second.cycle.dispose();
});

test('network failure or missing Date keeps the local cycle; a late header cannot take over finale', async context => {
  let count = 0;
  room(context, async () => {
    if (++count === 1) throw new Error('offline');
    if (count === 2) return new Response();
    return new Response(null, { headers: { Date: 'Thu, 17 Dec 2026 00:02:05 GMT' } });
  });
  const { tick, cycle, emit } = fixture();
  tick(0);
  await Promise.resolve();
  tick(60);
  await Promise.resolve();
  assert.equal(tick(219)[0], 1);
  emit('story:phase', 'finale');
  await Promise.resolve();
  assert.deepEqual(tick(380), [0, 0, .35]);
  assert.equal(count, 3);
  cycle.dispose();
});
