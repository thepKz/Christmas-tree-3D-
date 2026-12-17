import type samples from './samples.json';
import type { Tier } from '../types';

export type Sample = keyof typeof samples;
export interface Hit {
  sample: Sample;
  at: number;
  level: number;
  pan: number;
  rate: number;
  gate: number;
}

export const BAR = 2;
export const MUSIC_LEVEL = 2.14;
export const motif = [66, 69, 71, 69, 66];

export function span(hit: Hit, length: number) {
  const duration = Math.min(length / hit.rate, hit.gate);
  const release = Math.min(duration * .38, hit.sample.startsWith('strings') ? .36 : .062);
  return { duration, release };
}

const roots = {
  piano: [62, 69, 76], felt: [55, 62, 69, 76],
  pizz: [57, 64, 71], bass: [38, 45], strings: [60, 67], celesta: [78], glock: [86],
};
type Instrument = keyof typeof roots;

export function note(instrument: Instrument, midi: number, at: number, level: number, pan: number, gate = 10): Hit {
  const root = roots[instrument].reduce((near, key) => Math.abs(key - midi) < Math.abs(near - midi) ? key : near);
  const sample = instrument === 'celesta' || instrument === 'glock' ? instrument : `${instrument}${root}` as Sample;
  return { sample, at, level, pan, rate: 2 ** ((midi - root) / 12), gate };
}

export const voicings = {
  D6:  [38, 42, 45, 54, 59, 64], DM9: [38, 40, 42, 57, 61, 66],
  DF:  [42, 45, 38, 57, 62, 66], D7:  [38, 42, 45, 54, 60, 69],
  Bm7: [35, 38, 42, 57, 62, 66], B7:  [35, 42, 39, 57, 63, 66],
  G9:  [43, 47, 50, 59, 62, 69], Gm6: [43, 46, 40, 58, 62, 64],
  Em9: [40, 43, 47, 55, 62, 66], A13: [33, 37, 40, 55, 61, 66],
  A7:  [45, 40, 37, 55, 61, 64], Fm7: [42, 45, 49, 57, 61, 64],
};
const pitches: Record<string, number> = {
  c: 61, D: 62, E: 64, F: 66, G: 67, A: 69, X: 70, B: 71, C: 73, d: 74, e: 76, f: 78,
};
type Bar = [keyof typeof voicings, string];

const opening: Bar[] = [
  ['D6', 'F-A-B-A-'], ['Bm7', 'F----ED-'], ['Em9', 'G-B-d-e-'], ['A13', 'C--BA---'],
];
const jingle: Bar[] = [
  ['D6', 'F-F-F---'], ['DM9', 'F-F-F---'], ['D6', 'F-A-D-E-'], ['DF', 'F-----..'],
  ['G9', 'G-G-G-G-'], ['DF', 'G-F-F-FF'], ['Em9', 'F-E-E-F-'], ['A13', 'E---A---'],
  ['D6', 'F-F-F---'], ['Bm7', 'F-F-F---'], ['D6', 'F-A-D-E-'], ['D7', 'F-----..'],
  ['G9', 'G-G-G-G-'], ['DF', 'G-F-F-FF'], ['A7', 'A-A-G-E-'], ['D6', 'D-----..'],
];
const halls: Bar[] = [
  ['D6', 'A--GF-E-'], ['Bm7', 'D-E-F-D-'], ['A7', 'EFG-E-FE'], ['D6', 'D-c-D---'],
  ['D6', 'A--GF-E-'], ['DF', 'D-E-F-D-'], ['A7', 'EFG-E-FE'], ['D6', 'D-c-D---'],
  ['Em9', 'E--FF-G-'], ['D6', 'A-F-G-A-'], ['G9', 'BCd-C-B-'], ['A13', 'A---A---'],
  ['D6', 'A--GF-E-'], ['Bm7', 'D-E-F-D-'], ['A7', 'EFG-E-FE'], ['DM9', 'D-c-D---'],
];
const letter: Bar[] = [
  ['DM9', 'F---A-B-'], ['Fm7', 'A---F---'], ['G9', 'B--Ad---'], ['Gm6', 'X---G-E-'],
  ['DF', 'F-A-B-A-'], ['B7', 'F---.AB-'], ['Em9', 'G---F-E-'], ['A13', 'E--DF---'],
];
const joy: Bar[] = [
  ['DM9', 'd---C--B'], ['D6', 'A-----G-'], ['A13', 'F---E---'], ['D6', 'D-----A-'],
  ['Bm7', 'B---B---'], ['A7', 'C---C---'], ['D6', 'd-----..'], ['A7', 'A-----A-'],
  ['DF', 'AGFEF---'], ['D6', 'F-E-D--A'], ['G9', 'AGFEF---'], ['D6', 'F-E-D--D'],
  ['D6', 'D---DEFG'], ['Bm7', 'F---FEFG'], ['A13', 'F-E-D-C-'], ['D6', 'd-----..'],
];
const turnaround: Bar[] = [
  ['G9', 'B-A-F-A-'], ['Bm7', 'F---D---'], ['Em9', 'E-G-B-d-'], ['A13', 'C--BA---'],
];
const medley = [...opening, ...jingle, ...halls, ...letter, ...joy, ...jingle.slice(8), ...turnaround];
export const BARS = medley.length;
export const LETTER_BARS = letter.length;

