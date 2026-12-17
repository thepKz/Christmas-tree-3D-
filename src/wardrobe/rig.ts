import * as THREE from 'three';
import type { Character } from '../character/rig';
import type { Ctx } from '../types';
import { brocade, type Item, type stock } from './assets';
import { dyes, type Look } from './style';
import { winterMotion } from './winterMotion';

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

const combedSilk = `
  vec2 alongX = dFdx(texCoord), alongY = dFdy(texCoord);
  float orientation = sign(alongX.x*alongY.y-alongY.x*alongX.y);
  vec3 travel = (dFdy(positionView)*alongX.x-dFdx(positionView)*alongY.x)*orientation;
  float lengthSquared = dot(travel,travel);
  vec3 fibreDir = travel*inversesqrt(max(1.e-18,lengthSquared));
  vec3 down = mat3(viewMatrix)*vec3(0.,-1.,0.);
  vec3 comb = down-normalDir*dot(down,normalDir);
  vec3 strand = normalize(comb+fibreDir*mix(.55,.14,female));
  float progress = clamp((texCoord.y-.509)*2.08,0.,1.);
  float fibre = clamp(paint.g-.44,-.32,.42);
  float offset = fibre*.105;
  vec3 primary = normalize(strand+normalDir*(.085+offset));
  vec3 secondary = normalize(strand+normalDir*(-.145+offset));
  float first = dot(primary,halfway), second = dot(secondary,halfway);
  float cool = pow(max(0.,1.-first*first),mix(58.,48.,female));
  float echo = pow(max(0.,1.-second*second),mix(22.,14.,female));
  float arc = rest.y-eyeLevel-mix(.064,.045,female)+.85*rest.x*rest.x+.011*eyeView.y;
  arc += (1.-female)*(.004*(progress-.5)+.065*(tint.g-.03)+.031*rest.x*headLight.x);
  float spread = mix(.010+.004*play+.012*fibre,.025+.03*fibre,female);
  float ring = 1.-smoothstep(.002,spread,abs(arc+.009*fibre));
  float gloss = (.32+.68*smoothstep(-.28,.45,shade))*(.38+.62*smoothstep(.0,.22,progress));
  gloss *= (.68+fibre)*(.08+.92*ring)*step(1.e-18,lengthSquared);
  if (female < .5) {
    float graphite = dot(tint,vec3(.25,.6,.15))*(.37+.63*tone.g)*(.49+paint.g*1.05)*(.82+.34*progress);
    result = vec3(.24,.23,.38)*(graphite+.004);
    result += gloss*(vec3(.082,.097,.19)*cool+vec3(.051,.031,.115)*echo);
    result += (.009+.026*ring)*vec3(.48,.39,1.)*ring*(.7+fibre);
  } else {
    result = tint*(.37+.63*tone)*(.49+paint*1.05)*(.82+.34*progress);
    result += gloss*(vec3(.15,.174,.21)*cool+vec3(.083,.05,.116)*echo);
    result += (.012+.043*ring)*vec3(.58,.6,.89)*ring*(.7+fibre);
  }
`;

function tuckTemple(vertex: string) {
  return vertex.replace('float minimumLift =', `
    if (kind == 1 && pen < .3 && position.y > eyeLevel && position.z > .09) transformed.xz -= vec2(.003,.008);
    float profilePart = max(sidePart,.84*smoothstep(.81,.995,abs(eyeView.x))*smoothstep(-.45,-.08,eyeView.z));
    float minimumLift =`)
    .replace('.6*sidePart','.6*profilePart')
    .replace('profile = sidePart*(1.-smoothstep(.033,.062,height))','profile = profilePart*(1.-smoothstep(.013,.073,height))');
}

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
  for (const mesh of changed) {
    mesh.geometry = partial;
    const silk = mesh.material;
    if (silk instanceof THREE.ShaderMaterial && silk.defines.GLB && silk.uniforms.albedo) {
      const source = silk.fragmentShader;
      const vertex = silk.vertexShader;
      const start = 'void main() {';
      if (who==='her') silk.vertexShader = tuckTemple(vertex);
      silk.fragmentShader = silk.defines.INK
        ? source.replace(start, start+' if (kind == 4) discard;')
        : source.replace(start, start+' if (kind == 4 && texture2D(albedo,texCoord,-.55).a < .44) discard;')
          .replace('result = blackSilk(halfway,shade,paint,tone);',combedSilk)
          .replace('float fresnel = grazing', 'if (kind == 4) grazing *= mix(.085,.44,female); float fresnel = grazing')
          .replace('halo*roll*(.12+.63*play)', 'mix(vec3(.35,.31,.75)*dot(halo,vec3(.3,.55,.15)),halo,female)*roll*(.12+.63*play)');
      silk.needsUpdate = true;
      undo.push(() => { silk.fragmentShader = source; silk.vertexShader = vertex; silk.needsUpdate = true; });
    }
  }
  const eyes = model.meshes.find(mesh=>mesh.name==='eye_over')?.material;
  if (eyes instanceof THREE.ShaderMaterial && eyes.defines.WINTER_FACE && eyes.defines.OVERLAY) {
    const compile = eyes.onBeforeCompile;
    eyes.onBeforeCompile = function(shader,renderer) {
      compile.call(this,shader,renderer);
      shader.vertexShader = shader.vertexShader
        .replace('view.z+depth','view.z+depth*mix(.055,1.,play)')
        .replace('.043 * show','.043 * show * mix(.055,1.,play)');
    };
    eyes.needsUpdate = true;
    undo.push(()=>{ eyes.onBeforeCompile = compile; eyes.needsUpdate = true; });
  }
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
    const motion = outfit && winterMotion(ctx,model,who,look);
    if (motion) undo.push(motion.dispose);
    const socket = model.body?.geometry.attributes.surface ? undefined : outfit?.mesh.userData.wingDepth;
    const mountDepth = socket ?? (look.outfit==='star' ? -.16 : -.095);
    let spread = 0;
    return { dispose, wings:!!wings, pair, animate(dt: number, open: boolean, reduced: boolean, roll = 0, beat = 0) {
      correct?.();
      motion?.update(dt,reduced,open);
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
