import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const sharp = createRequire(import.meta.url)('sharp');
const shots = 'lanes/V-qa/shots/r11/';
mkdirSync(shots, { recursive: true });

async function sheet(name, frames, width = 667, columns = 2, markers = []) {
  const framesOut = [], gap = 5;
  let top = 0;
  for (let index = 0; index < frames.length; index += columns) {
    let height = 0;
    for (const [column, frame] of frames.slice(index, index + columns).entries()) {
      const { data, info } = await sharp('assets-src/V-qa/r11/' + frame + '.jpg').resize({ width }).png().toBuffer({ resolveWithObject: true });
      height = Math.max(height, info.height);
      const left = column * (width + gap);
      framesOut.push({ input: data, left, top });
      const mark = markers[index + column];
      if (!mark) continue;
      const [cx, cy, rx, ry] = mark;
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + info.height + '">' +
        '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="#ff4362" stroke-width="3"/></svg>';
      framesOut.push({ input: Buffer.from(svg), left, top });
    }
    top += height + gap;
  }
  const create = { width: (width + gap) * columns - gap, height: top - gap, channels: 3, background: '#0b1930' };
  await sharp({ create }).composite(framesOut).webp({ quality: 90 }).toFile(shots + name + '.webp');
}

const group = process.argv[2];
if (!group || group === 'pair') {
  await sheet('santa', ['06-santa', '07-talk-0', '08-gift', '09-invite-him', '09-ride-31', '09-ride-31-him', '10-landed', '10-landed-him']);
  await sheet('flight', ['scarf', 'dye', '11-wardrobe', '12-flight', '12-glide', '13-landing']);
  await sheet('memories', ['14-door', '15-attic', '16-photo', '16-video', '17-exit', '19-print', '20-polaroids', '21-polaroid']);
  await sheet('sync', ['pair-chat-her', 'pair-chat-him', 'pick-0', 'basket-4', 'rejoin-2', 'rejoin-2-him', 'won', 'won-him', 'shared-gift', 'shared-gift-him']);
  await sheet('offline', ['23-map', '24-finale-19', '27-stars', '28-offline', '29-dawn-late', '29-offline-walk']);
}
if (!group || group === 'matrix') {
  await sheet('mobile', [667, 844, 932].flatMap(size => ['first', 'wrong', 'return', 'direct'].map(stage => 'r11-' + size + '-' + stage)), 564, 4);
  await sheet('desktop', [1366, 1920].flatMap(size => ['first', 'letter', 'return', 'direct'].map(stage => 'r11-' + size + '-' + stage)), 780);
  await sheet('rotate', ['r11-390-first', 'r11-390-rotate', 'r11-390-return'], 390, 3);
  await sheet('wardrobe', ['before-outfit', 'r11-667-outfit'], 667, 2, [[404, 152, 33, 18]]);
  await sheet('recovery', ['before-lost', 'r11-1366-lost', 'r11-1366-retry', 'r11-1366-restored', 'r11-844-lost', 'r11-844-restored'], 780, 2, [[388, 215, 174, 107]]);
}
if (!group || group === 'doors') {
  await sheet('rooms', Array.from({ length: 8 }, (_, index) => ['enter', 'room', 'leave'].map(stage => 'r11-' + stage + '-0' + (index + 1))).flat(), 500, 3);
}
if (!group || group === 'slow') {
  await sheet('slow', ['slow-postcard', 'slow-envelope', 'slow-open', 'slow-ready', 'slow-village', 'slow-late'], 844, 2,
    [null, null, null, null, [362, 246, 100, 97], [422, 209, 143, 159]]);
}
