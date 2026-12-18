import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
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
      if (!lock.stations.has(down)) lock.stations.set(down,new Map());
      lock.stations.get(down).set(vertex,{across,point:new Vector3().fromBufferAttribute(position,vertex)});
      assert(Math.abs(color.getZ(vertex)-(1-.91*down**3))<.00005);
      for (let slot=0;slot<2;slot++) {
        const bone = body.skeleton.bones[skinIndex.getComponent(vertex,slot)];
        if (skinWeight.getComponent(vertex,slot)>0 && /^(hair_|braid_|ahoge)/.test(bone.name)) lock.weighted=true;
      }
    }
    const frames = [...locks.values()].filter(lock=>lock.frame).length;
    assert.equal(frames,who==='her' ? low ? 15 : 17 : 13);
    assert.equal(locks.size,who==='her' ? low ? 34 : 45 : low ? 43 : 49);
    const {halfWidth,eyeLine} = JSON.parse(readFileSync(folder+'skeleton.json','utf8')).faceGuide;
    const fringe = [], widths = [], thicknesses = [];
    for (const [id,{stations,weighted,frame}] of locks) {
      assert(weighted,'No spring influence on '+id);
      assert(stations.has(0) && stations.has(1));
      assert(stations.size>=5);
      const tip=stations.get(1).values().next().value.point;
      const long=who==='her' && tip.y<eyeLine-.25;
      if (who==='him' && frame && tip.z>.065) {
        const root=[...stations.get(0).values()];
        const height=root.reduce((sum,{point})=>sum+point.y,0)/root.length;
        assert(height-eyeLine>=.134 && height-eyeLine<=.14,'Fringe root height');
        fringe.push((tip.y-eyeLine)*1000);
      }
      for (const [down,ring] of stations) {
        const section=[...ring.values()];
        const left=section.find(({across})=>across===0)?.point;
        const right=section.find(({across})=>across===1)?.point;
        assert(left && right);
        if (!long || down>.75) continue;
        const axis=right.clone().sub(left).normalize();
        const width=1000*right.distanceTo(left);
        const thickness=2000*Math.max(...section.map(({point})=>point.clone().sub(left).cross(axis).length()));
        assert(width>=25 && width<=45,id+' width '+width);
        assert(thickness>=6 && thickness<=10,id+' thickness '+thickness);
        widths.push(width);
        thicknesses.push(thickness);
      }
    }
    const range=values=>[Math.min(...values),Math.max(...values)].map(value=>value.toFixed(2)).join('..');
    if (who==='him') {
      assert(span<=halfWidth+.012);
      assert.equal(fringe.length,9);
      assert(fringe.some(height=>height<0) && fringe.some(height=>height>3 && height<13) && fringe.some(height=>height>17));
      console.log(file,'fringe tips',range(fringe),'mm');
    } else {
      assert(widths.length>100);
      console.log(file,widths.length,'sections',range(widths),'x',range(thicknesses),'mm');
    }
    console.log(file,locks.size,'locks',frames,'framing; outer X',Math.round(span*100000)/100,'mm');
  });
}
