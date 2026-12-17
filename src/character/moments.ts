import { MathUtils, Quaternion, Vector3, type Group, type Object3D } from 'three';
import type { Ctx } from '../types';
import { faceActing } from '../../lanes/T-char-face/acting';
import { shortest } from './camera';
import { softFocus } from './focus';
import { boomLimit } from './physics';
import { framing, type Moment, type Subject } from './framing';
import { joints, type Character } from './rig';
import { performers } from './animation';

const { lerp, smoothstep, radToDeg } = MathUtils;
const duration = .6;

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
    subject.relight(blend);
  };
}

export function moments(ctx: Ctx, cast: Group, actors: Record<Character,Subject>, signal: AbortSignal) {
  const { scene, camera, world, bus } = ctx;
  const blur = softFocus(ctx,cast);
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const clock = ctx.uniforms.uTime;
  const faces = faceActing(ctx,actors,signal);
  const { her, him } = actors;
  const poseHer = releasePose(her), poseHim = releasePose(him);
  const herLook = new Quaternion(), himLook = new Quaternion();
  const host = new Vector3(), focus = new Vector3(), pivot = new Vector3(), ray = new Vector3();
  const walk = new Vector3(), rotation = new Quaternion();
  let step = 0, walkDistance = 0, walkFov = 0, pressed = false, role: Character = 'her';
  let shot: Moment | 'turnSmile' | undefined, requested: Moment | undefined, cancelled = false, progress = 0;
  const composition = framing(ctx,actors,host);
  let station: Object3D | undefined;
  let angle = 0, tilt = 0, distance = 0, span = 0, depth = 0;
  let walkAngle = 0, returning = false;
  let embrace = false, kiss: { lead: Character; yaw: number } | undefined;
  let hugUntil = 0, talkingUntil = 0, dialogue: HTMLDialogElement | null = null;
  let inside = false, withSanta = false, releaseFrom = 1;

  function greet() {
    station = scene.getObjectByName('santa_lod1Rig') ?? scene.getObjectByName('santaRig');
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
    kiss = pair?.active && (pair.kind === 'kiss' ? pair : pair.kiss);
    if (kiss && !inside && !reduced) event.preventDefault();
    requested = kiss ? 'hug' : pair?.active && ['hug','dance','hands','sit'].includes(pair.kind) ? pair.kind : undefined;
  },{signal});
  bus.addEventListener('world:enter',() => { inside = true; reset(); },{signal});
  bus.addEventListener('world:exit',() => { inside = false; },{signal});

  function current(): Moment | 'turnSmile' | undefined {
    const actor = performers.get(her.body);
    if (actor?.external && actor.status.take === 'turnSmile' && performers.get(him.body)?.external) return 'turnSmile';
    if (requested) return requested;
    if (dialogue ? dialogue.open : clock.value < talkingUntil) return 'santa';
    if (!globalThis.document?.querySelector('.qs:not([hidden]) .qs-stop')) return;
    if (shot && shot !== 'santa' && shot !== 'turnSmile') return shot;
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
  function aim(bearing: number, ease: number) {
    const cap = ease === 1 ? Math.PI : Math.min(.14,step*4.5);
    angle += MathUtils.clamp(shortest(bearing-angle)*ease,-cap,cap);
  }
  function present() {
    const next = current();
    const entering = !!next && shot !== next;
    if (entering) {
      cancelled = false;
      embrace = next === 'hug';
    }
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
    const increment = embrace ? Math.min(step/duration,.12/Math.max(3.55,walkDistance)) : step/duration;
    progress = MathUtils.clamp(progress + (running ? increment : -increment),0,1);
    const weight = smoothstep(progress,0,1);
    ray.set(0,0,1).applyQuaternion(rotation);
    walkAngle += shortest(Math.atan2(ray.x,ray.z)-walkAngle);
    const walkPitch = Math.asin(ray.y);
    pivot.copy(walk).addScaledVector(ray,-walkDistance);
    if (running) {
      withSanta = next === 'santa';
      if (withSanta) actors[role].body.visible = true;
      else her.body.visible = him.body.visible = true;
      const actress = performers.get(her.body), actor = performers.get(him.body);
      const contact = actress?.external && actor?.external;
      const reveal = next === 'turnSmile';
      const ease = embrace && !entering ? 1-Math.exp(-14*step) : 1;
      if (entering) angle = walkAngle;
      if (kiss && next === 'hug') {
        const left = her.body.position, right = him.body.position;
        aim(kiss.yaw + (kiss.lead === 'her' ? -.22 : .22),ease);
        focus.lerpVectors(left,right,.5);
        focus.y = Math.min(left.y,right.y) + (contact ? 1.338 : 1.431);
        tilt = .03;
        distance = 2.14;
        span = Math.max(contact ? 1.256 : 1.02,1.22/camera.aspect);
        depth = 0;
      } else if (reveal || (next === 'hug' && contact)) {
        const left = her.body.position, right = him.body.position;
        const bearing = reveal ? Math.atan2(right.z-left.z,left.x-right.x) : her.body.rotation.y-Math.PI/2+.29;
        aim(bearing,ease);
        focus.lerpVectors(left,right,.5);
        focus.y += reveal ? 1.422 : 1.376;
        tilt = reveal ? .036 : .087;
        distance = 2.14;
        span = Math.max(reveal ? .83 : 1.008,(reveal ? 1.22 : 1.02)/camera.aspect);
        depth = 0;
      } else {
        const linked = next === 'hands' && contact;
        if (linked) {
          herLook.copy(her.bones.head.quaternion);
          himLook.copy(him.bones.head.quaternion);
        }
        const target = composition.frame(next,role,station,entering,weight);
        if (linked) {
          her.bones.head.quaternion.copy(herLook);
          him.bones.head.quaternion.copy(himLook);
          her.bones.head.updateWorldMatrix(true,true);
          him.bones.head.updateWorldMatrix(true,true);
        }
        aim(target.yaw,ease);
        focus.lerp(target.focus,ease);
        tilt = lerp(tilt,target.pitch,ease);
        distance = lerp(distance,target.distance,ease);
        if (linked) focus.y -= .095;
        span = lerp(span,target.span + (linked ? .225 : 0),ease);
        depth = target.depth;
      }
    }
    const edge = Math.min(progress,1-progress);
    const ramp = edge < .045 ? edge*edge/.09 : edge-.0225;
    const yaw = lerp(walkAngle,angle,progress < .5 ? ramp/.955 : 1-ramp/.955);
    pivot.lerp(focus,weight);
    const pitch = lerp(walkPitch,tilt,weight);
    const reach = lerp(walkDistance,distance,weight);
    const available = boomLimit(world,pivot,direction(yaw,pitch),reach,withSanta ? host : undefined);
    camera.position.copy(pivot).addScaledVector(ray,available);
    camera.position.y = Math.max(camera.position.y,world.groundHeight(camera.position.x,camera.position.z)+.24);
    camera.lookAt(pivot);
    camera.fov = lerp(walkFov,Math.min(64,radToDeg(2*Math.atan(span/(2*available)))),weight);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    blur?.set(available+depth,weight);
    if (withSanta && weight > .02) {
      const extra = role === 'her' ? him.body : her.body;
      const image = ray.copy(extra.position);
      image.y += 1.43;
      image.applyMatrix4(camera.matrixWorldInverse);
      if (-image.z < available+1.2 && Math.abs(image.x) < .75*span+.26) extra.visible = false;
    }
    if (!cancelled) {
      const blend = running ? weight : smoothstep(progress,0,releaseFrom);
      poseHer(!!running,blend);
      poseHim(!!running,blend);
    }
  }
  const previous = scene.onBeforeRender;
  const incoming = new Vector3();
  const before: typeof previous = function (...args) {
    incoming.copy(camera.position);
    previous.apply(scene,args);
    if (args[2] === camera && ctx.player?.active && step && !inside && !reduced) {
      if (!camera.position.equals(incoming)) {
        walk.copy(camera.position);
        rotation.copy(camera.quaternion);
        walkDistance = .08;
      }
      present();
      const actress = shot === 'hug' ? performers.get(her.body) : undefined;
      const actedHug = actress?.external && actress.status.take === 'hug';
      faces.update(step,cancelled || kiss || actedHug || shot === 'turnSmile' ? undefined : shot,role,walkDistance,host);
      step = 0;
    }
  };
  scene.onBeforeRender = before;
  signal.addEventListener('abort',() => {
    if (scene.onBeforeRender === before) scene.onBeforeRender = previous;
    composition.restoreHost();
    blur?.dispose();
  },{once:true});
  function reset() {
    composition.restoreHost();
    shot = requested = undefined;
    returning = cancelled = embrace = false;
    kiss = undefined;
    progress = step = hugUntil = talkingUntil = 0;
    dialogue = null;
    faces.reset();
    blur?.set(0,0);
  }
  return {
    reset,
    stage(dt: number, player: Character, radius: number, input: boolean) {
      composition.restoreHost();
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
