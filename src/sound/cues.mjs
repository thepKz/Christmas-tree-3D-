import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { decode, NodeOfflineContext, performanceFor } from './offline.mjs';

const round4 = process.argv.includes('--round4');
const directory = round4 ? 'assets-src/I-sound/round4' : 'lanes/I-sound/cues';
const pcm = decode();
const OfflineAudioContext = globalThis.OfflineAudioContext ?? NodeOfflineContext;
const rate = 22050;
const durations = round4 ? {
  finale: 57, 'finale-reduced': 17, ride: 9, 'wing-ice': 1.8, 'wing-gold': 1.8, 'wing-silk': 1.8,
  'glide-wind': 3.2, roof: 1.2, carry: 3.4, 'gift-box': 2.8, stars: 3.5, kiss: 2.1,
} : {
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
  const camera = new PerspectiveCamera(54, round4 ? 667 / 375 : 1.5);
  const scene = new Scene();
  const ctx = { camera, scene, quality: { tier: 1 }, uniforms: { uWind: { value: .6 } }, emit() {} };
  if (round4) globalThis.matchMedia = () => ({ matches: name === 'finale-reduced' });
  const player = performanceFor(ctx, audio, bank, false);
  const point = new Vector3(.5, 3, -5);
  if (round4) {
    const finale = name.startsWith('finale');
    ctx.player = { active: true, position: new Vector3() };
    camera.position.y = 10;
    if (!finale) player.enter('explore');
    audio.state = 'running';
    if (finale) player.enter('finale');
    else if (name === 'ride') player.ride(true);
    else if (name.startsWith('wing-')) player.glide(true, name.slice(5));
    else if (name === 'glide-wind' || name === 'roof') {
      player.mute(true);
      player.glide(true);
      player.mute(false);
      if (name === 'roof') player.glide(false, undefined, true);
    } else player.duet(name === 'gift-box' ? 'gift' : name);
    const lead = { kiss: 1.8, stars: .86, 'gift-box': 2.5 }[name] ?? 0;
    for (let frame = 1; frame < (seconds + lead) * 25; frame++) {
      audio.currentTime = frame / 25;
      if (finale) player.schedule();
      if (name === 'carry') ctx.player.position.x += 1.42 / 25;
      if (name === 'gift-box' && frame === 71) player.cue('sparkle');
      player.update();
    }
    if (lead) {
      const first = Math.round(lead * rate);
      audio.length += first;
      const output = await audio.startRendering();
      return wav({ length: output.length - first, getChannelData: side => output.getChannelData(side).subarray(first) });
    }
  } else if (name === 'tree-touch') player.touch({ point, strength: 1 });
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

function loudness(bytes, start, end) {
  const trim = start === undefined ? '' : `atrim=start=${start}:end=${end},`;
  const result = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', '-', '-af',
    trim + 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], { input: bytes, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const integrated = Number(result.stderr.match(/I:\s+([\d.-]+) LUFS/)?.[1]);
  const peak = Number(result.stderr.match(/Peak:\s+([\d.-]+) dBFS/)?.[1]);
  assert(integrated > -70 && peak < 0, result.stderr);
  return [integrated, peak];
}

mkdirSync(directory, { recursive: true });
console.log(OfflineAudioContext.name, rate, 'Hz stereo PCM16');
const random = Math.random;
try {
  for (const [name, seconds] of Object.entries(durations)) {
    const selected = process.argv.slice(2).filter(arg => arg !== '--round4');
    if (selected.length && !selected.includes(name)) continue;
    const { bytes, peak, rms } = await render(name, seconds);
    writeFileSync(directory + '/' + name + '.wav', bytes);
    console.log('| ' + [name, seconds, peak, rms, ...(round4 ? loudness(bytes) : [])].join(' | ') + ' |');
    if (name === 'finale') {
      for (const [part, start, end] of [['heart', 8.2, 12.4], ['couple', 15, 22.5], ['moon', 35.5, 40.1], ['card', 54, 57]]) {
        console.log(part, start, end, ...loudness(bytes, start, end));
      }
    }
  }
} finally {
  Math.random = random;
  if (round4) delete globalThis.matchMedia;
}
