import { Group, MathUtils, Mesh, Quaternion, ShaderMaterial, Vector3, type Object3D } from 'three';
import type { Ctx } from '../types';
import { framing } from '../character/framing';
import { joints, type Bones } from '../character/rig';

const { smoothstep, lerp, radToDeg } = MathUtils;

export function couple(ctx: Ctx) {
  const group = ctx.scene.getObjectByName('character');
  if (!group || ctx.player?.active) return;
  const saved: (() => void)[] = [];
  function remember(node: Object3D) {
    const position = node.position.clone(), rotation = node.quaternion.clone(), visible = node.visible;
    saved.push(() => {
      node.position.copy(position);
      node.quaternion.copy(rotation);
      node.visible = visible;
    });
  }
  function subject(role: 'her' | 'him') {
    const body = group?.getObjectByName(role);
    if (!(body instanceof Group)) return;
    const bones = {} as Bones;
    for (const joint of joints) {
      const node = body.getObjectByName(joint);
      if (!node) return;
      remember(node);
      bones[joint] = node;
    }
    remember(body);
    const eye = body.getObjectByName('leftEye');
    const eyeLine = eye ? eye.getWorldPosition(new Vector3()).y - body.position.y : 1.47;
    const inverse = new Quaternion();
    const eyeView = new Vector3(0, 0, 1);
    const parting = { value: 0 };
    const smiles: ((glance: number, blink: number) => void)[] = [];
    body.traverse(node => {
      if (!(node instanceof Mesh) || !(node.material instanceof ShaderMaterial)) return;
      const uniforms = node.material.uniforms;
      if (!uniforms.parting || !uniforms.eyeView) return;
      const previous = { parting: uniforms.parting, eyeView: uniforms.eyeView };
      uniforms.parting = parting;
      uniforms.eyeView = { value: eyeView };
      saved.push(() => Object.assign(uniforms, previous));
      const keys = node.morphTargetDictionary, weights = node.morphTargetInfluences;
      if (!keys || !weights) return;
      const rest = weights.slice();
      saved.push(() => { for (const index of rest.keys()) weights[index] = rest[index]; });
      smiles.push((glance, blink) => {
        if ('smile' in keys) weights[keys.smile] = .3 + .32 * glance;
        if ('shy' in keys) weights[keys.shy] = .24 * glance;
        if ('blinkLeft' in keys) weights[keys.blinkLeft] = blink;
        if ('blinkRight' in keys) weights[keys.blinkRight] = blink;
      });
    });
    function relight(weight: number) {
      parting.value = weight;
      bones.head.getWorldQuaternion(inverse).invert();
      eyeView.setFromMatrixPosition(bones.head.matrixWorld).sub(ctx.camera.position).negate().normalize().applyQuaternion(inverse);
    }
    return { body, bones, eyeLine, relight, smiles };
  }
  const her = subject('her'), him = subject('him');
  if (!her || !him) return;
  remember(group);
  const actors = [her, him];
  const pair = framing(ctx, { her, him }, new Vector3());
  const { camera, world } = ctx;
  const axis = new Vector3();
  for (const actor of actors) {
    const side = actor === her ? 1 : -1;
    const east = 2.55 + side * .309, south = 5.78;
    actor.body.visible = true;
    actor.body.position.set(east, world.groundHeight(east, south), south);
    actor.body.rotation.set(0, -side * .19, 0);
    for (const joint of joints) actor.bones[joint].rotation.set(0, 0, 0);
    const arm = actor.bones.leftLowerArm.position;
    const rest = Math.atan2(arm.x, -arm.y);
    actor.bones.leftUpperArm.rotation.set(.045, 0, (side > 0 ? .18 : .07) - rest);
    actor.bones.rightUpperArm.rotation.set(.045, 0, rest - (side > 0 ? .07 : .18));
    actor.bones.leftLowerArm.rotation.x = actor === him ? -.49 : -.23;
    actor.bones.rightLowerArm.rotation.x = actor === her ? -.57 : -.23;
  }
  let entering = true;
  function pose(time: number, close: boolean) {
    group!.visible = true;
    const glance = smoothstep(time, 15.6, 18.6) - smoothstep(time, 19.4, 22);
    for (const actor of actors) {
      const side = actor === her ? 1 : -1;
      actor.bones.spine.rotation.set(.012 * Math.sin(time * 1.8 + side), 0, side * (.036 + .03 * glance));
      actor.bones.head.rotation.set(-.08, 0, .06 * side);
      actor.body.updateMatrixWorld(true);
      const blink = 1 - smoothstep(Math.abs(time - 17.23 - .24 * side), .04, .16);
      for (const smile of actor.smiles) smile(glance, blink);
    }
    if (!close) return;
    const shot = pair.frame('hands', 'her', undefined, entering, 1);
    entering = false;
    for (const actor of actors) {
      const side = actor === her ? 1 : -1;
      actor.bones.head.rotation.y -= side * .45 * glance;
      actor.bones.head.rotation.x -= .085 * side * glance;
    }
    axis.set(Math.sin(shot.yaw) * Math.cos(shot.pitch), Math.sin(shot.pitch), Math.cos(shot.yaw) * Math.cos(shot.pitch));
    const span = shot.span * lerp(1.23, 1.01, smoothstep(time, 15, 22.5));
    camera.position.copy(shot.focus).addScaledVector(axis, shot.distance);
    camera.lookAt(shot.focus);
    camera.fov = radToDeg(2 * Math.atan(span / (2 * shot.distance)));
    for (const actor of actors) actor.relight(1);
  }
  return { pose, restore() { for (const reset of saved) reset(); } };
}
