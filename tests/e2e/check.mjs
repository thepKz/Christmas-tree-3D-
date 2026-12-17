import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../../lanes/V-qa/r4/${name}`, import.meta.url), 'utf8');
const flows = JSON.parse(read('flows.json'));
const perf = JSON.parse(read('perf.json'));
const sizes = ['844x390', '915x412', '667x375', '390x844', '1366x768', '1920x1080'];
const runs = [...sizes, 'passcode', 'lifecycle', 'desktop', 'background', 'social', 'control', 'slow', 'offline', 'offline1x', 'doors'];
for (const name of runs) assert(flows[name]?.completed && flows[name].checks.length, `Missing run: ${name}`);
const log = read('console.log');
assert.doesNotMatch(log, /^pageerror:|[?&#](?:r|k|token)=[\w-]+/m);
for (const size of sizes) {
  const { load, media, events } = flows[size];
  assert.equal(`${load.width}x${load.height}`, size);
  assert.deepEqual(events.filter(([name]) => name === 'mode:change').map(([, detail]) => detail.mode), ['walk', 'story']);
  assert.deepEqual(media.map(item => item.index).sort((left, right) => left - right),
    Array.from({ length: load.memories }, (_, index) => index));
  assert(media.every(item => item.width && item.height) && media.some(item => item.playback > 0));
  assert.deepEqual(events.filter(([name]) => name === 'story:phase').map(([, event]) => event.phase),
    ['reveal', 'explore', 'letter', 'finale', 'intro']);
}
for (const name of [...sizes, 'passcode', 'doors']) {
  const stages = name === '390x844' ? ['portraitPerf', 'explore', 'village'] : ['explore', 'village'];
  for (const stage of stages) {
    const reports = perf.filter(sample => sample.name === name && sample.stage === stage);
    assert.equal(reports.length, 1, `${name}: ${stage}`);
    const { calls, triangles, fps, tier } = reports[0].report;
    assert(calls > 0 && triangles > 0 && fps > 0 && [0, 1, 2].includes(tier));
  }
}
const { doors, background, lifecycle, offline, control, social, slow } = flows;
assert.deepEqual(background.visibility.map(event => event.state), ['hidden', 'visible']);
assert(lifecycle.after.active && !lifecycle.after.lost && lifecycle.after.time > lifecycle.before.time);
assert(offline.second.fromWorker && offline.cache.models.includes('/models/village/houses.glb') && !offline.cache.hasSocket);
assert.equal(offline.probe, 'net::ERR_INTERNET_DISCONNECTED');
assert(offline.second.dpr === 2 && flows.offline1x.second.dpr === 1 && flows.offline1x.second.fromWorker);
assert(offline.first.online && offline.returning.online && offline.first.character === 'him' && offline.first.muted);
assert(offline.first.position[0] > 2 && offline.first.direct === 0);
for (const visit of [offline.returning, offline.second]) {
  assert.equal(visit.direct, 1);
  assert.equal(visit.memories, offline.load.memories);
}
assert(offline.outfits.length === 2 && offline.outfits.every(item => item.thumbnails === 4));
assert(offline.santa.gift && offline.santa.signals === 1 && offline.checks.includes('offline local chat'));
for (const run of [flows.offline1x, offline]) {
  const { video } = run.icons;
  assert(video.target > 0 && video.after >= video.target);
}
assert(doors.houses.length && doors.homeStillWalking);
assert(slow.atSkip && slow.recovery && slow.letterStatus, 'Repeat the 3G quick-letter check');
assert(control.checks.includes('chat in both directions'));
assert.equal(doors.hud.faces, 2);
const roomIds = Array.from({ length: 8 }, (_, index) => 'interior_0' + (index + 1));
for (const run of [doors, offline]) assert.deepEqual(run.visits.map(visit => visit.id), roomIds);
const visits = [doors, offline].flatMap(run => run.visits.map(visit => ({ ...visit, run: run.name })));
for (const { id, model, inside, outside, events } of visits) {
  assert(model.status === 200 && model.bytes > 0 && model.mount === 'spawn');
  assert.equal(typeof inside.snowVisible, 'boolean');
  assert.equal(typeof outside.snowVisible, 'boolean');
  assert(!inside.visible && outside.visible && outside.walking && outside.colliders > inside.colliders);
  assert.deepEqual(events, ['world:enter', 'world:exit'].map(name => [name, id.replace('interior', 'house')]));
}
console.log(`Evidence OK: ${runs.length} runs, ${sizes.length} viewports, ${perf.length} perf samples, ${visits.length} room visits`);

const blocked = [];
const trapped = sizes.filter(size => !flows[size].back.backVisible || flows[size].back.stillWalking);
if (trapped.length || (!doors.hud.backBoxes && doors.homeStillWalking)) blocked.push(`V01 touch return: ${trapped.length}/${sizes.length} in matrix, latest back rects=${doors.hud.backBoxes}`);
const caps = { 1: [80, 450000], 2: [95, 900000] };
const limited = perf.filter(({ stage, report }) => stage !== 'portraitPerf' && caps[report.tier]);
const over = limited.filter(({ report }) => report.calls > caps[report.tier][0] || report.triangles > caps[report.tier][1]);
if (over.length) blocked.push(`V02 over budget: ${over.length}/${limited.length} tier 1/2 samples`);
if (!social.checks.includes('chat in both directions')) blocked.push(`V03 chat: default buttons=${social.chatButtons}, control=${control.chatButtons}`);
if (slow.letterStatus !== 'matched') blocked.push('V04 quick letter unavailable on 3G');
const instances = counts => counts.full + counts.reduced;
if (!instances(offline.online) || instances(offline.offline) < instances(offline.online)) {
  blocked.push('V05 GLB houses: ' + instances(offline.online) + ' online, ' + instances(offline.offline) + ' offline');
}
if (!doors.houses.some(mesh => /\/glb(-lod)?$/.test(mesh.name))) blocked.push('V06 no GLB facades in frame');
for (const visit of [offline.returning, offline.second]) {
  const origin = offline.first;
  const drift = Math.hypot(...visit.position.map((value, index) => value - origin.position[index]));
  if (drift > .05 || visit.muted !== origin.muted || visit.character !== origin.character) blocked.push('Returning walk state lost');
}
for (const { run, id, model, inside, outside, entryButton, exitButton } of visits) {
  if (model.requests !== 1) blocked.push('Unexpected GLB request count: ' + run + ' ' + id);
  if (inside.snowVisible || !outside.snowVisible) blocked.push('V08 snow visibility: ' + id);
  if (log.includes('[gltf] timeout /models/village/' + id + '.glb')) blocked.push('V10 timeout after load: ' + id);
  for (const [step, probe] of Object.entries({ entryButton, exitButton })) {
    assert(probe.width > 0 && probe.height > 0 && typeof probe.reachable === 'boolean');
    if (probe.reachable) assert.equal(probe.input, 'tap');
    else blocked.push(['V11', run, id, step, 'covered by', probe.target, '(' + probe.input + ')'].join(' '));
  }
}
for (const [run, path] of [[flows.offline1x, '/ui/signs.webp'], [offline, '/ui/signs@2x.webp']]) {
  if (!run.icons.signs.some(sign => sign.path === path && sign.status === 200 && sign.bytes > 0)) {
    blocked.push('V12 offline HUD atlas missing: ' + path);
  }
}
if (/^http: 503 .*\/ui\/[^/]*\.webp$/m.test(log)) blocked.push('V12 offline UI returned 503');
if (offline.returning.script.loaded && !offline.second.script.loaded) blocked.push('V13 offline welcome script missing');
for (const finding of new Set(blocked)) console.log(finding);
if (process.argv.includes('--gate') && blocked.length) process.exitCode = 1;
