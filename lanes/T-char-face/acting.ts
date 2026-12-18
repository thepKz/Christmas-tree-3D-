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
      if (uv.x < .406 && uv.y > .63) {
        texCoord.x += (.199 - uv.x) * .14 * play * catchlight;
      }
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
  let blinkAt = 0, blinkLength = 0, nextBlink = 0;
  let nextLook = 0, glanceX = 0, glanceY = 0, shiftX = 0, shiftY = 0, near = 0, warmth = 0;

  function blinkAtTime(now: number) {
    if (now >= nextBlink) {
      blinkAt = nextBlink || now;
      blinkLength = nextBlink ? .13+.045*Math.random() : 0;
      nextBlink = (now-blinkAt > .18 ? now : blinkAt)+2+4*Math.random();
    }
    if (!blinkLength) return 0;
    return pulse((now-blinkAt)/blinkLength,0,.38,.56,1);
  }

  function say(key: Vowel) {
    sound = key;
    until = ctx.uniforms.uTime.value + .064;
  }
  function reset() {
    if (rig) {
      if (actor.bones.head === rig.head) actor.relight(0);
      for (const key of vowels) if (key !== 'A') write(rig.face,key,0);
      write(rig.face,'surprised',0);
      write(rig.eyes,'surprised',0);
      if (rig.uniforms.blush) rig.uniforms.blush.value = 0;
    }
    for (const key of vowels) lips[key] = 0;
    shot = sound = undefined;
    weight = yaw = pitch = speech = until = nod = 0;
    nextBlink = blinkLength = nextLook = shiftX = shiftY = near = warmth = 0;
  }
  function update(next: Shot | undefined, dt: number, host: Vector3, idle: boolean, proximity: number, contact: boolean) {
    if (bound !== actor.bones.head) {
      bound = actor.bones.head;
      rig = bind(actor,role,ctx);
    }
    if (!rig || !actor.body.visible) {
      if (nextBlink || speech || sound) reset();
      return;
    }
    const { head, left, right, center, face, eyes, uniforms } = rig;
    const now = ctx.uniforms.uTime.value;
    const base = uniforms.expression.value;
    const spontaneous = blinkAtTime(now);
    near = damp(near,proximity,her ? 6 : 5,dt);
    if (near < .001) near = 0;
    warmth = damp(warmth,Number(contact),contact ? 2.1 : 10,dt);
    if (warmth < .001) warmth = 0;
    if (now >= nextLook) {
      nextLook = now+.58+1.23*Math.random();
      glanceX = (Math.random()-.5)*.052;
      glanceY = (Math.random()-.5)*.024;
    }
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
    const focus = shot ? pose.attention : .92;
    if (shot || proximity) {
      if (shot === 'portrait') ctx.camera.getWorldPosition(aim);
      else if (shot === 'santa') aim.copy(host).y += 1.51;
      else {
        const other = partner.bones.head;
        const eye = other.getObjectByName('leftEye');
        aim.set(0,eye?.position.y ?? .1,eye?.position.z ?? 0);
        other.localToWorld(aim);
      }
      head.worldToLocal(aim).sub(center);
      const toward = Math.atan2(aim.x,Math.max(.03,aim.z));
      const elevation = Math.atan2(aim.y,Math.hypot(aim.z,aim.x));
      const forward = smoothstep(aim.z,-.23,.05);
      yaw = damp(yaw,focus*forward*clamp(toward,-.15,.15),21,dt);
      pitch = damp(pitch,-focus*forward*clamp(elevation,-.058,.058),19,dt);
    }
    if (nod > .001 && (!shot || shot === 'portrait')) {
      head.rotation.y += nod*(yaw*.37 + .013*Math.sin(age*1.71));
      head.rotation.x += nod*(pitch*.49 - .008*Math.sin(age*2.17));
      head.rotation.z += nod*.009*Math.sin(age*1.23);
      head.updateWorldMatrix(true,true);
      actor.relight(nod*(her ? .28 : .5));
    }

    if (now >= until) sound = undefined;
    speech = 0;
    for (const key of vowels) {
      lips[key] = damp(lips[key],sound === key ? strength[key] : 0,35,dt);
      if (lips[key] < .002) lips[key] = 0;
      speech += lips[key];
    }
    const blink = Math.max(spontaneous,pose.lids*weight,contact ? base.z : 0);
    const smile = Math.min(.8,lerp(.19+.39*base.w,pose.smile,weight)+.17*smoothstep(near,.48,1));
    const shy = Math.min(1-smile,lerp(.28*base.w*(1-blink),pose.shy,weight)+.25*warmth);
    const surprise = pose.surprised*weight;
    const mouth = 1-smoothstep(speech,0,.46)*.84;
    write(face,'smile',smile*mouth);
    write(face,'shy',shy*mouth);
    write(face,'surprised',surprise*mouth);
    const openJaw = idle || contact ? 0 : .48*base.w*(1-weight)*mouth;
    for (const key of vowels) write(face,key,lips[key]+(key === 'A' ? openJaw : 0));
    write(eyes,'smile',smile*(1-blink));
    write(eyes,'shy',shy*(1-blink));
    write(eyes,'surprised',surprise*(1-blink));
    for (const part of rig.parts) {
      write(part,'blinkLeft',blink);
      write(part,'blinkRight',blink);
    }
    if (uniforms.blush) uniforms.blush.value = Math.max(pose.blush*weight,warmth*(her ? 1 : .69));
    uniforms.catchlight.value = 1-blink;
    const attention = Math.max(weight,smoothstep(near,0,.5));
    const shift = !shot || shot === 'portrait' ? attention : 0;
    shiftX = damp(shiftX,glanceX*shift,28,dt);
    shiftY = damp(shiftY,glanceY*shift,28,dt);
    const vertical = lerp(idle ? 0 : -base.y*.38,pitch,attention)+shiftY;
    const lateral = lerp(idle ? 0 : base.x*.47,yaw,attention)+shiftX;
    left.rotation.set(clamp(vertical,-.066,.066)*(1-blink),clamp(lateral,-.139,.139)*(1-blink),0);
    right.rotation.copy(left.rotation);
    left.updateWorldMatrix(false,false);
    right.updateWorldMatrix(false,false);
  }
  return { say, update, reset };
}

