import type { Tier } from '../types';
import { motif, note, voicings, type Hit } from './score';

type Phrase = [number, keyof typeof voicings, number, number[]];
const film: Phrase[] = [
  [0, 'DM9', .64, motif], [2, 'Bm7', .58, [62, 66, 69]],
  [4, 'G9', .68, [67, 71, 69, 62]], [6, 'A13', .74, [61, 64, 66, 69]],
  [8, 'D6', .83, [66, 69, 71]], [10, 'DF', .99, [69, 74, 76, 78]],
  [12, 'G9', 1.14, [79, 78, 76]], [14, 'A7', .66, [73, 69]],
  [15, 'DM9', .56, [66, 69, 71, 69]], [17, 'Bm7', .52, [66, 62]],
  [19, 'Em9', .59, [64, 67, 71]], [21, 'A13', .72, [73, 71, 69]],
  [22.8, 'D6', .94, [74, 78, 76, 74]], [24.8, 'G9', .88, [71, 74, 69, 67]],
  [26.8, 'Bm7', .99, [66, 69, 74, 78]], [28.8, 'A7', .85, [76, 73, 69]],
  [30.3, 'DM9', .75, [66, 69, 74]], [32.3, 'Bm7', .56, [71, 69]],
  [34, 'Em9', .65, [67, 71, 74]], [35.5, 'G9', .84, [71, 74, 76, 79]],
  [37.8, 'A13', .98, [78, 76, 73, 69]], [40.1, 'DM9', 1.15, [74, 69, 66]],
  [42.5, 'Bm7', .7, [62, 66, 69]], [44.5, 'G9', .78, [71, 69, 67, 62]],
  [46.5, 'Gm6', .75, [70, 69, 67]], [48.5, 'A7', .84, [64, 67, 69, 73]],
  [50.5, 'D6', .77, [74, 69, 66]], [52.5, 'DM9', .39, [62]],
];
const stills: Phrase[] = [
  [0, 'D6', .73, motif], [2.5, 'G9', .86, [71, 74, 69]],
  [5, 'Bm7', .55, [66, 69, 62]], [7, 'Em9', .59, [67, 71, 74]],
  [9, 'A13', .78, [73, 76, 78]], [11, 'DM9', .81, [74, 69, 66, 62]],
];

export function arrangement(tier: Tier, reduced: boolean, recalled: number[]) {
  const hits: Hit[] = [];
  const chart = reduced ? stills : film;
  const duration = reduced ? 14 : 54;
  for (const [bar, [at, chord, energy, melody]] of chart.entries()) {
    const [root, , fifth, ...upper] = voicings[chord];
    const length = (chart[bar + 1]?.[0] ?? duration) - at;
    const broad = energy >= .83;
    hits.push(note('felt', root + 12, at, .24 * energy, -.25, length));
    if (broad) hits.push(note('bass', root, at + .018, .17 * energy, 0));
    for (const [part, pitch] of upper.entries()) {
      if (!tier && part === 1) continue;
      hits.push(note('strings', pitch, at + .024 * part, .13 * energy, .49 * (part - 1), length + .29));
    }
    if (tier || broad) hits.push(note('felt', fifth + 12, at + .29, .127 * energy, .33, length));
    const pulse = Math.min(.54, length / melody.length);
    melody.forEach((midi, order) => {
      const time = at + order * pulse + (order % 2 ? .039 : .012);
      const weight = [.34, .237, .286, .212, .198][order];
      hits.push(note(broad ? 'piano' : 'felt', midi, time, weight * energy, -.09, pulse * 2.1));
      if (at >= 22.8 && at < 30.3) {
        hits.push(note('pizz', upper[order % 3], time + .21, .16, .29, .36));
      }
    });
  }

  const heart = reduced ? 0 : 8.2;
  recalled.forEach((rate, order) => hits.push({
    sample: 'glass', at: heart + .32 * order, level: .095, pan: order ? .66 : -.66, rate, gate: 1.7,
  }));
  function trace(at: number, length: number, pitches: number[], writing: boolean) {
    pitches.forEach((midi, order) => {
      const progress = order / (pitches.length - 1);
      const pan = writing ? progress - .5 : .55 * Math.sin(progress * 2 * Math.PI);
      const accent = progress === 1 || order === 0;
      hits.push(note(accent ? 'glock' : 'celesta', midi, at + length * progress, accent ? .11 : .076, pan, 1.76));
    });
  }
  trace(heart, 4.2, [78, 81, 83, 86, 81, 86, 90, 93, 91], false);
  trace(reduced ? 9 : 35.5, reduced ? 2 : 4.6, [83, 86, 88, 90, 88, 85, 81, 86], true);
  if (!reduced) {
    hits.push({ sample: 'air', at: 34, level: .074, pan: -.38, rate: .54, gate: 1.5 });
    hits.push(note('glock', 90, 51, .064, .1));
  }
  return hits.sort((left, right) => left.at - right.at);
}

export const closing = [note('felt', 62, 0, .19, 0), note('celesta', 78, .024, .102, -.27),
  note('glock', 81, .39, .083, .28), note('glock', 86, .97, .069, 0)];
