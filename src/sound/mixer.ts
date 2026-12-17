import type { Tier } from '../types';
import samples from './samples.json';
import { MUSIC_LEVEL, span, type Hit } from './score';

function impulse(audio: AudioContext, tier: Tier) {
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

export function mixer(audio: AudioContext, bank: AudioBuffer, tier: Tier, muted: boolean) {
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
  const master = gain(limiter, muted ? 0 : .82);
  const room = gain(master, 1);
  const reverb = audio.createConvolver();
  reverb.normalize = false;
  reverb.buffer = impulse(audio, tier);
  const warmth = audio.createBiquadFilter();
  warmth.type = 'lowpass';
  warmth.frequency.value = 5500;
  room.connect(reverb).connect(warmth).connect(gain(master, .14));

  const duck = gain(room, 1);
  const music = gain(duck, 0);
  const ambience = gain(master, 0);
  const chimes = gain(room, 1);
  chimes.connect(gain(reverb, 1.4));

  function play(bus: AudioNode, hit: Hit, origin: number) {
    const [offset, length] = samples[hit.sample];
    const start = Math.max(audio.currentTime, origin + hit.at);
    const { duration, release } = span(hit, length);
    const source = audio.createBufferSource();
    const envelope = audio.createGain();
    const stereo = audio.createStereoPanner();
    source.buffer = bank;
    source.playbackRate.value = hit.rate;
    stereo.pan.value = hit.pan;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(hit.level, start + .002);
    envelope.gain.setValueAtTime(hit.level, start + duration - release);
    envelope.gain.linearRampToValueAtTime(0, start + duration);
    source.connect(envelope).connect(stereo).connect(bus);
    source.start(start, offset);
    source.stop(start + duration);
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
  }

  const breeze = gain(ambience, .083);
  for (const side of [-1, 1]) {
    const stereo = audio.createStereoPanner();
    stereo.pan.value = side * .74;
    stereo.connect(breeze);
    bed('wind', stereo, 1 + side * .053, side < 0 ? 0 : 4.4);
  }
  const cabin = audio.createPanner();
  cabin.panningModel = 'equalpower';
  cabin.distanceModel = 'inverse';
  cabin.refDistance = 7;
  cabin.rolloffFactor = .65;
  cabin.connect(gain(ambience, .22));
  bed('fire', cabin, 1, 0);

  return {
    play, music, room, chimes, cabin, breeze, ambience,
    mute(value: boolean) {
      master.gain.setTargetAtTime(value ? 0 : .82, audio.currentTime, .025);
    },
    video(value: boolean) {
      duck.gain.setTargetAtTime(value ? 10 ** (-6 / 20) : 1, audio.currentTime, value ? .06 : .24);
    },
    fadeMusic(level: number, recoverAfter?: number) {
      const now = audio.currentTime;
      music.gain.cancelScheduledValues(now);
      music.gain.setTargetAtTime(MUSIC_LEVEL * level, now, .07);
      if (recoverAfter) music.gain.setTargetAtTime(MUSIC_LEVEL, now + recoverAfter, .07);
    },
  };
}
