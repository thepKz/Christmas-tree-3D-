import { MathUtils, Vector3, type Object3D } from 'three';
import type { BusEvents, Ctx } from '../types';
import { mixer } from './mixer';
import { BAR, motif, note, score, type Hit, type Sample } from './score';

export type Phase = BusEvents['story:phase']['phase'];

export function performanceFor(ctx: Ctx, audio: BaseAudioContext, bank: AudioBuffer, muted: boolean) {
  const { camera, quality, uniforms } = ctx;
  const mix = mixer(audio, bank, quality.tier, muted);
  const scratch = new Vector3();
  const position = new Vector3();
  const forward = new Vector3();
  const up = new Vector3();
  const recalled: number[] = [];
  const last = new Map<string, number>();
  const sleigh = ctx.scene.getObjectByName('Chuyến xe qua trăng');
  let phase: Phase = 'intro';
  let nextBell = 0, steps = 0, travel = 0, lastFrame = 0;
  let inside = false, flying = false, shots = 0;
  let clockStart = 0, clockBar = 0, lastBeat = -1;
  let bar = 0, downbeat = 0, index = 0;
  let reading = false;
  let hits: Hit[] = [];

  function interior(value: boolean) {
    inside = value;
    travel = 0;
    glide(false);
    const anchor = inside && ctx.scene.getObjectByName('hearth-sparks')?.parent;
    if (anchor) anchor.getWorldPosition(scratch);
    else scratch.set(MathUtils.lerp(-4.08, 1.8, MathUtils.smoothstep(camera.aspect, .52, 1.34)), 1, -21);
    mix.cabin.setPosition(scratch.x, scratch.y, scratch.z);
    mix.interior(inside, !!anchor);
  }
  interior(false);

  function wind() {
    const gust = .06 + .056 * uniforms.uWind.value;
    mix.breeze.gain.setTargetAtTime(flying ? .29 + gust : gust, audio.currentTime, flying ? .12 : .23);
  }

  function glide(open: boolean) {
    if (open === flying || (open && inside)) return;
    flying = open;
    mix.flight(open);
    wind();
    if (open) cue('wing');
  }

  function allow(name: string, spacing: number, at = audio.currentTime) {
    if (at - (last.get(name) ?? -Infinity) < spacing) return false;
    last.set(name, at);
    return true;
  }

  function effect(sample: Sample, level: number, at = 0, pan = 0, rate = 1, bus: AudioNode = mix.room) {
    mix.play(bus, { sample, at, pan, level, rate, gate: 10 }, audio.currentTime);
  }

  function panAt(point: Vector3) {
    const local = camera.worldToLocal(scratch.copy(point));
    const halfWidth = Math.max(.1, -local.z * camera.aspect * Math.tan(camera.fov * Math.PI / 360));
    return MathUtils.clamp(local.x / halfWidth, -.8, .8);
  }

  function touch({ point, strength }: BusEvents['tree:touch']) {
    if (muted || !(strength > 0) || !allow('touch', .1)) return;
    const midi = [78, 81, 83, 86, 90][MathUtils.clamp(Math.floor(point.y * .55), 0, 4)];
    mix.play(mix.chimes, note('celesta', midi, .045, .156 * Math.min(strength, 1), panAt(point)), audio.currentTime);
  }

  function ornament(object: Object3D, pitch: number) {
    if (muted || !Number.isFinite(pitch) || pitch <= 0 || !allow('ornament', .065)) return;
    const rate = MathUtils.clamp(pitch / 784, .25, 4);
    if (recalled.length < 2) recalled.push(rate);
    effect('glass', .269, 0, panAt(object.getWorldPosition(scratch)), rate);
  }

  function heart() {
    if (muted || !allow('heart', 4)) return;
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

  function cue(name: string, delay = 0, side?: number) {
    if (muted) return;
    switch (name) {
      case 'seal':
        if (allow(name, .4)) effect('seal', .28, delay, -.06);
        break;
      case 'paper':
      case 'page':
        if (allow(name, .24)) effect(name, .239, delay, .09, .95 + Math.random() * .1);
        break;
      case 'tick':
        if (allow(name, .065)) {
          effect('tick', .088, delay, 0, .88 + Math.random() * .09);
          mix.play(mix.room, note('celesta', 81, delay + .009, .026, 0, .135), audio.currentTime);
        }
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
          mix.play(mix.chimes, note(accent ? 'glock' : 'celesta', midi, at, accent ? .109 : .079, pan, accent ? 1.4 : .58), start);
        });
        break;
      }
      case 'heart':
      case 'heart-finale':
        heart();
        break;
      case 'door':
        if (!allow(name, .46)) break;
        effect('tick', .13, delay, -.19, .7);
        mix.foley('door', .14, delay + .036, -.1, inside ? 1 : 1.21);
        mix.foley('wood', .19, delay + (inside ? .68 : .56), .12, .82);
        break;
      case 'fire':
        if (allow(name, .84)) mix.play(mix.room, {
          sample: 'fire', at: delay, level: .16, pan: .16, rate: 1.4, gate: .88,
        }, audio.currentTime);
        break;
      case 'train':
        if (!allow(name, .54)) break;
        mix.foley('train', .135, delay, -.14);
        for (let wheel = 0; wheel < (quality.tier ? 4 : 2); wheel++) {
          mix.foley('wood', .085 - wheel * .011, delay + .18 * wheel, -.28 + .17 * wheel, 1.82);
        }
        break;
      case 'santa':
        if (allow(name, 2)) mix.foley('santa', .31, delay, -.08);
        break;
      case 'firework':
        if (!inside && phase !== 'letter' && allow(name, .32)) {
          mix.foley('firework', phase === 'finale' ? .19 : .24, delay, shots++ % 2 ? .34 : -.34, .9 + Math.random() * .19);
        }
        break;
      case 'sleigh': {
        if (inside || phase === 'letter' || !allow(name, 1.28, audio.currentTime + delay)) break;
        const pan = side ?? (sleigh?.visible ? panAt(sleigh.getWorldPosition(scratch)) : 0);
        const volume = .31 - .093 * Math.abs(pan);
        effect('sleigh0', volume, delay, pan, 1 - pan * .09, mix.chimes);
        effect('sleigh2', volume * .69, delay + .18, pan + .05, .94 - pan * .09, mix.chimes);
        break;
      }
      case 'jump':
        if (!allow(name, .26)) break;
        mix.play(mix.room, note('pizz', 62, delay, .145, 0, .38), audio.currentTime);
        effect('air', .103, delay, .08, 1.95);
        break;
      case 'wing':
        if (!allow(name, .33)) break;
        effect('air', .24, delay, -.53, 1.24);
        effect('air', .21, delay + .047, .56, .91);
        if (quality.tier) effect('sleigh1', .057, delay + .27, .23, .93, mix.chimes);
        break;
      case 'hug':
        if (!allow(name, 1.6)) break;
        mix.play(mix.chimes, note('celesta', 78, delay, .139, -.36), audio.currentTime);
        mix.play(mix.chimes, note('celesta', 81, delay + .15, .121, .36), audio.currentTime);
        mix.play(mix.chimes, note('glock', 86, delay + .45, .089, 0), audio.currentTime);
        break;
      case 'step':
      case 'step-wood':
      case 'step-snow': {
        if (flying || !allow('step', name === 'step' ? .375 : .115)) break;
        const pan = side ?? (steps % 2 ? .18 : -.18);
        const rate = .9 + Math.random() * .2;
        if (inside || name === 'step-wood') mix.foley('wood', .164, delay, pan, rate);
        else effect(`step${steps % 3}` as Sample, .157, delay, pan, rate);
        if (name === 'step' && !inside && steps % 4 === 0 && quality.tier > 0) effect('step2', .074, delay + .17, .37, 1.13);
        steps++;
        break;
      }
    }
  }

  function schedule() {
    if (phase === 'intro' || audio.state !== 'running') return;
    const now = audio.currentTime;
    const beat = Math.floor((now - clockStart) * 4 / BAR);
    if (beat > lastBeat) {
      lastBeat = beat;
      if (!muted) ctx.emit('sound:beat', { beat: beat % 4, bar: clockBar + Math.floor(beat / 4), bpm: 240 / BAR });
    }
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
    if (now >= nextBell && !inside && !muted && phase !== 'letter' && phase !== 'finale') {
      effect('church', .082, 0, -.54, 1, mix.chimes);
      effect('church', .054, 2.7, -.49, 4 / 3, mix.chimes);
      nextBell = now + 47 + Math.random() * 36;
    }
  }

  function enter(next: Phase) {
    if (next === phase) return;
    const fresh = phase === 'intro' || next === 'reveal';
    const wasLetter = phase === 'letter';
    phase = next;
    const now = audio.currentTime;
    mix.ambience.gain.setTargetAtTime(next === 'intro' ? 0 : next === 'letter' ? .38 : 1, now, .28);
    if (next === 'intro') {
      mix.fadeMusic(0);
      interior(false);
      recalled.length = 0;
      last.clear();
      return;
    }
    if (fresh || next === 'finale') {
      hits = [];
      reading = false;
      bar = next === 'finale' ? 4 : 0;
      downbeat = now + (next === 'finale' ? 2.2 : .085);
      clockStart = downbeat;
      clockBar = bar;
      lastBeat = -1;
      shots = 0;
      nextBell = now + 8.7;
      camera.getWorldPosition(position);
      travel = steps = 0;
    }
    if (next === 'finale') {
      heart();
      mix.fadeMusic(0, 2.04);
    } else {
      if (fresh || wasLetter || next === 'letter') mix.fadeMusic(next === 'letter' ? .63 : 1);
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
    const feet = ctx.player?.active ? ctx.player.position : undefined;
    if (feet) audio.listener.setPosition(feet.x, feet.y + 1.35, feet.z);
    else audio.listener.setPosition(position.x, position.y, position.z);
    audio.listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    wind();
    if (sleigh?.visible) cue('sleigh');
    if (!feet && !inside && (phase === 'reveal' || phase === 'explore') && moved / elapsed > .42 && moved < 2) {
      travel += moved;
      if (travel >= .55) {
        cue('step');
        travel = 0;
      }
    } else travel = 0;
  }

  return {
    enter, cue, ornament, touch, update, interior, glide, schedule, video: mix.video,
    mute(value: boolean) { muted = value; mix.mute(value); },
  };
}
