import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { Object3D, PerspectiveCamera, Scene, Vector3 } from 'three';
import { createSound, decode, NodeOfflineContext } from './offline.mjs';
import samples from './samples.json' with { type: 'json' };

const pcm = decode();
const names = new Set();
for (const file of readdirSync('src', { recursive: true })) {
  if (!file.endsWith('.ts')) continue;
  const source = readFileSync('src/' + file, 'utf8');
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

async function boot(check, tier = 1, defer = false) {
  const bus = new EventTarget(), scene = new Scene(), camera = new PerspectiveCamera(54, 1.5);
  const sleigh = new Object3D();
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
  const { audio, capture, fire, nodes } = await boot(check, tier);
  assert.equal(names.size, 11);
  for (const name of names) {
    audio.currentTime += 3;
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
  assert.equal(nodes('source').filter(source => source.loop).length, 3);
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
  const walls = nodes('filter').at(-1);
  assert.equal(walls.frequency.points.at(-1).target, 1550);
  assert.deepEqual(nodes('spatial')[0].position, anchor.position.toArray());
  const wood = capture(stride);
  assert.equal(wood.length, 1);
  assert.equal(wood[0].buffer.duration, .3);
  assert.equal(capture(() => { emit('wings:open', {}); fire('firework'); }).length, 0);
  advance(.77);
  assert.equal(capture(() => emit('world:exit', {})).length, 3);
  assert(walls.frequency.points.at(-1).target > 10000);
  assert.equal(capture(() => emit('wings:open', {})).length, 3);
  assert.equal(capture(stride).length, 0);
  emit('wings:close', {});
  assert.equal(capture(stride).length, 1);
  assert.equal(capture(() => {
    emit('vfx:cue', { kind: 'hug' });
    emit('net:emote', { emote: 'hug' });
  }).length, 3);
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
  assert.equal(capture(() => emit('story:phase', { phase: 'finale' })).length, 18);
  assert.equal(capture(() => emit('finale:heart', {})).length, 0);
});

test('deferred decode restores indoor mute, resumes, suspends and releases all listeners', async check => {
  const { audio, emit, resolve, nodes, sources, advance, module, fire } = await boot(check, 0, true);
  emit('story:phase', { phase: 'explore' });
  emit('world:enter', {});
  emit('sound:mute', { muted: true });
  await resolve();
  assert.equal(nodes('filter').at(-1).frequency.points.at(-1).target, 1550);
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
