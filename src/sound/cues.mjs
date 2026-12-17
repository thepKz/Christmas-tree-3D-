import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { decode, NodeOfflineContext, performanceFor } from './offline.mjs';

const directory = 'lanes/I-sound/cues';
const pcm = decode();
const OfflineAudioContext = globalThis.OfflineAudioContext ?? NodeOfflineContext;
const rate = 22050;
const durations = {
  seal: .7, paper: 1.2, page: .83, tick: .45, tink: 1.94, 'lights-on': 4.07, sparkle: 2.42,
  heart: 4.52, 'heart-finale': 4.52, 'tree-touch': 1.94, ornament: 1.91, step: .94,
  'step-snow': .78, 'step-wood': .71, jump: .93, santa: 1.82, firework: 2.04, fire: 1.32,
  door: 1.46, train: 1.37, wing: 1.18, glide: 2.56, hug: 2.68, sleigh: 2.84, night: 3, hearth: 3,
  carol: 4.82, dialogue: .68, gift: 1.53, 'sleigh-bells': 3.72, 'shooting-star': 3.25, dance: 2.88, projector: 3,
};

function wav(samples) {
  const bytes = Buffer.alloc(44 + samples.length * 4);
  bytes.write('RIFF');
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(2, 22);
  bytes.writeUInt32LE(rate, 24);
  bytes.writeUInt32LE(rate * 4, 28);
  bytes.writeUInt16LE(4, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(bytes.length - 44, 40);
  let peak = 0, power = 0;
  for (let side = 0; side < 2; side++) {
    const channel = samples.getChannelData(side);
    for (let frame = 0; frame < channel.length; frame++) {
      const fade = Math.min(1, (channel.length - 1 - frame) / (rate * .08));
      const value = Math.round(channel[frame] * fade * 32767);
      bytes.writeInt16LE(value, 44 + frame * 4 + side * 2);
      peak = Math.max(peak, Math.abs(value));
      power += value ** 2;
    }
  }
  const rms = Math.sqrt(power / (2 * samples.length));
  assert(peak < 29000 && rms > 4, 'clipped or empty output');
  const db = magnitude => (20 * Math.log10(magnitude / 32768)).toFixed(2);
  return { bytes, peak: db(peak), rms: db(rms) };
}

async function render(name, seconds) {
  let seed = 24122026;
  Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
  const audio = new OfflineAudioContext(2, Math.round(rate * seconds), rate);
  const bank = audio.createBuffer(1, pcm.length, 32000);
  bank.getChannelData(0).set(pcm);
  const camera = new PerspectiveCamera(54, 1.5);
  const scene = new Scene();
  const ctx = { camera, scene, quality: { tier: 1 }, uniforms: { uWind: { value: .6 } } };
  const player = performanceFor(ctx, audio, bank, false);
  const point = new Vector3(.5, 3, -5);
  if (name === 'tree-touch') player.touch({ point, strength: 1 });
  else if (name === 'ornament') {
    scene.position.copy(point);
    player.ornament(scene, 880);
  } else if (['night', 'glide', 'hearth'].includes(name)) {
    player.enter('explore');
    if (name === 'glide') player.glide(true);
    if (name === 'hearth') {
      const sparks = new Scene();
      sparks.name = 'hearth-sparks';
      scene.add(sparks);
      scene.position.set(.55, -.75, -1.22);
      player.interior(true);
    }
  } else if (['carol', 'hug', 'dance', 'shooting-star'].includes(name)) {
    player.enter('explore');
    if (name === 'carol') player.carol(new Vector3(-1.2, 0, -2.2));
    else player.cue(name);
  } else if (name === 'projector') player.video(true, true);
  else if (name === 'sleigh') {
    player.cue('sleigh', 0, -.67);
    player.cue('sleigh', 1.32, .64);
  } else player.cue(name);
  return wav(await audio.startRendering());
}

mkdirSync(directory, { recursive: true });
console.log(OfflineAudioContext.name, rate, 'Hz stereo PCM16');
const random = Math.random;
try {
  for (const [name, seconds] of Object.entries(durations)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue;
    const { bytes, peak, rms } = await render(name, seconds);
    writeFileSync(directory + '/' + name + '.wav', bytes);
    console.log('| ' + [name, seconds, peak, rms].join(' | ') + ' |');
  }
} finally {
  Math.random = random;
}
