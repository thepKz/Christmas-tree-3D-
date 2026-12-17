import { Box3, Color, Group, LoadingManager, MathUtils, Mesh, Vector3, Vector4 } from 'three';
import type { Material, SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Ctx } from '../../types';
import { joints, type Bones, type Character, type Rig } from '../rig';
import type { Avatar } from '../vendor/three-vrm-3.6.1/lib/three-vrm.module.min.js';

type Scene = Pick<Ctx, 'base' | 'quality' | 'camera' | 'uniforms'>;
type Vrm = Avatar & {
  lookAt?: { autoUpdate: boolean; yaw: number; pitch: number };
  expressionManager?: { expressionMap: Record<string, unknown>; setValue(name: string, value: number): void };
};
type Toon = Material & {
  isMToonMaterial?: boolean; isOutline: boolean; outlineWidthFactor: number;
  shadeColorFactor: Color; parametricRimColorFactor: Color; rimLightingMixFactor: number;
};
export type Mood = 'neutral' | 'happy' | 'surprised' | 'shy';
export interface VrmRig extends Rig {
  mood: Mood;
  version: string;
  calls: number;
  triangles: number;
  blink(): void;
}

function surface(scene: Group, ctx?: Scene) {
  const materials = new Set<Toon>();
  let calls = 0, triangles = 0, outlines = 0, extra = 0;
  scene.traverseVisible(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const { geometry, material } = mesh;
    function count(pass: Toon, vertices: number) {
      if (!pass?.visible) return;
      if (pass.isMToonMaterial) materials.add(pass);
      if (pass.isOutline) { outlines++; extra += vertices / 3; }
      else { calls++; triangles += vertices / 3; }
    }
    if (Array.isArray(material)) {
      for (const group of geometry.groups) count(material[group.materialIndex ?? 0], group.count);
    } else count(material, geometry.index?.count ?? geometry.attributes.position.count);
  });
  const tier = ctx?.quality.tier ?? 2;
  const ink = tier > 0 && calls + outlines <= 5 && triangles + extra <= 24998;
  const bronze = new Color('#ebaa68').multiplyScalar(.26);
  const shade = new Color('#ffe1ce');
  const passes = Array.from(materials, material => {
    if (material.isOutline) material.visible = ink;
    material.shadeColorFactor.multiply(shade).lerp(new Color('#704050'), .09);
    material.rimLightingMixFactor = .48;
    return { material, rim: material.parametricRimColorFactor.clone(), width: material.outlineWidthFactor };
  });
  const eye = new Vector3();
  return {
    calls: calls + (ink ? outlines : 0), triangles: triangles + (ink ? extra : 0),
    light(bones: Bones) {
      const reveal = ctx?.uniforms.uReveal.value ?? 1;
      const distance = ctx ? bones.head.getWorldPosition(eye).distanceTo(ctx.camera.position) : 3;
      const fade = 1 - MathUtils.smoothstep(distance, 3.6, 9);
      for (const { material, rim, width } of passes) {
        material.parametricRimColorFactor.copy(rim).lerp(bronze, .19 + reveal * .48);
        if (material.isOutline && ink) material.outlineWidthFactor = width * fade * (tier === 1 ? .72 : .88);
      }
    },
  };
}

function expressionDriver(vrm: Vrm, input: Vector4) {
  const manager = vrm.expressionManager;
  const names = Object.keys(manager?.expressionMap ?? {});
  function find(...choices: string[]) {
    for (const choice of choices) {
      const name = names.find(key => key.toLowerCase() === choice);
      if (name) return name;
    }
  }
  const smile = find('happy', 'joy', 'smile');
  const surprised = find('surprised', 'surprise', 'aa');
  const shy = find('shy', 'blush', 'relaxed', 'fun');
  const blink = find('blink');
  const lids = blink ? [blink] : [find('blinkleft'), find('blinkright')];
  if (vrm.lookAt) vrm.lookAt.autoUpdate = false;
  let manual = 0;
  return {
    blink() { manual = .26; },
    update(dt: number, mood: Mood) {
      if (vrm.lookAt) {
        vrm.lookAt.yaw = MathUtils.radToDeg(input.x);
        vrm.lookAt.pitch = -MathUtils.radToDeg(input.y + (mood === 'shy' ? .18 : 0));
      }
      manual = Math.max(0, manual - dt);
      const closed = Math.max(input.z, 1 - MathUtils.smoothstep(Math.abs(manual - .13), .04, .13));
      for (const lid of lids) if (lid) manager?.setValue(lid, closed);
      if (smile) manager?.setValue(smile, mood === 'happy' ? 1 : mood === 'shy' ? .32 : input.w);
      if (surprised) manager?.setValue(surprised, mood === 'surprised' ? (surprised === 'aa' ? .62 : 1) : 0);
      if (shy) manager?.setValue(shy, mood === 'shy' ? .9 : 0);
    },
  };
}

