import * as THREE from 'three';
import type { Ctx } from '../types';
import { pond } from '../village/layout';
import { heading, moonFrame } from './route';
import { passenger, skaters } from './passengers';
import { silk } from './silk';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const { sin, cos, PI } = Math;
const vertical = new THREE.Vector3(0,1,0);
export const rideSeconds = 76;

function itinerary(home: THREE.Vector3) {
  const stops = [
    [-7.05,1.5,3.4],[-7,5.7,-.5],[-4,8.45,-5.5],[2.5,8.75,-6.3],
    [6.6,8.2,-1],[4.4,9,5],[-2.2,10,6.35],[-8,11,1],[-10,12,-11],
    [-9,13,-25],[-8,13,-34],[-2,14,-44],[12,14,-39],[24,11,-26],
    [30,7.2,-16.7],[pond.x,4,pond.y],[31,5,-5],[38,11,-4],
    [40,18,-13],[33,25,-21],[24,29,-26],[16,32,-35],
    [12,35,-44],[3,37,-49],[-8,40,-44],[-12,36,-36],[-8,32,-27],
    [1,31,-23],[11,34,-26],[16,34,-33],[11,31,-38],
    [2,26,-29],[-4,20,-11],[-5,15,6],[-8,11,13],[-10,7,11],[-7.35,2.5,7.6],
  ];
  return new THREE.CatmullRomCurve3([home,...stops.map(point => new THREE.Vector3(...point)),home]);
}

