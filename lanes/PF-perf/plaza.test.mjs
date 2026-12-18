import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync } from 'node:zlib';
import { ImageLoader, Texture, TextureLoader } from 'three';
import { phonePlaza, plaza as buildPlaza } from './plaza.mjs';
import { afterOpening, mounts, openPlaza, plaza, textures, warmAtlas } from '../../src/render/plaza.ts';
import { refineMobileTier } from '../../src/render/mobileTier.ts';
import { plazaLink, preloadFetch } from '../../src/render/plazaLink.ts';

const ctx = () => ({ base:'./', quality:{ tier:0, isMobile:true }, bus:new EventTarget() });
const phase = value => new CustomEvent('story:phase', { detail:{ phase:value } });

test('PF12: warm only a live tier-zero atlas once its image decodes', async () => {
  const uploaded = [];
  const scene = { ...ctx(), renderer:{ initTexture(map) { uploaded.push(map); } } };
  const image = { decode:async () => {} };
  const map = new Texture(image);
  await warmAtlas(scene,map);
  assert.deepEqual(uploaded,[map]);
  const replaced = warmAtlas(scene,map);
  map.image = { ...image };
  await replaced;
  const disposed = warmAtlas(scene,map);
  map.dispose();
  await disposed;
  await warmAtlas(scene,new Texture({ decode:async () => { throw Error('decode'); } }));
  await warmAtlas(scene,new Texture({}));
  for (const tier of [1,2]) await warmAtlas({ ...scene,quality:{tier} },new Texture(image));
  assert.equal(uploaded.length,1);
});

function phone(context) {
  globalThis.document = { querySelector:() => ({ href:'pack' }), getElementById:() => ({}) };
  context.after(() => { delete globalThis.document; });
}

test('PF7: no pack or network on Node and partial DOMs', async context => {
  context.after(() => { delete globalThis.document; });
  const fetch = context.mock.method(globalThis, 'fetch', () => assert.fail('unexpected fetch'));
  for (const document of [undefined, {}, { querySelector:() => null }, { querySelector:() => ({}) }]) {
    globalThis.document = document;
    assert.equal(plazaLink(), undefined);
    preloadFetch('unused');
    const scene = ctx();
    await openPlaza(scene);
    assert.equal(plaza(scene), undefined);
    const quality = { isMobile:true, tier:1 };
    refineMobileTier(quality, new URLSearchParams(), () => 0);
    assert.equal(quality.tier, 1);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test('PF7: preload the invitation implementation, not a same-name forwarding chunk', () => {
  const bundle = {
    pack:{ type:'asset', names:['plaza.json'], fileName:'pack.json' },
    facade:{ type:'chunk', name:'invitation', moduleIds:[], fileName:'facade.js' },
    entry:{ type:'chunk', name:'invitation', fileName:'early.js',
      moduleIds:[fileURLToPath(new URL('../../src/net/invitation.ts', import.meta.url)).replaceAll('\\', '/')] },
  };
  const html = phonePlaza().transformIndexHtml.handler('<head><script type="module" src="app.js"></script></head>', { bundle });
  assert.match(html, /src="\.\/early\.js"[\s\S]*src="app\.js"/);
  assert.doesNotMatch(html, /facade\.js/);
});

test('PF7: the pack is read at use time and preloads keep CORS and priority', context => {
  phone(context);
  const links = [];
  assert.equal(plazaLink().href, 'pack');
  preloadFetch('no-head');
  document.head = { append:link => links.push(link) };
  preloadFetch('no-create');
  document.createElement = tag => ({ tag });
  preloadFetch('gift/config.json');
  preloadFetch('her_lod1.glb', 'low');
  const fields = { tag:'link', rel:'preload', as:'fetch', crossOrigin:'anonymous' };
  assert.deepEqual(links, [
    { ...fields, href:'gift/config.json', fetchPriority:'auto' },
    { ...fields, href:'her_lod1.glb', fetchPriority:'low' },
  ]);
});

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
  assert.match(pack.icons.sprint, /^url\(data:image\/webp;base64,UklGR/);
  for (const file of ['env/moon', 'tree/fir', 'character/expressions', 'character/gilt', 'village/cobbles', 'village/sprig']) {
    assert.match(pack.images['textures/'+file+'.webp'], /^data:image\/webp;base64,UklGR/);
  }
});

test('PF14: a slow link never chooses the GPU tier; failed previews keep normal loads', async context => {
  phone(context);
  for (const [isMobile, query, expected] of [[true,'',1],[true,'tier=1',1],[false,'',1]]) {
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

test('PF14: the network preview remains available on tier one, not desktop', async context => {
  phone(context);
  const pack = { images:{}, mounts:{plaza:[]} };
  const fetch = context.mock.method(globalThis,'fetch',async () => Response.json(pack));
  for (const [tier,isMobile] of [[1,true],[1,false],[2,true]]) {
    const scene = { ...ctx(),quality:{tier,isMobile} };
    await openPlaza(scene);
    assert.deepEqual(plaza(scene), isMobile && tier === 1 ? pack : undefined);
  }
  assert.equal(fetch.mock.callCount(),1);
});

test('PF8: short HUD URLs survive slow upgrades and release only after a successful handoff', async context => {
  phone(context);
  const scene = ctx();
  const values = new Map();
  const full = [];
  document.documentElement = { style:{
    setProperty:(key, value) => values.set(key, value), removeProperty:key => values.delete(key),
  } };
  const original = globalThis.Image;
  globalThis.Image = class { constructor() { full.push(this); } };
  context.after(() => { if (original === undefined) delete globalThis.Image; else globalThis.Image = original; });
  const preview = 'url(data:image/webp;base64,UklGRg==)';
  const pack = { images:{}, mounts:{plaza:[]}, icons:{ sigils:preview, sprint:preview } };
  context.mock.method(globalThis, 'fetch', async () => Response.json(pack));
  context.mock.method(URL, 'createObjectURL', blob => {
    assert.equal(blob.type, 'image/webp');
    assert.equal(blob.size, 4);
    return `blob:icon-${values.size}`;
  });
  const revoke = context.mock.method(URL, 'revokeObjectURL', () => {});
  await openPlaza(scene);
  assert.equal(values.get('--hud-sprint'), 'url(blob:icon-1)');
  assert.equal(full.length, 0);
  const opened = new Promise(resolve => afterOpening(scene, resolve));
  scene.bus.dispatchEvent(phase('explore'));
  await opened;
  assert.deepEqual(full.map(image => image.src), ['./ui/sigils.webp', './textures/CT-control/sprint.webp']);
  assert.equal(revoke.mock.callCount(), 0);
  full[1].onload();
  assert.equal(values.has('--hud-sprint'), false);
  assert.equal(values.get('--hud-sigils'), 'url(blob:icon-0)');
  assert.deepEqual(revoke.mock.calls.map(call => call.arguments), [['blob:icon-1']]);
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
  const upgraded = [];
  const loader = textures(scene, map => upgraded.push(map)).setPath('./textures/tree/');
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
  assert.deepEqual(upgraded,[fir]);
  assert.equal(discarded.image, 'preview');
  assert.equal(loader.load('fir.webp').image, 'fir.webp');
  assert.equal(textures(scene).constructor, TextureLoader);
});
