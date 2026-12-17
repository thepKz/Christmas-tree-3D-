import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => JSON.parse(readFileSync('lanes/V-qa/r6/' + file + '.json', 'utf8'));
const flows = read('flows');
const perf = read('perf');
function run(name) {
  const result = flows['r6-' + name];
  assert(result?.completed && !result.failure, name);
  return result;
}

const { samples, tier } = run('walk');
assert(tier === 0 && samples.length === 16 && samples.at(-1).elapsedMs >= 900000);
for (const [minute, row] of samples.entries()) {
  assert(row.minute === minute && row.heap > 0 && row.estimatedBytes > 0);
  if (minute % 5 === 0) assert(row.afterGC > 0);
  if (minute) {
    assert(row.frames > 0 && row.metres > 30 && !row.inactive);
    assert(row.p50 > 0 && row.p95 >= row.p50 && row.p99 >= row.p95);
  }
}
for (const level of [0, 1, 2]) {
  const { views } = run('tree-' + level);
  const sample = perf.find(row => row.report.tier === level);
  assert(sample?.report.calls > 0 && sample.report.triangles > 0);
  assert.deepEqual(views.map(view => view.name), ['street', 'star', 'cookie', 'soldier', 'gifts', 'train']);
  assert(views.every(view => view.calls > 0 && view.triangles > 0));
}
const peers = run('peers');
assert.equal(new Set(peers.pids).size, 2);
for (const name of ['herFirst', 'himFirst', 'simultaneous', 'reload', 'offline']) {
  const { pair } = peers[name];
  assert.deepEqual(pair.map(result => result.character), ['her', 'him']);
  assert(pair.every(result => result.error < .05));
}
assert(peers.herFirst.metres > .5 && peers.himFirst.metres > .5);
assert(peers.simultaneous.received === 1 && peers.reload.received === 1 && peers.reload.offset < .05);
assert(peers.reload.pair[0].outfit === 'wool' && peers.offline.pair[0].outfit === 'snow');
assert(peers.offline.down >= 10000 && peers.offline.solo.every(distance => distance > .5));
for (const height of [568, 667, 844, 915]) {
  const { audio, turns, fullscreen } = run('phone-' + height);
  assert.deepEqual(turns.map(row => row.dialog), ['rotate', undefined, 'rotate', undefined]);
  assert.deepEqual(turns.map(row => row.active), [false, false, true, true]);
  assert(turns.every(row => row.full === fullscreen));
  assert.deepEqual(audio.map(sample => sample.saved), [false, true, true, true, false, false]);
  assert(audio.every(sample => sample.saved === sample.muted && sample.pressed === String(sample.muted) &&
    sample.seconds > .5 && (sample.muted ? sample.peak < .00001 : sample.peak > .0001)));
}

const issues = [];
for (const width of [667, 844, 1366]) {
  const { rounds } = run('attic-' + width);
  const input = width < 1000 ? 'tap' : 'click';
  const direct = point => point.input === input && point.open &&
    point.events.filter(([name]) => name === 'memory:open').length === 1 &&
    !point.events.some(([name]) => name === 'memory:close');
  for (const trial of rounds) {
    const [start, end] = trial.movie;
    if (!direct(trial.screen) || !(end.time > start.time && end.frames > start.frames)) issues.push('V17 ' + width);
    if (new Set(trial.prints.map(print => print.src)).size !== 5 ||
        !trial.prints.every(print => direct(print) && print.match)) issues.push('V15 ' + width);
  }
  if (rounds.length !== 5) issues.push('Incomplete repetitions ' + width);
  const { online, offline, probe } = run('font-' + width);
  assert(online.online && !offline.online && offline.fromWorker && probe === 'net::ERR_INTERNET_DISCONNECTED');
  if (!online.loaded || !offline.loaded || online.name !== offline.name) issues.push('V13 ' + width);
  const { visits, overlap, santa } = run('labels-' + width);
  assert.deepEqual(visits.map(visit => visit.id), ['interior_02', 'interior_04']);
  assert(santa.length === 3 && overlap.length === 3);
  if (visits.some(visit => visit.afterSpeech.includes('Anh'))) issues.push('V14 inspect room ' + width);
  if (overlap.flat().length) issues.push('V16 ' + width);
}
console.log('Evidence OK:', Object.keys(flows).length, 'runs. Inspect the screenshots for occlusion and visual quality.');
if (issues.length) {
  console.log([...new Set(issues)].join('\n'));
  if (process.argv.includes('--gate')) process.exitCode = 1;
}
