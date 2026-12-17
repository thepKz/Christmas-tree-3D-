import * as THREE from 'three';
import type { Character } from '../character/rig';
import type { Ctx } from '../types';
import { brocade, type Item, type stock } from './assets';
import { dyes, type Look } from './style';

type Joint = 'head' | 'neck' | 'upperChest' | 'chest' | 'spine';
export interface Fitting {
  root: THREE.Object3D;
  bones?: Partial<Record<Joint, THREE.Object3D>>;
}

type Undo = () => void;
export function inspect({root,bones}: Fitting) {
  const meshes: THREE.Mesh[] = [];
  const nodes = new Map<string,THREE.Object3D>();
  root.traverse(node => {
    if (node instanceof THREE.Mesh) meshes.push(node);
    if (node.name) nodes.set(node.name,node);
  });
  const body = meshes.find((mesh): mesh is THREE.SkinnedMesh => mesh instanceof THREE.SkinnedMesh &&
    (mesh.name === 'herBody' || mesh.name === 'himBody' || !!mesh.geometry.attributes.surface));
  const joint = (key: Joint) => bones?.[key] ?? nodes.get('Normalized_J_Bip_C_'+key[0].toUpperCase()+key.slice(1))
    ?? nodes.get('Normalized_'+key) ?? nodes.get(key) ?? nodes.get('J_Bip_C_'+key[0].toUpperCase()+key.slice(1));
  const chest = joint('upperChest') ?? joint('chest') ?? joint('spine');
  return { root, meshes, body, vrm:!body, head:joint('head'), neck:joint('neck'), chest };
}

export type Model = ReturnType<typeof inspect>;

function remaining(body: THREE.SkinnedMesh, item: Item, head: Look['head']) {
  const geometry = body.geometry;
  const original = geometry.index!;
  const { cuts, bareCuts } = item.mesh.userData;
  const removeHat = head==='crown' || head==='muffs' || head==='rose' || item.mesh.userData.texture==='wool';
  const ranges: [number,number][] | undefined = (removeHat && bareCuts ? bareCuts : cuts)[original.count];
  const kept: number[] = [];
  if (geometry.attributes.surface) {
    const keep = body.skeleton.bones.map(bone => /head|locks|tips|Curl|Hand|Leg|Foot/.test(bone.name));
    for (let offset=0; offset<original.count; offset+=3) {
      const vertex = original.getX(offset);
      const joint = geometry.attributes.skinIndex.getX(vertex);
      const surface = geometry.attributes.surface.getX(vertex);
      const hat = removeHat && body.skeleton.bones[joint].name==='head' && (surface<3 || surface>5) && geometry.attributes.position.getY(vertex)>1.49;
      if (!hat && (keep[joint] || surface===3)) {
        kept.push(vertex,original.getX(offset+1),original.getX(offset+2));
      }
    }
  } else if (ranges) {
    for (const [start,end] of ranges) {
      for (let index=start;index<end;index++) kept.push(original.getX(index));
    }
  } else throw Error('Mẫu nhân vật chưa hỗ trợ thay áo.');
  const partial = geometry.clone();
  partial.setIndex(kept);
  return partial;
}

function fallbackPose(geometry: THREE.BufferGeometry, source: THREE.Skeleton, who: Character) {
  const armBones = source.bones.map(bone => /Arm|Hand/.test(bone.name));
  const { position, normal, skinIndex, skinWeight } = geometry.attributes;
  const bind = (joint: string) => {
    const index = source.bones.findIndex(bone=>bone.name===joint);
    return new THREE.Vector3().setFromMatrixPosition(source.boneInverses[index]).negate();
  };
  const shoulder = bind('leftUpperArm');
  const sleeve = .483/shoulder.distanceTo(bind('leftHand'));
  const torso = (1.195-.826)/(shoulder.y-bind('hips').y);
  const rotation = new THREE.Vector3(0,0,1), point = new THREE.Vector3(), direction = new THREE.Vector3();
  for (let index=0;index<position.count;index++) {
    const arm = Number(armBones[skinIndex.getX(index)])*skinWeight.getX(index)
      + Number(armBones[skinIndex.getY(index)])*skinWeight.getY(index);
    point.fromBufferAttribute(position,index);
    const sign = Math.sign(point.x), angle = -sign*arm*Math.PI/6;
    point.y -= shoulder.y;
    point.x -= sign*shoulder.x;
    point.applyAxisAngle(rotation,angle);
    point.x += sign*THREE.MathUtils.lerp(shoulder.x,who==='her' ? .177 : .205,arm);
    point.y = 1.195+point.y*THREE.MathUtils.lerp(torso,sleeve,arm);
    direction.fromBufferAttribute(normal,index).applyAxisAngle(rotation,angle);
    position.setXYZ(index,point.x,point.y,point.z);
    normal.setXYZ(index,direction.x,direction.y,direction.z);
  }
}

