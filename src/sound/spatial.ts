import { MathUtils, Vector3 } from 'three';
import type { Ctx } from '../types';
import type { mixer } from './mixer';
import samples from './samples.json';
import { BAR, harmony } from './score';
import { anchor, sounds, villageAnchors, villageSoundAnchors, type Anchor } from './village';

const limit = 6;

function phrase(audio: BaseAudioContext, vowel: AudioBuffer, first: number, high: boolean) {
  const rate = vowel.sampleRate;
  const pcm = vowel.getChannelData(0);
  const buffer = audio.createBuffer(1, Math.ceil((2 * BAR + .08) * rate), rate);
  const data = buffer.getChannelData(0);
  function sing(midi: number, delay: number, length: number, level: number) {
    const speed = 2 ** ((midi - 62) / 12);
    const start = Math.round(delay * rate);
    const frames = Math.floor(Math.min(length * rate, (pcm.length - 1) / speed));
    for (let index = 0; index < frames; index++) {
      const cursor = index * speed, base = Math.floor(cursor);
      const envelope = Math.min(1, index / (.052 * rate), (frames - index) / (.146 * rate));
      data[start + index] += level * envelope * (pcm[base] + (cursor - base) * (pcm[base + 1] - pcm[base]));
    }
  }
  for (let step = 0; step < 8; step++) {
    const { lead, voices } = harmony(first + step);
    const at = step * BAR / 4;
    sing(lead, at, .568, step % 2 ? .102 : .135);
    if (step % 2 === 0) {
      sing(voices[0] + 11.95, at + .034, 1.04, .092);
      if (high) sing(voices[4] + .063, at + .018, .91, .065);
    }
  }
  return buffer;
}

interface Channel {
  pan: PannerNode | StereoPannerNode;
  level: GainNode;
  bus: AudioNode;
  voice?: { site: Anchor; source: AudioBufferSourceNode; end: number; retiring: boolean };
}

