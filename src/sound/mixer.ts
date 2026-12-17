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
  const hall = gain(master, 1);
  const score = gain(hall, 1);
  const room = gain(hall, 1);
  const dryEffects = gain(master, 1);
  const reverb = audio.createConvolver();
  reverb.normalize = false;
  reverb.buffer = impulse(audio, tier);
  const warmth = audio.createBiquadFilter();
  warmth.type = 'lowpass';
  warmth.frequency.value = 5500;
  hall.connect(reverb).connect(warmth).connect(gain(master, .14));

  const walls = audio.createBiquadFilter();
  walls.type = 'lowpass';
  walls.Q.value = -3;
  const open = Math.min(20000, audio.sampleRate * .48);
  walls.frequency.value = open;
  walls.connect(score);
  const duck = gain(walls, 1);
  const focus = gain(duck, 1);
  const music = gain(focus, 0);
  const ambience = gain(dryEffects, 0);
  const chimes = gain(hall, 1);
  chimes.connect(gain(reverb, 1.4));

  function voice(bus: AudioNode, buffer: AudioBuffer, offset: number, start: number, duration: number,
    release: number, volume: number, pan: number, rate: number, attack = .002) {
    const source = audio.createBufferSource();
    const envelope = audio.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + Math.min(attack, duration - release));
    envelope.gain.setValueAtTime(volume, start + duration - release);
    envelope.gain.linearRampToValueAtTime(0, start + duration);
    source.connect(envelope);
    const stereo = audio.createStereoPanner();
    stereo.pan.value = pan;
    envelope.connect(stereo).connect(bus);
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

  function wind(target: AudioNode, rate: number, shift: number) {
    const [offset, length] = samples.wind;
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
  const street = audio.createBiquadFilter();
  street.type = 'lowpass';
  street.frequency.value = open;
  street.Q.value = -4;
  street.connect(outdoors);
  const breeze = gain(street, .083);
  const winds = [-1, 1].map(side => {
    const stereo = audio.createStereoPanner();
    stereo.pan.value = side * .74;
    stereo.connect(breeze);
    const pitch = 1 + side * .053;
    return { pitch, speed: wind(stereo, pitch, side < 0 ? 0 : 4.4) };
  });
  let air: GainNode | undefined;

  let film: { source: AudioBufferSourceNode; shutter: GainNode } | undefined;
  function projector(playing: boolean) {
    const now = audio.currentTime;
    if (playing && !film) {
      const source = audio.createBufferSource();
      source.buffer = sampleFor('projector');
      source.loop = true;
      source.loopStart = 0;
      source.loopEnd = source.buffer.duration;
      const shutter = gain(dryEffects, 0);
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
    play, foley, sampleFor, music, room, chimes, breeze, ambience, street,
    flight(speedFactor: number) {
      for (const { pitch, speed } of winds) {
        speed.setTargetAtTime(pitch * speedFactor, audio.currentTime, speedFactor > 1 ? .19 : .32);
      }
    },
    scoreBus() { return gain(duck, 1.65); },
    focus(level: number) {
      focus.gain.setTargetAtTime(level, audio.currentTime, level < .7 ? .24 : .12);
    },
    interior(inside: boolean) {
      const now = audio.currentTime;
      walls.frequency.setTargetAtTime(inside ? 1550 : open, now, .086);
      street.frequency.setTargetAtTime(inside ? 780 : open, now, .076);
      outdoors.gain.setTargetAtTime(inside ? .18 : 1, now, .16);
      if (inside && !air) {
        air = gain(ambience, 0);
        const source = audio.createBufferSource();
        source.buffer = sampleFor('roomTone');
        source.loop = true;
        source.loopEnd = source.buffer.duration;
        source.connect(air);
        source.start(now);
      }
      air?.gain.setTargetAtTime(inside ? .044 : 0, now, .14);
    },
    levels(musicLevel: number, effectsLevel: number, initial = false) {
      function adjust(node: GainNode, value: number) {
        if (initial) node.gain.value = value;
        else node.gain.setTargetAtTime(value, audio.currentTime, .018);
      }
      adjust(score, musicLevel);
      adjust(room, effectsLevel);
      adjust(chimes, effectsLevel);
      adjust(dryEffects, effectsLevel);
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