function hemSpring(ctx: Ctx, model: Model, undo: Undo[]) {
  const skeleton = model.body?.skeleton;
  const left = skeleton?.getBoneByName('coat_tail_left_2');
  const right = skeleton?.getBoneByName('coat_tail_right_2');
  if (!left || !right) return;
  const restLeft = left.position.z, restRight = right.position.z;
  const actor = model.root.parent ?? model.root;
  const previous = actor.position.clone();
  let extension = 0, velocity = 0;
  const reset = () => {
    extension = velocity = 0;
    left.position.z = restLeft;
    right.position.z = restRight;
  };
  undo.push(reset);
  return (dt: number, reduced: boolean) => {
    const travel = actor.position.distanceTo(previous);
    previous.copy(actor.position);
    if (reduced || dt > .2 || travel > 1) return reset();
    if (dt <= 0) return;
    const wind = ctx.uniforms.uWind.value*(.72+.28*Math.sin(ctx.uniforms.uTime.value*3.7));
    const target = .014*wind + .036*Math.min(1,travel/(dt*4));
    const steps = Math.ceil(dt*90), step = dt/steps;
    for (let index=0;index<steps;index++) {
      velocity += ((target-extension)*168-velocity*17)*step;
      extension += velocity*step;
    }
    left.position.z = restLeft-extension;
    right.position.z = restRight-extension;
  };
}

function suit(ctx: Ctx, model: Model, who: Character, item: Item, look: Look, undo: Undo[]) {
  const body = model.body!;
  const source = (item.mesh as THREE.SkinnedMesh).skeleton;
  const base = body.geometry, geometry = item.mesh.geometry.clone();
  const fallback = Boolean(base.attributes.surface);
  if (fallback) fallbackPose(geometry,source,who);
  const target = new Map(body.skeleton.bones.map((bone,index) => [bone.name,index]));
  const ids = source.bones.map(bone => target.get(bone.name) ?? target.get(
    bone.name.startsWith('coat_tail') ? 'hem' : bone.name.startsWith('scarf') ? 'scarf' : 'spine'));
  const {skinIndex} = geometry.attributes;
  for (let index=0; index<skinIndex.count; index++) {
    skinIndex.setXY(index,ids[skinIndex.getX(index)]!,ids[skinIndex.getY(index)]!);
  }
  const range = item.mesh.userData.scarfRange;
  if (look.scarf!=='none' && range) {
    const indices = Array.from(geometry.index!.array);
    indices.splice(range[0],range[1]-range[0]);
    geometry.setIndex(indices);
  }
  const partial = remaining(body,item,look.head);
  const changed = model.meshes.filter(mesh => mesh.geometry === base);
  for (const mesh of changed) mesh.geometry = partial;
  const material = brocade(ctx,item,look.dye,false);
  const garment = new THREE.SkinnedMesh(geometry,material);
  garment.name = 'wardrobe:'+item.mesh.name;
  garment.bind(body.skeleton,body.bindMatrix);
  garment.frustumCulled = false;
  const shoulder = garment.morphTargetInfluences;
  const sourceWeights = body.morphTargetInfluences;
  body.add(garment);
  undo.push(() => {
    for (const mesh of changed) mesh.geometry = base;
    garment.removeFromParent();
    geometry.dispose();
    partial.dispose();
    material.dispose();
  });
  return () => {
    if (!fallback && sourceWeights && shoulder) {
      shoulder[0] = sourceWeights[0];
      shoulder[1] = sourceWeights[1];
    }
  };
}

function recolour(model: Model, look: Look, undo: Undo[]) {
  if (look.dye === 'original') return;
  for (const mesh of model.meshes) {
    const original = mesh.material;
    const materials = Array.isArray(original) ? original : [original];
    const tinted = materials.map(material => {
      const label = mesh.name+' '+material.name;
      if (!/cloth|outfit|dress|tops?|coat|jacket|bottom|shirt|sleeve|skirt|pants|uniform|wear|costume/i.test(label)
          || /face|skin|eye|brow|hair|body_skin/i.test(label) || !('color' in material && material.color instanceof THREE.Color)) return material;
      const clone = material.clone() as THREE.Material & { color: THREE.Color };
      clone.color.multiply(new THREE.Color(dyes[look.dye]));
      undo.push(() => clone.dispose());
      return clone;
    });
    mesh.material = Array.isArray(original) ? tinted : tinted[0];
    undo.push(() => { mesh.material = original; });
  }
}

