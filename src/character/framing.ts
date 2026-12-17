import { MathUtils, Quaternion, Ray, Vector3, type Group, type Object3D } from 'three';
import type { Ctx } from '../types';
import { shortest } from './camera';
import { boomLimit } from './physics';
import type { Bones, Character } from './rig';

export type Moment = 'hug' | 'hands' | 'dance' | 'sit' | 'santa';
export type Subject = {body: Group; bones: Bones; eyeLine: number; relight(weight: number): void};

const { clamp, lerp } = MathUtils;
const flat = [0,.34,-.34,.66,-.66];
const across = [0,Math.PI,.17,-.17,Math.PI+.17,Math.PI-.17];
const margin = .085, eyeRow = .325;

function face() {
  const eyes = [new Vector3(), new Vector3()];
  const centre = new Vector3(), forward = new Vector3();
  const rest = new Quaternion();
  let head: Object3D | undefined, left: Object3D | undefined, right: Object3D | undefined;
  let crown = 0, radius = 0;
  return {
    eyes, centre, scale:1, top:0, bottom:0,
    get radius() { return radius; },
    get crown() { return crown; },
    bind(bone: Object3D | undefined, female: boolean, santa: boolean) {
      if (head !== bone) {
        head = bone;
        left = head?.getObjectByName('leftEye');
        right = head?.getObjectByName('rightEye');
      }
      radius = santa ? .29 : .145;
      crown = santa ? .394 : female ? .172 : .129;
      if (head) rest.copy(head.quaternion);
    },
    restore() {
      if (head) head.quaternion.copy(rest);
    },
    pose(origin: Vector3, level: number, camera: Vector3, weight: number) {
      if (head?.parent) {
        head.quaternion.copy(rest);
        forward.setFromMatrixColumn(head.parent.matrixWorld,2);
        const bearing = Math.atan2(camera.x-origin.x,camera.z-origin.z);
        const turn = shortest(bearing-Math.atan2(forward.x,forward.z));
        head.rotation.y = lerp(head.rotation.y,clamp(turn*.83,-1.22,1.22),weight);
        head.rotation.x = lerp(head.rotation.x,clamp((origin.y+level-camera.y)*.22,-.28,.09),weight);
        head.updateMatrixWorld(true);
      }
      if (left && right) {
        eyes[0].setFromMatrixPosition(left.matrixWorld);
        eyes[1].setFromMatrixPosition(right.matrixWorld);
      } else {
        eyes[0].copy(origin).y += level;
        eyes[1].copy(eyes[0]);
        eyes[0].x -= .041;
        eyes[1].x += .041;
      }
      centre.lerpVectors(eyes[0],eyes[1],.5);
    },
  };
}

