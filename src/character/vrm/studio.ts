import { type Color, SkinnedMesh, Vector2, type Group, type Object3D, type ShaderMaterial } from 'three';
import { lightStudio } from './studioLight';

type StudioSpring = { bone: Object3D; settings: { dragForce: number; stiffness: number } };
export type Springs = { reset(): void; joints: Iterable<StudioSpring>; deleteJoint(joint: StudioSpring): void };

function coatSwing(pass: ShaderMaterial, left: Object3D, right: Object3D) {
  const hem = new Vector2();
  const restLeft = left.quaternion.x, restRight = right.quaternion.x;
  pass.uniforms.hemSwing = { value: hem };
  pass.vertexShader = 'uniform vec2 hemSwing;\n' + pass.vertexShader.replace('#include <skinning_vertex>', `
    if (uv.y > .5 && uv.y < .75 && position.y < 1.02) {
      float weight = 1. - smoothstep(.66, 1.02, position.y);
      transformed.z += mix(hemSwing.y, hemSwing.x, smoothstep(-.08, .08, position.x)) * weight;
    }
    #include <skinning_vertex>`);
  return () => hem.set((restLeft - left.quaternion.x) * .038, (restRight - right.quaternion.x) * .038);
}

export function fitStudio(scene: Group, manager: Springs) {
  const body = scene.getObjectByName('Body');
  if (!(body instanceof SkinnedMesh)) return;
  const pass = Array.isArray(body.material) ? body.material[0] : body.material;
  if (!pass?.isMToonMaterial || !/^N\d+_.*_SKIN\b/.test(pass.name)) return;
  const { position, skinIndex, skinWeight } = body.geometry.attributes;
  if (!skinIndex || !skinWeight || !body.geometry.attributes.uv) return;
  const left = scene.getObjectByName('J_Sec_L_CoatSkirtFront_01');
  const right = scene.getObjectByName('J_Sec_R_CoatSkirtFront_01');
  const coat = position.count === 8812 && !!left && !!right;
  const hoodie = position.count === 10413 && !!scene.getObjectByName('J_Sec_C_Hood_01');
  if (!coat && !hoodie) return;
  const face = scene.getObjectByName('Face');
  if (face instanceof SkinnedMesh && face.geometry.attributes.position.count === (coat ? 3989 : 4305)) {
    const portrait = Array.isArray(face.material) ? face.material[0] : face.material;
    const head = scene.getObjectByName('J_Bip_C_Head');
    if (head && portrait?.isMToonMaterial && /^N\d+_.*_FACE\b/.test(portrait.name)) {
      lightStudio(portrait, pass, coat, head.matrixWorld);
    }
  }
  // The VRoid garments are used exactly as authored. A per-vertex height-threshold reshape used to live here; it
  // flattened the hoodie into a box (sleeves hanging from mid-chest, hem pulled up) and squared the coat. Never again:
  // garments are fixed in VRoid/Blender, not by moving vertices at load (see character-quality.test.mjs).
  const active = new Set<Object3D>();
  for (let index = 0; index < position.count; index++) {
    for (let slot = 0; slot < 4; slot++) {
      if (skinWeight.getComponent(index, slot)) active.add(body.skeleton.bones[skinIndex.getComponent(index, slot)]);
    }
  }
  for (const bone of active) if (bone.parent) active.add(bone.parent);
  for (const joint of manager.joints) {
    if (joint.bone === left || joint.bone === right) joint.settings.dragForce = .46;
    else if (!active.has(joint.bone)) manager.deleteJoint(joint);
    else if (hoodie && /^J_Sec_Hair\d+_(07|09|10|11)$/.test(joint.bone.name)) {
      joint.settings.stiffness = .61;
      joint.settings.dragForce = .48;
    }
  }
  const dye: Color | undefined = pass.uniforms.garmentDye?.value;
  return { coat, dye, swing: coat ? coatSwing(pass, left, right) : undefined, clearance: coat ? .112 : .075 };
}
