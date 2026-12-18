import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Bones, Character, Rig } from './rig';
import type { fabrics } from './toon';

type Contract = { character: Character; faceGuide: { eyeLine: number }; bones: Record<string, { matrixWorld: number[] }> };
type Shop = ReturnType<typeof fabrics>;
type Baked = NonNullable<Rig['baked']>;
const motions: Record<keyof Baked,string> = {
  idle:'Idle_01', cold:'Idle_Cold', walk:'Walk_Forward', run:'Run_Forward', start:'Jump_Start',
  air:'Jump_Air', land:'Jump_Land', turn:'Turn_L', turnRight:'Turn_R', wave:'Wave', hug:'Hug',
};

function faceLevels(geometry: THREE.BufferGeometry, eyeLevel: number) {
  const { position, uv } = geometry.attributes;
  let nose = eyeLevel-.038, depth = 0;
  let mouth = 0, samples = 0;
  for (let index=0; index<position.count; index++) {
    if (Math.abs(position.getX(index)) > .003 || position.getZ(index) < .06) continue;
    const height = position.getY(index), below = eyeLevel-height;
    if (below < .012 || below > .105) continue;
    if (uv.getY(index) < .63) {
      if (position.getZ(index) > depth) {
        depth = position.getZ(index);
        nose = height;
      }
    } else if (uv.getX(index) < .63) {
      mouth += height;
      samples++;
    }
  }
  return new THREE.Vector2(nose,samples ? mouth/samples : nose-.03);
}

function twoWeights(geometry: THREE.BufferGeometry) {
  const weights = geometry.attributes.skinWeight;
  if (!weights || weights.itemSize !== 4) return false;
  for (let index=0; index<weights.count; index++) {
    if (weights.getZ(index) || weights.getW(index)) return false;
  }
  return true;
}

async function binary(path: string, signal: AbortSignal) {
  const response = await fetch(path,{signal});
  if (!response.ok) return null;
  const buffer = await response.arrayBuffer();
  return buffer.byteLength >= 12 && new DataView(buffer).getUint32(0,true) === 0x46546c67 ? buffer : null;
}

export function hairLayout(geometry: THREE.BufferGeometry) {
  const { _surface, uv, color } = geometry.attributes;
  if (!_surface || !uv) return 'HAIR_REST';
  let root = 1, tip = 0, width = 0;
  for (let index=0; index<_surface.count; index++) {
    if (Math.round(_surface.getX(index)) !== 4) continue;
    const along = uv.getY(index);
    root = Math.min(root,along);
    tip = Math.max(tip,along);
    if (color) width = Math.max(width,color.getZ(index));
  }
  if (root < .1 && tip > .9 && width > 0) return 'HAIR_LOCKS';
  if (root >= .5 && tip-root > .3) return 'HAIR_ATLAS';
  return 'HAIR_REST';
}

