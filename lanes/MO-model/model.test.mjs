import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { Matrix4, Vector3, Quaternion, AnimationMixer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import sharp from 'sharp';
import { MeshoptSimplifier } from 'meshoptimizer';
import { fitting, distanceRig, sleeveClearance } from './distance.mjs';
import { brokenFans } from './topology.mjs';

await MeshoptSimplifier.ready;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const alpha = async image => digest(await sharp(image).extractChannel('alpha').raw().toBuffer());
globalThis.self = globalThis;
globalThis.createImageBitmap = async blob => {
  const image = await blob.arrayBuffer();
  const {info} = await sharp(image).raw().toBuffer({resolveWithObject:true});
  assert(Math.max(info.width,info.height)<=2048);
  if (info.channels===4) info.alpha = await alpha(image);
  return info;
};
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const binary = file => Uint8Array.from(readFileSync(file)).buffer;

test('welded fans reject boundaries, flipped faces and two shells pinched only at one vertex',()=>{
  const tetra = [0,2,1, 0,1,3, 0,3,2, 1,2,3];
  const vertex = [0,1,2,3,4,5,6,0];
  assert.equal(brokenFans(tetra,vertex).size,0);
  assert.equal(brokenFans(tetra.slice(3),vertex).size,3);
  assert.equal(brokenFans([0,1,2,...tetra.slice(3)],vertex).size,3);
  const second = tetra.map(index=>index===0?7:index+3);
  assert.deepEqual([...brokenFans([...tetra,...second],vertex)],[0]);
});

test('wide sleeves: mirrored 7 degree clearance only when arms are lowered',()=>{
  const adjust = sleeveClearance(), rest = new Quaternion(), output = new Quaternion();
  for (const side of ['left','right']) {
    const raised = new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.PI/2);
    assert(adjust(raised,side,'snow',output).equals(raised));
    assert(adjust(rest,side,'winter',output).equals(rest));
    adjust(rest,side,'lantern',output);
    assert(Math.abs(output.angleTo(rest)-7*Math.PI/180)<1e-7);
    assert.equal(output.z>0,side==='left');
  }
});

async function load(file) {
  const {scene,animations} = await loader.parseAsync(binary(`public/${file}.glb`),'');
  const meshes = [];
  scene.updateMatrixWorld(true);
  scene.traverse(mesh=>{
    if (!mesh.isSkinnedMesh) return;
    assert(mesh.matrixWorld.equals(new Matrix4()),`${file} transform`);
    meshes.push(mesh);
  });
  assert(meshes.length);
  return {scene,animations,meshes};
}

async function pair(who, suffix) {
  const body = await load(`characters/${who}/${who}${suffix}`);
  const face = await load(`characters/${who}/face${suffix}`);
  assert.equal(body.animations.length,17);
  const meshes = [...body.meshes,...face.meshes];
  assert.deepEqual(Object.keys(meshes[0].morphTargetDictionary),['Shoulder.L','Shoulder.R','Knee.L','Knee.R']);
  for (const shape of meshes[0].geometry.morphAttributes.position) assert(shape.array.some(value=>value!==0));
  for (const mesh of face.meshes) body.scene.add(mesh);
  return {...body,meshes};
}

function closed(mesh) {
  const {index, attributes:{position}} = mesh.geometry;
  const vertex = MeshoptSimplifier.generatePositionRemap(position.array,3);
  const edges = new Map();
  for (let offset=0;offset<index.count;offset+=3) {
    for (let corner=0;corner<3;corner++) {
      const first = vertex[index.getX(offset+corner)], second = vertex[index.getX(offset+(corner+1)%3)];
      assert.notEqual(first,second);
      const key = Math.min(first,second)*position.count+Math.max(first,second);
      const edge = edges.get(key) ?? [0,0];
      edge[Number(first>second)]++;
      edges.set(key,edge);
    }
  }
  const bad = [...edges.values()].filter(([forward,reverse])=>forward!==1 || reverse!==1);
  assert.equal(bad.length,0,`${mesh.name} ${index.count/3}: open or non-manifold edges: ${bad.length}`);
  assert.equal(brokenFans(index.array,vertex).size,0,`${mesh.name}: pinched vertices`);
}

function measure(meshes) {
  const used = new Set(), materials = new Set();
  let triangles = 0, influences = 0;
  for (const mesh of meshes) {
    closed(mesh);
    const {index,attributes:{skinIndex,skinWeight,position}} = mesh.geometry;
    triangles += index.count/3;
    materials.add(mesh.material);
    for (const vertex of new Set(index.array)) {
      assert(vertex < position.count);
      let sum = 0, count = 0;
      for (let channel=0;channel<4;channel++) {
        const weight = skinWeight.getComponent(vertex,channel);
        assert(weight>=0 && weight<=1);
        if (!weight) continue;
        const joint = mesh.skeleton.bones[skinIndex.getComponent(vertex,channel)];
        used.add(joint.name);
        count++;
        sum += weight;
      }
      assert(Math.abs(sum-1)<1e-5);
      influences = Math.max(influences,count);
    }
  }
  return {triangles, draws:meshes.length, materials:materials.size, joints:used.size, influences};
}

