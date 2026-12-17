import * as THREE from 'three';
import type { Ctx, Tier } from '../types';
import { baked, Batch, coal, disposeMeshes } from './craft';
import type { Gleams } from './gleams';

function silhouette(tier: Tier) {
  const batch = new Batch(tier);
  const detail = [5,6,9][tier];
  batch.tube([[-.8,.5,0],[-.62,.12,0],[.38,.04,0],[.68,.36,0],[.84,.45,0]],.15,coal);
  batch.tube([[-.9,-.23,0],[.58,-.23,0],[.84,-.08,0],[.78,.02,0],[.71,-.03,0]],.038,coal);
  for (const east of [-.48,.37]) batch.rod([east,-.23,0],[east+.07,.12,0],.036,coal);
  batch.oval([.43,.42,.24],[-.36,.47,0],coal,detail);
  batch.oval([.25,.37,.16],[.21,.51,0],coal,detail);
  batch.oval([.16,.17,.16],[.26,.92,0],coal,detail);
  batch.rod([.3,1.02,0],[-.08,1.18,0],.175,coal,.02);
  batch.oval([.069,.069,.069],[-.08,1.18,0],coal,detail);
  batch.rod([.18,.72,0],[.57,.62,0],.069,coal);
  for (let deer = 0; deer < 4; deer++) {
    const east = 1.51+deer*1.3;
    const level = .39 + .13*deer + .12*Math.sin(deer*4);
    const stride = .29+.19*Math.cos(deer*4);
    batch.oval([.359,.148,.12],[east,level,0],coal,detail);
    batch.rod([east+.21,level,0],[east+.38,level+.35,0],.127,coal,.079);
    batch.oval([.16,.089,.1],[east+.438,level+.35,0],coal,detail);
    batch.rod([east-.29,level,0],[east-.46,level+.15,0],.06,coal,.015);
    for (const side of [-1,1]) {
      const elbow = east + side*(stride+.076);
      batch.rod([east+side*.19,level,0],[elbow,level-.177,0],.075,coal,.039);
      batch.rod([elbow,level-.177,0],[elbow+side*.145,level-.33,0],.038,coal,.026);
      batch.rod([east+side*.15,level,.05],[east+side*.3,level-.46,.04],.063,coal,.023);
      batch.rod([east+.37,level+.398,0],[east+.22+side*.133,level+.671,0],.031,coal,.014);
      batch.rod([east+.29,level+.503,0],[east+.24+side*.21,level+.58,0],.021,coal,.011);
    }
    batch.tube([[east-1.25,level+.06,0],[east-.61,level-.13,0],[east+.3,level+.12,0]],.018,coal,6);
  }
  return batch.finish().center();
}

export function midnight(ctx: Ctx, asset?: THREE.Group) {
  const { tier } = ctx.quality;
  const shape = asset ? baked(asset,ctx).geometry.center() : silhouette(tier);
  if (asset) disposeMeshes(asset);
  shape.computeBoundingBox();
  const size = shape.boundingBox!.getSize(new THREE.Vector3());
  if (size.z > size.x) shape.rotateY(Math.PI/2);
  const shade = new THREE.MeshBasicMaterial({ color: '#060919', fog:false, transparent:true, depthWrite:false, side:THREE.DoubleSide });
  shade.forceSinglePass = true;
  const sleigh = new THREE.Mesh(shape,shade);
  sleigh.name = 'Chuyến xe qua trăng';
  sleigh.visible = false;
  const moon = new THREE.Vector3(ctx.camera.aspect < .8 ? -.114 : -.258,.25,-1).normalize();
  let radius = .033;
  ctx.scene.traverse(child => {
    if (!(child instanceof THREE.Mesh) || !(child.material instanceof THREE.ShaderMaterial)) return;
    const ray = child.material.uniforms.moonDirection?.value;
    if (ray instanceof THREE.Vector3) {
      moon.copy(ray).normalize();
      radius = child.material.uniforms.moonRadius?.value ?? radius;
    }
  });
  const east = new THREE.Vector3().crossVectors(moon,THREE.Object3D.DEFAULT_UP).normalize();
  const up = new THREE.Vector3().crossVectors(east,moon);
  const distance = 88;
  const span = distance*radius*1.32;
  sleigh.scale.setScalar(span/Math.max(size.x,size.z));
  sleigh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east,up,moon.clone().negate()));
  const point = new THREE.Vector3();
  let reveal = -1;
  let nextMeteor = 0;
  let meteor = -Infinity;
  const dust = [12,21,34][tier];
  function update(fx: Gleams) {
    const now = ctx.uniforms.uTime.value;
    if (ctx.uniforms.uReveal.value < .999) {
      reveal = -1;
      sleigh.visible = false;
      return;
    }
    if (reveal < 0) {
      reveal = now;
      nextMeteor = now+48;
    }
    const elapsed = now-reveal-21;
    const progress = (elapsed%90)/6;
    sleigh.visible = elapsed >= 0 && progress <= 1;
    if (sleigh.visible) {
      const across = progress-.5;
      sleigh.position.copy(ctx.camera.position).addScaledVector(moon,distance)
        .addScaledVector(east,across*span*5).addScaledVector(up,span*(.05-1.2*across*across+.022*Math.sin(elapsed*6)));
      shade.opacity = THREE.MathUtils.smoothstep(progress,0,.15)*(1-THREE.MathUtils.smoothstep(progress,.82,1));
      for (let index = 0; index < dust; index++) {
        const age = (index/dust+elapsed*.66)%1;
        point.copy(sleigh.position).addScaledVector(east,-span*(.47+age*1.6))
          .addScaledVector(up,span*(-.063-.18*age*age+.077*Math.sin(index*147+elapsed)));
        fx.glint(point,span*(.06+.15*Math.abs(Math.cos(index*11+now*4))),shade.opacity*(1-age)*2.8);
      }
    }
    if (now >= nextMeteor) {
      meteor = now;
      nextMeteor = now + 45 + Math.random()*25;
    }
    const age = now-meteor;
    if (age < .91) {
      const half = distance*Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov/2));
      const width = Math.min(half*ctx.camera.aspect,half*1.3);
      const angle = Math.atan2(-.29*half,.67*width);
      const segments = [8,14,22][tier];
      for (let index = 0; index < segments; index++) {
        const tail = index/segments;
        const travel = (age-.26*tail)/.65;
        if (travel < 0 || travel > 1) continue;
        point.set(width*(-.83+.67*travel),half*(.887-.29*travel),-distance)
          .applyQuaternion(ctx.camera.quaternion).add(ctx.camera.position);
        const brightness = Math.sin(travel*Math.PI)*(1-tail);
        fx.streak(point,width*.89/segments,half*.011*(1-.7*tail),angle,brightness*2.61);
        if (index === 0) fx.glint(point,half*.14,brightness*4);
      }
    }
  }
  return { sleigh, update };
}
