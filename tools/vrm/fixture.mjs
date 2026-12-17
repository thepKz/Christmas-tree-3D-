import { readFile, writeFile } from 'node:fs/promises';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { Skeleton } from 'three';
import { decode, io, pack, sharp, snapshot } from './codec.mjs';

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

export async function fixture() {
  const read = name => readFile(new URL(`../../public/characters/her/${name}`, import.meta.url));
  const { bones } = JSON.parse(await read('skeleton.json'));
  const { scene } = await decode(await read('her_lod1.glb'), false);
  const face = await decode(await read('face_lod1.glb'), false);
  const body = scene.getObjectByName('herBody');
  const parts = ['Face', face.scene.getObjectByName('eye_over') ? 'eye_over' : 'FaceBrows'];
  for (const name of parts) {
    const mesh = face.scene.getObjectByName(name);
    const joints = mesh.skeleton.bones.map(joint => scene.getObjectByName(joint.name));
    mesh.bind(new Skeleton(joints, mesh.skeleton.boneInverses), mesh.bindMatrix);
    scene.add(mesh);
  }
  for (const side of ['left', 'right']) {
    const [lateral, vertical] = bones[`${side}LowerArm`].matrixLocal.slice(12);
    scene.getObjectByName(`${side}UpperArm`).rotation.z = Math.atan2(-vertical, Math.abs(lateral)) * (side === 'left' ? 1 : -1);
  }
  const maps = new Map();
  scene.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    for (const key of Object.keys(mesh.geometry.attributes)) if (key.startsWith('_')) mesh.geometry.deleteAttribute(key);
    if (mesh.material.map) maps.set(mesh.material.name, mesh.material.map.image);
    mesh.material.map = null;
  });
  delete body.geometry.morphAttributes.position;
  delete body.geometry.morphAttributes.normal;
  body.morphTargetInfluences = undefined;
  body.morphTargetDictionary = undefined;
  scene.updateMatrixWorld(true);
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
  const { json, resources } = await io.binaryToJSON(new Uint8Array(glb));
  let binary = Buffer.from(resources['@glb.bin']);
  json.textures = [];
  json.images = [];
  for (const material of json.materials) {
    const { data, width, height } = maps.get(material.name);
    const png = await sharp(data, { raw: { width, height, channels: 4 } }).resize(512).png().toBuffer();
    const aligned = (binary.length + 3) & ~3;
    const view = json.bufferViews.push({ buffer: 0, byteOffset: aligned, byteLength: png.length }) - 1;
    binary = Buffer.concat([binary, Buffer.alloc(aligned - binary.length), png]);
    json.images.push({ name: material.name, bufferView: view, mimeType: 'image/png' });
    material.pbrMetallicRoughness.baseColorTexture = { index: json.textures.push({ source: json.images.length - 1 }) - 1 };
    const outline = material.name === 'Winter';
    if (outline) material.extras = { ...material.extras, useVertexTint: true };
    material.extensions = { VRMC_materials_mtoon: {
      specVersion: '1.0', shadeColorFactor: [.78, .64, .69], shadingToonyFactor: .74,
      shadeMultiplyTexture: material.pbrMetallicRoughness.baseColorTexture,
      outlineWidthMode: outline ? 'worldCoordinates' : 'none', outlineWidthFactor: outline ? .0026 : 0,
      outlineColorFactor: [.044, .014, .028], parametricRimColorFactor: [.1, .08, .07],
    } };
  }
  json.buffers[0].byteLength = binary.length;
  const nodeIndex = name => {
    const index = json.nodes.findIndex(node => node.name === name);
    if (index < 0) throw new Error(`Missing joint ${name}`);
    return index;
  };
  const humanBones = {};
  for (const name of Object.keys(bones)) {
    if (name.includes('_') || name === 'ahoge') continue;
    const key = name.replace('ThumbProximal', 'ThumbMetacarpal').replace('ThumbIntermediate', 'ThumbProximal');
    humanBones[key] = { node: nodeIndex(name) };
  }
  function expression(...targets) {
    const morphTargetBinds = [];
    for (const name of parts) {
      const node = nodeIndex(name);
      const names = json.meshes[json.nodes[node].mesh].extras.targetNames;
      for (const target of targets) {
        const index = names.indexOf(target);
        if (index !== -1) morphTargetBinds.push({ node, index, weight: 1 });
      }
    }
    return { morphTargetBinds };
  }
  const range = { inputMaxValue: 90, outputScale: 12 };
  json.extensions = {
    VRMC_vrm: {
      specVersion: '1.0',
      meta: { name: 'Giáng sinh', authors: ['S', 'T'], licenseUrl: 'https://vrm.dev/licenses/1.0/' },
      humanoid: { humanBones },
      lookAt: { type: 'bone', rangeMapHorizontalInner: range, rangeMapHorizontalOuter: range,
        rangeMapVerticalDown: range, rangeMapVerticalUp: range },
      expressions: {
        preset: { blink: expression('blinkLeft', 'blinkRight'), happy: expression('smile'), surprised: expression('surprised') },
        custom: { shy: expression('shy') },
      },
    },
    VRMC_springBone: {
      specVersion: '1.0',
      springs: ['hair_left_', 'hair_right_', 'braid_right_', 'scarf_back_', 'coat_tail_left_', 'coat_tail_right_'].map(name => ({
        name, joints: Object.keys(bones).filter(key => key.startsWith(name)).map(key => ({ node: nodeIndex(key), stiffness: 1.8, dragForce: .46 })),
      })),
    },
  };
  json.extensionsUsed = [...(json.extensionsUsed ?? []), 'VRMC_vrm', 'VRMC_materials_mtoon', 'VRMC_springBone'];
  return pack(json, binary);
}

if (import.meta.main) {
  const bytes = await fixture();
  const result = await snapshot(bytes);
  await writeFile(process.argv[2], bytes, { flag: 'wx' });
  console.log(`VRM ${result.version}, ${result.humanoid.length} bones, ${result.springs.length} spring joints, ${result.expressions.length} expressions, ${bytes.length} bytes`);
}