export function framing({world,camera}: Ctx, actors: Record<Character,Subject>, host: Vector3) {
  const first = face(), second = face();
  const pair = [first,second];
  const focus = new Vector3(), lens = new Vector3(), axis = new Vector3(), horizontal = new Vector3(), up = new Vector3();
  const delta = new Vector3(), ray = new Ray(), shoulder = new Vector3(), elbow = new Vector3();
  const shot = { focus, yaw:0, pitch:0, distance:0, span:0, depth:0 };
  let offset = 0, elevated = false, visiting = false;
  let touching = false;

  function clear(eye: Vector3, other: typeof first, partner?: Bones) {
    ray.origin.copy(lens);
    const length = ray.direction.subVectors(eye,lens).length();
    ray.direction.normalize();
    if (boomLimit(world,lens,ray.direction,length,visiting ? host : undefined,.036) < length) return false;
    if (ray.distanceSqToPoint(other.centre) < other.radius**2) return false;
    if (partner) {
      for (const side of ['left','right'] as const) {
        shoulder.setFromMatrixPosition(partner[`${side}UpperArm`].matrixWorld);
        elbow.setFromMatrixPosition(partner[`${side}LowerArm`].matrixWorld);
        if (ray.distanceSqToSegment(shoulder,elbow) < .105**2) return false;
      }
    }
    return true;
  }

  function frame(kind: Moment, role: Character, station: Object3D | undefined, entering: boolean, weight: number) {
    visiting = kind === 'santa';
    const guest = visiting ? actors[role] : actors.her;
    const left = guest.body.position, right = visiting ? host : actors.him.body.position;
    const acrossPair = visiting || kind === 'dance' || kind === 'hug';
    const bearing = visiting ? Math.atan2(right.x-left.x,right.z-left.z) : guest.body.rotation.y;
    const normal = bearing + (acrossPair ? Math.PI/2 : 0);
    const separation = Math.hypot(left.x-right.x,left.z-right.z);
    const contact = kind === 'hug' && weight >= .98 && separation < (touching && !entering ? .56 : .48);
    const hold = kind === 'hug' && !entering && touching === contact;
    touching = contact;
    const preferred = visiting ? .20 : kind === 'hug' ? .115 : acrossPair ? .09 :
      Math.sign((left.x-right.x)*Math.cos(normal)-(left.z-right.z)*Math.sin(normal))*.23;
    const farLevel = visiting ? 1.51 : actors.him.eyeLine;
    const initial = guest.body.rotation.y;
    first.bind(guest.bones.head,guest === actors.her,false);
    second.bind(visiting ? station?.getObjectByName('head') : actors.him.bones.head,false,visiting);
    const subject = visiting ? host : undefined;
    const reach = Math.max(2.14,1.7*separation,visiting ? 3.1 : 0);
    let best = -Infinity, bestOffset = preferred, bestLift = false;
    function attempt(side: number, lift: boolean, current = false) {
      const yaw = normal+side;
      const pitch = lift ? .43 : 0;
      axis.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
      horizontal.set(Math.cos(yaw),0,-Math.sin(yaw));
      focus.lerpVectors(left,right,.5).y += (guest.eyeLine+farLevel)/2-.19;
      lens.copy(focus).addScaledVector(axis,reach);
      if (visiting) {
        const toCamera = Math.atan2(lens.x-left.x,lens.z-left.z);
        guest.body.rotation.y = initial+shortest(bearing+.41*shortest(toCamera-bearing)-initial)*weight;
        guest.body.updateMatrixWorld(true);
      }
      first.pose(left,guest.eyeLine,lens,weight);
      second.pose(right,farLevel,lens,weight);
      focus.lerpVectors(first.centre,second.centre,.5);
      up.crossVectors(axis,horizontal);
      focus.addScaledVector(up,-.2);
      const distance = boomLimit(world,focus,axis,reach,subject);
      let span = .9;
      for (const actor of pair) {
        delta.subVectors(actor.centre,focus);
        actor.scale = Math.max(.35,1-delta.dot(axis)/distance);
        const width = Math.abs(delta.dot(horizontal))+actor.radius;
        span = Math.max(span,width/((.5-margin)*camera.aspect*actor.scale));
        const centre = delta.dot(up);
        const roll = Math.abs(delta.subVectors(actor.eyes[0],actor.centre).dot(up));
        actor.bottom = centre-roll;
        actor.top = centre+roll+actor.crown;
      }
      for (const high of pair) {
        for (const low of pair) {
          const space = (.5-margin)*high.scale-(.5-eyeRow)*low.scale;
          span = Math.max(span,(high.top-low.bottom)/Math.max(.12,space));
        }
      }
      const bottom = Math.min(first.bottom-(.5-eyeRow)*span*first.scale,second.bottom-(.5-eyeRow)*span*second.scale);
      focus.addScaledVector(up,bottom);
      lens.copy(focus).addScaledVector(axis,distance);
      Object.assign(shot,{ yaw,pitch,distance,span,depth:.36+separation*.25 });
      if (hold) return true;
      let visible = 0;
      for (const eye of first.eyes) if (clear(eye,second,visiting ? undefined : actors.him.bones)) visible++;
      const nearEyes = visible;
      for (const eye of second.eyes) if (clear(eye,first,guest.bones)) visible++;
      const enoughRoom = distance >= Math.max(1.25,span*.87);
      if (current && kind === 'hug' && enoughRoom && nearEyes && visible > nearEyes) return true;
      const score = visible*10 + distance - Math.abs(shortest(side-preferred))*.04;
      if (score > best) { best = score; bestOffset = side; bestLift = lift; }
      return enoughRoom && (weight < .98 || visible === 4);
    }
    if (!entering && attempt(offset,elevated,true)) return shot;
    for (const lift of [false,true]) {
      for (const alternative of acrossPair ? across : flat) {
        offset = alternative + (alternative > 2 ? -preferred : preferred);
        elevated = lift;
        if (attempt(offset,lift)) return shot;
      }
    }
    offset = bestOffset;
    elevated = bestLift;
    attempt(offset,elevated);
    return shot;
  }
  return {
    frame,
    restoreHost() {
      if (visiting) second.restore();
      visiting = false;
    },
  };
}
