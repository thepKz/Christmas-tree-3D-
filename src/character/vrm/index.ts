import { Box3, Color, Group, LoadingManager, MathUtils, Mesh, NoColorSpace, SRGBColorSpace, Vector3, Vector4 } from 'three';
import type { ShaderMaterial, SkinnedMesh, Texture } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Ctx } from '../../types';
import type { Bones, Character, Rig } from '../rig';
import { VrmBody } from './body';
import { vrmRigs } from './rigs.ts';
import { studioInk } from './ink';
import { appendGarmentDetail, correctGarmentShell } from './garments';
import type { Avatar } from '../vendor/three-vrm-3.6.1/lib/three-vrm.module.min.js';

type Scene = Pick<Ctx, 'base' | 'quality' | 'camera' | 'uniforms'> & Partial<Pick<Ctx, 'renderer'>>;
type Vrm = Avatar & {
  lookAt?: { autoUpdate: boolean; yaw: number; pitch: number };
  expressionManager?: { expressionMap: Record<string, unknown>; setValue(name: string, value: number): void };
};
type Toon = ShaderMaterial & {
  isMToonMaterial?: boolean; isOutline: boolean; outlineWidthFactor: number;
  ignoreVertexColor: boolean; outlineWidthMode: string;
  map: Texture | null; shadeMultiplyTexture: Texture | null;
  normalMap: Texture | null; shadingShiftTexture: Texture | null;
  outlineWidthMultiplyTexture: Texture | null; uvAnimationMaskTexture: Texture | null;
  shadeColorFactor: Color; parametricRimColorFactor: Color;
};
export type Mood = 'neutral' | 'happy' | 'surprised' | 'shy';
export interface VrmRig extends Rig {
  character: Character;
  stature: number;
  mood: Mood;
  version: string;
  calls: number;
  triangles: number;
  blink(): void;
}

function tuneVroidMaterial(material: Toon, face: boolean) {
  if (material.map) material.map.colorSpace = SRGBColorSpace;
  if (material.shadeMultiplyTexture) material.shadeMultiplyTexture.colorSpace = SRGBColorSpace;
  for (const texture of [material.normalMap, material.shadingShiftTexture, material.outlineWidthMultiplyTexture, material.uvAnimationMaskTexture]) {
    if (texture) texture.colorSpace = NoColorSpace;
  }
  const balance = (source: string) => `(${source} + vec3(1.52, .61, -.14) * max(0., ${source}.b - ${source}.r))`;
  material.fragmentShader = material.fragmentShader
    .replace('directionalLight = directionalLights[ i ];', `$&
      directionalLight.color = ${balance('directionalLight.color')};`)
    .replaceAll('irradiance * BRDF_Lambert( material.diffuseColor )', `${balance('irradiance')} * BRDF_Lambert( material.diffuseColor )`)
    .replace('col += rimMix * rim;', `$&
      float diffuseLuma = dot(col, vec3(.2126, .7152, .0722));
      col /= 1. + 1.34 * max(0., diffuseLuma - .46);`);
  material.parametricRimColorFactor.setRGB(.012, .009, .014);
  if (face) {
    material.shadeColorFactor.multiply(new Color(.95, 1.03, 1.02));
  } else {
    material.shadeColorFactor.multiply(new Color(1.17, 1.18, 1.04));
    material.fragmentShader = material.fragmentShader.replace('col += totalEmissiveRadiance;', `
      float glint = smoothstep(.055, .31, totalEmissiveRadiance.r);
      col += totalEmissiveRadiance * vec3(.13, .345, 1.75) * glint;`);
  }
}

function finish(material: Toon, name: string, nodeName: string) {
  if (material.vertexColors && material.userData.useVertexTint === true) {
    material.ignoreVertexColor = false;
    material.fragmentShader = material.fragmentShader.replaceAll('*= vColor;', '*= vColor.rgb;');
  }
  if ((nodeName === 'Face' && /^N\d+_.*_FACE\b/.test(name)) || (nodeName === 'Body' && /^N\d+_.*_SKIN\b/.test(name))) {
    tuneVroidMaterial(material, nodeName === 'Face');
    return 0;
  }
  if (/eye|brow|lash|iris|pupil|mouth|teeth|lip|瞳|眉|口/i.test(name)) return 0;
  const hair = /hair|bang|fringe|髪/i.test(name);
  const skin = !hair && /face|skin|肌|顔/i.test(name);
  if (skin) {
    const shade = material.shadeMultiplyTexture, base = material.map;
    if (!shade || (base && shade.source === base.source && shade.channel === base.channel &&
      shade.rotation === base.rotation && shade.offset.equals(base.offset) && shade.repeat.equals(base.repeat))) {
      material.shadeMultiplyTexture = base;
    }
  } else if (!material.shadeMultiplyTexture || material.shadeMultiplyTexture.source === material.map?.source) {
    material.shadeColorFactor.multiply(new Color('#ffe1ce')).lerp(new Color('#704050'), .09);
  }
  return skin ? .32 : hair ? 1 : .72;
}

