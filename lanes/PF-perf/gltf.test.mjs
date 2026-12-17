import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { loadGLB } from '../../src/core/gltf.ts';

const url = '/models/interior.glb';
const headers = { 'Content-Type': 'model/gltf+json' };

test('one GET, parse succeeds and leaves no timeout', async context => {
  const warn = context.mock.method(console, 'warn', () => {});
  const fetch = context.mock.method(globalThis, 'fetch', async () => Response.json({
    asset: { version: '2.0' }, scene: 0, scenes: [{ name: 'interior' }],
  }, { headers }));
  const result = await loadGLB(url, 35);
  assert.equal(result.scene.name, 'interior');
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(fetch.mock.calls[0].arguments[1].method ?? 'GET', 'GET');
  await sleep(65);
  assert.equal(warn.mock.callCount(), 0);
});

test('timeout cuts off the body, resolves null and only warns once', async context => {
  const warn = context.mock.method(console, 'warn', () => {});
  let aborted = false;
  context.mock.method(globalThis, 'fetch', async (path, {signal}) => ({
    ok: true, headers: new Headers(headers),
    arrayBuffer: () => new Promise((resolve, reject) => signal.addEventListener('abort', () => {
      aborted = true;
      reject(signal.reason);
    })),
  }));
  assert.equal(await loadGLB(url, 30), null);
  assert(aborted);
  assert.deepEqual(warn.mock.calls.map(call => call.arguments), [['[gltf] timeout', url]]);
});

test('missing, HTML and broken files do not trigger delayed warnings', async context => {
  const warn = context.mock.method(console, 'warn', () => {});
  const responses = [new Response(null, {status: 404}), new Response('<html>'), new Response('{', {headers})];
  context.mock.method(globalThis, 'fetch', async () => responses.shift());
  for (let index = 0; index < 3; index++) assert.equal(await loadGLB(url, 25), null);
  await sleep(50);
  assert.deepEqual(warn.mock.calls.map(call => call.arguments[0]), ['[gltf] failed']);
});