export function fringeProfile(geometry: THREE.BufferGeometry, eyeLevel: number) {
  const { position, _surface } = geometry.attributes;
  const indices = geometry.index!;
  const profile = new Uint8Array(128).fill(255);
  for (let triangle=0; triangle<indices.count; triangle+=3) {
    if (Math.round(_surface.getX(indices.getX(triangle))) !== 4) continue;
    for (let edge=0; edge<3; edge++) {
      const start = indices.getX(triangle+edge), end = indices.getX(triangle+(edge+1)%3);
      const startZ = position.getZ(start), endZ = position.getZ(end);
      if (Math.max(startZ,endZ) < .066) continue;
      const from = (position.getX(start)/.192+.5)*profile.length-.5;
      const to = (position.getX(end)/.192+.5)*profile.length-.5;
      if (from === to) continue;
      const upper = Math.min(profile.length-1,Math.max(from,to));
      for (let column=Math.max(0,Math.ceil(Math.min(from,to))); column<=upper; column++) {
        const fraction = (column-from)/(to-from);
        if (THREE.MathUtils.lerp(startZ,endZ,fraction) < .066) continue;
        const height = THREE.MathUtils.lerp(position.getY(start),position.getY(end),fraction)-eyeLevel;
        if (height < -.025) continue;
        profile[column] = Math.min(profile[column],Math.round((height+.025)*2550));
      }
    }
  }
  const map = new THREE.DataTexture(profile,profile.length,1,THREE.RedFormat);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function skins(scene: THREE.Group, body = false) {
  const meshes: THREE.SkinnedMesh[] = [];
  scene.updateMatrixWorld(true);
  scene.traverseVisible(node => {
    if (!(node instanceof THREE.Mesh)) return;
    if (!(node instanceof THREE.SkinnedMesh) || !node.geometry.index || (!body && !node.geometry.attributes.uv) ||
        !(node.material instanceof THREE.MeshStandardMaterial) || !node.material.map) throw Error('Invalid skin');
    meshes.push(node);
  });
  return meshes;
}

function align(body: THREE.SkinnedMesh, face: THREE.SkinnedMesh[], contract: Contract) {
  const joints = new Map(body.skeleton.bones.map(bone => [bone.name,bone]));
  for (const [name,rest] of Object.entries(contract.bones)) {
    const bone = joints.get(name);
    if (!bone || !bone.matrixWorld.elements.every((value,index) => Math.abs(value-rest.matrixWorld[index]) < 1e-5)) {
      throw Error('Invalid rest matrix: '+name);
    }
  }
  const skeletons = new Set(face.map(mesh => mesh.skeleton));
  for (const skeleton of skeletons) {
    skeleton.bones = skeleton.bones.map(local => {
      const shared = joints.get(local.name);
      if (!shared || !shared.matrixWorld.elements.every((value,index) => Math.abs(value-local.matrixWorld.elements[index]) < 1e-5)) {
        throw Error('Face joint mismatch: '+local.name);
      }
      return shared;
    });
  }
  return joints;
}

function expressions(parts: THREE.SkinnedMesh[], value: THREE.Vector4) {
  for (const mesh of parts) {
    const keys = mesh.morphTargetDictionary, weights = mesh.morphTargetInfluences;
    if (!keys || !weights) continue;
    for (const name of ['blinkLeft','blinkRight']) if (name in keys) weights[keys[name]] = value.z;
    if ('smile' in keys) weights[keys.smile] = .19+.39*value.w;
    if ('A' in keys) weights[keys.A] = .48*value.w;
    if ('shy' in keys) weights[keys.shy] = .28*value.w*(1-value.z);
  }
}

export async function blender(path: string, contract: Contract, shop: Shop, signal: AbortSignal): Promise<Rig | null> {
  const { character } = contract;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const scenes: THREE.Group[] = [];
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  function dispose() {
    const meshes = new Set<THREE.BufferGeometry>(), skins = new Set<THREE.Skeleton>();
    for (const scene of scenes) scene.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      meshes.add(node.geometry);
      if (node instanceof THREE.SkinnedMesh) skins.add(node.skeleton);
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
        materials.add(mat);
        if (mat.map) textures.add(mat.map);
      }
    });
    for (const item of [...skins,...meshes,...materials,...textures]) item.dispose();
    for (const map of textures) {
      if (typeof ImageBitmap !== 'undefined' && map.image instanceof ImageBitmap) map.image.close();
    }
  }
  let mounted = false;
  try {
    signal.throwIfAborted();
    let [bodyData, faceData] = await Promise.all([
      binary(path+character+'_lod1.glb',signal), binary(path+'face_lod1.glb',signal),
    ]);
    if (!bodyData || !faceData) {
      bodyData = await binary(path+character+'.glb',signal);
      if (bodyData) faceData = await binary(path+'face.glb',signal);
    }
    if (!bodyData || !faceData) return null;
    const {scene:root,animations} = await loader.parseAsync(bodyData,path);
    scenes.push(root);
    signal.throwIfAborted();
    const {scene:portrait} = await loader.parseAsync(faceData,path);
    scenes.push(portrait);
    signal.throwIfAborted();
    const bodies = skins(root,true), parts = skins(portrait);
    const body = bodies[0], face = parts.find(mesh => mesh.name === 'Face');
    const eyes = parts.find(mesh => mesh.name === 'eye_over' || (mesh.material as THREE.Material).name === 'eye_over');
    if (bodies.length !== 1 || !body.geometry.attributes._surface || !face || parts.length > 3) return null;
    const joints = align(body,parts,contract);
    const bones = Object.fromEntries<THREE.Object3D>(joints) as Bones;
    const left = joints.get('leftEye'), right = joints.get('rightEye');
    if (!bones.head || !bones.hips || !bones.spine || !left || !right) return null;
    const baked = {} as Baked;
    for (const motion of Object.keys(motions) as (keyof Baked)[]) {
      const clip = THREE.AnimationClip.findByName(animations,motions[motion]);
      if (!clip) return null;
      baked[motion] = clip;
    }
    const all = [body,...parts];
    const count = (mesh: THREE.SkinnedMesh) => mesh.geometry.index!.count/3;
    let triangles = 2 + all.reduce((sum,mesh) => sum+count(mesh),0);
    if (triangles > 25000) return null;
    const sdf = await new THREE.TextureLoader().loadAsync(path+'face_sdf.webp').catch(() => null);
    if (sdf) {
      textures.add(sdf);
      sdf.colorSpace = THREE.NoColorSpace;
      sdf.flipY = false;
    }
    signal.throwIfAborted();
    const eyeLevel = eyes?.userData.eyeLine ?? contract.faceGuide.eyeLine;
    if (!Number.isFinite(eyeLevel)) return null;
    const levels = { value: faceLevels(face.geometry,eyeLevel) };
    const catchlight = { value: 1 };
    const laugh = eyes?.morphTargetDictionary?.laugh;
    const toon = shop.material(character);
    const fringeMap = eyes ? fringeProfile(body.geometry,eyeLevel) : null;
    if (fringeMap) textures.add(fringeMap);
    let litFrame = -1;
    function relight(renderer: THREE.WebGLRenderer) {
      if (litFrame === renderer.info.render.frame) return;
      litFrame = renderer.info.render.frame;
      toon.update(bones.head);
    }
    materials.add(toon.fill);
    if (toon.outline) materials.add(toon.outline);
    for (const mesh of parts) root.add(mesh);
    let calls = all.length+1;
    for (const mesh of [face,body,...parts.filter(part => part !== face)]) {
      const source = mesh.material as THREE.MeshStandardMaterial;
      const map = source.map!;
      textures.add(map);
      materials.add(source);
      const overlay = mesh !== body && mesh !== face;
      const brows = overlay && mesh !== eyes;
      if (mesh !== body) map.anisotropy = toon.fill.uniforms.portrait.value.anisotropy;
      const defines: Record<string,number> = {...toon.fill.defines,GLB:1};
      if (twoWeights(mesh.geometry)) defines.TWO_WEIGHTS = 1;
      if (mesh === body) {
        defines[hairLayout(mesh.geometry)] = 1;
        if (defines.HAIR_LOCKS && mesh.geometry.attributes.uv1) defines.HAIR_RING = 1;
      } else {
        defines.PAINT = 1;
        if (eyes) defines.WINTER_FACE = 1;
        if (overlay) defines.OVERLAY = 1;
        if (brows) defines.BROWS = 1;
        if (mesh === eyes && mesh.geometry.attributes._glint) defines.GLINT = 1;
        if (!sdf) defines.NO_SDF = 1;
      }
      const options = {vertexShader:toon.fill.vertexShader, fragmentShader:toon.fill.fragmentShader,
        uniforms:{...toon.fill.uniforms,catchlight,blush:{value:0},eyeLevel:{value:eyeLevel},levels,
          albedo:{value:map},distanceMap:{value:sdf},fringeMap:{value:fringeMap}},vertexColors:mesh === body};
      mesh.material = new THREE.ShaderMaterial({...options,defines,transparent:brows,depthTest:true,depthWrite:!brows});
      mesh.onBeforeRender = relight;
      if (overlay) mesh.renderOrder = 3;
      if (!overlay && toon.outline && mesh.geometry.attributes._outline && calls < 6 && triangles+count(mesh) <= 25000) {
        const ink = new THREE.SkinnedMesh(mesh.geometry,new THREE.ShaderMaterial({...options,
          defines:{...defines,INK:1},side:THREE.BackSide}));
        ink.bind(mesh.skeleton,mesh.bindMatrix);
        ink.onBeforeRender = relight;
        ink.morphTargetInfluences = mesh.morphTargetInfluences;
        mesh.add(ink);
        calls++;
        triangles += count(mesh);
      }
    }
    mounted = true;
    return {root,bones,baked,expression:toon.expression,parting:toon.fill.uniforms.parting,dispose,update() {
      const look = toon.expression;
      left.rotation.set(-look.y*.38,look.x*.47,0);
      right.rotation.copy(left.rotation);
      expressions(parts,look);
      const laughing = laugh == null ? 0 : eyes?.morphTargetInfluences?.[laugh] ?? 0;
      catchlight.value = 1-Math.max(look.z,laughing);
    }};
  } finally {
    if (!mounted) dispose();
  }
}
