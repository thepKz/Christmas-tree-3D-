import type { Tier } from '../types';
import { renderFoley, type Foley } from './foley';
import samples from './samples.json';
import { MUSIC_LEVEL, span, type Hit } from './score';

function impulse(audio: BaseAudioContext, tier: Tier) {
  const rate = audio.sampleRate;
  const length = Math.ceil(rate * [1.3, 1.55, 1.78][tier]);
  const buffer = audio.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    const delay = Math.round((.018 + .004 * channel) * rate);
    const decay = Math.exp(-6.91 / length);
    let level = Math.sqrt(36 / length);
    for (let frame = delay; frame < length; frame++) {
      data[frame] = level * (2 * Math.random() - 1);
      level *= decay;
    }
    data[delay] += .33;
    data[delay * 2 + 53] -= .23;
    data[delay * 3 + 27] += .16;
  }
  return buffer;
}

export function mixer(audio: BaseAudioContext, bank: AudioBuffer, tier: Tier, muted: boolean, volume: number) {
  function gain(destination: AudioNode, level: number) {
    const node = audio.createGain();
    node.gain.value = level;
    node.connect(destination);
    return node;
  }

  const limiter = audio.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.knee.value = 2;
  limiter.ratio.value = 20;
  limiter.attack.value = .002;
  limiter.release.value = .16;
  const ceiling = audio.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, index) => {
    const input = index / 512 - 1;
    return Math.abs(input) < .72 ? input : Math.sign(input) * (.72 + .15 * Math.tanh((Math.abs(input) - .72) / .15));
  });
  limiter.connect(ceiling).connect(audio.destination);
  const level = (tier === 0 ? .72 : .82) * volume;
  const master = gain(limiter, muted ? 0 : level);
  const room = gain(master, 1);
  const reverb = audio.createConvolver();
  reverb.normalize = false;
  reverb.buffer = impulse(audio, tier);
  const warmth = audio.createBiquadFilter();
  warmth.type = 'lowpass';
  warmth.frequency.value = 5500;
  room.connect(reverb).connect(warmth).connect(gain(master, .14));

  const walls = audio.createBiquadFilter();
  walls.type = 'lowpass';
  walls.Q.value = -3;
  const open = Math.min(20000, audio.sampleRate * .48);
  walls.frequency.value = open;
  walls.connect(room);
  const duck = gain(walls, 1);
  const focus = gain(duck, 1);
  const music = gain(focus, 0);
  const ambience = gain(master, 0);
  const chimes = gain(room, 1);
  chimes.connect(gain(reverb, 1.4));

  function voice(bus: AudioNode, buffer: AudioBuffer, offset: number, start: number, duration: number,
    release: number, volume: number, pan: number | null, rate: number, attack = .002) {
    const source = audio.createBufferSource();
    const envelope = audio.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + Math.min(attack, duration - release));
    envelope.gain.setValueAtTime(volume, start + duration - release);
    envelope.gain.linearRampToValueAtTime(0, start + duration);
    source.connect(envelope);
    if (pan === null) envelope.connect(bus);
    else {
      const stereo = audio.createStereoPanner();
      stereo.pan.value = pan;
      envelope.connect(stereo).connect(bus);
    }
    source.start(start, offset);
    source.stop(start + duration);
  }

  function play(bus: AudioNode, hit: Hit, origin: number, attack?: number) {
    const [offset, length] = samples[hit.sample];
    const start = Math.max(audio.currentTime, origin + hit.at);
    const { duration, release } = span(hit, length);
    voice(bus, bank, offset, start, duration, release, hit.level, hit.pan, hit.rate, attack);
  }

  const sounds = new Map<Foley, AudioBuffer>();
  function sampleFor(name: Foley) {
    let buffer = sounds.get(name);
    if (!buffer) {
      buffer = renderFoley(audio, name);
      sounds.set(name, buffer);
    }
    return buffer;
  }

  function foley(name: Foley, volume: number, delay = 0, pan = 0, rate = 1) {
    const buffer = sampleFor(name);
    voice(room, buffer, 0, audio.currentTime + delay, buffer.duration / rate, .028, volume, pan, rate);
  }

  function bed(sample: 'fire' | 'wind', target: AudioNode, rate: number, shift: number) {
    const [offset, length] = samples[sample];
    const source = audio.createBufferSource();
    source.buffer = bank;
    source.loop = true;
    source.loopStart = offset;
    source.loopEnd = offset + length;
    source.playbackRate.value = rate;
    source.connect(target);
    source.start(audio.currentTime, offset + shift);
    return source.playbackRate;
  }

  const outdoors = gain(ambience, 1);
  const breeze = gain(outdoors, .083);
  const winds = [-1, 1].map(side => {
    const stereo = audio.createStereoPanner();
    stereo.pan.value = side * .74;
    stereo.connect(breeze);
    const pitch = 1 + side * .053;
    return { pitch, speed: bed('wind', stereo, pitch, side < 0 ? 0 : 4.4) };
  });
  const cabin = audio.createPanner();
  cabin.panningModel = 'equalpower';
  cabin.distanceModel = 'inverse';
  cabin.refDistance = 7;
  cabin.rolloffFactor = .65;
  const hearth = gain(ambience, .22);
  cabin.connect(hearth);
  bed('fire', cabin, 1, 0);

  const choirLevel = gain(room, 1);
  const choir = audio.createPanner();
  choir.panningModel = 'equalpower';
  choir.distanceModel = 'inverse';
  choir.refDistance = 2.4;
  choir.rolloffFactor = .95;
  choir.connect(choirLevel);
  function sing(midi: number, at: number, length: number, volume: number) {
    const buffer = sampleFor('choir');
    const rate = 2 ** ((midi - 62) / 12);
    voice(choir, buffer, 0, at, Math.min(buffer.duration / rate, length), .146, volume, null, rate, .052);
  }

  let film: { source: AudioBufferSourceNode; shutter: GainNode } | undefined;
  function projector(playing: boolean) {
    const now = audio.currentTime;
    if (playing && !film) {
      const source = audio.createBufferSource();
      source.buffer = sampleFor('projector');
      source.loop = true;
      source.loopStart = 0;
      source.loopEnd = source.buffer.duration;
      const shutter = gain(master, 0);
      shutter.gain.setTargetAtTime(.078, now, .05);
      source.connect(shutter);
      source.start(now);
      film = { source, shutter };
    } else if (!playing && film) {
      film.shutter.gain.setTargetAtTime(0, now, .014);
      film.source.stop(now + .09);
      film = undefined;
    }
  }

  return {
    play, foley, music, room, chimes, cabin, breeze, ambience, choir, sing,
    carol(active: boolean) {
      choirLevel.gain.setTargetAtTime(active ? 1 : 0, audio.currentTime, .08);
    },
    flight(speedFactor: number) {
      for (const { pitch, speed } of winds) {
        speed.setTargetAtTime(pitch * speedFactor, audio.currentTime, speedFactor > 1 ? .19 : .32);
      }
    },
    scoreBus() { return gain(duck, 1.65); },
    focus(level: number) {
      focus.gain.setTargetAtTime(level, audio.currentTime, level < .7 ? .24 : .12);
    },
    interior(inside: boolean, hasFire: boolean) {
      walls.frequency.setTargetAtTime(inside ? 1550 : open, audio.currentTime, .086);
      outdoors.gain.setTargetAtTime(inside ? .13 : 1, audio.currentTime, .16);
      cabin.refDistance = inside ? 1.65 : 7;
      hearth.gain.setTargetAtTime(inside ? (hasFire ? .36 : 0) : .22, audio.currentTime, .14);
    },
    mute(value: boolean) {
      master.gain.setTargetAtTime(value ? 0 : level, audio.currentTime, .018);
    },
    video(value: boolean, projecting = false) {
      projector(value && projecting);
      duck.gain.setTargetAtTime(value ? 10 ** (-6 / 20) : 1, audio.currentTime, value ? .06 : .24);
    },
    fadeMusic(level: number) {
      const now = audio.currentTime;
      music.gain.cancelScheduledValues(now);
      music.gain.setTargetAtTime(MUSIC_LEVEL * level, now, .07);
    },
  };
}
