import { createRequire } from 'node:module';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LoadingManager } from 'three';
import { VRMLoaderPlugin, VRMUtils } from '../../src/character/vendor/three-vrm-3.6.1/lib/three-vrm.module.min.js';

const require = createRequire(import.meta.url);
export const sharp = require('sharp');
const { NodeIO, Logger } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
export const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).setLogger(new Logger(Logger.Verbosity.ERROR));

globalThis.self ??= globalThis;
globalThis.ProgressEvent ??= class extends Event {};
globalThis.createImageBitmap ??= async blob => {
  const buffer = Buffer.from(await blob.arrayBuffer());
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data, close() {} };
};

export async function decode(bytes, vrm = true) {
  const manager = new LoadingManager().setURLModifier(url => {
    if (!/^(data:|blob:)/.test(url)) throw new Error('Only embedded VRM resources are supported');
    return url;
  });
  const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  if (vrm) loader.register(parser => new VRMLoaderPlugin(parser));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
}

export async function snapshot(bytes) {
  const model = await decode(bytes);
  const avatar = model.userData.vrm;
  try {
    if (!avatar) throw new Error('Missing VRM extension or humanoid');
    const expressions = Object.keys(avatar.expressionManager?.expressionMap ?? {}).sort();
    for (const name of expressions) avatar.expressionManager.setValue(name, .2);
    avatar.update(1 / 60);
    avatar.update(1 / 60);
    const joints = [...(avatar.springBoneManager?.joints ?? [])];
    if (joints.some(joint => !joint.bone.matrixWorld.elements.every(Number.isFinite))) throw new Error('Invalid spring pose');
    let mappedMeshes = 0;
    model.scene.traverse(node => {
      if (node.isMesh && [node.material].flat().some(material => material.map?.image?.width)) mappedMeshes++;
    });
    return {
      version: avatar.meta.metaVersion, expressions, mappedMeshes,
      springs: joints.map(joint => joint.bone.name),
      humanoid: Object.keys(avatar.humanoid.humanBones).sort(),
      mtoon: avatar.materials?.filter(material => material.isMToonMaterial).length ?? 0,
    };
  } finally { VRMUtils.deepDispose(model.scene); }
}

export function pack(json, binary) {
  const text = Buffer.from(JSON.stringify(json));
  const jsonLength = (text.length + 3) & ~3;
  const binLength = (binary.length + 3) & ~3;
  const output = Buffer.alloc(28 + jsonLength + binLength);
  output.write('glTF');
  output.writeUInt32LE(2, 4);
  output.writeUInt32LE(output.length, 8);
  output.writeUInt32LE(jsonLength, 12);
  output.write('JSON', 16);
  text.copy(output, 20);
  output.fill(32, 20 + text.length, 20 + jsonLength);
  output.writeUInt32LE(binLength, 20 + jsonLength);
  output.write('BIN\0', 24 + jsonLength);
  output.set(binary, 28 + jsonLength);
  return output;
}