export function faceActing(ctx: Ctx, actors: Record<Role,Actor>, signal: AbortSignal) {
  const cast = { her:performer(ctx,'her',actors.her,actors.him), him:performer(ctx,'him',actors.him,actors.her) };
  let embraceUntil = 0;
  let paired = false;
  ctx.bus.addEventListener('vfx:cue',event => {
    if ((event as CustomEvent).detail?.kind === 'hug') embraceUntil = ctx.uniforms.uTime.value+5;
  },{signal});
  ctx.bus.addEventListener('social:pair',event => {
    const pair = (event as CustomEvent).detail;
    paired = Boolean(pair?.active && (pair.kind === 'hug' || pair.kind === 'kiss' || pair.kiss));
    embraceUntil = 0;
  },{signal});
  ctx.bus.addEventListener('social:ink',event => {
    const {role,glyphs} = (event as CustomEvent<{role:Role; glyphs:string[]}>).detail;
    if (role !== 'her' && role !== 'him') return;
    for (const glyph of glyphs) {
      const sound = vowel(glyph);
      if (sound) cast[role].say(sound);
    }
  },{signal});
  function reset() { paired = false; embraceUntil = 0; cast.her.reset(); cast.him.reset(); }
  signal.addEventListener('abort',reset,{once:true});
  return { reset, update(dt: number, shot: Shot | undefined, role: Role, radius: number, host: Vector3) {
    const idle = (ctx.player as {anim?: string} | null)?.anim === 'idle';
    const contact = paired || ctx.uniforms.uTime.value < embraceUntil;
    const next = shot ?? (!contact && radius < 1.52 && idle ? 'portrait' : undefined);
    const solo = next === 'santa' || next === 'portrait';
    const { her, him } = actors;
    const near = idle && !next && !contact && her.body.visible && him.body.visible
      ? 1-smoothstep(her.body.position.distanceToSquared(him.body.position),1.44,4.84) : 0;
    cast.her.update(solo && role !== 'her' ? undefined : next,dt,host,idle,near,contact);
    cast.him.update(solo && role !== 'him' ? undefined : next,dt,host,idle,near,contact);
  } };
}
