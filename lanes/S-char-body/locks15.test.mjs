import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width:1024,height:1024});
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

for (const who of ['her','him']) for (const low of [false,true]) {
  const folder = 'public/characters/'+who+'/';
  const file = folder+who+(low?'_lod1':'')+'.glb';
  test(file+': root-to-tip bevels and K14 channels', async()=>{
    const bytes = Uint8Array.from(readFileSync(file));
    const {scene} = await loader.parseAsync(bytes.buffer,'');
    const body = scene.getObjectByName(who+'Body');
    assert(!Array.isArray(body.material));
    const {color,position,uv,_surface,skinIndex,skinWeight} = body.geometry.attributes;
    const locks = new Map();
    let span = 0;
    for (let vertex=0;vertex<position.count;vertex++) {
      if (_surface.getX(vertex)!==4) continue;
      const id = Math.round(255*color.getX(vertex));
      assert(Math.abs(255*color.getX(vertex)-id)<.00002);
      span = Math.max(span,Math.abs(position.getX(vertex)));
      if (!id) continue;
      const frame = color.getY(vertex);
      assert(frame===0 || frame===1);
      if (!locks.has(id)) locks.set(id,{frame,stations:new Map(),weighted:false});
      const lock = locks.get(id);
      assert.equal(frame,lock.frame);
      const down = uv.getY(vertex), across = uv.getX(vertex);
      if (!lock.stations.has(down)) lock.stations.set(down,new Set());
      lock.stations.get(down).add(across);
      assert(Math.abs(color.getZ(vertex)-(1-.91*down**3))<.00005);
      for (let slot=0;slot<2;slot++) {
        const bone = body.skeleton.bones[skinIndex.getComponent(vertex,slot)];
        if (skinWeight.getComponent(vertex,slot)>0 && /^(hair_|braid_|ahoge)/.test(bone.name)) lock.weighted=true;
      }
    }
    const frames = [...locks.values()].filter(lock=>lock.frame).length;
    assert.equal(frames,who==='her' ? low ? 15 : 17 : 13);
    assert.equal(locks.size,who==='her' ? low ? 34 : 45 : low ? 43 : 49);
    for (const [id,{stations,weighted}] of locks) {
      assert(weighted,'No spring influence on '+id);
      assert(stations.has(0) && stations.has(1));
      assert(stations.size>=5);
      for (const across of stations.values()) assert(across.has(0) && across.has(1));
    }
    const {halfWidth} = JSON.parse(readFileSync(folder+'skeleton.json','utf8')).faceGuide;
    if (who==='him') assert(span<=halfWidth+.012);
    console.log(file,locks.size,'locks',frames,'framing; outer X',Math.round(span*100000)/100,'mm');
  });
}
