import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import * as THREE from 'three';
import { visitFor, visitKey } from '../story/visit.ts';
import { skyLayers } from '../sky/layers.ts';
import { aurora } from '../sky/aurora.ts';
import { silk } from '../santa/silk.ts';
import { cost } from './forest.ts';


const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith('.') && !/\.\w+$/.test(specifier) ? specifier + '.ts' : specifier, context);
  },
});
const { createEnvironment, getTimeOfDay, setTimeOfDay } = await import('./index.ts');
const { returningGift, timeOfDay } = await import('./timeOfDay.ts');
const { landscape } = await import('../village/landscape.ts');
const { facade } = await import('../village/materials.ts');
const { villagerToon } = await import('../village/villagerToon.ts');
const { layout } = await import('../village/layout.ts');
hooks.deregister();

function storage(context) {
  const saved = new Map();
  const url = new URL('https://gift.invalid/village/');
  const original = Object.getOwnPropertyDescriptors(globalThis);
  for (const [name,value] of Object.entries({ location: url, localStorage: {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  }})) {
    Object.defineProperty(globalThis, name, { configurable: true, value });
    context.after(() => {
      if (original[name]) Object.defineProperty(globalThis, name, original[name]);
      else delete globalThis[name];
    });
  }
  return { saved, url };
}

test('only a new visit to the same opened gift with a recorded finale unlocks dawn', context => {
  const { saved, url } = storage(context);
  url.search = '?r=one&debug=perf';
  const ctx = { bus: new EventTarget() };
  const gift = visitKey(url);
  for (const value of [null,'{','{"moments":["finale"]}','{"opened":true,"moments":["letter"]}']) {
    saved.set(gift,value);
    assert.equal(returningGift(),null);
  }
  const stop = timeOfDay(ctx,returningGift(),assert.fail);
  visitFor(url).mark('finale');
  assert.equal(getTimeOfDay(ctx),null);
  assert.equal(setTimeOfDay(ctx,'dawn'),false);
  stop();
  const before = saved.get(gift);
  const control = () => timeOfDay(ctx,returningGift(),() => {});
  const close = control();
  assert.equal(getTimeOfDay(ctx),'dawn');
  assert.equal(setTimeOfDay(ctx,'noon'),false);
  assert.equal(setTimeOfDay(ctx,'night'),true);
  assert.equal(saved.get(gift),before);
  close();
  url.search = '?r=two';
  assert.equal(returningGift(),null);
  url.search = '?r=one';
  const release = control();
  assert.equal(getTimeOfDay(ctx),'night');
  localStorage.setItem = () => { throw new Error('quota'); };
  assert.equal(setTimeOfDay(ctx,'dawn'),true);
  assert.equal(getTimeOfDay(ctx),'dawn');
  release();
  localStorage.getItem = () => { throw new Error('blocked'); };
  assert.equal(returningGift(),null);
});

for (const tier of [0,1,2]) {
  test('tier '+tier+': dawn, replay and teardown restore the night without new draws', async context => {
    const { url } = storage(context);
    visitFor(url).save({ opened:true, moments:['finale'] });
    const scene = new THREE.Scene();
    const ctx = {
      bus:new EventTarget(), base:'/', scene, renderer:{}, envMap:null, canvas:{ height:375 },
      camera:new THREE.PerspectiveCamera(48,667/375,.05,400), quality:{ tier },
      uniforms:{ uTime:{value:0}, uWind:{value:.35}, uReveal:{value:1} },
    };
    const captures = [], disposed = [];
    context.mock.method(globalThis,'fetch',async () => new Response(null,{status:404}));
    context.mock.method(THREE.TextureLoader.prototype,'loadAsync',async path => {
      if (tier===2 && path.endsWith('/pack.webp')) throw new Error('missing atlas');
      return new THREE.Texture();
    });
    context.mock.method(THREE.PMREMGenerator.prototype,'fromScene',sky => {
      const target = new THREE.WebGLRenderTarget(32,32);
      captures.push(sky.children[0].material.uniforms.uDawn.value);
      target.addEventListener('dispose', () => disposed.push('map'));
      return target;
    });
    const village = new THREE.Group();
    village.name = 'village';
    const maps = { ...ctx.uniforms, window:{ value:null } };
    const street = landscape(tier,layout(tier),maps);
    const walls = facade(maps), people = villagerToon(maps,new THREE.DataTexture());
    const materials = [street.material,walls,people];
    const originals = materials.map(material => material.fragmentShader);
    village.add(street,new THREE.Mesh(undefined,walls),new THREE.Mesh(undefined,people));
    if (!tier) scene.add(village);
    const environment = await createEnvironment(ctx);
    scene.add(environment.object);
    if (tier) scene.add(village);
    const sky = skyLayers(ctx);
    aurora(sky,{ moonDirection:{value:new THREE.Vector3()},moonRadius:{value:.073} });
    const santa = new THREE.Group(), ride = new THREE.Group(), veil = silk(ctx);
    santa.name = 'santa';
    scene.add(sky.group,santa);
    santa.add(ride);
    ride.add(veil);
    const shade = street.material.uniforms.morningShade.value;
    assert.equal(shade.image.width,256 << tier);
    assert.equal(shade.image.data.length,shade.image.width**2);
    const sample = (east,south) => {
      const size = shade.image.width;
      return shade.image.data[Math.floor((.5+south/144)*size)*size + Math.floor((.5+east/144)*size)];
    };
    const underTree = sample(-6.4,4.8);
    const besideTree = sample(-4,8);
    assert.ok(underTree > 180 && underTree - besideTree > 128, JSON.stringify({underTree,besideTree}));
    shade.addEventListener('dispose', () => disposed.push('shade'));
    const dawn = ctx.envMap;
    const ornament = new THREE.Mesh(undefined,new THREE.MeshStandardMaterial({ envMap:dawn }));
    scene.add(ornament);
    const phase = phase => ctx.bus.dispatchEvent(new CustomEvent('story:phase',{detail:{phase}}));
    function check(active) {
      environment.update(.016);
      for (const paint of materials) assert.equal(paint.uniforms.uDawn.value,Number(active));
      for (const curtain of [sky.group.children[0],veil]) assert.equal(curtain.material.visible,!active);
      assert.equal(scene.environment===dawn,active);
      assert.equal(ornament.material.envMap,ctx.envMap);
      assert.equal(ctx.envMap,scene.environment);
    }
    check(true);
    const initial = cost(environment.object);
    phase('finale');
    check(false);
    assert.equal(getTimeOfDay(ctx),'dawn');
    phase('explore');
    check(true);
    setTimeOfDay(ctx,'night');
    check(false);
    assert.deepEqual(cost(environment.object),initial);
    setTimeOfDay(ctx,'dawn');
    check(true);
    assert.deepEqual(captures,[0,1]);
    if (tier) village.removeFromParent();
    environment.dispose();
    assert.equal(scene.environment,null);
    assert.equal(ctx.envMap,null);
    assert.equal(ornament.material.envMap,null);
    assert.equal(getTimeOfDay(ctx),null);
    assert.equal(veil.material.visible,true);
    assert.deepEqual(materials.map(material => material.fragmentShader),originals);
    assert.ok(materials.every(material => !material.uniforms.uDawn));
    assert.deepEqual(disposed.sort(),['map','map','shade']);
  });
}
