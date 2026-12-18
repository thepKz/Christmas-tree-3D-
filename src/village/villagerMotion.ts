import * as THREE from 'three';
import { groundHeight, hearth, pond, type Site } from './layout';

const { sin, cos, atan2, PI } = Math;
const { clamp, smoothstep } = THREE.MathUtils;
export const snowbank = new THREE.Vector3(8.45,0,4.35);
export const choir = new THREE.Vector3(-1.58,1.45,-30.64);
const joints = 20;

type Part = 'singer' | 'builder' | 'pitcher' | 'catcher' | 'skater' | 'vendor' | 'walker' | 'rider' | 'warming';

function neighbour(part: Part, costume: number, scale: number, east: number, south: number, yaw: number, route=0) {
  return {part, costume, scale, east, south, yaw, route, phase: costume*1.73,
    feet: new THREE.Vector3(), matrix: new THREE.Matrix4(), distance: 0, wave: 0, look: 0, detour: 0};
}
export type Neighbour = ReturnType<typeof neighbour>;

export function cast(sites: Site[], extras=false) {
  const stalls = sites.filter(site=>site.kind.startsWith('stall'));
  const actors = [
    neighbour('singer',0,.95,choir.x-.82,choir.z+.18,.49),
    neighbour('singer',1,1.03,choir.x,choir.z,.16),
    neighbour('singer',2,.98,choir.x+.82,choir.z+.21,-.24),
    neighbour('builder',3,.705,snowbank.x+.581,snowbank.z+.13,-1.86),
    neighbour('pitcher',4,.76,snowbank.x-1.34,snowbank.z+.52,1.31),
    neighbour('catcher',5,.69,snowbank.x+1.33,snowbank.z+1.23,-1.83),
    neighbour('skater',6,.97,0,0,0,-1), neighbour('skater',7,1.025,0,0,0,1),
    ...stalls.map(({matrix,yaw},index)=>{
      const point = new THREE.Vector3([-.145,-.143,-.71,1.082][index],0,-.035).applyMatrix4(matrix);
      return neighbour('vendor',index+8,index===3 ? 1.012 : .963,point.x,point.z,yaw);
    }),
    ...[0,1,2,3].map(route=>neighbour('walker',12+route,route%2 ? .965 : 1.02,0,0,0,route)),
  ];
  if (extras) {
    for (const side of [-1,1]) {
      actors.push(neighbour('rider',side<0 ? 4 : 9,side<0 ? .77 : .685,0,0,0,side));
      actors.push(neighbour('warming',side<0 ? 7 : 6,side<0 ? 1.026 : .947,
        hearth.x+side*.88,hearth.z-.53,-side*1.035,side));
    }
  }
  return actors;
}

export function sledPose(frame: THREE.Matrix4, time: number, player?: THREE.Vector3) {
  const cycle = time%22;
  const angle = PI*(cycle/11+.222*(1-cos(cycle*PI/11)));
  let east = 26+2.25*sin(angle);
  const south = 30+7.4*cos(angle);
  if (player) {
    const gap = Math.hypot(player.x-east,player.z-south);
    east += (1-smoothstep(gap,.78,2.45))*(clamp((east-26)/1.5,-1,1));
  }
  const yaw = atan2(2.25*cos(angle),-7.4*sin(angle));
  const front = groundHeight(east+.79*sin(yaw),south+.79*cos(yaw));
  const back = groundHeight(east-.79*sin(yaw),south-.79*cos(yaw));
  return frame.makeRotationFromEuler(tilt.set(atan2(back-front,1.58),yaw,0,'YXZ'))
    .setPosition(east,-.003+(front+back)*.5,south);
}

