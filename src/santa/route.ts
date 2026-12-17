import * as THREE from 'three';
import type { Ctx } from '../types';

const { smoothstep, lerp } = THREE.MathUtils;
const vertical = new THREE.Vector3(0,1,0);
export const heading = Math.PI/4;
export const duration = 18;

export function route(ctx: Ctx, home: THREE.Vector3, coach: THREE.Group, eclipse: { value: number }) {
  const moon = new THREE.Vector3(ctx.camera.aspect < .8 ? -.244 : -.114,.193,-1).normalize();
  let radius = .07;
  ctx.scene.traverse(object => {
    if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.ShaderMaterial)) return;
    const uniforms = object.material.uniforms;
    if (uniforms.moonDirection?.value instanceof THREE.Vector3 && uniforms.moonRadius) {
      moon.copy(uniforms.moonDirection.value).normalize();
      radius = uniforms.moonRadius.value;
    }
  });
  const east = new THREE.Vector3().crossVectors(moon,vertical).normalize();
  const up = new THREE.Vector3().crossVectors(east,moon);
  const orbit = new THREE.CatmullRomCurve3([home, new THREE.Vector3(-10,4.8,11.4),
    new THREE.Vector3(-4,6.1,8.7), new THREE.Vector3(6.8,5.1,5.6),new THREE.Vector3(8.9,6,-3.3),
    new THREE.Vector3(1,7.4,-8.7),new THREE.Vector3(-8.4,8.1,-4.4),new THREE.Vector3(-8.2,8.9,4.4),
    new THREE.Vector3(-15,10,-4),new THREE.Vector3(-22,12,-19),new THREE.Vector3(-28,13,-33)]);
  const base = new THREE.Vector3(), direction = new THREE.Vector3(), goal = new THREE.Vector3();
  const attitude = new THREE.Quaternion(), takeoff = new THREE.Quaternion().setFromAxisAngle(vertical,heading);
  const crossing = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(moon,up,east));
  const distance = 69;
  return (elapsed: number) => {
    const travel = Math.min(1,Math.max(0,(elapsed-.92)/10));
    orbit.getPointAt(travel,base);
    orbit.getTangentAt(travel,direction);
    coach.position.copy(base);
    coach.lookAt(goal.copy(base).add(direction));
    attitude.copy(coach.quaternion);
    coach.quaternion.slerpQuaternions(takeoff,attitude,smoothstep(elapsed,.92,1.85));
    coach.rotateZ(.13*Math.sin(travel*4*Math.PI)*smoothstep(elapsed,2,4));
    const join = smoothstep(elapsed,8.7,11.35);
    const progress = (elapsed-13.7)/2.5;
    goal.copy(ctx.camera.position).addScaledVector(moon,distance)
      .addScaledVector(east,progress*distance*radius*3.35 - 2.15)
      .addScaledVector(up,-.94 + .58*Math.sin(progress*2.8));
    coach.position.lerp(goal,join);
    coach.quaternion.slerp(crossing,join);
    coach.scale.setScalar(lerp(1,.001,smoothstep(elapsed,16.3,duration)));
    eclipse.value = join;
  };
}