export function harmony(beat: number) {
  const [chord, melody] = medley[Math.floor(beat / 4) % BARS];
  const voices = voicings[chord];
  const slot = (beat % 4) * 2;
  const last = melody.slice(0, slot + 1).replace(/-+$/, '').at(-1);
  return { voices, lead: pitches[last ?? ''] ?? voices[5] };
}

export function score(barNumber: number, reading: boolean, tier: Tier): Hit[] {
  const chart = reading ? letter : medley;
  const bar = barNumber % chart.length;
  const [chord, melody] = chart[bar];
  const [root, third, fifth, ...upper] = voicings[chord];
  const nextRoot = voicings[chart[(bar + 1) % chart.length][0]][0];
  const tender = reading || (bar >= 36 && bar < 44);
  const broad = !reading && bar >= 44 && bar < 60;
  const reprise = bar >= 60 && bar < 68;
  const energy = reading ? .4 : tender ? .79 : bar >= 68 ? 1 - (bar - 68) * .075 : 1;
  const hits: Hit[] = [];
  let seed = 241224 + bar * 1297;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function add(hit: Hit) {
    hit.at += .012 + (random() - .5) * .022;
    hit.level *= energy * (.92 + random() * .16);
    hits.push(hit);
  }
  function drum(sample: Sample, at: number, level: number, pan: number) {
    add({ sample, at, level, pan, rate: .965 + random() * .07, gate: 1 });
  }

  for (let slot = 0; slot < melody.length; slot++) {
    const midi = pitches[melody[slot]];
    if (!midi) continue;
    const at = Math.floor(slot / 2) * .5 + (slot % 2 ? .298 : 0);
    const accent = slot === 0 ? 1.08 : slot % 2 ? .8 : 1;
    const held = melody.slice(slot + 1).match(/^-*/)?.[0].length ?? 0;
    const gate = tender ? 1.64 : .22 + held * .237;
    const answer = (bar >= 20 && bar < 36 && bar % 4 >= 2) || (reprise && bar % 2 === 1);
    add(note(tender ? 'felt' : 'piano', midi, at, (answer ? .21 : .35) * accent, -.13, gate));
    if (!tender && (answer || bar < 2 || (broad && slot === 0))) {
      add(note('celesta', midi + 12, at + .012, (answer ? .155 : .082) * accent, .27, gate + .21));
    }
    if (!tender && bar % 4 === 3 && held >= 2 && slot >= 2) {
      add(note('glock', midi + 12, at + .024, .061, .46));
    }
  }

  const approach = nextRoot + (nextRoot > fifth ? -1 : 1);
  const walk = tender || bar < 4 || (broad && bar < 48) ? [root, 0, fifth, 0] : [root, third, fifth, approach];
  walk.forEach((midi, beat) => {
    if (midi) add(note('bass', midi, beat * .5 + .008, (beat % 2 ? .208 : .28) * (tender ? .64 : 1), -.035, tender ? .94 : .458));
  });

  upper.forEach((midi, voice) => {
    const pan = [-.44, .14, .49][voice];
    if (tender || broad || bar < 4 || bar >= 68 || bar % 4 === 3) {
      if (tier > 0 || voice !== 1) add(note('strings', midi, 0, tender ? .135 : .086, pan, 2.17));
    }
    if (tender) {
      add(note('felt', midi, .032 * voice, .14, pan, 1.24));
      add(note('felt', midi + (voice === 2 ? 0 : 12), 1 + (2 - voice) * .276, .092, -pan, 1.18));
    } else {
      const push = bar % 2 ? .298 : .5;
      add(note('pizz', midi, push + voice * .009, .136, pan, .38));
      if (voice !== 1 || tier > 0) add(note('pizz', midi, 1.5 + voice * .011, .11, pan, .34));
      if (tier === 2 && bar % 2 && voice !== 0) add(note('felt', midi, 1.29 + voice * .014, .078, -pan, .36));
    }
  });

  if (!tender) {
    const half = bar < 2 || (broad && bar < 48) || bar >= 69;
    drum('kick', 0, .159, 0);
    if (!half) drum('kick', 1, .123, 0);
    drum(`brush${bar % 3}` as Sample, half ? 1 : .5, .146, -.23);
    if (!half) drum(`brush${(bar + 1) % 3}` as Sample, 1.5, .168, -.23);
    if (bar % 4 !== 2 || reprise) {
      drum(`sleigh${bar % 3}` as Sample, 0, .17, .36);
      if (!half) drum(`sleigh${(bar + 1) % 3}` as Sample, .798, .11, .31);
      drum(`sleigh${(bar + 2) % 3}` as Sample, bar % 4 === 3 ? 1.798 : 1, .144, .39);
    }
    if (bar % 4 === 3 && tier > 0) {
      add(note('celesta', upper[2] + 12, 1.5, .071, -.33));
      add(note('celesta', upper[1] + 12, 1.798, .055, -.23));
    }
  }
  return hits.sort((left, right) => left.at - right.at);
}
