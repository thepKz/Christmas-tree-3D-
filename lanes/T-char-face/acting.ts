import {
  EqualStencilFunc, MathUtils, ReplaceStencilOp, Vector3,
  type Group, type Object3D, type ShaderMaterial, type SkinnedMesh,
} from 'three';
import type { Ctx } from '../../src/types';

type Role = 'her' | 'him';
type Shot = 'hug' | 'hands' | 'dance' | 'sit' | 'santa' | 'portrait';
type Actor = { body: Group; bones: { head: Object3D }; relight(weight: number): void };
const { clamp, damp, lerp, smoothstep } = MathUtils;
const vowels = ['A', 'I', 'U', 'E', 'O'] as const;
type Vowel = typeof vowels[number];
const strength = { A:.53, I:.69, U:.59, E:.56, O:.58 };

function vowel(glyph: string): Vowel | undefined {
  const base = glyph.normalize('NFD')[0]?.toUpperCase();
  if (base === 'Y') return 'I';
  return vowels.find(key => key === base);
}

function pulse(time: number, start: number, peak: number, hold: number, end: number) {
  return smoothstep(time,start,peak) * (1-smoothstep(time,hold,end));
}

function expression() {
  return { smile:0, shy:0, surprised:0, blush:0, lids:0, attention:0 };
}

function perform(pose: ReturnType<typeof expression>, shot: Shot, age: number, her: boolean) {
  const time = age + (her ? 0 : .32);
  const breath = Math.sin(time*2.19);
  pose.surprised = pose.shy = pose.blush = pose.lids = 0;
  switch (shot) {
    case 'hug': {
      const nestle = pulse(age, .3, 1.23, 2.15, 3.83);
      pose.smile = .31 + .1*nestle + .018*breath;
      pose.shy = .16 + .23*nestle;
      pose.lids = .075 + (her ? .47 : .32)*nestle;
      pose.blush = smoothstep(age,.26,1.65)*(her ? 1 : .52);
      pose.attention = .74 - .48*nestle;
      break;
    }
    case 'hands': {
      const glance = pulse(time%6.8,.67,1.13,2.38,3.12);
      pose.smile = .28 + .11*glance + .019*breath;
      pose.shy = .09 + .17*glance;
      pose.attention = .16 + .72*glance;
      break;
    }
    case 'dance': {
      const glance = pulse(time%4.7,.89,1.29,2.04,2.54);
      pose.smile = .395 + .125*glance + .041*Math.sin(time*3.65);
      pose.shy = .13*glance;
      pose.attention = .08 + .92*glance;
      break;
    }
    case 'sit': {
      const glance = pulse(time%8,1.56,2.16,3.44,4.28);
      pose.smile = .22 + .124*glance + .02*breath;
      pose.shy = .15;
      pose.lids = .084 + .042*breath;
      pose.attention = .21 + .69*glance;
      break;
    }
    case 'santa':
      pose.surprised = .63*pulse(age,.04,.49,.96,1.62);
      pose.smile = .065 + .423*smoothstep(age,1.03,1.95) + .012*breath;
      pose.attention = .88;
      break;
    case 'portrait':
      pose.smile = .168 + .063*Math.sin(time*1.43);
      pose.attention = .9;
      break;
  }
}

function fringeLayer(face: SkinnedMesh, eyes: SkinnedMesh, role: Role, ctx: Ctx) {
  const skin = face.material as ShaderMaterial, lines = eyes.material as ShaderMaterial;
  if (!eyes.geometry?.hasAttribute('_fringe_ink') || !lines.defines?.GLINT || lines.defines.FRINGE_INK) return;
  if (ctx.renderer?.getContextAttributes()?.stencil) {
    const bit = role === 'her' ? 1 : 2;
    skin.stencilWrite = lines.stencilWrite = true;
    skin.stencilRef = lines.stencilRef = bit;
    skin.stencilWriteMask = lines.stencilFuncMask = bit;
    skin.stencilZFail = skin.stencilZPass = ReplaceStencilOp;
    lines.stencilFunc = EqualStencilFunc;
  }
  lines.defines.FRINGE_INK = 1;
  lines.vertexShader = `
    #define main eyePass
    ${lines.vertexShader}
    #undef main
    attribute float _fringe_ink;
    void main() {
      eyePass();
      if (_fringe_ink > .5) {
        float facing = eyeView.z + .46 * sign(position.x) * eyeView.x;
        float show = smoothstep(.44,.81,facing) * smoothstep(.3,.68,eyeView.z);
        vec4 layer = projectionMatrix * vec4(positionView.xy, positionView.z + .043 * show, 1.);
        gl_Position.z = min(gl_Position.z, layer.z * gl_Position.w / max(.001,layer.w));
      }
    }
  `;
  lines.needsUpdate = true;
}

