import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';

const [version] = process.argv.slice(2);
assert.match(version, /^[a-z0-9]+$/);
const source = 'assets-src/PF-perf/';
const dest = 'lanes/PF-perf/shots/r15/';
mkdirSync(dest, {recursive:true});
const read = file => JSON.parse(readFileSync(source+file+'.json','utf8'));
const save = (file, value) => writeFileSync(dest+file+'.json',JSON.stringify(value,null,2)+'\n');
const reports = {}, samples = {};
let failures = 0;
for (const [label, rates] of [
  ['pf15a',[6,4]], ['pf15a2',[6,4]], ['pf15tierbase',[1]], ['pf15widebase',[1]],
  ['pf15'+version,[6,4]], ['pf15'+version+'2',[6,4]], ['pf15tier'+version,[1]], ['pf15wide'+version,[1]],
]) {
  for (const rate of rates) {
    const key = label+'/'+rate+'x', file = 'r10/'+key;
    const report = read(file), sample = read(file+'-walk');
    assert(report.complete);
    assert.deepEqual(report.errors,[]);
    assert.equal(report.device.tier, rate === 1 ? 1 : 0);
    assert(report.device.scale >= .75);
    const wide = label.startsWith('pf15wide');
    assert.deepEqual(report.device.buffer,wide ? [2080,961] : rate === 1 ? [1334,750] : [1000,562]);
    assert(report.device.dpr >= report.device.nativeDpr * .75);
    assert.equal(sample.reached.length,17);
    const {times,calls,triangles} = sample;
    const {summary} = report.spots.walk;
    assert.equal(times.length,summary.frames);
    assert.equal(times.length,calls.length);
    assert.equal(times.length,triangles.length);
    const fps = 1000*times.length/times.reduce((sum,value)=>sum+value,0);
    const p95 = times.toSorted((left,right)=>left-right)[Math.floor(.95*times.length)];
    const count = times.filter(value=>value>50).length;
    assert.equal(+fps.toFixed(2),summary.fps);
    assert.equal(+p95.toFixed(3),summary.p95);
    assert.equal(count,summary.over50);
    assert.equal(Math.max(...calls),summary.calls[1]);
    assert.equal(Math.max(...triangles),summary.triangles[1]);
    const overBudget = calls.filter((value,index) => value>80 || triangles[index]>450000).length;
    const pass = rate === 1 ? Math.max(...calls)<=80 && Math.max(...triangles)<=450000
      : fps>=28 && p95<=50 && count<.03*times.length;
    console.log(key,pass,summary.fps,summary.p95,count,times.length,summary.calls,summary.triangles);
    if (!pass && (label.endsWith(version) || label === 'pf15'+version+'2')) failures++;
    reports[key] = {pass,overBudget,...report};
    samples[key] = sample;
  }
}
save('walk',reports);
writeFileSync(dest+'intervals.json.gz',gzipSync(JSON.stringify(samples)));
const frames = [
  ['wide', .5,.75], ['sign', .53,.52], ['walk', .54,.52], ['portrait', .51,.29], ['motion', .48,.59],
];
for (const phone of ['iphone','android','low']) {
  const pair = ['pf15draw','pf15'+version].map(label => 'r14/'+label+'/'+phone);
  const [before,after] = pair.map(read);
  assert.deepEqual(before.errors,[]);
  assert.deepEqual(after.errors,[]);
  save(phone,{before,after});
  for (const [view] of frames) {
    const old = before.shots[view], frame = after.shots[view];
    assert.equal(frame.tier,old.tier);
    assert.equal(frame.dpr,old.dpr);
    assert.deepEqual(frame.color,old.color);
    assert.equal(frame.error,0);
    assert.deepEqual(frame.color,phone === 'low' ? [1899,877] : [2080,961]);
    if (phone !== 'low') {
      assert.equal(frame.proxies,0);
      if (view === 'walk' || view === 'motion') assert(frame.calls <= 80 && frame.triangles <= 450000);
    }
    if (view === 'wide' || view === 'sign') assert.deepEqual(frame.camera,old.camera);
    assert.equal(frame.draws.reduce((total,draw)=>total+draw[1],0),frame.calls);
    assert.equal(frame.draws.reduce((total,draw)=>total+draw[2],0),frame.triangles);
    console.log(phone,view,old.calls,old.triangles,'->',frame.calls,frame.triangles);
  }
  for (const detail of [false,true]) {
    const width = detail ? 724 : 680, height = detail ? 428 : 314;
    const images = [];
    for (const [row,[view,east,south]] of frames.entries()) {
      for (const [column,stem] of pair.entries()) {
        const image = sharp(source+stem+'-'+view+'.webp');
        if (detail) {
          const size = await image.metadata();
          image.extract({left:Math.round(size.width*east-width/2),top:Math.round(size.height*south-height/2),width,height});
        } else image.resize(width,height);
        images.push({input:await image.png().toBuffer(),left:column*width,top:row*height});
      }
    }
    const sheet = await sharp({create:{width:width*2,height:height*frames.length,channels:3,background:'#000'}})
      .composite(images).webp({quality:detail?94:88}).toBuffer();
    writeFileSync(dest+phone+(detail?'-detail':'-scene')+'.webp',sheet);
  }
}
if (failures) {
  console.error('PF15: '+failures+' post-change walk runs missed their targets.');
  process.exitCode = 1;
}
