import { type Color, MathUtils, SkinnedMesh, Vector2, type Group, type Object3D, type ShaderMaterial } from 'three';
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

function fitLayers(body: SkinnedMesh, coat: boolean) {
  const { position, uv } = body.geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    const across = position.getX(index), height = position.getY(index), depth = position.getZ(index);
    const column = uv.getX(index), row = uv.getY(index);
    const skin = coat ? row > .75 && column < .25 : row > .5 && column < .5;
    const trousers = coat ? row < .125 && column < .25 : row > .25 && row < .5 && column > .75;
    const outer = coat ? row > .5 && row < .75 : row < .5 && column < .5;
    const shoulder = coat ? 1.434 : 1.347;
    if (outer && height > 1.2) {
      const sleeve = MathUtils.smoothstep(Math.abs(across), coat ? .15 : .23, coat ? .42 : .39);
      const tuck = Math.max(0, height - shoulder) * (1 - sleeve);
      position.setY(index, height + sleeve * (coat ? .022 : .046) - tuck * (coat ? .65 : .51));
      position.setZ(index, MathUtils.lerp(depth, -.028, Math.min(.15, tuck * 1.4)) + sleeve * (coat ? .008 : 0));
    } else if (coat && row > .25 && row < .5 && height > shoulder && Math.abs(across) < .23) {
      const opening = 1 - MathUtils.smoothstep(Math.abs(across), .052, .10);
      position.setY(index, MathUtils.lerp(height, shoulder - .06, .85 - .65 * opening));
    } else if (skin && Math.abs(across) < .115 && height > 1.2 && height < shoulder + .04) {
      position.setZ(index, depth * .58);
    } else if (skin && height < 1.12) {
      const coverage = coat ? 1 : MathUtils.smoothstep(height, .52, .58);
      const axis = Math.sign(across) * (coat ? .086 : .073);
      position.setX(index, MathUtils.lerp(across, axis, .49 * coverage));
      position.setZ(index, MathUtils.lerp(depth, coat && height < .16 ? -.012 : 0, .68 * coverage));
    } else if (trousers && height < 1.14) {
      const ease = MathUtils.smoothstep(height, coat ? .58 : .79, coat ? .71 : .89);
      const knee = coat ? 0 : 1 - MathUtils.smoothstep(Math.abs(height - .59), .025, .17);
      position.setX(index, across * (1 - .14 * ease) + knee * (across - Math.sign(across) * .073) * .12);
      position.setZ(index, depth * (1 - .34 * ease + knee * .31));
    } else if (outer && height < 1.14) {
      const ease = 1 - MathUtils.smoothstep(height, coat ? .72 : .90, 1.14);
      position.setX(index, across * (1 + .045 * ease));
      position.setZ(index, depth * (1 + .19 * ease));
    } else if (coat && row > .25 && row < .50) {
      const sleeve = MathUtils.smoothstep(Math.abs(across), .10, .18);
      position.setY(index, MathUtils.lerp(height, 1.43, .45 * sleeve));
      position.setZ(index, MathUtils.lerp(depth, -.03, .5 * sleeve));
    }
  }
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
  fitLayers(body, coat);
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
