import { MathUtils, Vector3, type Object3D } from 'three';
import type { BusEvents, Ctx } from '../types';
import { mixer } from './mixer';
import { BAR, motif, note, score, type Hit, type Sample } from './score';

export type Phase = BusEvents['story:phase']['phase'];

export function performanceFor(ctx: Ctx, audio: AudioContext, bank: AudioBuffer, muted: boolean) {
  const { camera, quality, uniforms } = ctx;
  const mix = mixer(audio, bank, quality.tier, muted);
  const scratch = new Vector3();
  const position = new Vector3();
  const forward = new Vector3();
  const up = new Vector3();
  const recalled: number[] = [];
  const last = new Map<string, number>();
  let phase: Phase = 'intro';
  let nextBell = 0, steps = 0, travel = 0, lastFrame = 0;
  let bar = 0, downbeat = 0, index = 0;
  let reading = false;
  let hits: Hit[] = [];

  mix.cabin.setPosition(camera.aspect < .8 ? 5.5 : 8.6, 1, -21);

  function allow(name: string, spacing: number) {
    if (audio.currentTime - (last.get(name) ?? -Infinity) < spacing) return false;
    last.set(name, audio.currentTime);
    return true;
  }

  function effect(sample: Sample, level: number, at = 0, pan = 0, rate = 1, bus: AudioNode = mix.room) {
    mix.play(bus, { sample, at, pan, level, rate, gate: 10 }, audio.currentTime);
  }

  function ornament(object: Object3D, pitch: number) {
    if (!Number.isFinite(pitch) || pitch <= 0 || !allow('ornament', .065)) return;
    const local = camera.worldToLocal(object.getWorldPosition(scratch));
    const halfWidth = Math.max(.1, -local.z * camera.aspect * Math.tan(camera.fov * Math.PI / 360));
    const rate = MathUtils.clamp(pitch / 784, .25, 4);
    if (recalled.length < 2) recalled.push(rate);
    effect('glass', .235, 0, MathUtils.clamp(local.x / halfWidth, -.8, .8), rate);
  }

  function heart() {
    if (!allow('heart', 4)) return;
    const now = audio.currentTime;
    recalled.forEach((rate, order) => effect('glass', .14, order * .32, order ? .7 : -.7, rate));
    for (const [voice, midi] of [57, 61, 66, 67].entries()) {
      mix.play(mix.room, note('strings', midi, 0, .134, voice * .34 - .51, 2.29), now);
    }
    motif.forEach((midi, order) => {
      mix.play(mix.chimes, note('celesta', midi + 12, .58 + order * .34, .125, .48 - .12 * order), now);
    });
    for (const [voice, midi] of [50, 57, 62, 66, 71, 76].entries()) {
      mix.play(mix.room, note('felt', midi, 2.12 + voice * .027, .149, (voice - 2) * .16, 2.1), now);
    }
    effect('air', .094, 1.66, 0, .86);
    mix.play(mix.chimes, note('glock', 86, 2.19, .096, 0), now);
  }

  function cue(name: string, delay = 0) {
    switch (name) {
      case 'seal':
        if (allow(name, .4)) effect('seal', .28, delay, -.06);
        break;
      case 'paper':
      case 'page':
        if (allow(name, .24)) effect(name, .197, delay, .09, .95 + Math.random() * .1);
        break;
      case 'tick':
        if (allow(name, .065)) effect('tick', .072, delay);
        break;
      case 'tink':
        if (allow(name, .1)) effect('glass', .21, delay);
        break;
      case 'lights-on':
      case 'sparkle': {
        const lights = name === 'lights-on';
        if (!allow(name, lights ? 2.4 : .64)) return;
        const notes = lights ? [74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98] : [78, 81, 86, 83, 90];
        const start = audio.currentTime + delay;
        if (!lights) effect('air', .148, delay, -.26);
        notes.forEach((midi, order) => {
          const at = lights ? order * .22 : .31 + order * .071;
          const pan = lights ? Math.sin(order * 1.5) * .46 : -.45 + order * .225;
          const accent = order === notes.length - 1;
          mix.play(mix.chimes, note(accent ? 'glock' : 'celesta', midi, at, accent ? .076 : .054, pan, accent ? 1.4 : .58), start);
        });
        break;
      }
      case 'heart':
      case 'heart-finale':
        heart();
        break;
      case 'step':
        if (allow('step', .375)) {
          effect(`step${steps % 3}` as Sample, .132, delay, steps % 2 ? .22 : -.2, .9 + Math.random() * .2);
          if (steps % 4 === 0 && quality.tier > 0) effect('step2', .074, delay + .17, .37, 1.13);
          steps++;
        }
    }
  }

  function schedule() {
    if (phase === 'intro' || audio.state !== 'running') return;
    const now = audio.currentTime;
    const horizon = now + .15;
    while (downbeat <= horizon) {
      if (!hits.length) {
        if (reading !== (phase === 'letter')) {
          reading = phase === 'letter';
          bar = reading ? 0 : 4;
        }
        hits = score(bar, reading, quality.tier);
        index = 0;
      }
      while (index < hits.length && downbeat + hits[index].at <= horizon) {
        const hit = hits[index++];
        if (downbeat + hit.at > now - .04) mix.play(mix.music, hit, downbeat);
      }
      if (index < hits.length) break;
      bar++;
      downbeat += BAR;
      hits = [];
    }
    if (now >= nextBell && phase !== 'letter' && phase !== 'finale') {
      effect('church', .082, 0, -.54, 1, mix.chimes);
      effect('church', .054, 2.7, -.49, 4 / 3, mix.chimes);
      nextBell = now + 47 + Math.random() * 36;
    }
  }

  function enter(next: Phase) {
    if (next === phase) return;
    const fresh = phase === 'intro' || next === 'reveal';
    phase = next;
    const now = audio.currentTime;
    mix.ambience.gain.setTargetAtTime(next === 'intro' ? 0 : next === 'letter' ? .38 : 1, now, .28);
    if (next === 'intro') {
      mix.fadeMusic(0);
      recalled.length = 0;
      last.clear();
      return;
    }
    if (fresh || next === 'finale') {
      hits = [];
      reading = false;
      bar = next === 'finale' ? 4 : 0;
      downbeat = now + (next === 'finale' ? 2.2 : .085);
      nextBell = now + 8.7;
      camera.getWorldPosition(position);
      travel = steps = 0;
    }
    if (next === 'finale') {
      heart();
      mix.fadeMusic(0, 2.04);
    } else {
      if (fresh) mix.fadeMusic(1);
      if (next === 'letter') cue('paper');
      if (next === 'reveal') {
        cue('seal');
        cue('paper', .125);
        cue('lights-on', .17);
      }
    }
    schedule();
  }

  function update() {
    const now = audio.currentTime;
    const elapsed = now - lastFrame;
    if (phase === 'intro' || elapsed < .055 || audio.state !== 'running') return;
    lastFrame = now;
    camera.getWorldPosition(scratch);
    const moved = Math.hypot(scratch.x - position.x, scratch.z - position.z);
    position.copy(scratch);
    camera.getWorldDirection(forward);
    up.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    audio.listener.setPosition(position.x, position.y, position.z);
    audio.listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    mix.breeze.gain.setTargetAtTime(.06 + .056 * uniforms.uWind.value, now, .45);
    if ((phase === 'reveal' || phase === 'explore') && moved / elapsed > .42) {
      travel += moved;
      if (travel >= .55) {
        cue('step');
        travel = 0;
      }
    } else travel = 0;
  }

  const timer = window.setInterval(schedule, 40);
  return { enter, cue, ornament, update, mute: mix.mute, video: mix.video, dispose: () => clearInterval(timer) };
}
