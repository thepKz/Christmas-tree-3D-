import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';
import { Group, Mesh, MeshBasicMaterial, ShaderLib } from 'three';
import { deliver } from '../../src/character/delivery.ts';
import { dissolve } from '../../src/character/dissolve.ts';
import { beforeExtras, prioritizePair } from '../../src/render/plazaLink.ts';

test('PF13: a progressing stream outlives the former 90 second limit', async context => {
  context.mock.timers.enable({apis:['setTimeout']});
  const life = new AbortController();
  let stream, request, first = 0;
  context.mock.method(globalThis,'fetch',async (url,options) => {
    assert.equal(url,'/gift/characters/vrm/her.vrm');
    request = options;
    return new Response(new ReadableStream({start(controller) { stream = controller; }}));
  });
  const rig = {dispose:assert.fail};
  const loading = deliver('/gift/','her',life.signal,async bytes => {
    assert.deepEqual([...new Uint8Array(bytes)],[1,2,3,4,5]);
    return rig;
  },() => first++);
  for (let index = 1; index <= 5; index++) {
    context.mock.timers.tick(22000);
    stream.enqueue(Uint8Array.of(index));
    await setImmediate();
    assert.equal(request.signal.aborted,false);
  }
  assert.equal(first,0);
  assert.equal(request.priority,'high');
  stream.close();
  assert.equal(await loading,rig);
  assert.equal(first,1);
});

test('PF13: a stall, a 503 and an invalid binary retry with backoff and bypass stale cache', async context => {
  context.mock.timers.enable({apis:['setTimeout']});
  const attempts = [];
  context.mock.method(globalThis,'fetch',async (url,{signal,cache}) => {
    attempts.push(cache);
    if (attempts.length === 1) return new Promise((resolve,reject) => signal.addEventListener('abort',() => reject(signal.reason)));
    if (attempts.length === 2) return new Response(null,{status:503});
    return new Response(Uint8Array.of(attempts.length));
  });
  const rig = {dispose:assert.fail};
  let first = 0;
  const loading = deliver('./','him',new AbortController().signal,async bytes => {
    if (new Uint8Array(bytes)[0] === 3) throw Error('bad payload');
    return rig;
  },() => first++);
  context.mock.timers.tick(30000);
  for (const wait of [1000,2000,4000]) {
    await setImmediate();
    assert.equal(first,1);
    const count = attempts.length;
    context.mock.timers.tick(wait-1);
    await setImmediate();
    assert.equal(attempts.length,count);
    context.mock.timers.tick(1);
  }
  assert.equal(await loading,rig);
  assert.deepEqual(attempts,['default','reload','reload','reload']);
});

test('PF13: leaving cancels backoff and releases a rig decoded after disposal', async context => {
  const fetch = context.mock.method(globalThis,'fetch',async () => new Response(Uint8Array.of(1)));
  const life = new AbortController();
  let disposed = 0;
  const loading = deliver('./','her',life.signal,async () => {
    life.abort();
    return {dispose() { disposed++; }};
  },() => {});
  assert.equal(await loading,undefined);
  assert.equal(disposed,1);
  const retry = new AbortController();
  const second = deliver('./','him',retry.signal,async () => null,() => {});
  await setImmediate();
  retry.abort();
  assert.equal(await second,undefined);
  assert.equal(fetch.mock.callCount(),2);
});

test('PF13: background work only waits for the current pair', async () => {
  const first = Promise.withResolvers(), next = Promise.withResolvers();
  prioritizePair(first.promise);
  prioritizePair(next.promise);
  first.resolve();
  await first.promise;
  assert.equal(beforeExtras(),next.promise);
  next.resolve();
  await next.promise;
  assert.equal(beforeExtras(),undefined);
});

test('PF13: complementary dissolve keeps the current group discoverable and restores material hooks', () => {
  const body = new Group(), previous = new Group(), next = new Group();
  const materials = [new MeshBasicMaterial(),new MeshBasicMaterial()];
  const hooks = materials.map(material => material.onBeforeCompile);
  previous.add(new Mesh(undefined,materials[0]));
  next.add(new Mesh(undefined,materials[1]));
  body.add(previous);
  const fade = dissolve(previous,next);
  body.add(next);
  assert.equal(body.children.find(node => node.isGroup),next);
  assert.equal(body.children.at(-1),next);
  const shaders = materials.map(material => {
    const shader = {uniforms:{},fragmentShader:ShaderLib.basic.fragmentShader};
    material.onBeforeCompile(shader);
    return shader;
  });
  assert.match(shaders[0].fragmentShader,/grain < swapProgress/);
  assert.match(shaders[1].fragmentShader,/grain >= swapProgress/);
  assert.equal(fade.tick(.21),false);
  for (const shader of shaders) assert.equal(shader.uniforms.swapProgress.value,.5);
  assert.equal(fade.tick(.21),true);
  fade.dispose();
  assert.deepEqual(body.children,[next]);
  assert.deepEqual(materials.map(material => material.onBeforeCompile),hooks);
});
