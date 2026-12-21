import { Group, MathUtils, Mesh, Quaternion, ShaderMaterial, Vector3, type Object3D } from 'three';
import type { Ctx } from '../types';
import { framing } from '../character/framing';
import { chain } from '../character/kinematics';
import { animate, type Gait } from '../character/animation';
import { vrmRigs } from '../character/vrm/rigs.ts';
import { PoseGroup } from '../render/skinPalettes.ts';
import { joints, type Bones } from '../character/rig';

const { smoothstep, lerp, radToDeg } = MathUtils;
const standing: Gait = { speed: 0, vertical: 0, grounded: true, turn: 0, emote: null };
/** Wrist height above the ground when the couple holds hands at the finale (relaxed arms, 1.70 m / 1.80 m). */
export const HOLD_HEIGHT = .84;

export function couple(ctx: Ctx) {
  const group = ctx.scene.getObjectByName('character');
  if (!group || ctx.player?.active) return;
  const saved: (() => void)[] = [];
  function remember(node: Object3D) {
    const position = node.position.clone(), rotation = node.rotation.clone(), visible = node.visible;
    saved.push(() => {
      node.position.copy(position);
      node.rotation.copy(rotation);
      node.visible = visible;
    });
  }
  function subject(role: 'her' | 'him') {
    const body = group?.getObjectByName(role);
    if (!(body instanceof Group)) return;
    const root = body.children.at(-1);
    const rig = root && vrmRigs.get(root);
    const bones = {} as Bones;
    for (const joint of joints) {
      const node = rig?.bones[joint] ?? body.getObjectByName(joint);
      if (!node) return;
      remember(node);
      bones[joint] = node;
    }
    remember(body);
    const eye = body.getObjectByName('leftEye');
    const eyeLine = rig ? rig.stature - .17 : eye ? eye.getWorldPosition(new Vector3()).y - body.position.y : 1.47;
    const expression = rig?.expression?.clone();
    const held = body instanceof PoseGroup && body.held;
    const hand = role === 'her' ? chain(bones.rightUpperArm, bones.rightLowerArm, bones.rightHand)
      : chain(bones.leftUpperArm, bones.leftLowerArm, bones.leftHand);
    function release() {
      if (rig && rig.root.parent === body) {
        if (expression) rig.expression?.copy(expression);
        rig.update(0);
        rig.root.updateMatrixWorld(true);
      }
      if (body instanceof PoseGroup) body.held = held;
    }
    const side = role === 'her' ? 1 : -1;
    const grip = [.34, .72, .39];
    const fingers: { node: Object3D; bend: number }[] = [];
    if (rig) {
      const handName = role === 'her' ? 'right' : 'left';
      const prefix = 'Normalized_J_Bip_' + (role === 'her' ? 'R_' : 'L_');
      for (const digit of ['Index', 'Middle', 'Ring', 'Little']) {
        for (const [index, segment] of ['Proximal', 'Intermediate', 'Distal'].entries()) {
          const node = rig.root.getObjectByName(handName + digit + segment)
            ?? rig.root.getObjectByName(prefix + digit + (index + 1));
          if (!node) continue;
          remember(node);
          fingers.push({ node, bend: side * grip[index] });
        }
      }
    }
    const idle = rig && animate(ctx, body, {
      root: rig.root, bones, expression: rig.expression,
      update() {
        for (const finger of fingers) finger.node.rotation.z = finger.bend;
      },
      dispose: release,
    }, {}, role === 'her' ? 0 : 1.81);
    const inverse = new Quaternion();
    const eyeView = new Vector3(0, 0, 1);
    const parting = { value: 0 };
    const smiles: ((glance: number, blink: number) => void)[] = [];
    if (!rig) body.traverse(node => {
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
    return { body, root, rig, bones, hand, eyeLine, relight, smiles, idle, side, release: idle?.dispose ?? release };
  }
  const her = subject('her'), him = subject('him');
  if (!her || !him) {
    for (const reset of saved) reset();
    her?.release();
    him?.release();
    return;
  }
  remember(group);
  const actors = [her, him];
  const pair = framing(ctx, { her, him }, new Vector3());
  const { camera, world } = ctx;
  const axis = new Vector3(), goal = new Vector3(), wrist = new Quaternion();
  const up = new Vector3(0, 1, 0), forward = new Vector3(0, 0, 1), palm = new Quaternion();
  const east = 2.55, south = 5.78;
  for (const actor of actors) {
    const { side } = actor;
    const lateral = east + side * .309;
    if (actor.body instanceof PoseGroup) actor.body.held = false;
    actor.body.visible = true;
    actor.body.position.set(lateral, world.groundHeight(lateral, south), south);
    actor.body.rotation.set(0, -side * .19, 0);
    if (!actor.rig) {
      for (const joint of joints) actor.bones[joint].rotation.set(0, 0, 0);
      const arm = actor.bones.leftLowerArm.position;
      const rest = Math.atan2(arm.x, -arm.y);
      const upper = side > 0 ? actor.bones.leftUpperArm : actor.bones.rightUpperArm;
      const lower = side > 0 ? actor.bones.leftLowerArm : actor.bones.rightLowerArm;
      upper.rotation.set(.045, 0, side * (.11 - rest));
      lower.rotation.x = -.23;
    }
  }
  const level = (her.body.position.y + him.body.position.y) / 2;
  let entering = true, previous = 0;
  function pose(time: number, close: boolean) {
    group!.visible = true;
    const dt = MathUtils.clamp(time - previous, 0, .05);
    previous = time;
    const glance = smoothstep(time, 15.6, 18.6) - smoothstep(time, 19.4, 22);
    for (const actor of actors) {
      const { side } = actor;
      if (dt) actor.idle?.update(dt, standing, camera.position, false);
      actor.bones.spine.rotation.z = side * (.036 + .03 * glance);
      goal.set(east + side * .04, level + HOLD_HEIGHT + .02 * glance + side * .012, south + .07);
      actor.hand.solve(goal, side * .55, -1, -.6, 1);
      if (actor.rig) {
        actor.hand.lower.getWorldQuaternion(wrist).invert();
        wrist.multiply(palm.setFromAxisAngle(up, actor.body.rotation.y));
        wrist.multiply(palm.setFromAxisAngle(forward, -side * .35));
        actor.hand.tip.quaternion.copy(wrist);
      }
      if (close) {
        actor.bones.head.updateWorldMatrix(true, true);
        actor.bones.leftUpperArm.updateWorldMatrix(true, true);
        actor.bones.rightUpperArm.updateWorldMatrix(true, true);
      }
      const blink = 1 - smoothstep(Math.abs(time - 17.23 - .24 * side), .04, .16);
      for (const smile of actor.smiles) smile(glance, blink);
      actor.rig?.expression?.set(-side * .33 * glance, -.1 * (1 - glance) - side * .055 * glance, blink, .56 + .14 * glance);
    }
    if (close) {
      const shot = pair.frame('hands', 'her', undefined, entering, 1);
      entering = false;
      axis.set(Math.sin(shot.yaw) * Math.cos(shot.pitch), Math.sin(shot.pitch), Math.cos(shot.yaw) * Math.cos(shot.pitch));
      const span = shot.span * lerp(1.23, 1.08, smoothstep(time, 15, 22.5));
      camera.position.copy(shot.focus).addScaledVector(axis, shot.distance);
      camera.lookAt(shot.focus);
      camera.fov = radToDeg(2 * Math.atan(span / (2 * shot.distance)));
    }
    for (const actor of actors) {
      const { side } = actor;
      actor.bones.head.rotation.set(lerp(-.18, -side * .155, glance), -side * (.065 + .96 * glance), side * .06);
      if (actor.rig) actor.rig.update(dt);
      else if (close) actor.relight(1);
    }
  }
  return { pose, changed: () => actors.some(actor => actor.root !== actor.body.children.at(-1)),
    restore() {
      for (const reset of saved) reset();
      for (const actor of actors) actor.release();
    },
  };
}