export function place(actor: Neighbour, time: number, player?: THREE.Vector3) {
  const {part,feet,route,scale} = actor;
  let {east,south,yaw} = actor;
  if (part==='rider') {
    sledPose(actor.matrix,time,player);
    feet.set(0,0,route*.287).applyMatrix4(actor.matrix);
    actor.matrix.scale(size.setScalar(scale)).setPosition(feet);
    actor.look = .22*sin(time*1.7+route);
    actor.wave = 0;
    return;
  }
  if (part==='skater') {
    const angle = time*.365;
    const radius = 3.82+route*.43;
    east = pond.x + radius*sin(angle);
    south = pond.y + radius*cos(angle);
    yaw = angle+PI/2;
  } else if (part==='walker') {
    const angle = route*PI/2;
    const reach = route===2 ? 12 : 24;
    const travel = (time*1.09+route*16.7)%(2*reach+2*PI*1.44);
    const forward = travel < reach+PI*1.44;
    const leg = forward ? travel : travel-reach-PI*1.44;
    const bend = Math.max(0,leg-reach)/1.44;
    const along = 16 + (forward ? Math.min(reach,leg) : Math.max(0,reach-leg)) + (forward?1:-1)*1.44*sin(bend);
    const across = (forward?-1:1)*1.44*cos(bend);
    east = along*sin(angle)+across*cos(angle);
    south = along*cos(angle)-across*sin(angle);
    yaw = angle+(forward?0:PI)+bend;
  }
  feet.set(east,0,south);
  actor.wave = actor.look = 0;
  if (player) {
    const dx = player.x-east, dz = player.z-south;
    const range = dx*dx+dz*dz < 3.45**2 ? Math.hypot(dx,dz,player.y-groundHeight(east,south)) : Infinity;
    actor.wave = (1-smoothstep(range,1.95,3.45))*(.93+.07*sin(4*time+actor.phase));
    if (part==='warming') actor.wave = 0;
    actor.look = actor.wave*clamp(atan2(dx*cos(yaw)-dz*sin(yaw),dz*cos(yaw)+dx*sin(yaw)),-1.04,1.04);
    const pairRange = part==='skater'
      ? Math.hypot(dx-route*.43*cos(yaw),dz+route*.43*sin(yaw)) : range;
    if (pairRange < 1.38 && part!=='vendor') {
      const offset = (1-smoothstep(pairRange,.6,1.38))*.77;
      if (!actor.detour) {
        if (part==='singer') actor.detour = dz>=0 ? -1 : 1;
        else if (part==='skater') actor.detour = dx*sin(yaw)+dz*cos(yaw)>0 ? -1 : 1;
        else actor.detour = dx*cos(yaw)-dz*sin(yaw)>0 ? -1 : 1;
      }
      if (part==='singer') feet.z += actor.detour*offset*.81;
      else if (part==='skater') {
        feet.x += actor.detour*sin(yaw)*offset;
        feet.z += actor.detour*cos(yaw)*offset;
      } else {
        feet.x += actor.detour*cos(yaw)*offset;
        feet.z -= actor.detour*sin(yaw)*offset;
      }
    } else actor.detour = 0;
  } else actor.detour = 0;
  feet.y = groundHeight(feet.x,feet.z)+(part==='vendor' ? .171 : 0);
  actor.matrix.makeRotationY(yaw).scale(size.setScalar(scale)).setPosition(feet);
}

const size = new THREE.Vector3(), down = new THREE.Vector3(0,-1,0);
const axis = new THREE.Vector3(), rotation = new THREE.Quaternion();
const pivot = new THREE.Matrix4(), frame = new THREE.Matrix4(), torso = new THREE.Matrix4(), tilt = new THREE.Euler();
const shoulder = new THREE.Vector3(), elbow = new THREE.Vector3(), hand = new THREE.Vector3();
const origin = new THREE.Vector3(), target = new THREE.Vector3(), load = new THREE.Vector3();
const bootTop = new THREE.Vector3();

function limb(start: THREE.Vector3, end: THREE.Vector3, length: number) {
  const stretch = axis.subVectors(end,start).length()/length;
  rotation.setFromUnitVectors(down,axis.normalize());
  return frame.compose(start,rotation,size.set(1,stretch,1));
}

