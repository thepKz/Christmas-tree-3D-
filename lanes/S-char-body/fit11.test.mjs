import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const {bones} = JSON.parse(readFileSync('public/characters/him/skeleton.json'));
const hip = bones.hips.head[1];
const thigh = (hip+bones.leftLowerLeg.head[1])/2;
const shoulder = bones.leftUpperArm.head[1];

for (const style of ['snow','lantern','star']) {
  test(`him-${style}: flat shoulders, natural waist and open vents`,async()=>{
    const data = readFileSync(`public/wardrobe/him-${style}.glb`);
    const {scene} = await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
    const mesh = scene.getObjectByName('him-'+style);
    const pos = mesh.geometry.attributes.position;
    const vertices = Array.from({length:pos.count},(_,index)=>({
      east:Math.abs(pos.getX(index)),height:pos.getY(index),depth:pos.getZ(index)
    }));
    const cap = Math.max(...vertices.filter(point=>point.east>.18).map(point=>point.height));
    const belt = Math.max(...vertices.filter(point=>Math.abs(point.height-hip-.13)<.003 &&
      Math.abs(point.depth)<.012 && point.east<.23).map(point=>point.east));
    assert(cap>shoulder && cap<shoulder+.065,'shoulder board, not a puff sleeve');
    assert(belt>.179 && belt<.202,'belt at the natural waist');
    const front = vertices.filter(point=>point.depth>.12 && point.east<.009);
    const slit = Math.min(...front.map(point=>point.height));
    const back = Math.min(...vertices.filter(point=>point.depth<-.12 && point.depth>-.17 &&
      point.east<.009).map(point=>point.height));
    const hem = Math.min(...vertices.filter(point=>point.east<.23 && point.depth>-.17).map(point=>point.height));
    assert(Number.isFinite(back) && Number.isFinite(slit));
    assert(back-hem>.085 && slit-hem>.097,'no fabric across the central vents');
    if (style==='star') {
      assert(slit-hem>.18,'cutaway front and long tails');
      assert(vertices.some(point=>point.depth<-.38 && point.height<hem-.15),'separate long cape');
    } else {
      assert(Math.abs(hem-thigh)<.025,'bottom edge at mid-thigh');
      const width = Math.max(...vertices.filter(point=>point.height<thigh+.035).map(point=>point.east));
      assert(width>belt && width<1.19*belt,'straight or slight A-line cut');
    }
    console.log(style,'mm: rise above shoulder, half belt, hem, slit, rear vent',
      [cap-shoulder,belt,hem,slit,back].map(value=>Math.round(value*1000)));
  });
}
