import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const round10 = process.argv.includes('--r10');
const round9 = round10 || process.argv.includes('--r9');
const round8 = process.argv.includes('--r8');
const round = round10 ? 'r10' : round9 ? 'r9' : round8 ? 'r8' : 'r7';
const output = 'lanes/V-qa/' + round;
const shots = 'lanes/V-qa/shots/' + round;
const raw = 'assets-src/V-qa/' + round;
async function montage(name, frames, overlay) {
  const sharp = createRequire(import.meta.url)('sharp');
  mkdirSync(shots, { recursive: true });
  const tiles = frames.map((frame, index) => ({ input: raw + '/' + frame + '.jpg',
    left: index % 2 * 669, top: Math.floor(index / 2) * 377 }));
  if (overlay) tiles.push({ input: Buffer.from(overlay), left: 0, top: 0 });
  await sharp({ create: { width: 1336, height: Math.ceil(frames.length / 2) * 377 - 2,
    channels: 3, background: '#0B1930' } }).composite(tiles).webp({ quality: 91 }).toFile(shots + '/' + name + '.webp');
}

const load = file => JSON.parse(readFileSync(file, 'utf8'));
function verifyExit({ load, visit, series, console: messages }) {
  assert.deepEqual([load.width, load.height], [667, 375]);
  assert.equal(visit.id, 'interior_06');
  assert(visit.exitButton.reachable && visit.exitButton.input === 'tap' && visit.outside.walking && visit.outside.visible);
  assert(!messages.some(message => message.type === 'pageerror'));
  assert.equal(series.length, 5);
  for (const { taps, movie: [before, after] } of series) {
    assert.equal(new Set(taps.map(print => print.name)).size, 5);
    assert(after.src === '/gift/v1.mp4' && after.frames > before.frames && after.time > before.time);
  }
  console.log('V18: 25 photo taps, 5 films, exit reachable. Check the centre of the exit shot visually.');
}

const exitProof = process.argv.includes('--pack-exit');
assert(!exitProof || round === 'r7', 'Use --pack-exit only for V7');
if (exitProof) {
  const run = load(raw + '/r7-exit.json');
  assert(run.completed);
  const [visit] = run.visits;
  const series = run.rounds.map(pass => {
    assert(pass.prints.length === 5 && pass.prints.every(print => print.match && print.input === 'tap'));
    assert(pass.screen.open);
    return { taps: pass.prints.map(({ name, x, y }) => ({ name, x, y })), movie: pass.movie };
  });
  const result = { chromium: run.chromium, load: run.load, visit, series, console: run.console };
  verifyExit(result);
  mkdirSync(output, { recursive: true });
  writeFileSync(output + '/exit.json', JSON.stringify(result, null, 2) + '\n');
  await montage('exit', ['r7-exit-enter-06', 'r7-exit-room-06', 'r7-exit-1-lightbox', 'r7-exit-5-movie',
    'r7-exit-5-attic', 'r7-exit-leave-06']);
  process.exit(0);
}

const pack = process.argv.includes('--pack');
if (!pack && round === 'r7') verifyExit(load(output + '/exit.json'));
const data = load(pack ? raw + '/' + round + '-journey.json' : output + '/journey.json');
const pair = name => [name, name + '-him'];
const groups = {
  welcome: ['01-link', '02-envelope', '03-tree', '04-letter', ...pair('05-village')],
  santa: ['06-santa', '07-talk-0', '07-talk-1', '07-talk-2', '08-gift', '10-landed'],
  sleigh: [...pair('09-invite'), ...pair('09-ride-8'), ...pair('09-ride-31'), ...pair('09-ride-58')],
  wings: ['11-wardrobe', '12-flight', '12-flight-him', '13-landing'],
  attic: ['14-door', '15-attic', '16-photo', '16-video', '17-exit', '18-market'],
  prints: ['19-print', '20-polaroids', '21-polaroid', '23-map'],
  couple: [...pair('22-hands'), ...pair('22-hug'), ...pair('22-dance')],
  finale: [...pair('24-finale-10'), ...pair('24-finale-19'), ...pair('24-finale-38')],
  return: ['25-stay', '26-back', '26-back-him', '27-stars'],
  offline: ['27-stars', '28-offline', '29-offline-walk', '30-offline-stars'],
  movement: [...pair('27-moved'), '27-home', '27-stars'],
};
if (round8) groups.landing = [...pair('05-apart'), ...pair('10-landed')];
if (round9) {
  groups.spawn = [...pair('05-together'), ...pair('27-together'), ...pair('27-moved')];
  groups.dawn = ['05-together', '29-dawn', '27-home', '29-dawn-late'];
}
assert(data.completed && data.device.secure && data.device.touch > 0);
assert.deepEqual([data.device.width, data.device.height], [667, 375]);
assert.equal(new Set(data.pids).size, 2);
assert.equal(data.wire.length, 2);
assert.equal(data.server.sockets, 2);
assert(data.server.gift && data.server.br);
assert(data.wire.every(phone => !phone.closed && phone.sent > 0 && phone.received > 0));
for (const step of data.steps) {
  assert.equal(step.phones.length, 2);
  assert(step.phones.every(phone => phone.net === 'connected'), step.name);
  assert(Object.values(groups).some(group => group.includes(step.name)), step.name);
}
const at = name => data.steps.find(step => step.name === name).phones;
const expected = new Set(Object.values(groups).flat().filter(name => !name.endsWith('-him') &&
  name !== '01-link' && !name.includes('offline') && !name.startsWith('29-dawn')));
