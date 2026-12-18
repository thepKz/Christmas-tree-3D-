import { Group, MathUtils, Object3D, Quaternion, Vector3 } from 'three';
import { joints, type Bones, type Character } from '../rig';
import type { Avatar } from '../vendor/three-vrm-3.6.1/lib/three-vrm.module.min.js';
import { fitStudio, type Springs } from './studio';
import { signature } from './signature';

type Model = Avatar & { springBoneManager?: Springs };
const arms = ['leftUpperArm', 'rightUpperArm'] as const;
const pitch = new Vector3(1, 0, 0), yaw = new Vector3(0, 1, 0);

function fitEmbrace(targets: Bones, coat: boolean) {
  const forward = (arm: Object3D) => {
    const rotation = arm.quaternion;
    return 2 * (rotation.x * rotation.z - rotation.w * rotation.y);
  };
  const reach = MathUtils.smoothstep(Math.min(forward(targets.leftUpperArm), -forward(targets.rightUpperArm)), .17, .43);
  if (!reach) return;
  const turn = targets.head.rotation.y;
  const cheek = MathUtils.smoothstep(Math.abs(turn), .45, 1.02);
  const lean = MathUtils.smoothstep(targets.spine.rotation.x, .04, .2);
  const embrace = MathUtils.smoothstep(Math.abs(targets.head.rotation.z), .08, .15);
  const wrap = reach * embrace * (1 - cheek) * (1 - lean);
  const touch = reach * Math.max(cheek, lean, embrace);
  const raise = coat ? .11 : -.74 + .17 * cheek + .03 * lean + .05 * Math.sign(targets.head.rotation.z) * wrap;
  targets.head.rotateZ((coat ? -.12 : -.39) * Math.sign(turn) * cheek * reach);
  targets.head.rotateX(-.19 * lean * reach);
  for (const arm of arms) {
    const left = arm === 'leftUpperArm';
    targets[arm].rotateOnWorldAxis(pitch, raise * touch);
    targets[arm].rotateOnWorldAxis(yaw, (left ? -.17 : -.54) * wrap);
    targets[left ? 'leftHand' : 'rightHand'].rotateY((left ? -1 : 1) * touch * (coat ? .85 : .21));
  }
}

export class VrmBody extends Group {
  readonly bones = {} as Bones;
  winterWear?: ReturnType<typeof signature>;
  private readonly targets = {} as Bones;
  private readonly vrm: Model;
  private readonly facing: number;
  private readonly extras: { control: Object3D; target: Object3D }[] = [];
  private readonly springs: { bone: Object3D; rotation: Quaternion }[];
  private readonly studio?: ReturnType<typeof fitStudio>;
  private readonly positionNow = new Vector3();
  private readonly previous = new Vector3(Infinity, 0, 0);
  private pending: number | undefined;

