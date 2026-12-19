import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { joints } from '../src/character/reel.ts';
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js';
import {Vector3, MathUtils} from 'three';

function readClip(id) {
  const path = 'assets-src/mocap/cmu/16_'+id+'.bvh';
  const {clip,skeleton} = new BVHLoader().parse(readFileSync(path,'utf8'));
  const root = skeleton.bones[0];
  const channels = clip.tracks.map(track=>{
    const [name,channel] = track.name.split('.');
    return {value:root.getObjectByName(name)[channel], size:track.getValueSize(), data:track.values};
  });
  return Array.from(clip.tracks[0].times,(_,frame)=>{
    for (const {value,data,size} of channels) value.fromArray(data,frame*size);
    root.updateMatrixWorld(true);
    return Object.fromEntries(skeleton.bones.map(bone=>[bone.name,new Vector3().setFromMatrixPosition(bone.matrixWorld)]));
  });
}

const { clamp, lerp, smoothstep, degToRad: rad, radToDeg: deg } = MathUtils;
const up = new Vector3(0,1,0);
const sides = ['Left','Right'];
const pitch = axis=>deg(Math.atan2(axis.z,-axis.y));
const mix = (first,second,weight)=>first.map((value,index)=>lerp(value,second[index],weight));
const indexOf = name=>3+3*joints.indexOf(name);

function angles(id) {
  const frames = readClip(id).slice(1);
  const travel = frames.at(-1).Hips.clone().sub(frames[0].Hips);
  const yaw = Math.atan2(travel.x,travel.z);
  return [null,...frames.map(pose=>{
    const axis = (end,start)=>pose[end].clone().sub(pose[start]).applyAxisAngle(up,-yaw);
    const lean = -pitch(axis('Spine','Neck'));
    const twist = axis('LeftArm','RightArm');
    const limbs = sides.map(side=>{
      const arm = axis(side+'ForeArm',side+'Arm');
      const elbow = deg(arm.angleTo(axis(side+'Hand',side+'ForeArm')));
      const thigh = axis(side+'Leg',side+'UpLeg');
      const knee = deg(thigh.angleTo(axis(side+'Foot',side+'Leg')));
      const foot = axis(side+'ToeBase',side+'Foot');
      const slope = deg(Math.atan2(-foot.y,foot.z));
      return [pitch(arm)+lean,elbow,pitch(thigh),knee,slope];
    });
    return {lean,twist:-deg(Math.atan2(twist.z,twist.x)),limbs,root:pose.Hips.clone().applyAxisAngle(up,-yaw)};
  })];
}

function pose(lean,twist,limbs,drop=0,shift=0) {
  const values = Array(3+3*joints.length).fill(0);
  const rotate = (joint,pitch,yaw=0,roll=0)=>values.splice(indexOf(joint),3,rad(pitch),rad(yaw),rad(roll));
  values[1] = drop;
  values[2] = shift;
  rotate('hips',lean*.38,-twist*.45);
  rotate('spine',lean*.62,twist*.78);
  rotate('chest',0,twist*.67);
  rotate('neck',-lean*.62,-twist*.55);
  rotate('head',-lean*.38,-twist*.45);
  for (const [index,[swing,elbow,thigh,knee,slope]] of limbs.entries()) {
    const side = sides[index].toLowerCase(), sign = index ? -1 : 1;
    rotate(side+'UpperArm',-swing,0,-sign*87);
    rotate(side+'LowerArm',0,-sign*elbow);
    rotate(side+'UpperLeg',-thigh-lean*.38);
    rotate(side+'LowerLeg',knee);
    rotate(side+'Foot',thigh-knee+slope);
  }
  return values;
}

function cycle(id,start,mid,end,first,leanTarget,amplitude,elbowTarget) {
  const raw = angles(id);
  const firstStep = [], secondStep = [];
  const count = 32;
  for(let tick=0;tick<=count/2;tick++) {
    const left = raw[Math.round(lerp(start,mid,tick*2/count))];
    const right = raw[Math.round(lerp(mid,end,tick*2/count))];
    const lean = (left.lean+right.lean)/2;
    const twist = (left.twist-right.twist)*(first ? -.5 : .5);
    firstStep.push([...mix(left.limbs[first],right.limbs[1-first],.5),lean,twist]);
    secondStep.push([...mix(left.limbs[1-first],right.limbs[first],.5),lean,-twist]);
  }
  for(const [head,tail] of [[firstStep,secondStep],[secondStep,firstStep]]) {
    head[0] = tail[tail.length-1] = mix(head[0],tail.at(-1),.5);
  }
  const steps = [...firstStep.slice(0,-1),...secondStep.slice(0,-1)];
  const center = channel=>steps.reduce((sum,row)=>sum+row[channel]/count,0);
  const halfRange = channel=>Math.max(...steps.map(row=>Math.abs(row[channel]-center(channel))));
  const swings = steps.map(row=>row[0]);
  const back = Math.min(...swings), front = Math.max(...swings);
  const walk = id==='15';
  const limb = ([swing,elbow,thigh,knee,slope])=>[
    lerp(-amplitude,amplitude,(swing-back)/(front-back))-(walk ? 3 : 12),
    elbowTarget+(elbow-center(1))*(walk?6:14)/halfRange(1),
    thigh,knee,clamp(slope-17,-12,walk?28:42),
  ];
  return Array.from({length:count+1},(_,tick)=>{
    const left = steps[tick%count], right = steps[(tick+count/2)%count];
    const lean = leanTarget+clamp((left[5]-center(5))*.45,-2,2);
    return pose(lean,clamp(left[6],-10,10),[limb(left),limb(right)]);
  });
}