function withinLimit(calls: number, triangles: number, portrait: boolean) {
  const withGroundShadow = triangles + 2;
  return calls + 1 <= 6 && withGroundShadow <= (portrait ? 46000 : 25000);
}

export function fitsVrmBudget(rig: VrmRig) {
  const portrait = rig.root instanceof VrmBody && !!rig.root.winterWear;
  return withinLimit(rig.calls, rig.triangles, portrait);
}

function surface(scene: Group, ctx?: Scene) {
  const materials = new Map<Toon, string>();
  let calls = 0, triangles = 0, outlines = 0, extra = 0;
  let faceInk: Toon | undefined, bodyInk: Toon | undefined, cloth: Toon | undefined;
  scene.traverseVisible(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const { geometry, material } = mesh;
    function count(pass: Toon, vertices: number) {
      if (!pass?.visible) return;
      if (pass.isMToonMaterial) {
        materials.set(pass, mesh.name);
        if (pass.isOutline && mesh.name === 'Face') faceInk = pass;
        if (pass.isOutline && mesh.name === 'Body') bodyInk = pass;
        if (pass.uniforms.garmentDye) cloth = pass;
      }
      if (pass.isOutline) { outlines++; extra += vertices / 3; }
      else { calls++; triangles += vertices / 3; }
    }
    if (Array.isArray(material)) {
      for (const group of geometry.groups) count(material[group.materialIndex ?? 0], group.count);
    } else count(material, geometry.index?.count ?? geometry.attributes.position.count);
  });
  const tier = ctx?.quality.tier ?? 2;
  const draw = ctx?.renderer && faceInk && bodyInk && cloth && withinLimit(calls + outlines, triangles + extra, true)
    ? studioInk(scene, ctx.renderer, tier, faceInk, bodyInk, cloth) : undefined;
  const ink = !!draw || (tier > 0 && withinLimit(calls + outlines, triangles + extra, false));
  const bronze = new Color('#ebaa68').multiplyScalar(.26);
  const passes = Array.from(materials, ([material, nodeName]) => {
    if (material.isOutline) material.visible = ink;
    const warmth = finish(material, material.name || nodeName, nodeName);
    return { material, warmth, rim: material.parametricRimColorFactor.clone(), width: material.outlineWidthFactor };
  });
  const eye = new Vector3();
  return {
    calls: calls + (ink ? outlines : 0), triangles: triangles + (ink ? extra : 0),
    light(bones: Bones) {
      const reveal = ctx?.uniforms.uReveal.value ?? 1;
      const distance = ctx ? bones.head.getWorldPosition(eye).distanceTo(ctx.camera.position) : 3;
      if (draw) return draw(distance);
      const fade = (1 - MathUtils.smoothstep(distance, 3.6, 9)) * (tier === 1 ? .72 : .88);
      const framing = distance * Math.tan(MathUtils.degToRad(ctx?.camera.fov ?? 42) * .5);
      for (const { material, rim, width, warmth } of passes) {
        if (warmth) material.parametricRimColorFactor.copy(rim).lerp(bronze, warmth * (.19 + reveal * .48));
        if (material.isOutline && ink) {
          const limit = material.outlineWidthMode === 'worldCoordinates' ? framing * .004 : .003;
          material.outlineWidthFactor = Math.min(width, limit) * fade;
        }
      }
    },
  };
}

function expressionDriver(vrm: Vrm, input: Vector4) {
  const manager = vrm.expressionManager;
  const names = Object.keys(manager?.expressionMap ?? {});
  function find(...choices: string[]) {
    for (const choice of choices) {
      const name = names.find(key => key.toLowerCase() === choice.toLowerCase());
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
      const joy = mood === 'neutral' ? MathUtils.smoothstep(input.w, .54, .94) : Number(mood === 'happy');
      if (smile) manager?.setValue(smile, joy);
      if (surprised) manager?.setValue(surprised, mood === 'surprised' ? (surprised.toLowerCase() === 'aa' ? .62 : 1) : 0);
      if (shy) manager?.setValue(shy, mood === 'shy' ? .9 : 0);
    },
  };
}