for (const who of ['her','him']) {
  const bytes = binary(`lanes/MO-model/geometry/${who}.bin`);
  const fit = fitting(bytes);
  test(`${who}: refit matches every exported GLB, including weights, masks and morphs`,()=>{
    const {sources} = JSON.parse(Buffer.from(bytes,4,new DataView(bytes).getUint32(0,true)));
    const parts = [who,'face'].flatMap(name=>['','_lod1'].map(suffix=>`public/characters/${who}/${name}${suffix}.glb`));
    const outfits = readdirSync('public/wardrobe').filter(file=>file.startsWith(`${who}-`) && file.endsWith('.glb'));
    const paths = [...parts,...outfits.map(file=>`public/wardrobe/${file}`)];
    const message = `Stale model fitting: ${who}; run npm run models:refit`;
    assert.deepEqual(Object.keys(sources ?? {}).sort(),paths.sort(),message);
    for (const path of paths) assert.equal(sources[path],digest(readFileSync(path)),`${message} (${path})`);
  });

  test(`${who}: shared binds, morphs, thresholds and all five outfits`,async()=>{
    const medium = await pair(who,'_lod1'), close = await pair(who,'');
    const meshes = medium.meshes, body = meshes[0];
    const mask = await alpha(`public/textures/MO-model/${who}.webp`);
    for (const mesh of [body,close.meshes[0]]) assert.equal(mask,mesh.material.map.image.alpha);
    const base = meshes.map(mesh=>mesh.geometry);
    const before = measure(meshes);
    const rig = distanceRig({who,tier:2,fitting:fit,medium:meshes,close:close.meshes});
    const palette = body.skeleton.bones.map(bone=>bone.name);
    assert(palette.length<=60);
    const mixer = new AnimationMixer(medium.scene);
    mixer.clipAction(medium.animations.find(clip=>clip.name==='Hug')).play();
    mixer.update(1.1);
    medium.scene.updateMatrixWorld(true);
    const summary = [];
    for (const [level,range,limit] of [[0,1,45000],[1,4,15000],[2,12,5000]]) {
      assert.equal(rig.update(range),level);
      const result = measure(meshes);
      assert(result.triangles<=limit && result.joints<=60 && result.influences<=4 && result.materials<=5);
      for (const mesh of meshes) {
        assert.equal(mesh.skeleton,body.skeleton);
        assert(mesh.getVertexPosition(mesh.geometry.index.getX(0),new Vector3()).toArray().every(Number.isFinite));
        assert.equal(mesh.morphTargetInfluences.length,mesh.geometry.morphAttributes.position.length);
      }
      summary.push(Object.values(result).join('/'));
    }
    console.log(who,'before',before.joints,'palette',palette.length,'tris/draws/mats/joints/influences',summary.join(' '));
    assert.equal(rig.update(8.2),2);
    assert.equal(rig.update(7.9),1);
    assert.equal(rig.update(3.1),1);
    assert.equal(rig.update(2.8),0);
    assert.equal(rig.update(3.1),0);
    assert.equal(rig.update(13,true),1);
    const outfits = [];
    for (const style of ['winter','wool','lantern','star','snow']) {
      const {meshes:[dress]} = await load(`wardrobe/${who}-${style}`);
      const {position} = dress.geometry.attributes;
      const originalX = position.getX(0);
      position.setX(0,originalX+.001);
      assert.throws(()=>fit(style,dress),{message:`Stale model fitting: ${style}; run npm run models:refit`});
      position.setX(0,originalX);
      fit(style,dress).edit();
      const stats = measure([dress]);
      const {skinIndex,skinWeight} = dress.geometry.attributes;
      for (let vertex=0;vertex<skinIndex.count;vertex++) for (let channel=0;channel<4;channel++) {
        if (skinWeight.getComponent(vertex,channel)>0) {
          assert(palette.includes(dress.skeleton.bones[skinIndex.getComponent(vertex,channel)].name));
        }
      }
      for (const original of [body,close.meshes[0]]) assert(dress.userData.cuts[original.geometry.index.count]);
      const texture = who==='him' && style==='winter'?'duffle':style;
      const {width,height} = await sharp(`public/wardrobe/${texture}.webp`).metadata();
      assert(Math.max(width,height)<=2048);
      outfits.push(`${style}:${stats.triangles}/${stats.joints}/${width}x${height}`);
    }
    console.log(who,'outfit tris/joints/map',outfits.join(' '));
    rig.update(20);
    rig.dispose();
    meshes.forEach((mesh,index)=>assert.equal(mesh.geometry,base[index]));
  });

  test(`${who}: phone far LOD and mismatched sources`,async()=>{
    const {meshes} = await pair(who,'_lod1');
    assert.throws(()=>fit(`lod0:${who}Body`,meshes[0]), /Stale model fitting: .*; run npm run models:refit/);
    const rig = distanceRig({who,tier:0,fitting:fit,medium:meshes});
    assert.equal(rig.update(1),1);
    assert.equal(rig.update(6.1),2);
    assert.equal(rig.update(5.2),2);
    assert.equal(rig.update(4.9),1);
    rig.dispose();
  });
}
