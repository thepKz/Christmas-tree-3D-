import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Ray, Vector3 } from 'three';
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
    const {color,position,normal,_outline,uv,uv1,_surface,skinIndex,skinWeight} = body.geometry.attributes;
    const {halfWidth,eyeLine} = JSON.parse(readFileSync(folder+'skeleton.json','utf8')).faceGuide;
    let edits = 0;
    const locks = new Map();
    let span = 0;
    for (let vertex=0;vertex<position.count;vertex++) {
      if (_surface.getX(vertex)!==4) continue;
      const id = Math.round(255*color.getX(vertex));
      assert(Math.abs(255*color.getX(vertex)-id)<.00002);
      span = Math.max(span,Math.abs(position.getX(vertex)));
      const lit = new Vector3().fromBufferAttribute(normal,vertex);
      const ink = new Vector3().fromBufferAttribute(_outline,vertex);
      assert(Math.abs(lit.length()-1)<.001 && Math.abs(ink.length()-1)<.001);
      if (lit.dot(ink)<.98) edits++;
      if (!id) continue;
      const arc = .5+(eyeLine+(who==='her'?.045:.064)-position.getY(vertex)-.85*position.getX(vertex)**2)/.14;
      assert(Math.abs(uv1.getY(vertex)-Math.max(0,Math.min(1,arc)))<.00006);
      assert.equal(uv1.getX(vertex),uv.getX(vertex));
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
    assert.equal(frames,who==='him' && low ? 9 : 14);
    assert.equal(locks.size,who==='her' ? low ? 32 : 40 : low ? 34 : 49);
    assert(edits>500);
    const fringe = [], rear = [], nape = [];
    for (const [id,{stations,weighted,frame}] of locks) {
      assert(weighted,'No spring influence on '+id);
      assert(stations.has(0) && stations.has(1));
      assert(stations.size>=7);
      const ends = [...stations.get(1).values()];
      assert(ends.length<=2,'Unwelded tip: '+id);
      const tip = ends[0].point;
      assert(tip.distanceTo(ends.at(-1).point)<=.0021);
      let peak=0, thickness=0;
      const path = [];
      for (const [down,ring] of [...stations].sort(([left],[right])=>left-right)) {
        const section = [...ring.values()];
        const left = section.find(({across})=>across===0)?.point;
        const right = section.find(({across})=>across===1)?.point;
        if (down===1) {
          path.push([down,tip.clone().lerp(ends.at(-1).point,.5)]);
          continue;
        }
        assert(left && right);
        const center = left.clone().lerp(right,.5);
        if (section.length===3) center.lerp(section.find(({across})=>across>.45 && across<.55).point,1/3);
        path.push([down,center]);
        const width = 1000*right.distanceTo(left);
        if (width>peak) {
          const axis=right.clone().sub(left).normalize();
          const rises=section.map(({point})=>point.clone().sub(left).cross(axis));
          thickness=1000*Math.max(...rises.flatMap(top=>rises.map(bottom=>top.distanceTo(bottom))));
          peak=width;
        }
      }
      const distances=path.map(([,center],index)=>index ? center.distanceTo(path[index-1][1]) : 0);
      const length=distances.reduce((sum,value)=>sum+value,0);
      let walked=0;
      for (const [index,[down]] of path.entries()) {
        walked+=distances[index];
        assert(Math.abs(down-walked/length)<.001,'Not arc length: '+id);
      }
      assert(peak>2.4 && peak<50.1 && thickness>0);
      if (who==='her' && peak>35) {
        assert(peak>=44 && thickness>7 && thickness<8);
        assert(peak/thickness>5 && peak/thickness<8);
        rear.push(tip.y);
      }
      if (frame && tip.z>.065 && tip.y>eyeLine-.015) fringe.push(peak);
      if (who==='him' && tip.y<eyeLine-.061) nape.push(tip.y);
    }
    if (who==='him') {
      assert(span<=halfWidth+.012);
      assert.equal(fringe.length,low?7:12);
      assert.equal(fringe.filter(width=>width>19).length,5);
      assert(nape.length>=5 && Math.min(...nape)<eyeLine-.096);
    } else {
      assert.equal(fringe.length,8);
      assert.equal(fringe.filter(width=>width>11).length,5);
      assert.equal(rear.length,9);
      const length=1.7-Math.min(...rear);
      assert(length>=.64 && length<=.70);
      const stagger=Math.max(...rear)-Math.min(...rear);
      assert(stagger>=.03 && stagger<=.07);
    }
    const ray = new Ray(new Vector3(),new Vector3(0,0,-1));
    const hit = new Vector3();
    const triangles = [];
    const {index} = body.geometry;
    for (let offset=0;offset<index.count;offset+=3) {
      if (_surface.getX(index.getX(offset))!==4) continue;
      const triangle = [0,1,2].map(slot=>new Vector3().fromBufferAttribute(position,index.getX(offset+slot)));
      if (triangle.some(point=>point.z>.085) && triangle.some(point=>point.y>=eyeLine+.02)) triangles.push(triangle);
    }
    let open = 0;
    const gaps=[];
    for (let height=20;height<=46;height++) {
      let start;
      for (let east=-48;east<=48;east++) {
        ray.origin.set(east/1000,eyeLine+height/1000,.2);
        const blocked=triangles.some(points=>ray.intersectTriangle(...points,false,hit) && hit.z>.085);
        if (!blocked) {
          open++;
          start??=east;
        } else if (start!==undefined) {
          if (height===35 && east-start>=2) gaps.push(east-start);
          start=undefined;
        }
      }
    }
    const ratio=open/(97*27);
    if (who==='her') {
      assert(ratio>=.25 && ratio<=.35);
      assert(gaps.length>=3 && gaps.length<=5 && Math.max(...gaps)<=9);
    } else {
      assert(Math.max(...gaps)>=20 && Math.max(...gaps)<=35);
    }
    console.log(file,'open fringe %',(100*ratio).toFixed(1),'gaps at +35 mm',gaps);
    console.log(file,locks.size,'locks',frames,'framing; outer X',Math.round(span*100000)/100,'mm');
  });
}
