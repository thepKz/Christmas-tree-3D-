import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brotliCompressSync } from 'node:zlib';
import { ImageLoader, Texture, TextureLoader } from 'three';
import { plaza as buildPlaza } from './plaza.mjs';
import { afterOpening, mounts, openPlaza, plaza, textures } from '../../src/render/plaza.ts';
import { refineMobileTier } from '../../src/render/mobileTier.ts';

const ctx = () => ({ base:'./', quality:{ tier:0, isMobile:true }, bus:new EventTarget() });
const phase = value => new CustomEvent('story:phase', { detail:{ phase:value } });

function phone(context) {
  globalThis.document = { querySelector:() => ({ href:'pack' }), getElementById:() => ({}) };
  context.after(() => { delete globalThis.document; });
}

test('PF6: plaza payload contains public mips and anchors, never private media or future scenes', async () => {
  const body = await buildPlaza();
  assert.ok(brotliCompressSync(body).length < 150000);
  const pack = JSON.parse(body);
  assert.doesNotMatch(body, /gift\/|wardrobe\/|interior_|sleigh|\.vrm|\.glb/);
  const walls = mounts(pack, 'plaza');
  assert.equal(walls.size, 72);
  assert.equal(walls.get('wall_0_0').y, 1.13);
  assert.ok(mounts(pack, 'house_01').has('lights_01_L_0'));
  assert.match(pack.icons.sigils, /^url\(data:image\/webp;base64,UklGR/);
  for (const file of ['env/moon', 'tree/fir', 'character/expressions','village/cobbles']) {
    assert.match(pack.images['textures/'+file+'.webp'], /^data:image\/webp;base64,UklGR/);
  }
});

test('PF6: a slow link respects desktop and explicit quality; failed previews keep normal loads', async context => {
  phone(context);
  for (const [isMobile, query, expected] of [[true,'',0],[true,'tier=1',1],[false,'',1]]) {
    const quality = { isMobile, tier:1 };
    refineMobileTier(quality, new URLSearchParams(query), () => 0);
    assert.equal(quality.tier, expected);
  }
  const scene = ctx();
  context.mock.method(globalThis, 'fetch', async () => { throw Error('offline'); });
  await openPlaza(scene);
  assert.equal(plaza(scene), undefined);
  assert.equal(textures(scene).constructor, TextureLoader);
});

test('PF6: small texture first, then one in-place upgrade; disposed textures stay disposed', async context => {
  phone(context);
  const scene = ctx();
  const pack = { images:{ 'textures/tree/fir.webp':'preview' }, mounts:{ plaza:[] } };
  context.mock.method(globalThis, 'fetch', async () => Response.json(pack));
  context.mock.method(TextureLoader.prototype, 'load', url => new Texture(url));
  const requests = [];
  context.mock.method(ImageLoader.prototype, 'loadAsync', async url => { requests.push(url); return 'full'; });
  await openPlaza(scene);
  const loader = textures(scene).setPath('./textures/tree/');
  const fir = loader.load('fir.webp');
  const discarded = loader.load('fir.webp');
  discarded.dispose();
  assert.equal(fir.image, 'preview');
  assert.deepEqual(requests, []);
  const done = new Promise(resolve => afterOpening(scene, resolve));
  for (const value of ['intro', 'reveal', 'explore', 'letter', 'explore']) scene.bus.dispatchEvent(phase(value));
  await done;
  assert.deepEqual(requests, ['./textures/tree/fir.webp']);
  assert.equal(fir.image, 'full');
  assert.equal(discarded.image, 'preview');
  assert.equal(loader.load('fir.webp').image, 'fir.webp');
  assert.equal(textures(scene).constructor, TextureLoader);
});
