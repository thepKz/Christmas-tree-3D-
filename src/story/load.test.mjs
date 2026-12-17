import assert from 'node:assert/strict';
import { test } from 'node:test';
import { payload } from './load.ts';

test('count model and texture bodies, not headers, JS, missing assets or audio', () => {
  assert.equal(payload([
    {name: '/models/deer.glb?v=2', encodedBodySize: 200, decodedBodySize: 300},
    {name: '/textures/tile.WEBP', transferSize: 0, decodedBodySize: 106},
    {name: '/characters/jane.vrm', encodedBodySize: 501},
    {name: '/gone.png', responseStatus: 404, encodedBodySize: 41},
    {name: '/app.js', encodedBodySize: 60},
    {name: '/music.mp3', encodedBodySize: 90},
  ]), 807);
});
