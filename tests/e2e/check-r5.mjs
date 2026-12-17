import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = name => readFileSync(`lanes/V-qa/r5/${name}`, 'utf8');
const flows = JSON.parse(load('flows.json'));
const samples = JSON.parse(load('perf.json'));
const log = load('console.log');
assert.doesNotMatch(log, /^pageerror:|[?&#](?:r|k|token)=[\w-]+/m);
assert.equal(Object.keys(flows).length, 6);
assert.equal(samples.length, 6);
const blockers = [];
for (const [width, height] of [[667, 375], [844, 390], [1366, 768]]) {
  const walk = flows[`r5-${width}`], fonts = flows[`r5-font-${width}`];
  assert(walk.completed && fonts.completed);
  for (const visit of [walk.load, walk.peer, fonts.load]) {
    assert.deepEqual([visit.width, visit.height], [width, height]);
    assert(visit.readyMs > 0);
  }
  for (const stage of ['explore', 'walk']) {
    const report = samples.find(sample => sample.name === walk.name && sample.stage === stage)?.report;
    assert(report && report.fps > 0 && report.calls > 0 && report.triangles > 0);
    const cap = { 1: [80, 450000], 2: [95, 900000] }[report.tier];
    if (cap && (report.calls > cap[0] || report.triangles > cap[1])) blockers.push(`V02 ${width} ${stage} over budget`);
  }
  const roomNumbers = ['01', '02', '03', '04', '05', '06', '07', '08', '06'];
  assert.deepEqual(walk.visits.map(room => room.id), roomNumbers.map(id => `interior_${id}`));
  for (const visit of walk.visits) {
    const house = visit.id.replace('interior_', 'house_');
    assert.deepEqual(visit.events, [['world:enter', house], ['world:exit', house]]);
    assert(visit.model.bytes && visit.model.status === 200 && visit.model.mount === 'spawn');
    assert(!visit.inside.visible && visit.outside.visible && visit.inside.walking);
    assert(Array.isArray(visit.tags));
    for (const [target, probe] of [[visit.label, visit.entryButton], ['Ra quảng trường', visit.exitButton]]) {
      assert(probe.reachable && probe.target === target && probe.width > 0 && probe.height > 0);
      assert.equal(probe.input, width < 1000 ? 'tap' : 'click');
    }
    if (width < 1000) assert(visit.entryButton.gap > 0, `V11 ${width} ${house}: heart missing or overlapping`);
  }
  assert.equal(new Set(walk.santa).size, 3);
  assert(walk.checks.includes('3 lines and inventory:add'));
  assert(walk.photo.name.startsWith('attic-print-') && walk.screen.name === 'attic-cinema');
  if (!walk.screen.open) blockers.push(`V17 ${width} projector did not stay open on first ${walk.screen.input}`);
  assert.equal(walk.prints.length, walk.load.memories - 1);
  const missed = walk.prints.filter(print => !print.match);
  if (missed.length) blockers.push(`V15 ${width} missed print centers: ${missed.map(print => print.src).join(', ')}`);
  if (walk.overlap.some(step => step.length)) blockers.push(`V16 ${width} chat overlaps name during Santa dialogue`);
  const [start, end] = walk.movie;
  assert(start.width > 0 && !start.controls && end.time > start.time && end.frames > start.frames);
  assert(walk.checks.includes('snow selected after reopening wardrobe'));
  assert.equal(new Set(walk.received).size, 2);
  assert(fonts.online.online && fonts.offline.fromWorker && !fonts.offline.online);
  assert.equal(fonts.probe, 'net::ERR_INTERNET_DISCONNECTED');
  if (!fonts.online.loaded) blockers.push(`V13 ${width} missing online control`);
  else if (!fonts.offline.loaded) blockers.push(`V13 ${width} Great Vibes missing offline`);
  console.log(`${width}x${height}: 8 doors + attic revisit, Santa, photo, movie, wardrobe, bidirectional chat`);
}
console.log('Evidence OK: 6 runs, 6 perf samples, 27 room visits. V14 requires visual review.');
for (const message of blockers) console.log(message);
if (process.argv.includes('--gate') && blockers.length) process.exitCode = 1;
