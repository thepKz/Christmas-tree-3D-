import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Ray, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { fitting } from '../MO-model/distance.mjs';
import { winterMotion } from '../../src/wardrobe/winterMotion.ts';
import { winter } from '../../src/wardrobe/style.ts';

globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width:1024,height:1024});
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const binary = file => Uint8Array.from(readFileSync(file)).buffer;
const fit = fitting(binary('lanes/MO-model/geometry/her.bin'));

function coverage(body, eye) {
  const {index,attributes:{_surface,color,position}} = body.geometry;
  const facing = new Set();
  for (let slot=0;slot<position.count;slot++) {
    if (_surface.getX(slot)===4 && color.getY(slot)===1 && position.getY(slot)<eye-.075) {
      facing.add(color.getX(slot));
    }
  }
  assert.equal(facing.size,4);
  const lengths=[];
  const triangles = [];
  for (let offset=0;offset<index.count;offset+=3) {
    const corners = [0,1,2].map(slot=>index.getX(offset+slot));
    if (_surface.getX(corners[0])!==4) continue;
    const triangle=corners.map(vertex=>body.getVertexPosition(vertex,new Vector3()));
    triangles.push(triangle);
    if (facing.has(color.getX(corners[0]))) lengths.push(triangle);
  }
  const ray = new Ray(), hit = new Vector3();
  let rays = 0;
  const covered=(east,height,rear,mesh=triangles,minDepth=.084)=>{
    ray.direction.set(0,0,rear ? 1 : -1);
    ray.origin.set(east,eye+height,rear ? -.5 : .5);
    rays++;
    return mesh.some(points=>ray.intersectTriangle(...points,false,hit) &&
      (rear ? hit.z<-.08 : hit.z>minDepth));
  };
  for(let row=0;row<=12;row++) for(let column=0;column<=16;column++) {
    assert(covered(-.079+.01*column,-.433+.033*row,true), 'Gap at '+ray.origin.toArray().join(','));
  }
  for (const sign of [-1,1]) for (let row=0;row<=4;row++) for (let column=0;column<=8;column++) {
    assert(!covered(sign*(.026+.003*column),.001+.0015*row,false),'Covered eye at '+ray.origin.toArray().join(','));
  }
  for (const sign of [-1,1]) {
    const side = triangles.filter(points=>points.some(point=>sign*point.x>.05 && point.y>eye-.065));
    for (const degrees of [30,60,90]) {
      const angle = degrees*Math.PI/180;
      ray.direction.set(sign*Math.sin(angle),0,Math.cos(angle));
      if (degrees!==90) {
        for (let height=-5;height<=5;height+=2) for (let east=26;east<=50;east+=2) {
          ray.origin.set(sign*east*.001,eye+height*.001,.093);
          rays++;
          assert(!side.some(points=>ray.intersectTriangle(...points,false,hit)),
            `Lock crosses eye at ${sign*degrees} degrees, ${east}/${height} mm`);
        }
      }
      if (degrees!==30) {
        for (let height=-40;height<=40;height+=4) {
          const level = eye+height*.001;
          const row = side.filter(points=>points.some(point=>point.y<=level) && points.some(point=>point.y>=level));
          for (let depth=-20;depth<=52;depth+=2) {
            ray.origin.set(sign*.09,level,depth*.001).addScaledVector(ray.direction,-.05);
            rays++;
            assert(row.some(points=>ray.intersectTriangle(...points,false,hit) && sign*hit.x>.067),
              `Open temple at ${sign*degrees} degrees, ${depth}/${height} mm`);
          }
        }
      }
    }
    for (let height=-120;height>=-250;height-=10) {
      assert(Array.from({length:46},(_,index)=>sign*(46+index*2)*.001).some(east=>
        covered(east,height*.001,false,lengths,.09)),`No chest lock at ${height} mm on ${sign}`);
    }
    const edges=[];
    for (let height=0;height>=-75;height-=5) {
      const east = Array.from({length:60},(_,index)=>40+index).find(column=>
        covered(sign*column*.001,height*.001,false,lengths,0));
      assert(east>=42 && east<=78,'Lost cheek lock at '+height+' mm on '+sign);
      edges.push(east);
    }
    assert(edges.at(-1)<edges[0]-4,'Missing chin curve');
  }
  return rays;
}

for (const tier of [0,1,2]) test('Closed temples and back, clear eyes, cheek-to-chest locks and spring lag, tier '+tier,async()=>{
  const lod = tier===2 ? 0 : 1;
  const {scene:root} = await loader.parseAsync(binary('public/characters/her/her'+(lod?'_lod1':'')+'.glb'),'');
  const body = root.getObjectByName('herBody');
  const eye = JSON.parse(readFileSync('public/characters/her/skeleton.json','utf8')).faceGuide.eyeLine;
  let rays = coverage(body,eye);
  fit('lod'+lod+':herBody',body).edit();
  const actor = new Group().add(root);
  const ctx = {quality:{tier},uniforms:{uTime:{value:0},uWind:{value:0}},bus:new EventTarget()};
  const motion = winterMotion(ctx,{root,body},'her',winter);

  const fps = tier ? 60 : 30;
  function tick() {
    ctx.uniforms.uTime.value += 1/fps;
    motion.update(1/fps,false,false);
    actor.updateMatrixWorld(true);
  }
  for(let frame=0;frame<fps;frame++) tick();
  rays += coverage(body,eye);
  const joints = motion.chains.particles.filter(({bone})=>/^hair_(left|right)_/.test(bone.name));
  assert.equal(joints.length,6);
  const positions = joints.map(({bone})=>bone.position.clone());
  ctx.uniforms.uWind.value=1;
  const response = [];
  for(let frame=0;frame<fps/2;frame++) {
    tick();
    response.push(joints.map(({bone},index)=>bone.position.x-positions[index].x));
  }
  const delay = response[0];
  const gust = response.at(-1);
  for (let side=0;side<6;side+=3) {
    assert(gust[side+2]>gust[side+1] && gust[side+1]>gust[side]);
    assert(delay[side]/gust[side]>delay[side+2]/gust[side+2]);
  }
  for(let index=0;index<3;index++) assert(Math.abs(gust[index]-gust[index+3])<.002);
  rays+=coverage(body,eye);
  console.log('tier',tier,'rays',rays,'gust mm',gust.map(value=>(value*1000).toFixed(2)).join('/'));
  motion.dispose();
});
