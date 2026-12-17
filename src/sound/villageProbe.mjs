import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { Group, PerspectiveCamera, Scene, Vector3 } from 'three';
import { decode, NodeOfflineContext } from './offline.mjs';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (/^\.\/\w+$/.test(specifier)) specifier += '.ts';
    return next(specifier, context);
  },
});
const { layout, groundHeight } = await import('../village/layout.ts');
const { festival } = await import('../village/festival.ts');
const { villageAnchors } = await import('./village.ts');
const { mixer } = await import('./mixer.ts');
const { spatial } = await import('./spatial.ts');
hooks.deregister();

function nodes(file) {
  const bytes = readFileSync('public/models/village/' + file + '.glb');
  return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12))).nodes;
}

export function neighbourhood(tier) {
  const sites = layout(tier);
  const anchors = new Map();
  const houses = nodes('houses');
  for (const house of houses.filter(node => /^house_0[1-8]$/.test(node.name))) {
    const smoke = house.children.map(index => houses[index]).filter(node => node.name.startsWith('smoke_'));
    anchors.set(house.name, new Map(smoke.map(node => [node.name, new Vector3(...node.translation)])));
  }
  const village = new Group();
  village.name = 'village';
  const lights = festival(tier, sites, anchors, { flame: tier > 0 });
  village.add(...(lights.meshes ?? lights));
  const home = sites.find(site => site.kind === 'house_01');
  const room = new Group(), hearth = new Group(), sparks = new Group();
  const interior = nodes('interior_01');
  const location = name => new Vector3(...interior.find(node => node.name === name).translation);
  room.position.copy(home.center);
  room.rotation.y = Math.round(home.yaw / (Math.PI / 2)) * Math.PI / 2;
  hearth.position.copy(location('fire_hearth'));
  sparks.name = 'hearth-sparks';
  hearth.add(sparks);
  room.add(hearth);
  const spawn = room.localToWorld(location('spawn_in'));
  return { village, room, spawn };
}

function measure(output) {
  const stereo = new Float32Array(output.length * 2);
  for (const side of [0, 1]) {
    const pcm = output.getChannelData(side);
    for (let index = 0; index < pcm.length; index++) stereo[2 * index + side] = pcm[index];
  }
  const stats = execFileSync('ffmpeg', ['-v', 'error', '-f', 'f32le', '-ar', String(output.sampleRate), '-ac', '2',
    '-i', '-', '-af', 'ebur128=peak=true:metadata=1,ametadata=print:file=-', '-f', 'null', '-'],
  { input: Buffer.from(stereo.buffer), encoding: 'utf8' });
  const integrated = Number([...stats.matchAll(/lavfi.r128.I=([.0-9-]+)/g)].at(-1)[1]);
  const peak = Number([...stats.matchAll(/lavfi.r128.true_peak=([.0-9-]+)/g)].at(-1)[1]);
  assert(integrated > -70 && integrated < -26 && peak < .5, JSON.stringify({ integrated, peak }));
  return [integrated.toFixed(1), (20 * Math.log10(peak)).toFixed(1)];
}

async function probe() {
  const pcm = decode();
  const { village, room, spawn } = neighbourhood(1);
  const { sources, move } = villageAnchors(village, 1);
  const at = name => sources.find(site => site.kind === name).point;
  const ground = (east, south) => new Vector3(east, groundHeight(east, south), south);
  const spots = [
    ['rink', ground(30.9, -16.7), 8.6, ['bonfire', 'skates']],
    ['church', ground(-2.1, -28.8), 0, ['choir', 'robins']],
    ['sill', ground(at('cat').x - .4, at('cat').z - 1), 0, ['cat']],
    ['sled', ground(26.2, 33.1), 2.5, ['sled']],
    ['roof', at('chimney').clone().add(new Vector3(-1, -1.6, .5)), 0, ['chimney']],
    ['room', spawn, 0, ['fireplace', 'chimney']],
  ];
  for (const [name, position, time, expected] of spots) {
    let seed = 172612;
    Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
    const scene = new Scene();
    scene.add(village);
    if (name === 'room') scene.add(room);
    const ctx = { scene, camera: new PerspectiveCamera(54, 667 / 375), quality: { tier: 1 },
      uniforms: { uWind: { value: .5 } }, player: { active: true, position } };
    const audio = new NodeOfflineContext(2, 8 * 24000, 24000);
    const bank = audio.createBuffer(1, pcm.length, 32000);
    bank.getChannelData(0).set(pcm);
    const mix = mixer(audio, bank, 1, false, 1);
    mix.ambience.gain.setTargetAtTime(1, 0, .28);
    const street = spatial(ctx, audio, bank, mix, () => ({ first: 0, start: .085 }));
    audio.listener.setPosition(position.x, position.y + 1.35, position.z);
    street.interior(name === 'room');
    street.update(true, time);
    move(time, position);
    const voices = audio.nodes.filter(node => node.kind === 'spatial' && node.inputs.length);
    const fire = room.getObjectByName('hearth-sparks').parent.getWorldPosition(new Vector3());
    const names = voices.map(node => {
      const point = new Vector3(...node.position);
      if (name === 'room' && fire.equals(point)) return 'fireplace';
      return sources.find(site => site.point.equals(point)).kind;
    });
    assert(voices.length <= 6 && expected.every(kind => names.includes(kind)), name);
    const output = await audio.startRendering();
    console.log([name, position.toArray().map(coord => coord.toFixed(2)).join(', '), time, voices.length,
      names.join(', '), ...measure(output)].join(' | '));
  }
}

if (import.meta.main) await probe();
