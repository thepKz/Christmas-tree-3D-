import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const pack = process.argv.includes('--pack');
const source = 'assets-src/V-qa/r11/';
const output = 'lanes/V-qa/r11/';
const widths = [667, 844, 932, 390, 1366, 1920];
const names = [...widths, 'doors', 'journey', 'market', 'slow'];
const records = {};
for (const name of names) {
  const path = pack ? source + 'r11-' : output;
  const record = JSON.parse(readFileSync(path + name + '.json', 'utf8'));
  assert.equal(record.name, 'r11-' + name);
  assert(record.completed && !record.console.some(entry => entry.type === 'pageerror'), record.name);
  assert(!/[?#&](r|k|token)=[\w-]+/.test(JSON.stringify(record)));
  records[name] = record;
}
for (const [index, width] of widths.entries()) {
  const { load, repeat, motion, audio, gl, checks, errors, perf } = records[width];
  for (const visit of [load, repeat]) {
    assert.deepEqual([visit.width, visit.height, visit.memories], [width, [375, 390, 430, 844, 768, 1080][index], 6]);
  }
  assert.equal(errors.length, 2);
  assert(audio.length === 2 && audio.every(track => track.seconds > .5 && track.peak > .0001 && !track.muted));
  assert(motion.run.speed > motion.walk.speed && motion.walk.speed > 0 && motion.jump.position[1] > motion.ground.position[1] + .2);
  if (width === 390) assert(checks.includes('rotate and resume'));
  if (width === 667) assert(checks.includes('wardrobe copy'));
  if (width === 844 || width === 1366) {
    assert.deepEqual(gl.after.events, ['lost', 'restored']);
    assert(!gl.after.lost && gl.after.calls && gl.after.time > gl.before.time);
  }
  console.log(width, 'ready', load.readyMs, repeat.readyMs, 'ms, tier', perf.tier, 'draws', perf.calls, 'tris', perf.triangles);
}
const { doors, journey, market, slow } = records;
assert.equal(doors.visits.length, 8);
for (const [index, room] of doors.visits.entries()) {
  const house = 'house_0' + (index + 1);
  assert.deepEqual(room.events, [['world:enter', house], ['world:exit', house]]);
  assert(room.model.status === 200 && room.entryButton.reachable && room.exitButton.reachable && room.outside.visible);
}
for (const pair of [journey, market]) {
  assert(pair.pids.length === 2 && pair.pids[0] === pair.pids[1]);
  assert(pair.wire.every(wire => wire.sent && wire.received));
  assert(pair.steps.every(step => step.phones.every(phone => phone.net === 'connected')));
  assert(pair.posture['05-village'].flat().every(role => role.vrm && role.knit));
}
const state = name => journey.steps.find(step => step.name === name).phones[0];
assert(journey.invited && journey.rideSeconds > 73 && journey.rideSeconds < 80);
assert.equal(journey.received.length, 2);
assert(state('12-flight').pos[1] > 3 && state('12-glide').pos[1] > 0 && state('13-landing').pos[1] < .1);
assert.equal(state('27-stars').stars, 6);
assert.equal(journey.media.length, 4);
const [before, after] = journey.media.find(item => item.video).video;
assert(after.frames > before.frames && after.time > before.time);
const { online, probe, fromCache, errors, before: start, after: finish } = journey.offline;
assert(!online && [0, 503].includes(probe) && fromCache > 0 && !errors.length && finish[0] > start[0] + 1);
assert(market.wire.every(wire => wire.connections === 2));
const game = label => market.game.find(step => step.label === label).phones;
for (const phone of game('rejoin-2')) assert.deepEqual(phone.mounts, [2, 2, 0, 0, 0]);
for (const label of ['won', 'rejoin-5', 'shared-gift']) {
  for (const phone of game(label)) {
    assert.deepEqual(phone.mounts, [2, 2, 2, 2, 2]);
    assert.equal(phone.won, 1);
    assert.deepEqual(phone.gifts, ['market-starlight']);
  }
}
assert.equal(slow.profile.downloadThroughput, 50000);
assert(slow.states.village.active && slow.states.village.memories === 6 && slow.walked > 1);
console.log('8 rooms, 2 contexts,', journey.steps.length, 'online checkpoints, 6 stars,', fromCache, 'SW responses');
console.log('5 baubles, 2 rejoins, 3G envelope/village samples (ms)', slow.states.envelope.ms, slow.states.village.ms);
if (pack) {
  mkdirSync(output, { recursive: true });
  for (const name of names) writeFileSync(output + name + '.json', JSON.stringify(records[name], null, 2) + '\n');
}