const walk = cycle('15',133,200,271,0,4,25,20);
const run = cycle('35',48,96,144,1,12,47,86);
const sprint = cycle('55',103,140,175,0,17,54,88);
const still = angles('33');
const rest = Array.from({length:10},(_,tick)=>{
  const {lean,twist,limbs} = still[240+tick*5];
  return pose(lean,twist,limbs.map(([swing,elbow])=>[swing,elbow*.66,0,0,0]));
});
const idle = rest.concat(rest.slice(0,-1).reverse());
const braking = angles('08');
const stop = Array.from({length:20},(_,tick)=>{
  const {lean,twist,limbs,root} = braking[99+tick*5];
  const sink = (root.y-braking[174].root.y)*.057;
  const shift = (root.z-braking[194].root.z)*.007;
  const recoil = pose(lean,twist,limbs.map(([swing,elbow,thigh,knee,slope])=>
    [swing,elbow,thigh,knee,slope-17]),sink,shift);
  return mix(recoil,idle[0],smoothstep(tick,9,19));
});

const jump = angles('09'), drive = angles('55');
const jumpFrames = [192,208,222,236,250,260,270,280,288,295,300,305,310,315,320,325,330,335,340,345,350,355,360,365,370,375,380,385,390,395,400];
function jumpTake(running) {
  return jumpFrames.map((frame,tick)=>{
    const {lean,twist,limbs,root} = jump[frame];
    const push = smoothstep(tick,0,6)*(1-smoothstep(tick,6,10));
    const impact = smoothstep(tick,19,22)*(1-smoothstep(tick,24,30));
    const weight = running ? smoothstep(tick,4,13)*(1-smoothstep(tick,15,23)) : 0;
    const stride = drive[Math.round(lerp(84,98,smoothstep(tick,5,15)))];
    const members = limbs.map(([swing,elbow,thigh,knee,slope],index)=>{
      const [pump,bend,lift,flex] = stride.limbs[index];
      const toe = lerp(clamp(slope-17,-10,14),-8,smoothstep(tick,16,20));
      const broad = [swing,elbow,thigh,knee,toe];
      const bound = [pump,lerp(88,bend,.28),lift*(index ? .78 : 1.16),index ? flex+12 : knee,index ? 10 : -5];
      const arm = running ? Math.max(weight,.75*smoothstep(tick,1,5)*(1-smoothstep(tick,17,23))) : 0;
      return [...mix(broad,bound,arm).slice(0,2),...mix(broad,bound,weight).slice(2)];
    });
    const height = (root.y-jump[192].root.y)*.057;
    const depth = (root.z-jump[192].root.z)*.057;
    const sink = Math.min(0,height)*(.76*push+.86*impact);
    const shift = Math.min(clamp(depth,-.1,0),height*.52)*push-.065*impact;
    const trunk = lerp(lerp(clamp(lean,8,31),jump[350].lean,impact),17,weight);
    return pose(trunk,lerp(twist,stride.twist,weight),members,sink,shift);
  });
}

function encode(rows) {
  const last = rows.length-1;
  const bytes = [last];
  for (let channel=0;channel<rows[0].length;channel++) {
    const values = rows.map(row=>Math.round(row[channel]*(channel<3?100000:10000)));
    assert(values.every(value=>Number.isInteger(value) && Math.abs(value)<32768));
    if (values.every(value=>!value)) continue;
    const keys = [0];
    function reduce(start,end) {
      let peak = channel<3 ? 100 : 70, split = -1;
      for (let frame=start+1;frame<end;frame++) {
        const estimate = lerp(values[start],values[end],(frame-start)/(end-start));
        const error = Math.abs(values[frame]-estimate);
        if (error>peak) { peak = error; split = frame; }
      }
      if (split<0) keys.push(end);
      else { reduce(start,split); reduce(split,end); }
    }
    reduce(0,last);
    bytes.push(channel,keys.length);
    for (const frame of keys) bytes.push(frame,values[frame]&255,values[frame]>>8);
  }
  return Buffer.from(bytes).toString('base64');
}

const clips = {idle,walk,run,sprint,stop,jump:jumpTake(false),bound:jumpTake(true)};
const encoded = Object.fromEntries(Object.entries(clips).map(([key,rows])=>[key,encode(rows)]));
const source = 'export const cmu = '+JSON.stringify(encoded,null,2)+' as const;\n';
const destination = new URL('../src/character/cmu.ts',import.meta.url);
if (process.argv.includes('--check')) assert.equal(readFileSync(destination,'utf8').replaceAll('\r',''),source);
else writeFileSync(destination,source);
console.log('CMU 16',Object.keys(clips).join(', '),Buffer.byteLength(source),'bytes');