function validHeader(buffer: ArrayBuffer) {
  if (buffer.byteLength < 24) return false;
  const header = new DataView(buffer);
  const jsonLength = header.getUint32(12, true);
  return header.getUint32(0, true) === 0x46546c67 && header.getUint32(4, true) === 2 &&
    header.getUint32(8, true) === buffer.byteLength && header.getUint32(16, true) === 0x4e4f534a &&
    jsonLength > 0 && jsonLength % 4 === 0 && jsonLength <= buffer.byteLength - 20;
}

/**
 * Her VRoid skeleton puts the arm sockets 9 cm from the spine under a dropped-shoulder sweater, so the
 * sleeves grew out of mid-chest and the arms hung hidden inside the body. Move the sockets out and up
 * (model units, before stature scaling) so the shoulder line sits under the scarf like a real 1.70 m frame.
 */
export async function parseVrm(buffer: ArrayBuffer, who: Character, ctx?: Scene, signal?: AbortSignal,
  garment?: GarmentFiles | null): Promise<VrmRig> {
  signal?.throwIfAborted();
  if (!validHeader(buffer)) throw new Error('Tệp VRM không hợp lệ.');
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
  function dispose() {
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
    const root = new VrmBody(vrm, who);
    if (garment?.shell) correctGarmentShell(model.scene, garment.shell);
    if (garment?.detail) {
      try { appendGarmentDetail(model.scene, (await new GLTFLoader(local).parseAsync(garment.detail, '')).scene); }
      catch { console.info(`[VRM] ${who}: không đọc được chi tiết trang phục, dùng áo gốc.`); }
    }
    const { bones } = root;
    root.updateMatrixWorld(true);
    const box = new Box3().setFromObject(model.scene, true);
    const height = box.max.y - box.min.y;
    if (!Number.isFinite(height) || height <= 0) throw new Error('Không tìm thấy hình thể.');
    const stature = who === 'her' ? 1.70 : 1.80;
    root.scale.setScalar(stature / height);
    root.position.y = -box.min.y * root.scale.y;
    root.updateMatrixWorld(true);
    root.dress(ctx?.base ?? './', ctx?.quality.tier ?? 2);
    const { calls, triangles, light } = surface(model.scene, ctx);
    if (ctx?.renderer) light(bones);
    if (!calls) throw new Error('Không tìm thấy hình thể.');
    const expression = new Vector4(0, 0, 0, 0);
    const face = expressionDriver(vrm, expression);
    const rig: VrmRig = {
      root, bones, calls, triangles, expression, character: who, stature, version: vrm.meta.metaVersion, mood: 'neutral',
      blink: face.blink,
      dispose() { root.removeFromParent(); dispose(); },
      update(dt) {
        face.update(dt, rig.mood);
        light(bones);
        root.queuePose(dt);
      },
    };
    vrmRigs.set(root, rig);
    return rig;
  } catch (error) { dispose(); throw error; }
}

export type GarmentFiles = { detail: ArrayBuffer | null; shell: ArrayBuffer | null };

/** Optional garment files: extra detail geometry and a corrected shell table. The character still loads with its
 * plain garment when either is missing. */
export async function fetchGarmentDetail(base: string, who: Character, signal?: AbortSignal): Promise<GarmentFiles> {
  const get = (name: string) => fetch(`${base}characters/vrm/${who}-${name}`, { signal })
    .then(reply => reply.ok ? reply.arrayBuffer() : null).catch(() => null);
  const [detail, shell] = await Promise.all([get('detail.glb'), get('sleeves.bin')]);
  return { detail, shell };
}

export async function loadVrmCharacter(who: Character, ctx?: Scene, signal?: AbortSignal): Promise<VrmRig | null> {
  function fallback(reason: string) {
    console.info(`[VRM] ${who}.vrm: ${reason}. Dùng nhân vật dự phòng.`);
    return null;
  }
  try {
    signal?.throwIfAborted();
    const detail = fetchGarmentDetail(ctx?.base ?? './', who, signal);
    const response = await fetch(`${ctx?.base ?? './'}characters/vrm/${who}.vrm`, { signal });
    signal?.throwIfAborted();
    if (!response.ok || response.status === 206) return fallback(`HTTP ${response.status}`);
    const type = response.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
    if (type && /^(text\/|application\/(?:xhtml\+xml|json|xml)$)/.test(type)) return fallback('phản hồi không phải tệp nhị phân');
    const rig = await parseVrm(await response.arrayBuffer(), who, ctx, signal, await detail);
    if (signal?.aborted) { rig.dispose(); signal.throwIfAborted(); }
    if (fitsVrmBudget(rig)) return rig;
    rig.dispose();
    return fallback('vượt ngân sách nhân vật, kiểm tra trong ?vrm');
  } catch {
    signal?.throwIfAborted();
    return fallback('không tải hoặc đọc được tệp');
  }
}
