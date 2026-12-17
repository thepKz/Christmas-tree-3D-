import { MathUtils, Vector3 } from 'three';
import type { Ctx } from '../types';
import type { mixer } from './mixer';
import { note, type Sample } from './score';

export type Wing = 'ice' | 'gold' | 'silk';
export type Duet = 'kiss' | 'carry' | 'gift' | 'stars';

export function moments(ctx: Ctx, audio: BaseAudioContext, mix: ReturnType<typeof mixer>,
  time: () => number, muted: () => boolean) {
  const tier = ctx.quality.tier;
  const track = new Vector3();
  let wing: Wing | undefined, boarding: number | undefined, pair: Duet | undefined;
  let stride = 0, hoof = 0, side = 1, since = 0, marked = false, opened = false;

  function bed() {
    mix.flight(boarding !== undefined ? 1.26 : wing === 'silk' ? 1.52 : wing === 'ice' ? 1.39 : wing ? 1.21 : 1);
    mix.focus(pair === 'stars' ? .38 : pair === 'kiss' || pair === 'gift' ? .69 :
      boarding !== undefined ? .78 : wing ? .84 : pair ? .91 : 1);
    wind();
  }

  function wind() {
    const gust = .06 + .056 * ctx.uniforms.uWind.value;
    let level = gust;
    if (boarding !== undefined) {
      const age = time() - boarding;
      const lift = MathUtils.smoothstep(Math.min(age, 76 - age), 0, 3);
      level += lift * (.17 + .15 * MathUtils.smoothstep(ctx.camera.position.y, 3, 30));
    } else if (wing) level += wing === 'gold' ? .25 : .29;
    else if (pair === 'stars') level *= .44;
    mix.breeze.gain.setTargetAtTime(level, audio.currentTime, wing ? .12 : .23);
  }

  function sound(sample: Sample, level: number, at: number, pan: number, rate: number) {
    const bus = sample.startsWith('sleigh') || sample === 'glass' ? mix.chimes : mix.room;
    mix.play(bus, { sample, at, level, pan, rate, gate: 2 }, audio.currentTime);
  }

  function ride(on: boolean) {
    if (on === (boarding !== undefined)) return;
    boarding = on ? time() : undefined;
    hoof = 0;
    if (on) wing = undefined;
    bed();
    if (on && !muted()) {
      sound('sleigh1', .23, 0, -.19, .91);
      sound('air', .13, .11, .16, .71);
    }
  }

  function trot(age: number) {
    const cycle = Math.floor(hoof / 4), foot = hoof % 4;
    const delay = .21 + cycle * .99 + [0, .164, .359, .484][foot] - age;
    if (delay > .09) return;
    if (delay < -.1) {
      hoof = Math.max(hoof + 1, Math.floor((age - .21) / .99) * 4);
      return;
    }
    hoof++;
    if (muted() || (!tier && foot === 3)) return;
    const close = MathUtils.smoothstep(Math.abs(age - 38), 2, 5);
    const presence = .73 + .27 * close + .15 * Math.cos(age * .57);
    const pan = foot % 2 ? .25 : -.29;
    const at = Math.max(0, delay);
    mix.foley('hoof', [.158, .114, .14, .08][foot] * presence, at, pan, .87 + Math.random() * .24);
    if ((foot === 0 && cycle % 4 !== 3) || (foot === 2 && cycle % 4 === 1)) {
      sound((['sleigh0', 'sleigh2', 'sleigh1'] as const)[(cycle + foot) % 3], .146 * presence, at + .039,
        -.9 * pan, .91 + .13 * Math.sin(age));
    }
  }

  function glide(open: boolean, kind: Wing = 'ice', landing = false) {
    if (open === !!wing || boarding !== undefined) return;
    wing = open ? kind : undefined;
    bed();
    if (muted()) return;
    if (!open) {
      if (landing) {
        sound('step1', .21, 0, -.15, .78);
        mix.foley('wood', .142, .029, .09, .87);
        sound('step2', .105, .095, .17, 1.32);
      }
    } else if (kind === 'ice') {
      sound('air', .246, 0, -.51, 1.39);
      sound('air', .211, .047, .55, 1.1);
      sound('glass', .083, .223, .18, 1.5);
    } else if (kind === 'gold') {
      sound('air', .275, 0, -.47, .93);
      sound('page', .107, .038, .51, 1.22);
      sound('page', .074, .19, -.27, .82);
      if (tier) sound('air', .137, .212, .39, 1.36);
    } else {
      sound('air', .208, 0, -.6, .78);
      sound('air', .19, .136, .59, 1.61);
      mix.play(mix.chimes, note('strings', 76, .035, .105, .08, 1.13), audio.currentTime, .34);
    }
  }

  function duet(next?: Duet) {
    if (pair === next) return;
    pair = next;
    since = time();
    marked = opened = false;
    if (pair === 'carry' && ctx.player) {
      track.copy(ctx.player.position);
      stride = Math.PI / 9.2;
    }
    bed();
  }

  function carried(feet: Vector3) {
    const distance = Math.hypot(feet.x - track.x, feet.z - track.z);
    track.copy(feet);
    if (distance > .7) return;
    stride += distance;
    if (stride < Math.PI / 4.6) return;
    stride -= Math.PI / 4.6;
    side *= -1;
    if (muted()) return;
    sound(side < 0 ? 'step0' : 'step2', .216, 0, side * .19, .78 + Math.random() * .1);
    sound('step1', .094, .083, side * .09, 1.14);
    if (tier) sound('page', .046, .034, -side * .12, .89);
  }

  function gift() {
    if (pair !== 'gift') return false;
    if (opened || muted()) return true;
    opened = true;
    for (const [order, pitch] of [74, 78, 81, 86, 90].entries()) {
      mix.play(mix.chimes, note(order === 4 ? 'glock' : 'celesta', pitch, order * .18,
        .134 - order * .013, order * .18 - .36, 1.24), audio.currentTime);
    }
    return true;
  }

  function update() {
    wind();
    if (boarding !== undefined) {
      const age = time() - boarding;
      if (age >= 76) ride(false);
      else trot(age);
    }
    if (pair === 'carry' && ctx.player) carried(ctx.player.position);
    if (!pair || marked) return;
    const age = time() - since;
    if (pair === 'gift' && age >= 2.5) {
      marked = true;
      if (muted()) return;
      sound('tick', .137, 0, 0, .69);
      sound('paper', .129, .027, -.16, 1.35);
      sound('air', .094, .103, .16, .98);
    } else if (pair === 'kiss' && age >= 1.8) {
      marked = true;
      if (muted()) return;
      mix.play(mix.chimes, note('celesta', 78, .01, .168, -.19), audio.currentTime);
      mix.play(mix.chimes, note('glock', 81, .127, .105, .2), audio.currentTime);
    } else if (pair === 'stars' && age >= .86) {
      marked = true;
      if (muted()) return;
      sound('air', .113, 0, -.35, .54);
      mix.play(mix.chimes, note('strings', 69, 0, .091, .26, 2.38), audio.currentTime, .82);
      mix.play(mix.chimes, note('celesta', 90, .43, .07, -.2), audio.currentTime);
    }
  }

  function reset() {
    wing = boarding = pair = undefined;
    bed();
  }
  return { glide, ride, duet, gift, update, reset,
    get moving() { return !!wing || boarding !== undefined || pair === 'carry'; },
    get quiet() { return boarding !== undefined || pair === 'stars' || pair === 'kiss'; } };
}