export function choreography(count: number) {
  const data = new Float32Array(count*joints*16);
  const palette = new THREE.DataTexture(data,4*joints,count,THREE.RGBAFormat,THREE.FloatType);
  let row = 0;
  function bone(index: number, matrix: THREE.Matrix4) {
    matrix.toArray(data,row+16*index);
  }
  function pose(actor: Neighbour, index: number, time: number, receiver: Neighbour, cheer=0) {
    const {part,route,phase,look,costume} = actor;
    const wave = Math.max(actor.wave,cheer);
    const toast = cheer*(.5+.5*sin(time*9+phase));
    const skate = part==='skater', walk = part==='walker', sing = part==='singer';
    const stride = walk ? sin(time*5.1+phase) : skate ? sin(time*2.86) : 0;
    const rock = sin(time*(sing?2.15:1.89)+phase);
    const pack = part==='builder' ? .5+.5*sin(time*2.44) : 0;
    const cycle = (time%4.2)/4.2;
    const pitch = smoothstep(cycle,.18,.32)*(1-smoothstep(cycle,.6,.85));
    const ride = part==='rider';
    const child = ride || part==='builder' || part==='pitcher' || part==='catcher';
    const lift = (skate ? .047:0)+.023*stride*stride+.008*rock-.107*pack+(ride ? .31/actor.scale-.635 : 0)+.067*toast;
    row = index*joints*16;
    data.fill(0,row,row+joints*16);
    torso.makeRotationFromEuler(tilt.set(.04*Number(skate)+.48*pack+(part==='warming' ? .21+.036*rock : ride ? -.09 : 0),look*.39,
      rock*(sing ? .048:.014)+stride*(skate ? .091:.018),'XYZ'));
    torso.setPosition(0,.85+lift,0).multiply(frame.makeTranslation(0,-.85,0));
    bone(0,torso);
    frame.makeRotationFromEuler(tilt.set(sing ? -.12+.068*rock : .035*rock,look*.61,-.04*rock));
    frame.setPosition(0,1.47,0).multiply(pivot.makeTranslation(0,-1.47,0));
    if (child) frame.scale(size.set(1.26,1.18,1.26)).multiply(pivot.makeTranslation(0,-.231,0));
    frame.premultiply(torso);
    bone(1,frame);
    if (costume%2===0) bone(18,frame);
    if (child || costume%3===0) bone(19,frame);
    const serve = .5+.5*sin(time*1.87+phase);
    if (sing) {
      load.set(0,1.218,.321).applyMatrix4(torso);
      bone(12,frame.makeRotationX(.45).premultiply(torso).setPosition(load));
    } else if (part==='vendor') {
      load.set(costume===11 ? .118 : .146,1.304+.119*serve,.298+.321*serve).applyMatrix4(torso);
      if (cheer) load.lerp(target.set(.37,1.66+.16*toast,.23),cheer);
      bone(13,frame.identity().setPosition(load));
    }
    for (let sideIndex=0;sideIndex<2;sideIndex++) {
      const side = sideIndex===0 ? -1 : 1;
      origin.set(side*.094,.881,0).applyMatrix4(torso);
      const glide = skate ? Math.max(0,side*stride) : 0;
      target.set(side*(.105+.105*glide),skate ? .19+.127*glide : .144+.096*Math.max(0,side*cos(time*5.1+phase))*Number(walk),
        skate ? -.375*glide : side*stride*.231);
      if (ride) target.set(side*.142,.31/actor.scale+.115,.626);
      bone(2+sideIndex,limb(origin,bootTop.copy(target).setY(target.y+.134),.748));
      frame.makeRotationY(side*(.094+.27*glide)).setPosition(target);
      bone(4+sideIndex,frame);
      if (skate) bone(16+sideIndex,frame);
      shoulder.set(side*.208,1.34,0).applyMatrix4(torso);
      hand.set(side*.296,.759+lift,.065-side*stride*.26).applyMatrix4(torso);
      if (ride) {
        if (route>0) hand.set(side*.31,1.04+lift,.428);
        else hand.set(side*(.547+.055*rock),1.68+lift+.09*rock*side,.18);
      }
      if (part==='warming') hand.set(side*(.105+.027*rock),1.02+.057*rock+side*.04,.59+.057*sin(time*2.3+phase));
      if (sing) hand.copy(load).add(target.set(side*.156,-.046,-.046));
      if (skate) {
        const inside = side===route;
        hand.set(inside ? side*.43/actor.scale : side*.732,inside ? 1.121/actor.scale : 1.224+.169*rock,.072);
      }
      if (skate && route<0 && side===1 && wave) {
        hand.lerp(target.set(.432+.109*sin(10*time+phase),1.756+.04*rock,.151),wave);
      }
      if (side===1) {
        if (part==='vendor') hand.copy(load).add(target.set(.103,0,0));
        if (walk) {
          hand.set(.397,.97+.03*rock,.265-.076*stride);
          bone(14,frame.makeRotationX(stride*.19).setPosition(hand));
        }
        if (part==='builder') hand.set(.032,1.294-.47*pack,.485+.024*pack);
        if (part==='pitcher') hand.set(.28,1.48+.123*sin(pitch*PI),-.187+.766*pitch);
        if (part==='catcher') hand.set(.227,1.067+.268*pitch,.36+.12*pitch);
      } else if (wave && !(skate && route<0)) {
        hand.lerp(target.set(-.432+.109*sin(10*time+phase),1.756+.04*rock,.151),wave);
      }
      if (side===1 && part==='pitcher' && cycle<.545) {
        const travel = clamp((cycle-.32)/.225,0,1);
        target.set(.227,1.335,.48).applyMatrix4(receiver.matrix).applyMatrix4(frame.copy(actor.matrix).invert());
        target.lerpVectors(hand,target,travel);
        target.y += .111+3.59*travel*(1-travel);
        const scoop = smoothstep(cycle,0,.09);
        bone(15,frame.makeScale(scoop,scoop,scoop).setPosition(target));
      }
      if (side===1 && part==='catcher' && cycle>=.545 && cycle<.74) {
        const melt = 1-smoothstep(cycle,.56,.74);
        bone(15,frame.makeScale(melt,melt,melt).setPosition(hand.x,hand.y+.11,hand.z));
      }
      const bend = Math.sqrt(Math.max(.001,.306**2-shoulder.distanceToSquared(hand)*.25));
      elbow.lerpVectors(shoulder,hand,.49);
      axis.subVectors(hand,shoulder).normalize();
      target.set(.34*side,-.71,-.84);
      target.addScaledVector(axis,-target.dot(axis)).normalize();
      elbow.addScaledVector(target,bend);
      bone(6+sideIndex,limb(shoulder,elbow,.287));
      bone(8+sideIndex,limb(elbow,hand,.312));
      bone(10+sideIndex,frame.makeRotationFromQuaternion(rotation).setPosition(hand));
    }
  }
  return {palette,pose};
}