export function spatial(ctx: Ctx, audio: BaseAudioContext, bank: AudioBuffer, mix: ReturnType<typeof mixer>,
  nextBeat: () => { first: number; start: number }) {
  const tier = ctx.quality.tier;
  const channels: Channel[] = [];
  const ear = new Vector3(), right = new Vector3(), delta = new Vector3();
  const fireplace = anchor('fireplace');
  const guestChoir = anchor('choir');
  const nearest: Anchor[] = [];
  let village: ReturnType<typeof villageAnchors> | undefined;
  let indoors = false, hasFire = false, nextPhrase = 0, invited = false;

  function channel(bus: AudioNode) {
    const pan = tier ? audio.createPanner() : audio.createStereoPanner();
    if ('panningModel' in pan) {
      pan.panningModel = 'HRTF';
      pan.rolloffFactor = 0;
    }
    const level = audio.createGain();
    level.gain.value = 0;
    pan.connect(level).connect(bus);
    const slot: Channel = { pan, level, bus };
    channels.push(slot);
    return slot;
  }

  function begin(site: Anchor, time: number) {
    const { kind, point } = site;
    const bus = kind === 'fireplace' ? mix.ambience : mix.street;
    const slot = channels.find(item => !item.voice) ?? (channels.length < limit ? channel(bus) : undefined);
    if (!slot) return;
    if (slot.bus !== bus) {
      slot.level.disconnect();
      slot.level.connect(bus);
      slot.bus = bus;
    }
    const source = audio.createBufferSource();
    const now = audio.currentTime;
    slot.level.gain.setValueAtTime(0, now);
    let end = Infinity;
    source.connect(slot.pan);
    if (kind === 'choir') {
      const { first, start } = nextBeat();
      source.buffer = phrase(audio, mix.sampleFor('choir'), first, !!tier);
      end = start + source.buffer.duration;
      source.start(start);
      source.stop(end);
      nextPhrase = start + 6 * BAR;
      invited = false;
    } else {
      const fire = kind === 'bonfire' || kind === 'fireplace' || kind === 'cabin';
      source.buffer = fire ? bank : mix.sampleFor(kind);
      source.loop = true;
      const [offset, length] = fire ? samples.fire : [0, source.buffer.duration];
      source.loopStart = offset;
      source.loopEnd = offset + length;
      const drift = kind === 'chimney' ? Math.sin(point.x * 3 + point.z) : 0;
      const speed = kind === 'bonfire' ? .84 : 1 + drift * .19;
      source.playbackRate.value = speed;
      source.start(now, offset + (time * speed + length * Math.abs(drift)) % length);
    }
    slot.voice = { site, source, end, retiring: false };
    return slot;
  }

  function interior(value: boolean) {
    indoors = value;
    const hearth = value && ctx.scene.getObjectByName('hearth-sparks')?.parent;
    hasFire = !!hearth;
    if (hearth) hearth.getWorldPosition(fireplace.point);
    mix.interior(value);
  }

  function update(active: boolean, time: number, event?: Pick<Vector3, 'x' | 'y' | 'z'>) {
    const now = audio.currentTime;
    const feet = ctx.player?.active ? ctx.player.position : undefined;
    if ((!active || !feet) && !event && !hasFire && !channels.length) return;
    if (feet) ear.copy(feet).y += 1.35;
    else ctx.camera.getWorldPosition(ear);
    if (!tier) right.setFromMatrixColumn(ctx.camera.matrixWorld, 0).normalize();
    const live = villageSoundAnchors?.(ctx.scene);
    if (active && feet && (!village || village.live !== live || !village.village.parent)) {
      const root = ctx.scene.getObjectByName('village');
      village = root ? villageAnchors(root, tier, live) : undefined;
    }
    const choir = village?.singers ?? guestChoir;
    if (!active) {
      invited = false;
      nextPhrase = 0;
    } else if (event) {
      choir.point.copy(event);
      invited = ear.distanceTo(choir.point) < sounds.choir.reach;
    }
    nearest.length = 0;
    if (active && feet && village) {
      village.move(time, feet);
      for (const site of village.sources) if (site !== choir) nearest.push(site);
    }
    if (active && hasFire) nearest.push(fireplace);
    const singing = channels.some(slot => slot.voice?.site === choir && slot.voice.end > now && !slot.voice.retiring);
    const nearby = village?.singers && feet && now >= nextPhrase && ear.distanceTo(choir.point) < 8;
    if (active && (singing || (!indoors && (invited || nearby)))) nearest.push(choir);
    if (singing) invited = false;
    for (const site of nearest) site.distance = ear.distanceTo(site.point);
    const winners = nearest.filter(site => site.distance < sounds[site.kind].reach)
      .sort((left, right) => left.distance - right.distance).slice(0, limit);
    for (const slot of channels) {
      const voice = slot.voice;
      if (!voice) continue;
      if (now >= voice.end) slot.voice = undefined;
      else if (!voice.retiring && !winners.includes(voice.site)) {
        voice.retiring = true;
        voice.end = Math.min(voice.end, now + .095);
        slot.level.gain.setTargetAtTime(0, now, .015);
        voice.source.stop(voice.end);
      }
    }
    for (const site of winners) {
      const slot = channels.find(item => item.voice?.site === site) ?? begin(site, time);
      if (!slot || slot.voice?.retiring) continue;
      const { kind, point, distance } = site;
      if ('pan' in slot.pan) {
        const pan = delta.subVectors(point, ear).dot(right) / Math.max(1, distance);
        slot.pan.pan.setTargetAtTime(MathUtils.clamp(pan, -1, 1), now, .035);
      } else slot.pan.setPosition(point.x, point.y, point.z);
      const { level, near, reach } = sounds[kind];
      const falloff = (1 - MathUtils.smoothstep(distance, near, reach)) * near / Math.max(near, distance);
      const wind = kind === 'chimney' ? .72 + .48 * ctx.uniforms.uWind.value : 1;
      slot.level.gain.setTargetAtTime(level * falloff * wind, now, kind === 'fireplace' ? .14 : .055);
    }
  }
  return { update, interior, get hasFire() { return hasFire; } };
}
