import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { joints, type Rig, type Bones, type Character } from './rig';
import type { fabrics } from './toon';
import type { Avatar } from './vendor/three-vrm-3.6.1/lib/three-vrm.module.min.js';

export async function avatar(base: string, choice: Character, signal: AbortSignal, shop?: ReturnType<typeof fabrics>): Promise<Rig | null> {
  const path = `${base}characters/`;
  signal.throwIfAborted();
  if (shop) {
    const directory = path+choice+'/';
    try {
      const response = await fetch(directory+'skeleton.json',{signal});
      if (response.ok) {
        const contract = await response.json();
        if (contract?.character === choice && joints.every(joint => contract.bones?.[joint])) {
          const { blender } = await import('./blender');
          const rig = await blender(directory,contract,shop,signal);
          if (rig) return rig;
        }
      }
    } catch (error) {
      signal.throwIfAborted();
      if (!(error instanceof SyntaxError)) console.warn(`Không dùng được mô hình ${choice}.glb.`,error);
    }
  }
  const response = await fetch(`${path}${choice}.vrm`, {signal});
  if (!response.ok) return null;
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength < 12 || new DataView(buffer).getUint32(0,true) !== 0x46546c67) return null;
  const { VRMLoaderPlugin, VRMUtils } = await import('./vendor/three-vrm-3.6.1/lib/three-vrm.module.min.js');
  signal.throwIfAborted();
  const loader = new GLTFLoader();
  loader.register(parser => new VRMLoaderPlugin(parser));
  const model = await loader.parseAsync(buffer, path);
  const dispose = () => VRMUtils.deepDispose(model.scene);
  const vrm: Avatar | undefined = model.userData.vrm;
  const bones = {} as Bones;
  if (!vrm || signal.aborted) { dispose(); return null; }
  for (const joint of joints) {
    const node = vrm.humanoid.getNormalizedBoneNode(joint);
    if (!node) { dispose(); return null; }
    bones[joint] = node;
  }
  let calls = 0, triangles = 0;
  model.scene.traverseVisible(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const geometry = node.geometry as THREE.BufferGeometry;
    if (Array.isArray(node.material)) {
      for (const group of geometry.groups) { calls++; triangles += group.count / 3; }
    } else {
      calls++;
      triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3;
    }
  });
  if (!calls || calls > 5 || triangles + 2 > 25000) { dispose(); return null; }
  VRMUtils.rotateVRM0(vrm);
  const root = new THREE.Group();
  root.add(vrm.scene);
  const height = new THREE.Box3().setFromObject(vrm.scene).getSize(new THREE.Vector3()).y;
  if (!Number.isFinite(height) || height <= 0) { dispose(); return null; }
  root.scale.setScalar((choice === 'her' ? 1.66 : 1.74) / height);
  return { root, bones, dispose, update(dt) { vrm.update(dt); } };
}
