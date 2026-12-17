import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import { BoxGeometry, InstancedMesh, Matrix4, Mesh, Object3D, PerspectiveCamera, Scene, Texture, TextureLoader, Vector3 } from 'three';
import { createSound, decode, NodeOfflineContext } from './offline.mjs';
import { neighbourhood } from './villageProbe.mjs';
import samples from './samples.json' with { type: 'json' };

const pcm = decode();
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/src/sky/') && specifier.startsWith('.') && !specifier.endsWith('.ts')) {
      return next(specifier + '.ts', context);
    }
    return next(specifier, context);
  },
});
const { createSky } = await import('../sky/index.ts');
const { villageAnchors } = await import('./village.ts');
hooks.deregister();
const names = new Set();
for (const file of readdirSync('src', { recursive: true })) {
  if (!file.endsWith('.ts')) continue;
  const source = readFileSync('src/' + file, 'utf8');
  for (const [, alias] of source.matchAll(/\.emit\(\s*['"]sound:sfx['"]\s*,\s*(\w+)\s*\)/g)) {
    const declaration = source.match(new RegExp('const ' + alias + '\\s*=\\s*\\{\\s*name:\\s*[\'\"]([^\'\"]+)'));
    assert(declaration, 'unresolved variable emitter: ' + file);
    names.add(declaration[1]);
  }
  for (const [, name] of source.matchAll(/new CustomEvent\(\s*['"]sound:sfx['"],\s*\{\s*detail:\s*\{\s*name:\s*['"]([^'"]+)['"]/g)) names.add(name);
  for (const [, body] of source.matchAll(/\.emit\(\s*['"]sound:sfx['"]\s*,\s*\{([^}]*)\}/g)) {
    const direct = body.match(/name\s*:\s*['"]([^'"]+)['"]/);
    if (direct) names.add(direct[1]);
    else {
      assert.equal(body.trim(), 'name');
      const forwarded = [...source.matchAll(/\bsfx\(['"]([^'"]+)['"]\)/g)];
      assert(forwarded.length, 'unresolved emitter: ' + file);
      for (const [, name] of forwarded) names.add(name);
    }
  }
}

async function boot(check, tier = 1, defer = false, setup) {
  const bus = new EventTarget(), scene = new Scene(), camera = new PerspectiveCamera(54, 1.5);
  const sleigh = new Mesh(new BoxGeometry());
  sleigh.name = 'Chuyến xe qua trăng';
  sleigh.visible = false;
  scene.add(sleigh);
  const beats = [];
  const ctx = {
    camera, scene, bus, quality: { tier }, base: '/test/', uniforms: { uWind: { value: .5 } },
    config: { memories: [{ type: 'video' }, { type: 'image' }] }, player: null,
    emit(name, detail) {
      if (name === 'sound:beat') beats.push(detail);
      bus.dispatchEvent(new CustomEvent(name, { detail }));
    },
  };
  const originalFetch = globalThis.fetch;
  const audio = new NodeOfflineContext();
  const ready = Promise.withResolvers();
  const bank = audio.createBuffer(1, pcm.length, 32000);
  bank.getChannelData(0).set(pcm);
  audio.resume = async () => { audio.state = 'running'; };
  audio.suspend = async () => { audio.state = 'suspended'; };
  audio.close = async () => { audio.state = 'closed'; };
  audio.decodeAudioData = async () => defer ? ready.promise : bank;
  let schedule;
  globalThis.document = new EventTarget();
  globalThis.window = {
    AudioContext: class { constructor() { return audio; } },
    setInterval(callback, interval) {
      assert.equal(interval, 40);
      schedule = callback;
      return setInterval(callback, 60000);
    },
  };
  globalThis.fetch = async url => {
    assert.equal(url, '/test/sound/winter.mp3');
    return new Response(new ArrayBuffer(1));
  };
  await setup?.(ctx);
  const module = await createSound(ctx);
  check.after(() => {
    if (audio.state !== 'closed') module.dispose();
    globalThis.fetch = originalFetch;
    delete globalThis.document;
    delete globalThis.window;
  });
  let calls = 0, triangles = 0;
  module.object.traverse(node => {
    if (!node.geometry) return;
    calls++;
    triangles += (node.geometry.index ?? node.geometry.attributes.position).count / 3;
  });
  assert.deepEqual([calls, triangles], [0, 0]);
  document.dispatchEvent(new Event('pointerdown'));
  await new Promise(resolve => setImmediate(resolve));
  const nodes = kind => audio.nodes.filter(node => node.kind === kind);
  const sources = () => nodes('source').filter(node => !node.loop && node.buffer.duration > .01);
  const fire = name => ctx.emit('sound:sfx', { name });
  function capture(action) {
    const before = sources().length;
    action();
    return sources().slice(before);
  }
  function advance(seconds) {
    audio.currentTime += seconds;
    schedule();
    module.update();
  }
  return { audio, ctx, beats, module, emit: ctx.emit, fire, nodes, capture, sources, advance, sleigh,
    async resolve() { ready.resolve(bank); await new Promise(done => setImmediate(done)); } };
}

for (const tier of [0, 1, 2]) test('tier ' + tier + ': every src emitter produces a voice, 0 calls / 0 triangles', async check => {
  const { audio, capture, fire, nodes, emit, ctx } = await boot(check, tier);
  ctx.camera.position.set(-2, 1.35, -28);
  emit('story:phase', { phase: 'explore' });
  assert(names.size >= 13 && names.has('sleigh-bells') && names.has('sleigh'));
  for (const name of names) {
    audio.currentTime += 5;
    const voices = capture(() => fire(name));
    assert(voices.length > 0, name);
    for (const voice of voices) {
      assert(voice.at >= audio.currentTime && voice.end > voice.at);
      assert(voice.offset + (voice.end - voice.at) * voice.playbackRate.value <= voice.buffer.duration + 1e-6);
    }
    if (name === 'firework') assert.equal(voices[0].at, audio.currentTime);
    assert.equal(capture(() => fire(name)).length, 0, name + ' duplicate');
  }
  assert.equal(capture(() => fire('unknown')).length, 0);
  assert.deepEqual(nodes('source').filter(source => source.loop).map(source => source.loopStart), [samples.wind[0], samples.wind[0]]);
  assert.equal(nodes('compressor')[0].ratio.value, 20);
  assert(Math.max(...nodes('ceiling')[0].curve) < .88);
  assert.equal(nodes('reverb')[0].buffer.duration, [1.3, 1.55, 1.78][tier]);
  check.diagnostic([...names].sort().join(', '));
});

test('real event order: single footfall, fireplace anchor, door, wood, flight, hug, sky', async check => {
  const { ctx, emit, fire, capture, nodes, advance, sleigh } = await boot(check);
  emit('story:phase', { phase: 'explore' });
  ctx.player = { active: true, position: new Vector3(2, 0, -1) };
  const stride = () => {
    emit('vfx:cue', { kind: 'step', left: true });
    fire('step-snow');
  };
  const snow = capture(stride);
  assert.equal(snow.length, 1);
  assert.equal(snow[0].offset, samples.step0[0]);
  const anchor = new Object3D(), sparks = new Object3D();
  sparks.name = 'hearth-sparks';
  anchor.position.set(2, .4, -3);
  anchor.add(sparks);
  ctx.scene.add(anchor);
  advance(.24);
  assert.equal(capture(() => { emit('world:enter', {}); fire('fire'); }).length, 4);
  const [, walls, street] = nodes('filter');
  assert.equal(street.frequency.points.at(-1).target, 780);
  assert.equal(walls.frequency.points.at(-1).target, 1550);
  assert.deepEqual(nodes('spatial')[0].position, anchor.position.toArray());
  const wood = capture(stride);
  assert.equal(wood.length, 1);
  assert.equal(wood[0].buffer.duration, .3);
  assert.equal(capture(() => { emit('wings:open', {}); fire('firework'); }).length, 0);
  advance(.77);
  assert.equal(capture(() => emit('world:exit', {})).length, 3);
  assert(walls.frequency.points.at(-1).target > 10000);
  assert(street.frequency.points.at(-1).target > 10000);
  assert.equal(capture(() => emit('wings:open', {})).length, 3);
  assert.equal(capture(stride).length, 0);
  emit('wings:close', {});
  assert.equal(capture(stride).length, 1);
  const embrace = capture(() => {
    emit('vfx:cue', { kind: 'hug' });
    emit('net:emote', { emote: 'hug' });
    emit('social:pair', { kind: 'hug', active: true });
  });
  assert.deepEqual(embrace.slice(3).map(voice => voice.offset), [samples.celesta[0], samples.celesta[0], samples.glock[0]]);
  assert(embrace.slice(0, 3).every(voice => [samples.strings60[0], samples.strings67[0]].includes(voice.offset)));
  sleigh.visible = true;
  sleigh.position.set(-2, 4, -9);
  const bells = capture(() => advance(.1)).filter(source => source.offset === samples.sleigh0[0] || source.offset === samples.sleigh2[0]);
  assert(bells.length >= 2);
  assert(Math.abs(bells.at(-1).at - bells.at(-2).at - .18) < 1e-6);
});

test('picture bell, pitched ornament priority, musical clock, letter, video, finale', async check => {
  const { emit, sources, nodes, capture, beats, advance } = await boot(check);
  emit('story:phase', { phase: 'explore' });
  for (let index = 0; index < 54; index++) advance(.04);
  assert.deepEqual(beats.map(({ bar, beat, bpm }) => [bar, beat, bpm]), [0, 1, 2, 3, 4].map(beat => [beat >> 2, beat % 4, 120]));
  const detail = { point: new Vector3(.1, 3, -5), strength: 1 };
  const before = sources().length;
  emit('tree:touch', detail);
  await Promise.resolve();
  assert.equal(sources().length, before + 1);
  emit('tree:touch', detail);
  emit('ornament:tap', { object: new Object3D(), pitch: 880 });
  await Promise.resolve();
  assert.equal(sources().length, before + 2);
  assert.equal(sources().at(-1).playbackRate.value, 880 / 784);
  emit('memory:open', { index: 0 });
  const duck = nodes('gain').find(node => node.gain.points.at(-1)?.target === 10 ** (-6 / 20));
  emit('memory:close', { index: 1 });
  assert(duck.gain.points.at(-1).target < .51);
  emit('memory:close', { index: 0 });
  assert.equal(duck.gain.points.at(-1).target, 1);
  emit('story:phase', { phase: 'letter' });
  assert(nodes('gain').some(node => node.gain.points.at(-1)?.target === .63 * 2.14));
  const opening = capture(() => emit('story:phase', { phase: 'finale' }));
  assert.deepEqual(opening.map(source => source.offset), ['felt55', 'strings60', 'felt69', 'strings60', 'strings67'].map(name => samples[name][0]));
  assert.equal(capture(() => emit('finale:heart', {})).length, 0);
});

test('deferred decode restores indoor mute, resumes, suspends and releases all listeners', async check => {
  const { audio, emit, resolve, nodes, sources, advance, module, fire } = await boot(check, 0, true);
  emit('story:phase', { phase: 'explore' });
  emit('world:enter', {});
  emit('sound:mute', { muted: true });
  await resolve();
  assert.deepEqual(nodes('filter').slice(1).map(node => node.frequency.points.at(-1).target), [1550, 780]);
  const master = nodes('compressor')[0].inputs[0].gain;
  assert.equal(master.value, 0);
  const count = sources().length;
  for (const name of names) fire(name);
  assert.equal(sources().length, count);
  emit('sound:mute', { muted: false });
  assert.equal(master.points.at(-1).target, .72);
  fire('tick');
  assert.equal(sources().length, count + 2);
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(audio.state, 'suspended');
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  advance(.16);
  assert.equal(audio.state, 'running');
  module.dispose();
  const final = sources().length;
  emit('world:exit', {});
  emit('sound:mute', { muted: false });
  fire('jump');
  assert.equal(sources().length, final);
  assert.equal(audio.state, 'closed');
});

test('church: positioned eight-beat phrase in one voice, walls, mute and video', async check => {
  const { emit, capture, nodes, advance, ctx } = await boot(check);
  emit('story:phase', { phase: 'explore' });
  ctx.player = { active: true, position: new Vector3(-2, 0, -28) };
  advance(.4);
  const position = new Vector3(-1.5, 1.47, -30.5);
  assert.equal(capture(() => emit('sound:sfx', { name: 'carol', position: { x: NaN } })).length, 0);
  const sing = () => emit('sound:sfx', { name: 'carol', position });
  const choir = capture(sing);
  assert.equal(choir.length, 1);
  assert.equal(choir[0].at, .585);
  const phrase = choir[0].buffer.getChannelData(0);
  const rate = choir[0].buffer.sampleRate;
  for (let beat = 0; beat < 8; beat++) {
    const offset = beat * rate / 2;
    assert(phrase.subarray(offset, offset + rate / 2).some(sample => Math.abs(sample) > .01));
  }
  assert.equal(choir[0].target.panningModel, 'HRTF');
  assert.deepEqual(choir[0].target.position, position.toArray());
  assert.equal(capture(sing).length, 0);
  emit('world:enter', {});
  const street = nodes('filter').at(-1);
  assert.equal(choir[0].target.target.target, street);
  assert.equal(street.frequency.points.at(-1).target, 780);
  advance(5);
  assert.equal(capture(sing).length, 0);
  emit('world:exit', {});
  emit('memory:open', { index: 0 });
  assert.equal(capture(sing).length, 0);
  emit('memory:close', { index: 0 });
  emit('sound:mute', { muted: true });
  assert.equal(capture(sing).length, 0);
  emit('sound:mute', { muted: false });
  assert.equal(capture(sing).length, 1);
});

for (const tier of [0, 1, 2]) test('667x375: village walk, approach, turn, doors and mute, tier ' + tier, async check => {
  const warnings = check.mock.method(console, 'warn');
  const errors = check.mock.method(console, 'error');
  const { ctx, emit, nodes, advance, audio, fire, capture } = await boot(check, tier);
  ctx.canvas = { width: 667, height: 375 };
  ctx.camera.aspect = ctx.canvas.width / ctx.canvas.height;
  ctx.camera.updateProjectionMatrix();
  const { village, room, spawn } = neighbourhood(tier);
  ctx.scene.add(village);
  const feet = new Vector3();
  ctx.player = { active: true, position: feet };
  ctx.uniforms.uTime = { value: 8.6 };
  emit('story:phase', { phase: 'explore' });
  emit('mode:change', { mode: 'walk' });
  const live = () => nodes('source').filter(source => source.loop && source.loopStart === samples.fire[0] &&
    (source.end ?? Infinity) > audio.currentTime);
  advance(.2);
  assert.equal(live().length, 0);
  feet.set(36, .04, -17);
  advance(.2);
  const firePan = live()[0].target;
  const gain = firePan.target.gain;
  const far = gain.points.at(-1).target;
  feet.set(31, .04, -17);
  advance(.2);
  assert(gain.points.at(-1).target > far * 2);
  if (tier === 0) {
    assert(firePan.pan.points.at(-1).target < 0);
    ctx.camera.rotation.y = Math.PI;
    advance(.2);
    assert(firePan.pan.points.at(-1).target > 0);
  } else {
    assert.equal(firePan.panningModel, 'HRTF');
    assert.deepEqual(firePan.position.map(value => value.toFixed(2)), ['30.00', '0.61', '-18.15']);
    const blades = nodes('spatial').find(node => node.position[1] === .08);
    const from = new Vector3(...blades.position);
    ctx.uniforms.uTime.value += 1;
    advance(1);
    assert(from.distanceTo(new Vector3(...blades.position)) > 1);
  }
  for (const [east, south] of [[-2, -29], [26, 33], [4.5, 19]]) {
    feet.set(east, 0, south);
    advance(.2);
    advance(.2);
  }
  feet.copy(spawn);
  ctx.scene.add(room);
  for (let pass = 0; pass < 3; pass++) {
    emit('world:enter', {});
    advance(.12);
    advance(.12);
    assert.equal(live().length, 1);
    assert.notEqual(live()[0].target.target.target.kind, 'filter');
    emit('world:exit', {});
    advance(.12);
    assert.equal(live().length, 0);
  }
  const air = nodes('source').filter(source => source.loop && Math.abs(source.buffer.duration - 4.4) < .001);
  assert.equal(air.length, 1);
  assert.deepEqual(air[0].target.gain.points.map(point => point.target), [.044, 0, .044, 0, .044, 0]);
  room.removeFromParent();
  emit('world:enter', {});
  assert.equal(capture(() => fire('fire')).length, 0);
  emit('world:exit', {});
  emit('sound:mute', { muted: true });
  advance(.2);
  advance(.2);
  assert.equal(nodes('compressor')[0].inputs[0].gain.points.at(-1).target, 0);
  assert.equal(nodes('spatial').length, tier ? 6 : 0);
  assert.equal(warnings.mock.callCount() + errors.mock.callCount(), 0);
  check.diagnostic('667x375, tier ' + tier + ': ' + nodes('spatial').length + ' HRTF slots, 3 door cycles, 0 warnings/errors');
});

test('M9: follow live vectors without mutating them or doubling smoke, respect missing models', () => {
  const { village } = neighbourhood(1);
  const chimney = villageAnchors(village, 1).sources.filter(site => site.kind === 'chimney');
  const rink = new Vector3(30, 0, -11), sled = new Vector3(26, .4, 33);
  const live = [
    { name: 'rink', position: rink }, { name: 'sledge', position: sled },
    { name: 'chimney', position: chimney[0].point.clone() },
  ];
  const anchors = villageAnchors(village, 1, live);
  assert.equal(anchors.sources.filter(site => site.kind === 'chimney').length, chimney.length);
  assert.equal(anchors.singers, undefined);
  assert(!anchors.sources.some(site => ['cat', 'bonfire'].includes(site.kind)));
  rink.x -= 2.8;
  sled.z -= 6.2;
  anchors.move(1);
  for (const [kind, point] of [['skates', rink], ['sled', sled]]) {
    const positioned = anchors.sources.find(site => site.kind === kind).point;
    assert.notEqual(positioned, point);
    assert.deepEqual(positioned, point);
  }
});

test('six nearest sources including releases, no overlapping replacements on teleport', async check => {
  const { ctx, emit, nodes, advance, audio } = await boot(check);
  const village = new Object3D();
  village.name = 'village';
  const smoke = new InstancedMesh(new BoxGeometry(), undefined, 18);
  smoke.name = 'chimneys/steam';
  for (let index = 0; index < 18; index++) {
    const east = (index < 9 ? 0 : 60) + 9 - index % 9;
    smoke.setMatrixAt(index, new Matrix4().makeScale(3.74, 0, 3.74).setPosition(east, 9, 60));
  }
  village.add(smoke);
  ctx.scene.add(village);
  ctx.player = { active: true, position: new Vector3(0, 7.65, 60) };
  emit('story:phase', { phase: 'explore' });
  const live = () => nodes('source').filter(source => source.target.kind === 'spatial' &&
    (source.end ?? Infinity) > audio.currentTime);
  advance(.2);
  assert.deepEqual(live().map(source => source.target.position[0]), [1, 2, 3, 4, 5, 6]);
  ctx.player.position.x = 60;
  advance(.06);
  assert.equal(live().length, 6);
  assert(live().every(source => source.target.target.gain.points.at(-1).target === 0));
  advance(.12);
  assert.deepEqual(live().map(source => source.target.position[0]), [61, 62, 63, 64, 65, 66]);
  assert.equal(nodes('spatial').length, 6);
  assert.equal(new Set(live().map(source => source.buffer)).size, 1);
  ctx.player.active = false;
  advance(.1);
  advance(.1);
  assert.equal(live().length, 0);
});

function dispatch(type, target) {
  const event = new Event(type);
  Object.defineProperty(event, 'target', { value: target });
  document.dispatchEvent(event);
}

test('Santa: dialogue, pocket in flight, inventory fallback and cancellable lift-off', async check => {
  const { ctx, fire, emit, capture, advance, module } = await boot(check);
  emit('story:phase', { phase: 'explore' });
  globalThis.Element = class { closest(selector) { return selector === '.noel-talk[open] .noel-next'; } };
  check.after(() => { delete globalThis.Element; });
  const pocket = { hidden: true };
  document.querySelector = selector => selector === '.noel-pocket' ? pocket : null;
  assert.equal(capture(() => fire('santa')).length, 3);
  advance(.4);
  const next = () => dispatch('click', new Element());
  const second = capture(next);
  assert.equal(second.length, 2);
  advance(.4);
  assert.notEqual(capture(next)[0].playbackRate.value, second[0].playbackRate.value);
  pocket.hidden = false;
  const gift = capture(() => module.update());
  assert.deepEqual(gift.map(voice => voice.offset), [samples.air[0], samples.air[0], samples.page[0]]);
  advance(1.22);
  const receive = () => emit('inventory:add', { id: 'santa-moonlight' });
  assert.equal(capture(receive).length, 0);
  assert(capture(() => fire('sparkle')).length > 0);
  advance(2);
  const launch = new CustomEvent('sound:sfx', { cancelable: true, detail: { name: 'sleigh-bells' } });
  const bells = capture(() => assert.equal(ctx.bus.dispatchEvent(launch), false));
  assert.equal(bells.length, 10);
  assert(bells.at(-1).at - bells[0].at > 2.4);
  assert.equal(capture(() => fire('sleigh')).length, 0);
  assert.equal(capture(receive).length, 3);
});

test('attic: playing only, late decode, one loop, stall, replay, wrong close, end and exit', async check => {
  const { emit, nodes, resolve, advance, module } = await boot(check, 1, true);
  globalThis.HTMLVideoElement = class { closest(selector) { return selector === '.memories-view[data-projecting]'; } };
  check.after(() => { delete globalThis.HTMLVideoElement; });
  const film = new HTMLVideoElement();
  const rolls = () => nodes('source').filter(source => source.loop && source.loopEnd === 1);
  emit('story:phase', { phase: 'explore' });
  emit('world:enter', {});
  emit('memory:open', { index: 0, object: { name: 'attic-cinema' } });
  dispatch('playing', film);
  await resolve();
  const duck = nodes('gain').find(node => node.gain.points.at(-1)?.target === 10 ** (-6 / 20));
  assert(duck);
  advance(.5);
  dispatch('playing', film);
  dispatch('pause', new HTMLVideoElement());
  emit('memory:close', { index: 1 });
  assert.equal(rolls().length, 1);
  assert.equal(rolls()[0].end, undefined);
  dispatch('waiting', film);
  assert.equal(duck.gain.points.at(-1).target, 1);
  assert.equal(rolls()[0].end, .59);
  advance(.2);
  dispatch('playing', film);
  assert.equal(rolls()[0].buffer, rolls()[1].buffer);
  dispatch('ended', film);
  assert.equal(duck.gain.points.at(-1).target, 1);
  dispatch('playing', film);
  emit('world:exit', {});
  assert(rolls().every(source => Number.isFinite(source.end)));
  assert.equal(duck.gain.points.at(-1).target, 1);
  emit('memory:open', { index: 0 });
  dispatch('playing', Object.assign(new HTMLVideoElement(), { closest: () => null }));
  emit('memory:close', { index: 0 });
  module.dispose();
  dispatch('playing', film);
  assert.equal(rolls().length, 3);
});

test('dance: active pair or live pose, never an invitation or a repeated frame', async check => {
  const cast = new Object3D(), her = new Object3D(), him = new Object3D();
  cast.name = 'character'; her.name = 'her'; him.name = 'him';
  cast.add(her, him);
  const { ctx, emit, capture, module, audio } = await boot(check, 1, false, ctx => ctx.scene.add(cast));
  emit('story:phase', { phase: 'explore' });
  ctx.player = { active: true, position: new Vector3() };
  document.querySelector = selector => selector.includes('.qs-stop');
  const pair = active => emit('social:pair', { active, kind: 'dance' });
  assert.equal(capture(() => pair(false)).length, 0);
  him.rotation.y = Math.PI;
  him.position.x = .68;
  audio.currentTime = 1;
  const turn = capture(() => module.update());
  assert.equal(turn.length, 6);
  assert.equal(capture(() => pair(true)).length, 0);
  audio.currentTime = 4;
  assert.equal(capture(() => module.update()).length, 0);
  him.position.x = 1;
  audio.currentTime = 5;
  module.update();
  assert.equal(capture(() => pair(true)).length, 6);
});

async function skyBoot(check, tier, reduced = false) {
  let sky;
  const fixture = await boot(check, tier, false, async ctx => {
    globalThis.matchMedia = () => ({ matches: reduced });
    check.after(() => { delete globalThis.matchMedia; });
    check.mock.method(TextureLoader.prototype, 'load', (path, ready) => {
      const texture = new Texture();
      ready(texture);
      return texture;
    });
    ctx.uniforms.uTime = { value: 0 };
    ctx.uniforms.uReveal = { value: 1 };
    ctx.canvas = new EventTarget();
    ctx.canvas.width = 667;
    ctx.canvas.height = 375;
    ctx.camera.aspect = ctx.canvas.width / ctx.canvas.height;
    ctx.camera.updateProjectionMatrix();
    ctx.camera.position.set(0, 4, 16);
    ctx.camera.lookAt(0, 3, 0);
    ctx.camera.updateMatrixWorld();
    sky = await createSky(ctx);
    ctx.scene.add(sky.object);
    check.after(() => sky.dispose());
  });
  return { ...fixture, sky };
}

for (const tier of [0, 1, 2]) test('tier ' + tier + ': sound clock drives real aurora, one meteor shimmer', async check => {
  const { ctx, emit, beats, advance, sources, sky } = await skyBoot(check, tier);
  const aurora = ctx.scene.getObjectByName('Lụa cực quang').material.uniforms;
  const meteor = ctx.scene.getObjectByName('Chòm sao');
  const ticks = [];
  ctx.bus.addEventListener('sound:beat', () => ticks.push(aurora.beatAt.value));
  emit('story:phase', { phase: 'explore' });
  for (let frame = 1; frame <= 180; frame++) {
    ctx.uniforms.uTime.value = frame * .04;
    sky.update(.04, frame * .04);
    advance(.04);
    if (frame === 113) assert(meteor.visible && meteor.material.uniforms.meteor.value);
  }
  assert(!meteor.visible);
  assert.equal(ticks.length, 15);
  ticks.forEach((at, beat) => {
    assert(Math.abs(at - (.085 + beat * .5)) < .04);
    assert.equal(beats[beat].bpm, 120);
  });
  const air = sources().filter(source => source.offset === samples.air[0]);
  assert.equal(air.length, 1);
  const birth = meteor.material.uniforms.birth.value;
  assert(Math.abs(air[0].at - birth - .23) < .05);
  emit('sound:mute', { muted: true });
  advance(3);
  assert.equal(ticks.length, 15);
  emit('sound:mute', { muted: false });
  advance(1);
  assert.equal(ticks.length, 16);
  check.diagnostic('15 beats / 7.2 s, aurora ' + ticks[0] + ' to ' + ticks[14] + ', meteor air at ' + air[0].at.toFixed(2));
});

for (const reduced of [false, true]) test('667x375: real N7 sky through closing card, reduced=' + reduced, async check => {
  const warnings = check.mock.method(console, 'warn', () => {});
  const errors = check.mock.method(console, 'error', () => {});
  const { ctx, sky, emit, fire, advance, audio, sources, beats, capture } = await skyBoot(check, 1, reduced);
  const cues = [];
  ctx.bus.addEventListener('sound:cue', event => cues.push(event.detail.name));
  emit('ornament:tap', { object: new Object3D(), pitch: 880 });
  audio.currentTime = .1;
  emit('ornament:tap', { object: new Object3D(), pitch: 988 });
  const before = sources().length;
  emit('story:phase', { phase: 'finale' });
  assert.deepEqual(cues, ['finale']);
  assert.equal(capture(() => { emit('finale:heart', {}); fire('sparkle'); }).length, 0);
  const end = reduced ? 14 : 54;
  const stars = ctx.scene.getObjectByName('Chòm sao');
  for (let frame = 1; frame <= (end + 2) * 25; frame++) {
    ctx.uniforms.uTime.value = frame / 25;
    sky.update(.04);
    advance(.04);
    if (frame === (reduced ? 2 : 205)) assert(stars.visible);
  }
  const voices = sources().slice(before);
  const at = sample => voices.filter(source => source.offset === samples[sample][0]).map(source => Number((source.at - .1).toFixed(3)));
  assert.deepEqual(at('glass'), reduced ? [0, .32] : [8.2, 8.52]);
  assert.deepEqual(at('glock'), reduced ? [0, 4.2, 9, 11, 14.39, 14.97] : [8.2, 12.4, 35.5, 40.1, 51, 54.39, 54.97]);
  assert.equal(at('brush0').length, 0);
  assert.equal(beats.length, end * 2);
  assert(voices.every(voice => voice.at >= .1 && voice.end > voice.at && voice.playbackRate.value > 0));
  assert.equal(warnings.mock.callCount() + errors.mock.callCount(), 0);
  check.diagnostic(`${end}s + 2s: ${voices.length} voices, ${beats.length} beats, glock ${at('glock')}, 0 warnings/errors`);
});

test('N7 skip, replay and late decode follow scene time, leaving restores the theme', async check => {
  const { ctx, emit, audio, advance, resolve, capture, sources, nodes } = await boot(check, 1, true);
  const clock = ctx.uniforms.uTime = { value: 20 };
  const replay = () => { emit('sound:cue', { name: 'finale' }); emit('finale:heart', {}); };
  let card = false;
  document.querySelector = selector => selector.includes('noel-card') && card;
  emit('story:phase', { phase: 'finale' });
  replay();
  clock.value += 8.12;
  await resolve();
  assert.equal(sources().length, 1);
  assert.equal(sources()[0].offset, samples.glock[0]);
  assert(Math.abs(sources()[0].at - .08) < .001);
  card = true;
  assert.equal(capture(() => advance(.1)).length, 4);
  assert.equal(capture(() => advance(1)).length, 0);
  card = false;
  clock.value += 1;
  assert.equal(capture(replay).length, 5);
  assert.equal(capture(replay).length, 0);
  emit('sound:mute', { muted: true });
  clock.value += 8.2;
  assert.equal(capture(() => advance(.1)).length, 0);
  emit('sound:mute', { muted: false });
  clock.value += 4.2;
  assert(capture(() => advance(.1)).some(source => source.offset === samples.glock[0] && Math.abs(source.at - audio.currentTime) < .001));
  const theme = capture(() => emit('story:phase', { phase: 'explore' }));
  assert(nodes('gain').some(node => node.gain.points.at(-1)?.target === 2.14));
  assert(theme.some(voice => voice.offset === samples.piano69[0]));
});

test('Y4: riding host, joining guest, four hooves, wind and no stranded duck', async check => {
  const { emit, fire, audio, ctx, module, capture, nodes } = await boot(check);
  const ride = { open: true };
  document.querySelector = selector => selector === '.noel-ride[open]' && ride.open ? ride : null;
  emit('story:phase', { phase: 'explore' });
  const send = phase => emit('net:send', { action: 'sleigh', phase, id: 'test' });
  const launch = new CustomEvent('sound:sfx', { cancelable: true, detail: { name: 'sleigh-bells' } });
  assert.equal(capture(() => { assert(!ctx.bus.dispatchEvent(launch)); send('start'); }).length, 2);
  const duck = nodes('gain').find(node => node.gain.points.at(-1)?.target === .78);
  const breeze = nodes('source').find(source => source.loopStart === samples.wind[0]).playbackRate;
  assert(breeze.points.at(-1).target > 1.1);
  assert.equal(capture(() => { fire('step-snow'); fire('sleigh'); }).length, 0);
  const move = frames => capture(() => {
    for (let frame = 0; frame < frames; frame++) { audio.currentTime += .0625; module.update(); }
  });
  const gallop = move(16);
  assert.equal(gallop.filter(source => source.buffer.duration < .24).length, 4);
  assert(gallop.some(source => source.offset === samples.sleigh0[0]));
  emit('sound:mute', { muted: true });
  assert.equal(move(16).length, 0);
  emit('sound:mute', { muted: false });
  send('exit');
  assert.equal(move(16).length, 0);
  assert.equal(duck.gain.points.at(-1).target, 1);
  assert.equal(breeze.points.at(-1).target, breeze.value);
  fire('sleigh-bells');
  assert(move(16).length >= 4);
  ride.open = false;
  assert.equal(move(16).length, 0);
  assert.equal(duck.gain.points.at(-1).target, 1);
  send('start');
  const journey = move(76 * 16);
  const hooves = journey.filter(source => source.buffer.duration < .24);
  assert(hooves.length >= 300 && hooves.length <= 308);
  assert.equal(new Set(hooves.map(source => source.buffer)).size, 1);
  assert.equal(move(16).length, 0);
  assert.equal(duck.gain.points.at(-1).target, 1);
  check.diagnostic(`76s: ${hooves.length} hoof impacts sharing one buffer, ${journey.length - hooves.length} bell strikes`);
});

test('X4: mounted wings, wind rates, roof contact only when landed', async check => {
  const { ctx, emit, capture, audio, nodes } = await boot(check);
  const cast = new Object3D(), actor = new Object3D(), mount = new Object3D();
  cast.name = 'character'; actor.name = 'him'; cast.add(actor); actor.add(mount); ctx.scene.add(cast);
  ctx.player = { active: true, position: new Vector3(3, 9, 1), anim: 'air' };
  emit('story:phase', { phase: 'explore' });
  const wind = nodes('source').find(source => source.loopStart === samples.wind[0]).playbackRate;
  const speeds = new Set();
  for (const [kind, accent] of Object.entries({ ice: 'glass', gold: 'page', silk: 'strings67' })) {
    mount.name = 'wardrobe:' + kind;
    const open = () => emit('wings:open', { character: 'him', position: ctx.player.position });
    const voices = capture(open);
    assert(voices.some(source => source.offset === samples[accent][0]));
    assert.equal(capture(open).length, 0);
    speeds.add(wind.points.at(-1).target);
    audio.currentTime += 1;
    ctx.player.anim = kind === 'ice' ? 'air' : 'land';
    if (kind === 'silk') ctx.player.position.y = 0;
    const landing = capture(() => emit('wings:close', { character: 'him' }));
    assert.equal(landing.length, kind === 'gold' ? 3 : 0);
    assert.equal(wind.points.at(-1).target, wind.value);
  }
  assert.equal(speeds.size, 3);
});

test('Q9: live duet classes and pose, step by distance, gift sparkle only once, kiss and hush', async check => {
  const { ctx, emit, capture, audio, fire, nodes, module } = await boot(check);
  const cast = new Object3D(), her = new Object3D();
  cast.name = 'character'; her.name = 'her'; cast.add(her); ctx.scene.add(cast);
  ctx.player = { active: true, position: new Vector3() };
  emit('story:phase', { phase: 'explore' });
  const classes = new Set(['qs-duet', 'qs-ride']);
  document.querySelector = selector => selector === '.qs' ? { classList: { contains: name => classes.has(name) } } : null;
  function move(seconds) { return capture(() => { audio.currentTime += seconds; module.update(); }); }
  move(.1);
  assert.equal(capture(() => fire('step-snow')).length, 0);
  assert.equal(move(.76).length, 0);
  ctx.player.position.x += .39;
  assert.equal(move(.27).length, 3);
  assert.equal(move(.6).length, 0);
  classes.delete('qs-ride'); classes.add('qs-gift');
  move(.1);
  assert.equal(move(2.45).length, 0);
  assert.equal(move(.07).length, 3);
  move(.32);
  const gift = capture(() => fire('sparkle'));
  assert.equal(gift.length, 5);
  assert.equal(gift.at(-1).offset, samples.glock[0]);
  assert(Math.abs(gift.at(-1).at - audio.currentTime - .72) < 1e-5);
  assert.equal(capture(() => fire('sparkle')).length, 0);
  classes.delete('qs-gift');
  move(.1);
  assert.equal(move(1.76).length, 0);
  assert.deepEqual(move(.08).map(source => source.offset), [samples.celesta[0], samples.glock[0]]);
  her.rotateX(-Math.PI / 2);
  move(.1);
  const hush = nodes('gain').find(node => node.gain.points.at(-1)?.target === .38);
  assert(hush);
  assert.equal(move(.91).length, 3);
  assert.equal(capture(() => fire('firework')).length, 0);
  classes.clear();
  move(.1);
  assert.equal(hush.gain.points.at(-1).target, 1);
});

test('room volume is read before first gesture and survives mute, duck and replay', async check => {
  const { emit, nodes } = await boot(check, 1, false, () => {
    globalThis.location = { href: 'https://example.invalid/gift/?r=private' };
    globalThis.localStorage = { getItem: key => key === 'gift:visit:1:/gift/?r=private' ? '{"volume":0.35,"muted":true}' : null };
    check.after(() => { delete globalThis.location; delete globalThis.localStorage; });
  });
  const master = nodes('compressor')[0].inputs[0].gain;
  assert.equal(master.value, 0);
  emit('story:phase', { phase: 'explore' });
  emit('sound:mute', { muted: false });
  emit('memory:open', { index: 0 });
  emit('sound:cue', { name: 'finale' });
  emit('sound:mute', { muted: true });
  emit('sound:mute', { muted: false });
  assert.deepEqual(master.points.map(point => point.target), [.82 * .35, 0, .82 * .35]);
});
