import { MathUtils, Quaternion, Vector3, type Group } from 'three';
import type { Ctx } from '../types';
import { shortest } from './camera';
import { softFocus } from './focus';
import { boomLimit } from './physics';
import { joints, type Bones, type Character } from './rig';

const { lerp, smoothstep, radToDeg } = MathUtils;
const duration = .6;
const offAxis = Math.PI/6;
type Moment = 'hug' | 'hands' | 'dance' | 'sit' | 'santa';
type Subject = {body: Group; bones: Bones; eyeLine: number; relight(): void};

function releasePose(subject: Subject) {
  const point = new Vector3();
  let heading = 0;
  const pose = joints.map(() => new Quaternion());
  const { body } = subject;
  return (running: boolean, blend: number) => {
    if (running) {
      point.copy(body.position);
      heading = body.rotation.y;
      for (const [index,name] of joints.entries()) pose[index].copy(subject.bones[name].quaternion);
    } else {
      body.position.lerp(point,blend);
      body.rotation.y += shortest(heading-body.rotation.y)*blend;
      for (const [index,name] of joints.entries()) subject.bones[name].quaternion.slerp(pose[index],blend);
      body.updateMatrixWorld(true);
    }
    subject.relight();
  };
}

export function moments(ctx: Ctx, cast: Group, actors: Record<Character,Subject>, signal: AbortSignal) {
  const { scene, camera, world, bus } = ctx;
  const blur = softFocus(ctx,cast);
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const clock = ctx.uniforms.uTime;
  const { her, him } = actors;
  const poseHer = releasePose(her), poseHim = releasePose(him);
  const host = new Vector3(), focus = new Vector3(), pivot = new Vector3(), ray = new Vector3();
  const walk = new Vector3(), rotation = new Quaternion();
  let step = 0, walkDistance = 0, walkFov = 0, pressed = false, role: Character = 'her';
  let shot: Moment | undefined, requested: Moment | undefined, cancelled = false, progress = 0;
  let side = 0, angle = 0, height = 0, distance = 0, span = 0, depth = 0;
  let walkAngle = 0, returning = false;
  let hugUntil = 0, talkingUntil = 0, dialogue: HTMLDialogElement | null = null;
  let inside = false, withSanta = false, releaseFrom = 1;

  function greet() {
    const station = scene.getObjectByName('santa_lod1Rig') ?? scene.getObjectByName('santaRig');
    if (!station || !ctx.player?.active) return;
    station.getWorldPosition(host);
    dialogue = globalThis.document?.querySelector<HTMLDialogElement>('.noel-talk') ?? null;
    talkingUntil = clock.value + 4.2;
  }
  bus.addEventListener('sound:sfx',event => {
    if ((event as CustomEvent).detail.name === 'santa') greet();
  },{signal});
  bus.addEventListener('vfx:cue',event => {
    if ((event as CustomEvent).detail.kind === 'hug') hugUntil = clock.value + .4;
  },{signal});
  bus.addEventListener('social:pair',event => {
    const pair = (event as CustomEvent).detail;
    requested = pair?.active && ['hug','dance','hands','sit'].includes(pair.kind) ? pair.kind : undefined;
  },{signal});
  bus.addEventListener('world:enter',() => { inside = true; reset(); },{signal});
  bus.addEventListener('world:exit',() => { inside = false; },{signal});

  function current(): Moment | undefined {
    if (requested) return requested;
    if (dialogue ? dialogue.open : clock.value < talkingUntil) return 'santa';
    if (!globalThis.document?.querySelector('.qs:not([hidden]) .qs-stop')) return;
    if (shot && shot !== 'santa') return shot;
    const first = her.body.position, second = him.body.position;
    const separation = Math.hypot(first.x-second.x,first.z-second.z);
    const facing = Math.cos(her.body.rotation.y-him.body.rotation.y);
    const head = her.bones.head.rotation;
    if (facing < -.999) {
      if (clock.value < hugUntil || Math.abs(head.z) > .15) return 'hug';
      if (Math.abs(separation-.68) < .001) return 'dance';
    } else if (facing > .999) {
      const seated = Math.abs(head.x) < 1e-6 && Math.abs(Math.abs(head.z)-.044) < 1e-6;
      if (seated || first.y < world.groundHeight(first.x,first.z)-.4) return 'sit';
      if (Math.abs(separation-.84) < .001) return 'hands';
    }
  }

  function direction(yaw: number, pitch: number) {
    return ray.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  }
  function frame(kind: Moment, entering: boolean) {
    const santa = kind === 'santa';
    withSanta = santa;
    const first = santa ? actors[role] : her;
    const left = first.body.position, right = santa ? host : him.body.position;
    const across = santa || kind === 'hug' || kind === 'dance';
    const axis = santa ? Math.atan2(right.x-left.x,right.z-left.z) : first.body.rotation.y;
    const normal = axis + (across ? Math.PI/2 : 0);
    const separation = Math.hypot(left.x-right.x,left.z-right.z);
    const eye = (first.eyeLine + (santa ? 1.51 : him.eyeLine))*.5;
    focus.lerpVectors(left,right,.5);
    if (kind === 'dance') focus.y = world.groundHeight(focus.x,focus.z);
    focus.y += eye - (santa ? .12 : .093);
    height = focus.y - (santa ? .08 : .16);
    span = Math.max(.82,(separation*Math.cos(offAxis)+(santa ? .5 : .45))/(camera.aspect*.9));
    distance = Math.max(1.95,span*1.94);
    depth = .39 + separation*.25;
    if (entering) {
      let best = -Infinity;
      for (const offset of across ? [offAxis,-offAxis,Math.PI+offAxis,Math.PI-offAxis] : [offAxis,-offAxis]) {
        const option = normal+offset;
        const room = boomLimit(world,focus,direction(option,-.08),distance,santa ? host : undefined);
        const facePriority = santa ? -Math.cos(option-axis)*1.8 : Math.cos(option-axis)*.9;
        const score = room*4 + facePriority - Math.abs(shortest(option-walkAngle));
        if (score > best) { best = score; side = offset; }
      }
      angle = walkAngle;
    }
    angle += shortest(normal+side-angle);
  }

  function turn(subject: Subject, weight: number) {
    const { body, bones:{head} } = subject;
    const toEye = Math.atan2(camera.position.x-body.position.x,camera.position.z-body.position.z);
    head.rotation.y = MathUtils.clamp(shortest(toEye-body.rotation.y)*.65,-1.18,1.18)*weight;
    head.updateWorldMatrix(true,true);
  }
  function present() {
    const next = current();
    const entering = !!next && shot !== next;
    if (entering) cancelled = false;
    if (next && pressed) cancelled = true;
    const running = next && !cancelled;
    if (running) returning = false;
    else if (progress && !returning) {
      releaseFrom = progress;
      if (progress === 1) angle = walkAngle + shortest(angle-walkAngle);
      returning = true;
    }
    shot = next;
    if (!next && !progress) {
      blur?.set(walkDistance+.46,1-smoothstep(walkDistance,1.3,1.96));
      return;
    }
    progress = MathUtils.clamp(progress + (running ? step : -step)/duration,0,1);
    const weight = smoothstep(progress,0,1);
    ray.set(0,0,1).applyQuaternion(rotation);
    walkAngle += shortest(Math.atan2(ray.x,ray.z)-walkAngle);
    const walkPitch = Math.asin(ray.y);
    pivot.copy(walk).addScaledVector(ray,-walkDistance);
    if (running) frame(next,entering);
    const edge = Math.min(progress,1-progress);
    const ramp = edge < .15 ? edge*edge/.30 : edge-.075;
    const yaw = lerp(walkAngle,angle,progress < .5 ? ramp/.85 : 1-ramp/.85);
    pivot.lerp(focus,weight);
    const pitch = lerp(walkPitch,Math.atan2(height-focus.y,distance),weight);
    const reach = lerp(walkDistance,distance,weight);
    const available = boomLimit(world,pivot,direction(yaw,pitch),reach,withSanta ? host : undefined);
    camera.position.copy(pivot).addScaledVector(ray,available);
    camera.position.y = Math.max(camera.position.y,world.groundHeight(camera.position.x,camera.position.z)+.24);
    camera.lookAt(pivot);
    camera.fov = lerp(walkFov,Math.min(64,radToDeg(2*Math.atan(span/(2*available)))),weight);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    blur?.set(available+depth,weight);
    if (running && (next === 'hug' || next === 'dance' || next === 'sit')) {
      turn(her,weight);
      turn(him,weight);
    }
    if (running && next === 'santa') {
      const guest = actors[role];
      const face = Math.atan2(host.x-guest.body.position.x,host.z-guest.body.position.z);
      guest.body.rotation.y += shortest(face-guest.body.rotation.y)*weight;
      guest.body.updateMatrixWorld(true);
      turn(guest,weight);
    }
    if (withSanta && weight > .02) {
      const extra = role === 'her' ? him.body : her.body;
      const image = ray.copy(extra.position);
      image.y += 1.43;
      image.applyMatrix4(camera.matrixWorldInverse);
      if (-image.z < available+.2 && Math.abs(image.x) < .75*span+.26) extra.visible = false;
    }
    if (!cancelled) {
      const blend = smoothstep(progress,0,releaseFrom);
      poseHer(!!running,blend);
      poseHim(!!running,blend);
    }
  }
  const previous = scene.onBeforeRender;
  const before: typeof previous = function (...args) {
    if (args[2] === camera && ctx.player?.active && step && !inside && !reduced) {
      present();
      step = 0;
    }
    previous.apply(scene,args);
  };
  scene.onBeforeRender = before;
  signal.addEventListener('abort',() => {
    if (scene.onBeforeRender === before) scene.onBeforeRender = previous;
    blur?.dispose();
  },{once:true});
  function reset() {
    shot = requested = undefined;
    returning = cancelled = false;
    progress = step = hugUntil = talkingUntil = 0;
    dialogue = null;
    blur?.set(0,0);
  }
  return {
    reset,
    stage(dt: number, player: Character, radius: number, input: boolean) {
      step = dt;
      role = player;
      pressed = input;
      walk.copy(camera.position);
      rotation.copy(camera.quaternion);
      walkDistance = radius;
      walkFov = camera.fov;
    },
    active: () => Boolean(inside || shot || progress),
  };
}
