import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const [prefix] = process.argv.slice(2);
const read = key => readFileSync(`${prefix}-${key}.json`);
const trace = read('chromium');
const { traceEvents } = JSON.parse(trace);
const { sync, frames, nodes, slow } = JSON.parse(read('probes'));
const { times, reached, calls } = JSON.parse(read('walk'));
const anchor = traceEvents.find(event => event.name === 'PF12');
assert.ok(anchor);
assert.equal(frames.length,times.length+1);
assert.equal(reached.length,17);
const fields = ['UpdateLayoutTree','Layout','MinorGC','MajorGC','Paint','Layerize','PrePaint','FireAnimationFrame'];
const totals = frames.map(() => Object.fromEntries(fields.map(key => [key,0])));
const selectors = {};
const inThread = traceEvents.filter(event => event.tid === anchor.tid && event.pid === anchor.pid);
let cursor = 0;
for (const event of inThread.sort((left,right) => left.ts-right.ts)) {
  const start = (event.ts-anchor.ts)/1000+sync;
  if (start >= frames.at(-1).start) break;
  if (event.name === 'StyleInvalidatorInvalidationTracking' && start >= frames[0].start) {
    for (const { selector } of event.args.data.selectors ?? []) selectors[selector] = (selectors[selector] ?? 0)+1;
  }
  if (event.ph !== 'X' || !fields.includes(event.name)) continue;
  const end = start+event.dur/1000;
  while (frames[cursor+1].start <= start) cursor++;
  for (let index=cursor; index<times.length && frames[index].start<end; index++) {
    const overlap = Math.min(end,frames[index+1].start)-Math.max(start,frames[index].start);
    totals[index][event.name] += Math.max(0,overlap);
  }
}

function classify(probe, timeline) {
  if (probe.capture >= 10) return 'capture';
  if (probe.texture >= 10) return 'texture';
  if (probe.compile >= 10) return 'program';
  if (probe.audio >= 10) return 'audio';
  if (timeline.UpdateLayoutTree+timeline.Layout >= 15) return 'DOM';
  if (timeline.MajorGC+timeline.MinorGC >= 10) return 'GC';
  if (probe.actors+probe.bones >= 9) return 'rig';
  if (probe.update >= 15) return 'update';
  return probe.main-probe.world >= 15 ? 'draw' : 'mixed';
}

const counts = {}, rows = [], round = value => +value.toFixed(3);
for (const [index,time] of times.entries()) {
  const probe = frames[index], timeline = totals[index];
  assert.ok(Math.abs(frames[index+1].start-probe.start-time)<.001);
  if (time <= 50) continue;
  const label = classify(probe,timeline);
  counts[label] = (counts[label] ?? 0)+1;
  const leg = reached.findIndex(([end]) => end>index);
  const row = { frame:index+1,leg,calls:calls[index],time,label,offset:probe.start-frames[0].start,
    ...probe, ...timeline, draw:probe.main-probe.world };
  rows.push(Object.fromEntries(Object.entries(row).map(([key,value]) => [key,typeof value==='number'?round(value):value])));
}
const stats = {};
for (const field of ['actors','bones','world','main','texture','compile','capture','audio','update','render',...fields]) {
  const series = times.map((time,index) => totals[index][field] ?? frames[index][field]);
  const samples = series.toSorted((left,right) => left-right);
  stats[field] = { count:series.filter(Boolean).length, mean:round(series.reduce((sum,value) => sum+value,0)/series.length),
    p50:round(samples[samples.length>>1]),p95:round(samples[Math.floor(.95*samples.length)]),max:round(samples.at(-1)) };
}
const summary = {traceSha256:createHash('sha256').update(trace).digest('hex'), pid:anchor.pid,tid:anchor.tid,
  sync, timestamp:anchor.ts, frames:times.length, long:rows.length, counts, stats, selectors, nodes, slow, rows};
writeFileSync(prefix+'-long.json',JSON.stringify(summary,null,2)+'\n');
console.log(prefix,summary.frames,summary.long,counts,stats.UpdateLayoutTree);
