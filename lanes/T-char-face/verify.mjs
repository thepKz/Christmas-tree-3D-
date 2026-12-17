import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { AnimationMixer, Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const root = 'public/characters';
const shared = existsSync(`${root}/her/skeleton.json`) ? root : `../S-char-body/${root}`;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const keys = ['blinkLeft','blinkRight','smile','A','I','U','E','O','surprised','shy','angry','sad','wink'];
const point = new Vector3();
const decode = input => execFileSync('python', ['-c', [
  'import io, sys',
  'from PIL import Image',
  'image = Image.open(io.BytesIO(sys.stdin.buffer.read()))',
  'assert image.format == "WEBP" and image.size == (1024,1024)',
  'sys.stdout.buffer.write(image.convert("RGBA").tobytes())',
].join('\n')], { input, maxBuffer: 5000000 });
globalThis.self = globalThis;
globalThis.createImageBitmap = async blob => ({width:1024, height:1024, data:decode(Buffer.from(await blob.arrayBuffer()))});

async function read(path) {
  const bytes = readFileSync(path);
  const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
  gltf.scene.updateMatrixWorld(true);
  const meshes = [];
  gltf.scene.traverse(obj => { if (obj.isMesh) meshes.push(obj); });
  const document = gltf.parser.json;
  const triangles = meshes.reduce((total, mesh) => total + mesh.geometry.index.count/3, 0);
  const texture = document.images.reduce((total, image) => total + document.bufferViews[image.bufferView].byteLength, 0);
  return { ...gltf, meshes, triangles, texture, bytes: bytes.length };
}

function verify(mesh, contract, body) {
  assert(mesh.morphTargetInfluences.every(value => value === 0), 'neutral at load');
  assert(mesh.isSkinnedMesh && mesh.material.map.image.data.length === 4194304);
  assert.equal(mesh.material.map.colorSpace, 'srgb');
  assert.equal(mesh.skeleton.bones.length, Object.keys(contract.bones).length);
  const joints = mesh.skeleton.bones.map((bone, index) => {
    const bind = contract.bones[bone.name];
    assert(bone.matrixWorld.elements.every((value, slot) => Math.abs(value-bind.matrixWorld[slot]) < 1e-6), bone.name);
    const rest = new Matrix4().multiplyMatrices(bone.matrixWorld, mesh.skeleton.boneInverses[index]);
    assert(rest.elements.every((value, slot) => Math.abs(value-Number(slot%5 === 0)) < 1e-6));
    const joint = body.scene.getObjectByName(bone.name);
    assert(joint?.isBone);
    return joint;
  });
  mesh.skeleton.bones = joints;
  const {position, skinWeight, skinIndex} = mesh.geometry.attributes;
  const groups = new Set();
  for (let index=0; index<position.count; index++) {
    const rest = new Vector3().fromBufferAttribute(position, index);
    assert(mesh.getVertexPosition(index, point).distanceTo(rest) < 1e-5);
    assert(Math.abs(skinWeight.getX(index)+skinWeight.getY(index)-1) < 1e-5);
    groups.add(joints[skinIndex.getX(index)].name);
  }
  if (mesh.name === 'Face') {
    assert.deepEqual(groups, new Set(['neck','head','jaw','leftEye','rightEye']));
    assert.deepEqual(Object.keys(mesh.morphTargetDictionary), keys);
    const ink = mesh.geometry.attributes._outline;
    assert(ink && ink.count === position.count && ink.array.some(value => value > .5));
  }
  for (const slot of Object.values(mesh.morphTargetDictionary)) {
    mesh.morphTargetInfluences[slot] = 1;
    let delta = 0;
    for (let index=0; index<position.count; index++) {
      const rest = new Vector3().fromBufferAttribute(position, index);
      delta = Math.max(delta, mesh.getVertexPosition(index, point).distanceTo(rest));
    }
    assert(delta > .0005 && delta < .05, `morph ${slot}: ${delta}`);
    mesh.morphTargetInfluences[slot] = 0;
  }
}

let payload = 0, maps = 0;
for (const who of ['her','him']) {
  const source = `${shared}/${who}`;
  const contract = JSON.parse(readFileSync(`${source}/skeleton.json`, 'utf8'));
  const bytes = readFileSync(`${root}/${who}/face_sdf.webp`);
  const field = decode(bytes);
  const threshold = column => field[(380*1024+column)*4];
  assert(threshold(242) > threshold(512) && threshold(512) > threshold(782));
  payload += bytes.length;
  maps += bytes.length;
  for (const suffix of ['', '_lod1']) {
    const model = await read(`${root}/${who}/face${suffix}.glb`);
    const body = await read(`${source}/${who}${suffix}.glb`);
    assert.equal(model.meshes.length, 2);
    const face = model.scene.getObjectByName('Face');
    assert.equal(model.scene.getObjectByName('FaceBrows').userData.throughHair, true);
    for (const mesh of model.meshes) verify(mesh, contract, body);
    const {skinIndex, position} = face.geometry.attributes;
    for (const name of ['leftEye','rightEye']) {
      const bone = body.scene.getObjectByName(name);
      const index = Array.from({length:position.count}, (_, slot) => slot).find(slot => face.skeleton.bones[skinIndex.getX(slot)] === bone);
      const start = face.getVertexPosition(index, new Vector3());
      bone.rotation.y = .1;
      body.scene.updateMatrixWorld(true);
      assert(face.getVertexPosition(index, point).distanceTo(start) > .0005);
      bone.rotation.y = 0;
      body.scene.updateMatrixWorld(true);
    }
    const mixer = new AnimationMixer(body.scene);
    for (const clip of body.animations) {
      mixer.clipAction(clip).play();
      mixer.setTime(clip.duration*.43);
      body.scene.updateMatrixWorld(true);
      const head = body.scene.getObjectByName('head');
      const center = head.getWorldPosition(new Vector3());
      for (let index=0; index<position.count; index++) {
        assert(face.getVertexPosition(index, point).distanceTo(center) < .27, clip.name);
      }
      mixer.stopAllAction();
    }
    assert(body.animations.length >= 17);
    const total = model.triangles + body.triangles;
    assert(total <= (suffix ? 12000 : 30000));
    console.log(`${who}${suffix}: ${model.bytes} B, ${model.meshes.length} draws, ${model.triangles} + ${body.triangles} = ${total} tris, ${face.skeleton.bones.length} joints, ${keys.length} keys, ${body.animations.length} clips`);
    payload += model.bytes;
    maps += model.texture;
  }
}
assert(maps <= 2500000);
console.log(`OK: ${payload} public bytes including ${maps} texture bytes`);
