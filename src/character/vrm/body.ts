import { Group, MathUtils, Object3D, Quaternion, Vector3 } from 'three';
import { joints, type Bones } from '../rig';
import type { Avatar } from '../vendor/three-vrm-3.6.1/lib/three-vrm.module.min.js';
import { fitStudio, type Springs } from './studio';

type Model = Avatar & { springBoneManager?: Springs };
const arms = ['leftUpperArm', 'rightUpperArm'] as const;

export class VrmBody extends Group {
  readonly bones = {} as Bones;
  private readonly targets = {} as Bones;
  private readonly vrm: Model;
  private readonly facing: number;
  private readonly springs: { bone: Object3D; rotation: Quaternion }[];
  private readonly studio?: ReturnType<typeof fitStudio>;
  private readonly positionNow = new Vector3();
  private readonly previous = new Vector3(Infinity, 0, 0);
  private pending: number | undefined;

  constructor(vrm: Model) {
    super();
    this.vrm = vrm;
    if (vrm.springBoneManager) this.studio = fitStudio(vrm.scene, vrm.springBoneManager);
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
    this.add(vrm.scene);
  }

  queuePose(dt: number) {
    this.pending = Math.min(dt, .05);
  }

  override updateMatrixWorld(force?: boolean) {
    const dt = this.pending;
    if (dt !== undefined) {
      this.pending = undefined;
      for (const joint of joints) {
        const rotation = this.bones[joint].quaternion;
        this.targets[joint].quaternion.set(rotation.x * this.facing, rotation.y, rotation.z * this.facing, rotation.w);
      }
      if (this.studio) {
        for (const arm of arms) {
          const sign = arm === 'leftUpperArm' ? 1 : -1;
          const lowered = MathUtils.smoothstep(-sign * this.bones[arm].rotation.z, .92, 1.36);
          this.targets[arm].rotateZ(sign * this.studio.clearance * lowered);
        }
      }
      this.targets.hips.position.y = this.bones.hips.position.y;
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