function bind(actor: Actor, role: Role, ctx: Ctx) {
  const { head } = actor.bones;
  const left = head.getObjectByName('leftEye'), right = head.getObjectByName('rightEye');
  const face = actor.body.getObjectByName('Face') as SkinnedMesh | undefined;
  const eyes = actor.body.getObjectByName('eye_over') as SkinnedMesh | undefined;
  if (!left || !right || !face?.morphTargetDictionary || !eyes?.morphTargetDictionary) return;
  const uniforms = (face.material as ShaderMaterial).uniforms;
  const center = new Vector3().lerpVectors(left.position,right.position,.5);
  if (!uniforms?.expression || !uniforms.catchlight) return;
  fringeLayer(face,eyes,role,ctx);
  return { head, left, right, face, eyes, parts:[face,eyes], center, uniforms };
}

function write(mesh: SkinnedMesh, key: string, value: number) {
  const index = mesh.morphTargetDictionary?.[key];
  if (index !== undefined && mesh.morphTargetInfluences) mesh.morphTargetInfluences[index] = value;
}

function performer(ctx: Ctx, role: Role, actor: Actor, partner: Actor) {
  const her = role === 'her';
  const pose = expression(), target = expression();
  const channels = Object.keys(pose) as (keyof typeof pose)[];
  const aim = new Vector3();
  const lips = { A:0, I:0, U:0, E:0, O:0 };
  let rig: ReturnType<typeof bind>, bound: Object3D | undefined;
  let shot: Shot | undefined, start = 0, weight = 0, yaw = 0, pitch = 0, nod = 0;
  let sound: Vowel | undefined, until = 0, speech = 0;

  function say(key: Vowel) {
    sound = key;
    until = ctx.uniforms.uTime.value + .064;
  }
  function reset() {
    if (rig && (weight || speech || sound)) {
      if (actor.bones.head === rig.head) actor.relight(0);
      for (const key of vowels) if (key !== 'A') write(rig.face,key,0);
      write(rig.face,'surprised',0);
      write(rig.eyes,'surprised',0);
      if (rig.uniforms.blush) rig.uniforms.blush.value = 0;
    }
    for (const key of vowels) lips[key] = 0;
    shot = sound = undefined;
    weight = yaw = pitch = speech = until = nod = 0;
  }
  function update(next: Shot | undefined, dt: number, host: Vector3) {
    if (bound !== actor.bones.head) {
      bound = actor.bones.head;
      rig = bind(actor,role,ctx);
    }
    if (!next && !weight && !sound && !speech) return;
    if (!actor.body.visible) return reset();
    if (!rig) return reset();
    const { head, left, right, center, face, eyes, uniforms } = rig;
    const now = ctx.uniforms.uTime.value;
    if (shot !== next) {
      shot = next;
      if (shot) start = now;
    }
    const age = now-start;
    if (shot) {
      perform(target,shot,age,her);
      for (const key of channels) {
        pose[key] = weight ? damp(pose[key],target[key],18,dt) : target[key];
        if (pose[key] < .0001) pose[key] = 0;
      }
    }
    weight = damp(weight,shot ? 1 : 0,12,dt);
    if (weight < .001 && !shot) weight = 0;

    nod = damp(nod,shot === 'portrait' ? 1 : 0,14,dt);
    if (shot) {
      if (shot === 'portrait') aim.copy(ctx.camera.position);
      else if (shot === 'santa') aim.copy(host).y += 1.51;
      else {
        aim.setFromMatrixPosition(partner.bones.head.matrixWorld);
        aim.y += .1;
      }
      head.worldToLocal(aim).sub(center);
      const toward = Math.atan2(aim.x,Math.max(.03,aim.z));
      const elevation = Math.atan2(aim.y,Math.hypot(aim.z,aim.x));
      const forward = smoothstep(aim.z,-.23,.05);
      const focus = pose.attention*forward;
      yaw = damp(yaw,focus*clamp(toward,-.135,.135) + nod*.014*Math.sin(age*3.8),18,dt);
      pitch = damp(pitch,-focus*clamp(elevation,-.058,.058) + nod*.006*Math.sin(age*2.6),16,dt);
    }
    if (nod > .001 && (!shot || shot === 'portrait')) {
      head.rotation.y += nod*(yaw*.37 + .013*Math.sin(age*1.71));
      head.rotation.x += nod*(pitch*.49 - .008*Math.sin(age*2.17));
      head.rotation.z += nod*.009*Math.sin(age*1.23);
      head.updateWorldMatrix(true,true);
      actor.relight(nod*(her ? .045 : .38));
    }

    if (now >= until) sound = undefined;
    speech = 0;
    for (const key of vowels) {
      lips[key] = damp(lips[key],sound === key ? strength[key] : 0,35,dt);
      if (lips[key] < .002) lips[key] = 0;
      speech += lips[key];
    }
    const base = uniforms.expression.value;
    const cycle = (age + (her ? 0 : 1.82)) % (her ? 9.7 : 10.4);
    const slow = pulse(cycle,1.38,1.54,1.62,1.84) + pulse(cycle,6.6,6.74,6.8,7.02);
    const blink = Math.max(lerp(base.z,pose.lids,weight),slow*weight);
    const smile = lerp(.19+.39*base.w,pose.smile,weight);
    const shy = lerp(.28*base.w*(1-base.z),pose.shy,weight);
    const surprise = pose.surprised*weight;
    const mouth = 1-smoothstep(speech,0,.46)*.84;
    write(face,'smile',smile*mouth);
    write(face,'shy',shy*mouth);
    write(face,'surprised',surprise*mouth);
    for (const key of vowels) write(face,key,lips[key]+(key === 'A' ? .48*base.w*(1-weight)*mouth : 0));
    write(eyes,'smile',smile*(1-blink));
    write(eyes,'shy',shy*(1-blink));
    write(eyes,'surprised',surprise*(1-blink));
    for (const part of rig.parts) {
      write(part,'blinkLeft',blink);
      write(part,'blinkRight',blink);
    }
    if (uniforms.blush) uniforms.blush.value = pose.blush*weight;
    uniforms.catchlight.value = 1-blink;
    const open = 1-blink*weight;
    left.rotation.set(clamp(lerp(-base.y*.38,pitch,weight),-.066,.066)*open,
      clamp(lerp(base.x*.47,yaw,weight),-.139,.139)*open,0);
    right.rotation.copy(left.rotation);
    left.updateWorldMatrix(false,false);
    right.updateWorldMatrix(false,false);
  }
  return { say, update, reset };
}

export function faceActing(ctx: Ctx, actors: Record<Role,Actor>, signal: AbortSignal) {
  const cast = { her:performer(ctx,'her',actors.her,actors.him), him:performer(ctx,'him',actors.him,actors.her) };
  ctx.bus.addEventListener('social:ink',event => {
    const {role,glyphs} = (event as CustomEvent<{role:Role; glyphs:string[]}>).detail;
    if (role !== 'her' && role !== 'him') return;
    for (const glyph of glyphs) {
      const sound = vowel(glyph);
      if (sound) cast[role].say(sound);
    }
  },{signal});
  function reset() { cast.her.reset(); cast.him.reset(); }
  signal.addEventListener('abort',reset,{once:true});
  return { reset, update(dt: number, shot: Shot | undefined, role: Role, radius: number, host: Vector3) {
    const idle = (ctx.player as {anim?: string} | null)?.anim === 'idle';
    const next = shot ?? (radius < 1.52 && idle ? 'portrait' : undefined);
    const solo = next === 'santa' || next === 'portrait';
    cast.her.update(solo && role !== 'her' ? undefined : next,dt,host);
    cast.him.update(solo && role !== 'him' ? undefined : next,dt,host);
  } };
}