export async function prepare(assets: ReturnType<typeof stock>, model: Model, who: Character, look: Look) {
  const optional = (name: string) => name==='none' ? undefined : assets.get(name);
  const [outfit,wings,head,scarf] = await Promise.all([
    model.vrm ? undefined : assets.get(who+'-'+look.outfit), optional(look.wings), optional(look.head), optional(look.scarf),
  ]);
  if ((head && !model.head) || (scarf && !model.neck && !model.head) || (wings && !model.chest)) {
    throw Error('Chưa tìm thấy xương để gắn phụ kiện.');
  }
  return (ctx: Ctx) => {
    const undo: Undo[] = [], pair: THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>[] = [];
    const dispose = () => { while (undo.length) undo.pop()!(); };
    const scale = model.vrm ? 1/model.root.scale.y : 1;
    function mount(item: Item, parent: THREE.Object3D, side = 0) {
      const material = pair[0]?.material ?? brocade(ctx,item,side ? look.dye : 'original',Boolean(side));
      const mesh = new THREE.Mesh(item.mesh.geometry,material);
      mesh.name = 'wardrobe:'+item.mesh.name;
      mesh.scale.setScalar(scale);
      parent.add(mesh);
      if (!pair.length) undo.push(() => material.dispose());
      undo.push(() => { mesh.removeFromParent(); });
      if (side) {
        mesh.scale.x *= side;
        pair.push(mesh);
      } else if (item===head && model.body?.geometry.attributes.surface) {
        mesh.scale.setScalar(look.head==='glasses' ? 1.26 : 1.16);
        mesh.position.y = look.head==='glasses' ? .018 : .062;
      } else if (item===head && !model.vrm) {
        if (look.head==='halo') mesh.position.y = who==='her' ? .054 : .036;
        if (look.head==='crown' && who==='him') {
          mesh.position.y = .034;
          mesh.scale.set(1.17,1,1.15);
        }
        if (look.head==='muffs' || look.head==='rose') {
          mesh.scale.set(who==='her' ? 1 : 1.09,who==='her' ? .90 : .97,1);
        }
      } else if (item===scarf && !model.neck) mesh.position.y = -.083*scale;
    }
    let correct: (() => void) | undefined;
    try {
      if (outfit) correct = suit(ctx,model,who,outfit,look,undo);
      else recolour(model,look,undo);
      if (head) mount(head,model.head!);
      if (scarf) mount(scarf,(model.neck ?? model.head)!);
      if (wings) for (const side of [1,-1]) mount(wings,model.chest!,side);
    } catch (error) { dispose(); throw error; }
    const hinge = new THREE.Vector3();
    const spring = outfit && hemSpring(ctx,model,undo);
    const socket = model.body?.geometry.attributes.surface ? undefined : outfit?.mesh.userData.wingDepth;
    const mountDepth = socket ?? (look.outfit==='star' ? -.16 : -.095);
    let spread = 0;
    return { dispose, wings:!!wings, pair, animate(dt: number, open: boolean, reduced: boolean, roll = 0, beat = 0) {
      correct?.();
      spring?.(dt,reduced);
      if (!pair.length) return;
      spread = reduced ? Number(open) : THREE.MathUtils.damp(spread,Number(open),open ? 13 : 15,dt);
      const time = ctx.uniforms.uTime.value;
      const pulse = reduced ? 0 : Math.sin(time*(open ? 6.3 : 2.4));
      const stroke = beat*spread*Math.cos(time*10.8);
      const sweep = .97-.82*spread + pulse*(.045+.16*spread)*(1-beat) + stroke*.29;
      const lift = -.98+1.10*spread + pulse*.045 + stroke*.34;
      for (const mesh of pair) {
        const sign = Math.sign(mesh.scale.x);
        const span = scale*(.49+.51*spread);
        mesh.scale.set(sign*span,span,span);
        mesh.rotation.set(0,sign*sweep,sign*lift+roll*.36,'YXZ');
        hinge.set(-.046,.006,.132).multiply(mesh.scale).applyQuaternion(mesh.quaternion);
        mesh.position.set(.046*sign,model.chest?.name==='spine' ? .19 : .015,mountDepth).multiplyScalar(scale).sub(hinge);
      }
    } };
  };
}
