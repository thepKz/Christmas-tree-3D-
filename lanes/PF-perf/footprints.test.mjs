import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/src/') && specifier.startsWith('.') && !specifier.endsWith('.ts')) {
      return next(specifier + '.ts', context);
    }
    return next(specifier, context);
  },
});
const { footprints } = await import('../../src/story/footprints.ts');
hooks.deregister();

test('PF11: cull projected steps without toggling document-wide hidden selectors, and bring them back on turn', scope => {
  const layer = { children:[], setAttribute() {}, append(node) {this.children.push(node);} };
  const globals = { window:new EventTarget(), innerWidth:667, innerHeight:375,
    document:{createElement(tag) {return tag === 'div' ? layer : {style:{}};}} };
  const saved = Object.getOwnPropertyDescriptors(globalThis);
  Object.assign(globalThis,globals);
  scope.after(() => {
    for (const name in globals) {
      if (saved[name]) Object.defineProperty(globalThis,name,saved[name]);
      else delete globalThis[name];
    }
  });
  const camera = new THREE.PerspectiveCamera(59.5,667/375,.1,100);
  const player = {active:true, position:new THREE.Vector3(0,0,10)};
  const world = {colliders:[], groundHeight:()=>0};
  const update = footprints({camera,player,world,quality:{tier:0}}, {prepend() {}}, new AbortController().signal);
  camera.position.set(0,1.5,13);
  const aim = south => {
    camera.lookAt(0,0,south);
    camera.updateMatrixWorld();
    update('letter');
    assert.equal(layer.children.length,5);
    assert(layer.children.every(node=>!('hidden' in node)));
    return layer.children.filter(node=>node.style.visibility !== 'hidden');
  };
  const front = aim(0);
  assert.equal(front.length,5);
  assert(front.every(node=>node.style.transform.startsWith('matrix(')));
  assert.equal(aim(22).length,0);
  assert.deepEqual(aim(0),front);
  player.active = false;
  update('letter');
  assert(layer.hidden);
});
