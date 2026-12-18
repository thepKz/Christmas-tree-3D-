import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { AnimationMixer, Vector3, Box3, Skeleton } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const expected = ['Idle_01','Idle_Cold','Walk_Forward','Run_Forward','Jump_Start','Jump_Air','Jump_Land',
  'Turn_L','Turn_R','Wave','Hug','Hold_Hands_Walk','Sit','Sit_Idle','Dance_Waltz','Throw_Snowball','Photo_Pose'];
globalThis.self = globalThis;
globalThis.createImageBitmap = async blob => {
  const input = Buffer.from(await blob.arrayBuffer());
  const code = 'from PIL import Image; import io,sys; image=Image.open(io.BytesIO(sys.stdin.buffer.read())); assert image.format=="WEBP" and image.size in ((1024,1024),(2048,2048)); sys.stdout.buffer.write(image.convert("RGBA").tobytes())';
  const data = execFileSync('python',['-c',code],{input,maxBuffer:2048*2048*4});
  const size = Math.sqrt(data.length/4);
  return {width:size,height:size,data};
};
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const faces = process.argv[2];
async function fitFace(who, low, bones, triangles) {
  const file = faces+'/'+who+'/face'+(low?'_lod1':'')+'.glb';
  const data = readFileSync(file);
  const {scene} = await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  scene.updateMatrixWorld(true);
  const parts = [];
  let total = triangles;
  scene.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    assert.equal(mesh.material.map.image.width,low?1024:2048);
    const shared = mesh.skeleton.bones.map(joint => {
      const match = bones.find(bone=>bone.name===joint.name);
      assert(match, joint.name);
      assert(match.getWorldPosition(new Vector3()).distanceTo(joint.getWorldPosition(new Vector3()))<1e-5,joint.name);
      return match;
    });
    const before = mesh.getVertexPosition(0,new Vector3());
    mesh.bind(new Skeleton(shared),mesh.bindMatrix.clone());
    assert(mesh.getVertexPosition(0,new Vector3()).distanceTo(before)<1e-5);
    total += mesh.geometry.index.count/3;
    parts.push({mesh,before});
  });
  assert(parts.length>0 && total<=(low?12000:30000));
  console.log('face fitted:',parts.length,'meshes,',total,'combined tris');
  return parts;
}
for (const who of ['her','him']) for (const low of [false,true]) {
  const path = 'public/characters/'+who+'/';
  const file = who+(low?'_lod1':'')+'.glb';
  const bytes = readFileSync(path+file);
  const {scene,animations} = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  assert.deepEqual(animations.map(clip=>clip.name),expected);
  const meshes = [];
  scene.traverse(object => { if (object.isMesh) meshes.push(object); });
  assert.equal(meshes.length,1);
  const [body] = meshes;
  assert(body.isSkinnedMesh && !Array.isArray(body.material));
  assert.equal(body.material.map.image.width,1024);
  assert.equal(body.material.map.colorSpace,'srgb');
  const contract = JSON.parse(readFileSync(path+'skeleton.json','utf8'));
  const bones = body.skeleton.bones;
  const sideLocks = ['left','right'].flatMap(side=>[1,2].map(slot=>`hair_side_${side}_${slot}`));
  const shared = Object.keys(contract.bones);
  assert.deepEqual(bones.map(joint=>joint.name),shared);
  scene.updateMatrixWorld(true);
  for (const bone of bones.slice(0,shared.length)) {
    const bind = contract.bones[bone.name].matrixWorld;
    assert(bone.matrixWorld.elements.every((value,index)=>Math.abs(value-bind[index])<1e-6));
  }
  for (const name of sideLocks) {
    const bone = scene.getObjectByName(name);
    assert.equal(bone.parent.name,name.endsWith('_1')?'head':name.slice(0,-1)+'1');
    assert(animations.every(clip=>clip.tracks.some(track=>track.name===name+'.quaternion')));
  }
  const geometry = body.geometry;
  const triangles = geometry.index.count/3;
  assert(triangles<=(low?12000:30000));
  const {position,skinWeight,skinIndex,_surface,_outline,_ao} = geometry.attributes;
  assert(_surface && _outline && _ao);
  let hair = 0;
  const springs = new Set();
  let crown = -Infinity;
  for (let slot=0;slot<geometry.index.count;slot+=3) {
    const index = geometry.index.getX(slot);
    if (_surface.getX(index)===4) hair++;
  }
  assert(hair>0 && hair <= (low?4500:9000));
  assert.equal(body.morphTargetInfluences.length,4);
  const rest = [], bounds = new Box3();
  for (let index=0;index<position.count;index++) {
    const point = body.getVertexPosition(index,new Vector3());
    assert(point.distanceTo(new Vector3().fromBufferAttribute(position,index))<1e-5);
    assert(Math.abs(skinWeight.getX(index)+skinWeight.getY(index)-1)<1e-5);
    assert(skinIndex.getX(index)<bones.length && skinIndex.getY(index)<bones.length);
    if (_surface.getX(index)===4) {
      crown = Math.max(crown,point.y);
      for (let slot=0;slot<2;slot++) {
        if (skinWeight.getComponent(index,slot)>.01) springs.add(bones[skinIndex.getComponent(index,slot)].name);
      }
    }
    assert(new Vector3().fromBufferAttribute(_outline,index).length()>.99);
    rest.push(point);
    bounds.expandByPoint(point);
  }
  const required = [...sideLocks,'ahoge','hair_left_1','hair_right_1','hair_left_2','hair_right_2'];
  if (who==='her') required.push('hair_left_3','hair_right_3','braid_right_1','braid_right_2','braid_right_3');
  for (const name of required) assert(springs.has(name),name+' has no hair weights');
  console.log(file,hair,'hair tris,',required.length,'weighted spring joints');
  const attachments = faces ? await fitFace(who,low,bones,triangles) : [];
  const stature = crown-bounds.min.y;
  assert(Math.abs(bounds.min.y)<1e-5 && Math.abs(stature-(who==='her'?1.70:1.80))<1e-5);
  if (faces) {
    const skin = attachments.find(({mesh})=>mesh.name==='Face').mesh;
    const position = new Vector3();
    let chin = Infinity;
    for (let vertex=0;vertex<skin.geometry.attributes.position.count;vertex++) {
      skin.getVertexPosition(vertex,position);
      if (position.z>.07 && Math.abs(position.x)<.02) chin = Math.min(chin,position.y);
    }
    const heads = stature/(crown-chin);
    assert(Math.abs(chin-contract.faceGuide.chin)<.0001 && Math.abs(heads-7.5)<.01);
    console.log(file,'sole to hair',stature.toFixed(6),'m, chin',chin.toFixed(6),'m,',heads.toFixed(3),'heads');
  }
  const mixer = new AnimationMixer(scene);
  const movement = {};
  let peakCorrection = 0;
  for (const clip of animations) {
    assert(clip.validate());
    mixer.clipAction(clip).play();
    const first = [];
    let distance = 0;
    for (const fraction of [0,.19,.43,.61,.82,.96]) {
      mixer.setTime(clip.duration*fraction);
      scene.updateMatrixWorld(true);
      body.skeleton.update();
      if (clip.name==='Sit' && fraction===.96) for (const {mesh,before} of attachments) {
        assert(mesh.getVertexPosition(0,new Vector3()).distanceTo(before)>.15);
      }
      peakCorrection = Math.max(peakCorrection,...body.morphTargetInfluences);
      for (let index=0;index<rest.length;index+=41) {
        const point = body.getVertexPosition(index,new Vector3());
        assert(Number.isFinite(point.length()) && point.length()<2.6,clip.name);
        if (!fraction) first[index] = point;
        else distance = Math.max(distance,first[index].distanceTo(point));
      }
    }
    mixer.stopAllAction();
    assert(distance>.001,clip.name+' did not deform the mesh');
    movement[clip.name] = distance.toFixed(3);
  }
  assert(peakCorrection>.9);
  console.log(file,bytes.length,'B',triangles,'tri 1 draw',bones.length,'bones',animations.length,'moving clips',
    'Y='+bounds.min.y.toFixed(3)+'..'+bounds.max.y.toFixed(3),'walk='+movement.Walk_Forward,'wave='+movement.Wave,'m');
}
