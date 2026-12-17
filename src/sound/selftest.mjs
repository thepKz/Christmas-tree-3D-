import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { BAR, BARS, LETTER_BARS, MUSIC_LEVEL, score, span } from './score.ts';

const file = 'public/sound/winter.mp3';
const samples = JSON.parse(readFileSync(new URL('./samples.json', import.meta.url)));
const rate = 32000;
const size = statSync(file).size;
assert(size <= 1_500_000);
const probe = execFileSync('ffprobe', ['-v', 'error', '-f', 'lavfi', '-i',
  `amovie=${file},asetpts=PTS-STARTPTS,asetnsamples=n=320:p=0,astats=metadata=1:reset=1`,
  '-show_frames', '-show_entries', 'frame=pts_time:frame_tags=lavfi.astats.Overall.Peak_level', '-of', 'csv=p=0'], { encoding: 'utf8' });
const frames = probe.trim().split(/\r?\n/).map(row => row.split(',').map(value => value === '-inf' ? -Infinity : Number(value)));
const bytes = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(rate), '-'], { maxBuffer: 16e6 });
const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
let end = 0;
for (const [sample, [offset, length]] of Object.entries(samples)) {
  assert(offset >= end && offset + length <= pcm.length / rate, sample);
  end = offset + length;
  const region = frames.filter(([time]) => time >= offset && time < end);
  const peak = Math.max(...region.map(([, level]) => level));
  assert(Math.abs(region.length / 100 - length) <= .011 && peak > -10 && peak < 0, sample);
  console.log(`${sample}: ${length}s ${peak.toFixed(2)} dBFS`);
}
console.log(`${Object.keys(samples).length} samples, ${size} bytes, ${pcm.length / rate}s mono`);

function measure(tier, letter) {
  const bars = letter ? LETTER_BARS : BARS;
  const seconds = BAR * bars;
  const mix = new Float32Array(seconds * rate * 2);
  const stops = [];
  let voices = 0, count = 0;
  for (let bar = 0; bar < bars; bar++) {
    const hits = score(bar, letter, tier);
    assert.deepEqual(hits, score(bar + bars, letter, tier));
    for (const hit of hits) {
      const at = BAR * bar + hit.at;
      const [offset, length] = samples[hit.sample];
      const { duration, release } = span(hit, length);
      const angle = (hit.pan + 1) * Math.PI / 4;
      stops.push(at + duration);
      voices = Math.max(voices, stops.filter(stop => stop > at).length);
      count++;
      for (let frame = 0; frame < duration * rate; frame++) {
        const time = frame / rate;
        const envelope = Math.min(1, time / .002, (duration - time) / release);
        const cursor = offset * rate + frame * hit.rate;
        const base = Math.floor(cursor);
        const value = pcm[base] + (cursor - base) * (pcm[base + 1] - pcm[base]);
        const signal = value * envelope * hit.level * MUSIC_LEVEL;
        const target = 2 * ((Math.round(at * rate) + frame) % (seconds * rate));
        mix[target] += signal * Math.cos(angle);
        mix[target + 1] += signal * Math.sin(angle);
      }
    }
  }
  const result = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-f', 'f32le', '-ar', String(rate), '-ac', '2', '-i', '-',
    '-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], { input: mix, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const integrated = Number(result.stderr.match(/I:\s+([\d.-]+) LUFS/)?.[1]);
  const peak = Number(result.stderr.match(/Peak:\s+([\d.-]+) dBFS/)?.[1]);
  console.log(`dry ${letter ? 'letter' : 'medley'} tier ${tier}: ${seconds}s, ${count} notes, max ${voices} voices, ${integrated} LUFS, ${peak} dBTP`);
  return { integrated, peak, voices };
}

const themes = [0, 1, 2].map(tier => measure(tier, false));
const tender = measure(1, true);
assert(BAR * BARS >= 120 && BAR * BARS <= 180);
assert(themes.every(({ integrated, peak, voices }) => Math.abs(integrated + 16) <= 1 && peak < 0 && voices <= 24));
assert(tender.integrated < themes[1].integrated - 3);