assert.deepEqual(new Set(data.steps.map(step => step.name)), expected);
for (const name of ['05-village', '22-hands', '22-hug', '22-dance', '26-back']) {
  assert.deepEqual(at(name).map(phone => [phone.role, phone.sees]), [['her', 'him'], ['him', 'her']]);
}
assert.deepEqual(['04-letter', '08-gift', '12-flight', '16-photo', '22-dance', '27-stars'].map(name =>
  at(name)[0].stars), [1, 2, 3, 4, 5, 6]);
assert.deepEqual(data.media.map(point => point.target.split('-')[0]), ['attic', 'attic', 'market', 'memory']);
const [before, after] = data.media[1].video;
assert(after.path === '/gift/v1.mp4' && after.frames > before.frames && after.time > before.time);
assert.deepEqual(data.sleigh[0], [['net:send', 'start'], ['net:send', 'exit']]);
assert(data.rideSeconds > 73 && data.rideSeconds < 80);
assert(!data.offline.online && data.offline.fromCache > 0 && data.offline.memories === 6 && !data.offline.errors.length);
assert([0, 503].includes(data.offline.probe) && data.offline.after[0] > data.offline.before[0] + 1);
assert(!data.console.some(message => message.type === 'pageerror'));
assert(data.returned.length === 3 && data.returned.every(sample => sample.active && sample.group));
assert(data.returned[1].position[0] > 2 && Math.abs(data.returned[2].position[0]) < .1);
const inverted = [];
for (const name of ['05-village', ...(round8 ? ['05-apart'] : []), '08-gift', '10-landed', '11-wardrobe', '12-flight', '13-landing',
  '14-door', '22-hands', '22-hug', '22-dance', '26-back', '27-home']) {
  const poses = data.posture[name];
  assert.equal(poses.length, 2);
  for (const [phone, actors] of poses.entries()) {
    assert.deepEqual(actors.map(actor => actor.role), ['her', 'him']);
    if (actors.some(actor => actor.up <= 0 || actor.headY <= actor.footY)) inverted.push(name + '@' + (phone + 1));
  }
}
if (pack) {
  mkdirSync(output, { recursive: true });
  for (const [name, frames] of Object.entries(groups)) await montage(name, frames);
  if (round === 'r7') await montage('p1', [...pair('09-invite'), '11-wardrobe', '22-hug'],
    '<svg width="1336" height="752" fill="none" stroke="#ff6f60" stroke-width="3">' +
    '<ellipse cx="581" cy="36" rx="77" ry="29"/><ellipse cx="1002" cy="299" rx="288" ry="64"/>' +
    '<ellipse cx="134" cy="685" rx="74" ry="58"/><ellipse cx="998" cy="562" rx="155" ry="104"/></svg>');
  writeFileSync(output + '/journey.json', JSON.stringify(data, null, 2) + '\n');
}
console.log(data.steps.length, 'online checkpoints, 2 browsers, 6 stars, offline OK');
const received = data.sleigh[1].some(([event, phase]) => event === 'net:event' && phase === 'start');
if (data.invited && received && data.wire[0].sentRide && data.wire[1].receivedRide) console.log('Sleigh invitation delivered');
else {
  console.error('V19: no shared sleigh invitation. Check O-net and Y-santa.');
  process.exitCode = 1;
}
if (inverted.length) {
  console.error('V20: inverted actors:', inverted.join(', '));
  process.exitCode = 1;
}
if (round8 || round9) {
  assert.deepEqual(data.sleigh[1], [['net:event', 'start'], ['net:event', 'exit']]);
  assert(data.wire[0].sentRide >= 2 && data.wire[1].receivedRide >= 2);
  for (const seconds of [8, 31, 58]) {
    const [first, second] = at('09-ride-' + seconds);
    assert(first.eye[1] > 4 && second.eye[1] > 4, 'Both cameras must be airborne');
  }
  assert(data.returned.every(sample => sample.actors.every(actor => actor.visible)));
  if (!inverted.length) console.log('V20: upright on both screens at', Object.keys(data.posture).length, 'checkpoints');
  const { checkFocus } = await import('./check-r8.mjs');
  await checkFocus({ pack, load, raw, output, montage, round });
  if (round9) {
    for (const [start, end, sign] of [['05-together', '06-santa', -1], ['27-together', '27-moved', 1]]) {
      const [local, peer] = at(start);
      assert([local, peer].every(({ pos }) => Math.abs(pos[0]) < 1 && pos[2] === 7));
      assert((at(end)[0].pos[0] - local.pos[0]) * sign > 1);
      assert.deepEqual(at(end)[1].pos, peer.pos);
    }
    for (const [key, dawn] of [['first', 0], ['stayed', 0], ['returned', 1], ['late', 1]]) {
      assert.deepEqual(data.light[key].dawn, [dawn], key);
      assert.equal(data.light[key].fog, dawn ? '7586a9' : '1b3762');
    }
    assert(data.light.late.at >= 33);
    console.log('D8: night until reload, offline dawn at start and after 32s');
    if (round10) {
      const { checkRelease } = await import('./check-r10.mjs');
      await checkRelease({ pack, load, raw, output, montage });
    } else {
      const { checkMarket } = await import('./round9.mjs');
      await checkMarket({ pack, load, raw, output, montage });
    }
  }
}
