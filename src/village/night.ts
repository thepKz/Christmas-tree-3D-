import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Partner } from '../net/sync';
import { Batch } from './batch';
import { hearth, type Site } from './layout';
import { haze, type Paints } from './materials';
import { joint, tabby, flock, fireside, perches, toboggan } from './nightProps';
import { sledPose } from './villagerMotion';

const { sin, cos, PI } = Math;
const { smoothstep } = THREE.MathUtils;

function landing() {
  let flying = false, landed = false;
  return (person?: {position: Partner['position']; anim?: string} | null) => {
    const motion = person?.anim;
    const air = motion==='jump' || motion==='air' || motion==='start';
    const touch = !air && (flying || (motion==='land' && !landed));
    flying = air;
    landed = motion==='land';
    if (!person || !touch) return false;
    const feet = person.position;
    return feet.y>6.4 && Math.abs(feet.x)<6.5 && Math.abs(feet.z+38)<7;
  };
}

export function night(ctx: Ctx, maps: Paints, sites: Site[], models: Map<string,THREE.Object3D>, riders: boolean) {
  const props = new Batch();
  const home = sites.find(site=>site.kind==='house_01')!;
  const sill = new THREE.Matrix4().makeTranslation(1.891,.826,2.696).premultiply(home.matrix);
  const ranges = [0];
  if (models.has(home.kind)) tabby(props,sill);
  ranges.push(props.indexCount);
  if (models.has('church')) flock(props);
  ranges.push(props.indexCount);
  if (riders) toboggan(props);
  ranges.push(props.indexCount);
  fireside(props);
  ranges.push(props.indexCount);
  const source = props.build();
  const indices = source.index!.array;
  const sections = Array.from({length:16},(_,mask)=>{
    const geometry = new THREE.BufferGeometry();
    for (const [key,value] of Object.entries(source.attributes)) geometry.setAttribute(key,value);
    const subset: number[] = [];
    for (let bit=0;bit<4;bit++) {
      if (!(mask & (1<<bit))) continue;
      for (let index=ranges[bit];index<ranges[bit+1];index++) subset.push(indices[index]);
    }
    return geometry.setIndex(subset);
  });
  const frames = Array.from({length:joint.robin+perches.length*2},()=>new THREE.Matrix4());
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime:maps.uTime, uReveal:maps.uReveal, hearth:{value:hearth}, frames:{value:frames}, grain:maps.timber },
    vertexShader: `
      uniform mat4 frames[${frames.length}];
      attribute vec4 paint;
      varying vec3 place, facing, base;
      varying float lit;
      void main() {
        int part = int(paint.w+.5);
        mat4 frame = frames[part];
        if (part>=${joint.robin} && part%2==1) frame[0].y *= sign(position.x);
        place = (frame*vec4(position,1.)).xyz;
        facing = normalize(mat3(frame)*normal);
        base = paint.rgb;
        lit = float(part==${joint.lamp});
        gl_Position = projectionMatrix*viewMatrix*vec4(place,1.);
      }`,
    fragmentShader: `
      uniform vec3 hearth;
      uniform sampler2D grain;
      uniform float uTime, uReveal;
      varying vec3 place, facing, base;
      varying float lit;
      ${haze}
      void main() {
        vec3 view = cameraPosition-place;
        vec3 face = normalize(facing);
        float key = dot(face,normalize(vec3(-.35,.75,.51)));
        float rim = pow(1.-abs(dot(normalize(view),face)),3.);
        vec3 lamp = hearth+vec3(0.,.4,0.)-place;
        vec3 warm = vec3(1.,.44,.15)*(.87+.13*sin(uTime*9.))*max(0.,dot(face,normalize(lamp)));
        vec3 shine = vec3(.17,.32,.51)*rim;
        vec3 light = mix(vec3(.44,.34,.46),vec3(1.04,.92,.91),smoothstep(-.26,.15,key));
        light += .21*key + warm*3.*(1.-smoothstep(.07,1.7,dot(lamp,lamp)));
        vec3 colour = mix(base*light + shine,base*(2.2+2.45*uReveal),lit);
        if (dot(lamp,lamp)<1. && lit<.5) {
          vec2 local = vec2(lamp.x-.57*lamp.z,lamp.y+.29*lamp.z);
          colour *= .64+1.16*texture2D(grain,local*1.4).r;
        }
        gl_FragColor = vec4(atmosphere(colour,length(view)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(sections[0],material);
  mesh.name = 'village/night';
  mesh.frustumCulled = false;
  const local = landing(), partner = landing();
  let startled = -100;
  function companion(event: Event) {
    const other = (event as CustomEvent<Partner | null>).detail;
    if (partner(other) && maps.uTime.value-startled>9) startled = maps.uTime.value;
  }
  ctx.bus.addEventListener('net:partner',companion);
  const pivot = new THREE.Matrix4(), rotation = new THREE.Euler();
  const neck = new THREE.Vector3(-.029,.238,.01).applyMatrix4(sill);
  const eye = new THREE.Vector3(-.029,.311,.01).applyMatrix4(sill);
  const hip = new THREE.Vector3(.135,.057,0).applyMatrix4(sill);
  function around(frame: THREE.Matrix4, center: THREE.Vector3) {
    frame.setPosition(center).multiply(pivot.makeTranslation(-center.x,-center.y,-center.z));
  }
  const clip = new THREE.Matrix4(), frustum = new THREE.Frustum();
  const bounds = new THREE.Sphere();
  const reach = ctx.quality.tier===1 ? 36 : 49;
  const belfry = new THREE.Vector3(-1.45,11,-34.2);
  const strand = new THREE.Vector3(30,1.53,-17.36);
  function visible(camera: THREE.Camera, center: THREE.Vector3, radius: number) {
    return camera.position.distanceToSquared(center)<(reach+radius)**2 && frustum.intersectsSphere(bounds.set(center,radius));
  }
  const sled = new THREE.Vector3();
  function update(camera: THREE.Camera) {
    const time = maps.uTime.value;
    const player = ctx.player?.active ? ctx.player : null;
    if (local(player) && time-startled>9) startled = time;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    sled.setFromMatrixPosition(sledPose(frames[joint.sled],time,player?.position));
    const mask = (visible(camera,neck,.55) ? 1 : 0) | (visible(camera,belfry,time-startled<9 ? 15 : 2) ? 2 : 0)
      | (riders && visible(camera,sled,2) && camera.position.distanceTo(sled)<reach ? 4 : 0)
      | (visible(camera,strand,6) ? 8 : 0);
    mesh.geometry = sections[mask];
    mesh.visible = mesh.geometry.index!.count>0;
    if (!mesh.visible) return;
    const head = frames[joint.head];
    around(head.makeRotationY(.35*sin(time*1.4)),neck);
    around(frames[joint.eyes].makeScale(1,1-.92*smoothstep(cos(time*1.69),.987,1),1),eye);
    frames[joint.eyes].premultiply(head);
    around(frames[joint.tail].makeRotationY(.19*sin(time*2.2)),hip);
    for (let index=0;index<perches.length;index++) {
      const step = time-startled-index*.065;
      const flight = THREE.MathUtils.clamp(step/8,0,1);
      const lift = sin(PI*flight), turn = flight*PI*2;
      const spread = smoothstep(step,0,.23)*(1-smoothstep(step,7.77,8));
      const body = frames[joint.robin+index*2];
      const yaw = -.99+index*.46+.28*sin(time*2.1+index);
      body.makeRotationFromEuler(rotation.set(-.26*spread*cos(turn),yaw*(1-spread)-turn-.85*spread,.24*spread,'YXZ'));
      body.setPosition(-1.45-(4.3+.43*index)*(1-cos(turn)),
        perches[index][1]+(5.8+.46*index)*lift+.15*spread*sin(step*19),
        -38+perches[index][0]+(3.9+.31*index)*sin(turn));
      const wings = frames[joint.robin+index*2+1];
      const scale = .458+.542*spread;
      wings.makeScale(scale,1,1).setPosition(0,-.006-.057*spread,0);
      wings.elements[1] = spread*(.57+.77*sin(32*step));
      wings.premultiply(body);
    }
  }
  return { mesh,update,cat:models.has(home.kind) ? neck : undefined, sled:riders ? sled : undefined, dispose() {
    ctx.bus.removeEventListener('net:partner',companion);
    for (const geometry of sections) if (geometry!==mesh.geometry) geometry.dispose();
  } };
}