export function ride(ctx: Ctx, wagon: THREE.Group, home: THREE.Vector3, her: THREE.Object3D, him: THREE.Object3D) {
  const { camera, scene } = ctx;
  const path = itinerary(home);
  const pair = [passenger(her,wagon,-1),passenger(him,wagon,1)];
  const distractions = ['Portrait focus','Xe tuyết','Bụi vàng'].map(name => scene.getObjectByName(name))
    .filter((node): node is THREE.Object3D => !!node).map(node => ({node, visible:node.visible}));
  const rink = skaters(scene);
  const curtain = silk(ctx);
  wagon.parent!.add(curtain);
  const { moon, radius, east, up } = moonFrame(ctx);
  const parked = new THREE.Quaternion().setFromAxisAngle(vertical,heading);
  const saved = { eye:camera.position.clone(), aim:camera.quaternion.clone(), fov:camera.fov, zoom:camera.zoom };
  const ahead = new THREE.Vector3(), across = new THREE.Vector3(), offset = new THREE.Vector3();
  const target = new THREE.Vector3(), eye = new THREE.Vector3(), focus = new THREE.Vector3();
  let age = 0, fov = 46;
  function frame() {
    camera.fov = fov;
    camera.zoom = 1;
    camera.position.copy(eye);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function move(seconds: number) {
    age = clamp(seconds,0,rideSeconds);
    const remaining = rideSeconds-age;
    const flying = smoothstep(age,0,3)*smoothstep(remaining,0,3);
    const progress = age < 3 ? age*smoothstep(age,0,3) : remaining < 3 ? rideSeconds-remaining*smoothstep(remaining,0,3) : age;
    const fraction = progress/rideSeconds;
    path.getPoint(fraction,wagon.position);
    path.getTangent(fraction,ahead);
    const portrait = smoothstep(age,34.5,36)*(1-smoothstep(age,40,43));
    ahead.y = clamp(ahead.y,-.23,lerp(.32,.064,portrait));
    ahead.normalize();
    wagon.lookAt(target.copy(wagon.position).add(ahead));
    wagon.quaternion.slerp(parked,1-flying);
    wagon.rotateZ(.065*sin(age*.78)*flying);
    ahead.set(0,0,1).applyQuaternion(wagon.quaternion);
    across.crossVectors(vertical,ahead).normalize();
    const narrow = clamp(1.6/camera.aspect,1,2.9);
    const wide = smoothstep(age,1,5)*(1-smoothstep(age,70,75));
    fov = 42+wide*6;
    focus.copy(wagon.position).addScaledVector(ahead,lerp(.1,2,wide));
    focus.y += lerp(1.34,1.03,wide);
    if (age < 17) {
      offset.copy(across).multiplyScalar(lerp(.23,8.75,wide)).addScaledVector(ahead,1.44);
      offset.y = .43+wide*(1.22+.85*sin(age*.61))+.92*sin(wide*PI);
      focus.y += .36*smoothstep(age,1,3)*(1-smoothstep(age,4,6));
    } else if (age < 36) {
      const lake = smoothstep(age,23,30);
      const glance = smoothstep(age,29,32)*(1-smoothstep(age,32.8,34.8));
      const angle = lerp(-.39,PI-.12,smoothstep(age,17,30));
      offset.set(-9.8*cos(angle),lerp(4.5,3.6,lake),-9.8*sin(angle));
      focus.lerp(target.set(pond.x,.9,pond.y),glance*.51);
    } else if (age < 61) {
      const drawBack = smoothstep(age,39,46);
      const orbit = smoothstep(age,44,60)*2*PI;
      const distance = lerp(1.64,17,drawBack);
      const ring = distance*radius*2.08*drawBack;
      fov = lerp(40,34,drawBack);
      focus.copy(wagon.position).addScaledVector(ahead,.08+2.05*drawBack);
      focus.y += lerp(1.33,1.08,drawBack);
      const arc = lerp(.15,-.12,smoothstep(age,36,39))+1.88*smoothstep(age,39,42);
      offset.copy(across).multiplyScalar(sin(arc)).addScaledVector(ahead,cos(arc));
      offset.y = lerp(.31,.06,drawBack);
      offset.lerp(target.copy(moon).negate(),smoothstep(age,41,46));
      offset.normalize().multiplyScalar(distance);
      focus.addScaledVector(east,-ring*cos(orbit)).addScaledVector(up,-ring*sin(orbit));
    } else {
      const turn = smoothstep(age,64,72);
      const angle = lerp(-2.67,2.65-2*PI,turn);
      offset.set(-10*cos(angle),lerp(9,.7,turn),10*sin(angle));
      offset.lerp(target.set(2.68,.34,-2.48),1-wide);
    }
    const stretch = lerp(1,narrow,.83);
    eye.copy(focus).addScaledVector(offset,stretch);
    if (age >= 17 && age < 36 && eye.x > 40) {
      eye.y += (eye.x-40)*.95;
      eye.x = 40;
    }
    curtain.visible = age > 36 && age < 62;
    curtain.material.uniforms.opacity.value = smoothstep(age,36,40)*(1-smoothstep(age,57,62));
    rink?.wave(ctx.uniforms.uTime.value,smoothstep(age,28,30)*(1-smoothstep(age,34,36)));
    frame();
  }
  const previous = scene.onBeforeRender, after = scene.onAfterRender;
  const board: typeof previous = function (...args) {
    previous.apply(scene,args);
    if (args[2] !== camera) return;
    for (const item of distractions) {
      item.visible = item.node.visible;
      item.node.visible = false;
    }
    frame();
    for (const rider of pair) rider.show(age);
  };
  const release: typeof after = function (...args) {
    if (args[2] === camera) {
      for (const item of distractions) item.node.visible = item.visible;
      for (const rider of pair) rider.restore();
    }
    after.apply(scene,args);
  };
  scene.onBeforeRender = board;
  scene.onAfterRender = release;
  return { move,
    dispose() {
      if (scene.onBeforeRender === board) scene.onBeforeRender = previous;
      if (scene.onAfterRender === release) scene.onAfterRender = after;
      for (const rider of pair) rider.dispose();
      rink?.dispose();
      curtain.removeFromParent();
      curtain.geometry.dispose();
      curtain.material.dispose();
      if (!ctx.player?.active) return;
      camera.position.copy(saved.eye);
      camera.quaternion.copy(saved.aim);
      camera.fov = saved.fov;
      camera.zoom = saved.zoom;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    },
  };
}