export async function parseVrm(buffer: ArrayBuffer, who: Character, ctx?: Scene, signal?: AbortSignal): Promise<VrmRig> {
  signal?.throwIfAborted();
  const header = new DataView(buffer);
  if (buffer.byteLength < 20 || header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2 ||
      header.getUint32(8, true) !== buffer.byteLength) throw new Error('Tệp VRM không hợp lệ.');
  const [{ VRMLoaderPlugin, VRMUtils }, { MeshoptDecoder }] = await Promise.all([
    import('../vendor/three-vrm-3.6.1/lib/three-vrm.module.min.js'),
    import('three/addons/libs/meshopt_decoder.module.js'),
  ]);
  signal?.throwIfAborted();
  const local = new LoadingManager().setURLModifier(url => {
    if (!/^(blob:|data:)/i.test(url)) throw new Error('VRM phải chứa toàn bộ tài nguyên.');
    return url;
  });
  const loader = new GLTFLoader(local).setMeshoptDecoder(MeshoptDecoder);
  loader.register(parser => new VRMLoaderPlugin(parser));
  const model = await loader.parseAsync(buffer, '');
  const root = new Group();
  root.add(model.scene);
  function dispose() {
    root.removeFromParent();
    const skins = new Set<SkinnedMesh['skeleton']>();
    model.scene.traverse(node => { if ((node as SkinnedMesh).isSkinnedMesh) skins.add((node as SkinnedMesh).skeleton); });
    skins.forEach(skin => skin.dispose());
    VRMUtils.deepDispose(model.scene);
  }
  try {
    signal?.throwIfAborted();
    const vrm: Vrm | undefined = model.userData.vrm;
    if (!vrm) throw new Error('Không có bộ xương VRM.');
    VRMUtils.rotateVRM0(vrm);
    const bones = {} as Bones;
    for (const joint of joints) {
      const node = vrm.humanoid.getNormalizedBoneNode(joint);
      if (!node) throw new Error(`Thiếu khớp ${joint}.`);
      bones[joint] = node;
    }
    const { calls, triangles, light } = surface(model.scene, ctx);
    const box = new Box3().setFromObject(model.scene, true);
    const height = box.max.y - box.min.y;
    if (!calls || !Number.isFinite(height) || height <= 0) throw new Error('Không tìm thấy hình thể.');
    root.scale.setScalar((who === 'her' ? 1.60 : 1.75) / height);
    root.position.y = -box.min.y * root.scale.y;
    const expression = new Vector4(0, 0, 0, 0);
    const face = expressionDriver(vrm, expression);
    const rig: VrmRig = {
      root, bones, calls, triangles, expression, version: vrm.meta.metaVersion, mood: 'neutral',
      blink: face.blink, dispose,
      update(dt) {
        face.update(dt, rig.mood);
        light(bones);
        vrm.update(Math.min(dt, .05));
      },
    };
    return rig;
  } catch (error) { dispose(); throw error; }
}

export async function loadVrmCharacter(who: Character, ctx?: Scene, signal?: AbortSignal): Promise<VrmRig | null> {
  try {
    signal?.throwIfAborted();
    const response = await fetch(`${ctx?.base ?? './'}characters/vrm/${who}.vrm`, { signal });
    signal?.throwIfAborted();
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) return null;
    const rig = await parseVrm(await response.arrayBuffer(), who, ctx, signal);
    if (rig.calls <= 5 && rig.triangles <= 24998) return rig;
    rig.dispose();
    console.warn(`${who}.vrm vượt ngân sách nhân vật. Kiểm tra lại trong ?vrm.`);
  } catch {
    signal?.throwIfAborted();
  }
  return null;
}