  constructor(vrm: Model, role: Character) {
    super();
    this.vrm = vrm;
    if (vrm.springBoneManager) this.studio = fitStudio(vrm.scene, vrm.springBoneManager, role === 'him');
    this.springs = Array.from(vrm.springBoneManager?.joints ?? [], ({ bone }) => ({ bone, rotation: bone.quaternion.clone() }));
    this.facing = vrm.meta.metaVersion === '0' ? -1 : 1;
    const controls = new Map<Object3D, Object3D>();
    const control = (source: Object3D): Object3D => {
      const existing = controls.get(source);
      if (existing) return existing;
      const parent = source === this.targets.hips || !source.parent ? this : control(source.parent);
      const node = new Object3D();
      node.position.set(source.position.x * this.facing, source.position.y, source.position.z * this.facing);
      parent.add(node);
      controls.set(source, node);
      return node;
    };
    for (const joint of joints) {
      const target = vrm.humanoid.getNormalizedBoneNode(joint);
      if (!target) throw new Error(`Thiếu khớp ${joint}.`);
      this.targets[joint] = target;
      const node = this.bones[joint] = control(target);
      node.name = joint;
    }
    for (const name of ['chest', 'upperChest', 'neck'] as const) {
      const target = vrm.humanoid.getNormalizedBoneNode(name);
      if (!target) continue;
      const node = control(target);
      node.name = name;
      this.extras.push({ control: node, target });
    }
    this.add(vrm.scene);
    const marker = (name: string) => {
      if (this.getObjectByName(name)) return;
      const node = new Object3D();
      node.name = name;
      this.add(node);
    };
    for (const name of ['upperChest', 'chest', 'neck', 'hair_left_1', 'hair_right_1', 'hair_side_left_1',
      'hair_side_right_1', 'scarf_back_1', 'scarf_back_2']) marker(name);
    for (const side of ['left', 'right']) {
      for (const finger of ['ThumbProximal', 'IndexProximal', 'IndexIntermediate', 'MiddleProximal',
        'MiddleIntermediate', 'RingProximal', 'RingIntermediate', 'LittleProximal', 'LittleIntermediate']) {
        marker(side + finger);
      }
    }
    const source = this.getObjectByName('Body') as (Object3D & {
      geometry?: unknown;
      skeleton?: unknown;
      morphTargetInfluences?: number[];
      morphTargetDictionary?: Record<string, number>;
    }) | null;
    if (!this.getObjectByName(`${role}Body`) && source) {
      const proxy = new Object3D() as Object3D & {
        geometry?: unknown;
        skeleton?: unknown;
        morphTargetInfluences?: number[];
        morphTargetDictionary?: Record<string, number>;
      };
      proxy.name = `${role}Body`;
      proxy.geometry = source.geometry;
      proxy.skeleton = source.skeleton;
      proxy.morphTargetInfluences = source.morphTargetInfluences;
      proxy.morphTargetDictionary = source.morphTargetDictionary;
      this.add(proxy);
    }
  }

  dress(base: string, tier: number) {
    if (this.studio) this.winterWear = signature(this.vrm.scene, this.studio.coat, this.scale.y, base, tier, this.studio.dye);
  }

  queuePose(dt: number) {
    this.pending = Math.min(dt, .05);
  }

  override updateMatrixWorld(force?: boolean) {
    const dt = this.pending;
    if (dt !== undefined) {
      this.pending = undefined;
      const copyPose = () => {
        for (const joint of joints) {
          const rotation = this.bones[joint].quaternion;
          this.targets[joint].quaternion.set(rotation.x * this.facing, rotation.y, rotation.z * this.facing, rotation.w);
        }
        for (const { control, target } of this.extras) {
          const rotation = control.quaternion;
          target.quaternion.set(rotation.x * this.facing, rotation.y, rotation.z * this.facing, rotation.w);
        }
      };
      copyPose();
      if (this.studio) {
        for (const arm of arms) {
          const sign = arm === 'leftUpperArm' ? 1 : -1;
          const lowered = MathUtils.smoothstep(-sign * this.bones[arm].rotation.z, .92, 1.36);
          this.targets[arm].rotateZ(sign * this.studio.clearance * lowered);
        }
        fitEmbrace(this.targets, this.studio.coat);
      }
      this.targets.hips.position.set(
        this.bones.hips.position.x * this.facing,
        this.bones.hips.position.y,
        this.bones.hips.position.z * this.facing,
      );
      this.getWorldPosition(this.positionNow);
      if (this.previous.distanceToSquared(this.positionNow) > 1 && this.vrm.springBoneManager) {
        super.updateMatrixWorld(true);
        this.vrm.springBoneManager.reset();
        for (const { bone, rotation } of this.springs) rotation.copy(bone.quaternion);
      }
      this.previous.copy(this.positionNow);
      this.vrm.update(dt);
      const maxAngle = dt * Math.PI * 4;
      for (const { bone, rotation } of this.springs) {
        rotation.rotateTowards(bone.quaternion, maxAngle);
        bone.quaternion.copy(rotation);
      }
      this.studio?.swing?.();
    }
    super.updateMatrixWorld(force);
  }
}
