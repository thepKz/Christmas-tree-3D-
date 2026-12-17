import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

globalThis.self = globalThis;
globalThis.createImageBitmap = async blob => Buffer.from(await blob.arrayBuffer());
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const baseline = process.argv[2] || 'e09f4b9';

async function load(bytes, who) {
  const { scene, animations } = await loader.parseAsync(Uint8Array.from(bytes).buffer,'');
  const body = scene.getObjectByName(who+'Body');
  const clips = animations.map(clip=>clip.tracks.map(({name,times,values})=>[name,times,values]));
  return { geometry:body.geometry, clips, atlas:body.material.map.image };
}

function widthAt(geometry, height, minInk) {
  const { position, _surface } = geometry.attributes;
  const index = geometry.index.array;
  const crossings = [];
  for (let slot=0;slot<index.length;slot++) {
    const start = index[slot], end = index[slot%3===2 ? slot-2 : slot+1];
    if (_surface.getX(start)!==4 || _surface.getY(start)<minInk) continue;
    const below = position.getY(start), above = position.getY(end);
    if (below<=height && height<above) {
      const unit = (height-below)/(above-below);
      crossings.push(position.getX(start)*(1-unit)+position.getX(end)*unit);
    }
  }
  assert(crossings.length);
  return Math.max(...crossings)-Math.min(...crossings);
}

for (const who of ['her','him']) for (const suffix of ['','_lod1']) {
  const file = `public/characters/${who}/${who}${suffix}.glb`;
  const oldBytes = execFileSync('git',['show',baseline+':'+file],{maxBuffer:2000000});
  const bytes = readFileSync(file);
  const old = await load(oldBytes,who), current = await load(bytes,who);
  assert.deepEqual(current.clips,old.clips);
  assert(Buffer.isBuffer(current.atlas) && current.atlas.length>0);
  assert.deepEqual(current.atlas,old.atlas);
  const before = old.geometry, after = current.geometry;
  assert.equal(after.index.count,before.index.count);
  let fixed = 0;
  for (let slot=0;slot<after.index.count;slot++) {
    const first = before.index.getX(slot), second = after.index.getX(slot);
    const kind = before.attributes._surface.getX(first);
    assert.equal(after.attributes._surface.getX(second),kind,`material mismatch at ${slot}`);
    if (kind===4) continue;
    for (const name of ['position','normal','uv','skinIndex','skinWeight']) {
      const source = before.attributes[name], result = after.attributes[name];
      for (let component=0;component<source.itemSize;component++) {
        assert.equal(result.getComponent(second,component),source.getComponent(first,component),`${file} ${slot} ${name}`);
      }
    }
    fixed++;
  }
  console.log(file,bytes.length-oldBytes.length,'B delta;',after.index.count,'index slots,',fixed,'non-hair,',current.clips.length,'clips + atlas matched');
  if (who==='him') {
    const {eyeLine,halfWidth} = JSON.parse(readFileSync('public/characters/him/skeleton.json','utf8')).faceGuide;
    for (const offset of [0,40,80]) {
      const height = eyeLine+offset/1000;
      const widths = [before,after].map(mesh=>widthAt(mesh,height,.25));
      console.log(`eyes +${offset}mm`,widths.map(width=>`${(width*1000).toFixed(1)}mm (${(width/(2*halfWidth)).toFixed(2)}x)`).join(' -> '),
        `including wisps ${(widthAt(after,height,0)*1000).toFixed(1)}mm`);
    }
  }
}
