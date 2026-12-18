import * as THREE from 'three';
import { enamel as packTrain } from '../render/enamel';
import { BASE_RADIUS } from '../tree/profile';
import type { Ctx, Tier } from '../types';
import { amber, baked, Batch, berry, brass, cedar, coal, disposeMeshes, tau, type Paint } from './craft';
import type { Gleams } from './gleams';

const radius = 1.8;
const railwayScale = BASE_RADIUS * .75 / radius;
const railTop = .037;
const wheelRadius = .046;
const enamel: Paint = { color: '#164e45', rough: .27, metal: .24 };

function track(tier: Tier) {
  const batch = new Batch(tier);
  const ties = [74, 93, 108][tier];
  for (let index = 0; index < ties; index++) {
    const angle = tau * index / ties;
    const tie = new THREE.BoxGeometry(.055, .022, .219).translate(0, .009, radius).rotateY(angle);
    batch.add(tie, cedar);
    if (tier === 2) for (const side of [-1, 1]) {
      batch.add(new THREE.BoxGeometry(.026,.007,.037).translate(0,.022,radius+side*.067).rotateY(angle), coal);
    }
  }
  for (const side of [-1, 1]) {
    const rail = new THREE.TorusGeometry(radius + side*.067, .01, 6, ties*2).rotateX(Math.PI/2);
    batch.add(rail, brass, 0, railTop-.01, 0);
  }
  return batch.finish();
}

function wheels(tier: Tier) {
  const batch = new Batch(tier);
  batch.add(new THREE.TorusGeometry(.039, .007, 5, batch.sides), coal);
  batch.add(new THREE.TorusGeometry(.034, .0025, 4, batch.sides), brass, 0, 0, .005);
  for (let index = 0; index < 4; index++) {
    batch.add(new THREE.BoxGeometry(.074,.007,.007).rotateZ(index*tau/8), berry);
  }
  batch.rod([0,0,-.006],[0,0,.01],.012,brass,.01,8);
  batch.rod([.019,0,0],[.019,0,.012],.006,brass);
  return batch.finish();
}

function carriage(tier: Tier, index: number) {
  const batch = new Batch(tier);
  const length = index ? .322 : .455;
  batch.box([length,.041,.128],[0,.08,0],coal,.007);
  batch.box([length,.013,.169],[0,.103,0],brass);
  batch.rod([-length/2-.066,.067,0],[-length/2,.067,0],.01,brass);
  if (index) {
    const side = index === 1 ? berry : enamel;
    batch.box([length-.01,.064,.156],[0,.139,0],side,.009);
    batch.box([length,.008,.163],[0,.17,0],brass);
    for (const face of [-1,1]) for (const east of [-.13,0,.13]) {
      batch.box([.009,.062,.006],[east,.136,face*.078],brass);
    }
    for (const sign of [-1,1]) {
      const east = sign*.071;
      const height = (sign < 0 ? .117 : .082) + index*.016;
      const wrap: Paint = sign < 0 ? { color: '#fff3cf', tile: 'silk' } : { color: '#ffdfac', tile: 'scarf' };
      batch.box([.128,height,.133],[east,.169+height/2,0],wrap,.005);
      batch.box([.022,height+.004,.137],[east,.17+height/2,0],brass);
      batch.box([.131,.019,.136],[east,.163+height,0],brass);
      for (const loop of [-1,1]) {
        batch.tube([[east,.17+height,0],[east+loop*.036,.199+height,.01],
          [east+loop*.038,.178+height,.019],[east,.17+height,0]],.005,brass,6);
      }
    }
  } else {
    batch.rod([-.081,.191,0],[.189,.191,0],.078,berry,.078,batch.sides);
    for (const east of [-.041,.043,.139,.186]) {
      batch.rod([east,.191,0],[east+.009,.191,0],.081,brass,.081,batch.sides);
    }
    batch.rod([.196,.191,0],[.205,.191,0],.067,coal,.061,batch.sides);
    batch.rod([.205,.191,0],[.221,.191,0],.029,brass,.024,batch.sides);
    batch.oval([.012,.022,.022],[.22,.191,0],amber,8);
    batch.rod([.128,.259,0],[.128,.32,0],.026,coal,.029,batch.sides);
    batch.rod([.128,.32,0],[.128,.368,0],.028,coal,.051,batch.sides);
    batch.rod([.128,.36,0],[.128,.372,0],.054,brass,.054,batch.sides);
    batch.rod([.128,.372,0],[.128,.374,0],.044,coal,.044,batch.sides);
    batch.oval([.04,.046,.04],[.003,.271,0],brass);
    batch.box([.152,.075,.17],[-.139,.146,0],enamel,.008);
    batch.box([.131,.114,.132],[-.139,.239,0],{...amber,light:2.7});
    for (const side of [-1,1]) {
      for (const east of [-.208,-.139,-.07]) {
        batch.box([.017,.122,.013],[east,.239,side*.073],berry);
      }
      for (const height of [.178,.291]) batch.box([.161,.012,.017],[-.139,height,side*.074],brass);
      batch.tube([[-.078,.23,side*.079],[.066,.23,side*.082],[.164,.223,side*.078],[.171,.182,side*.073]],.004,brass);
      if (tier) for (let stud = 0; stud < 8; stud++) {
        batch.oval([.004,.004,.004],[-.2+.053*stud,.102,side*.085],amber,5);
      }
    }
    for (const layer of [0,1]) {
      const roof = new THREE.CylinderGeometry(.147,.147,.193,batch.sides,1,true,-.78,1.56);
      batch.add(roof.rotateX(-Math.PI/2).rotateY(Math.PI/2), layer ? coal : brass, -.14, .185+layer*.007, 0);
    }
    for (let blade = -3; blade <= 3; blade++) {
      batch.rod([.212,.084,.021*blade],[.269,.024,.029*blade],.005,berry);
    }
    batch.box([.019,.014,.189],[.269,.024,0],brass);
  }
  return batch.finish();
}

function onTap(ctx: Ctx, targets: THREE.Mesh[], whistle: () => void) {
  const { canvas, interactive, camera, uniforms } = ctx;
  const ray = new THREE.Raycaster();
  const start = new THREE.Vector2(), pointer = new THREE.Vector2();
  let pressed = -1;
  interactive.push(...targets);
  const controller = new AbortController();
  const { signal } = controller;
  canvas.addEventListener('pointerdown', event => {
    pressed = event.isPrimary && event.button === 0 ? event.pointerId : -1;
    start.set(event.clientX, event.clientY);
  }, { signal });
  const dragged = (event: PointerEvent) => pointer.set(event.clientX,event.clientY).distanceToSquared(start) > 64;
  canvas.addEventListener('pointermove', event => { if (dragged(event)) pressed = -1; }, { signal });
  canvas.addEventListener('pointercancel', () => { pressed = -1; }, { signal });
  canvas.addEventListener('pointerup', event => {
    if (event.pointerId !== pressed) return;
    pressed = -1;
    if (dragged(event) || uniforms.uReveal.value < .999) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set(2*(event.clientX-bounds.left)/bounds.width-1, 1-2*(event.clientY-bounds.top)/bounds.height);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(interactive, false)[0];
    if (!hit || !targets.includes(hit.object as THREE.Mesh)) return;
    if (hit.point.x*camera.position.x + hit.point.z*camera.position.z < 0) return;
    whistle();
  }, { signal });
  return () => {
    controller.abort();
    for (const target of targets) {
      const index = interactive.indexOf(target);
      if (index >= 0) interactive.splice(index,1);
    }
  };
}

export function railway(ctx: Ctx, material: THREE.Material, asset?: THREE.Group) {
  const { tier } = ctx.quality;
  const group = new THREE.Group();
  group.scale.setScalar(railwayScale);
  const pieces = ['track','engine','wagon_1','wagon_2'].map(name => asset?.getObjectByName(name));
  const imported = pieces.every(piece => piece && !new THREE.Box3().setFromObject(piece).isEmpty());
  const gauge = imported ? .83 : 1;
  const scale = imported ? radius * gauge / 1.15 : 1;
  const rails = imported ? baked(pieces[0]!,ctx) : new THREE.Mesh(track(tier),material);
  rails.geometry.scale(scale,scale,scale);
  if (imported) {
    const positions = rails.geometry.attributes.position;
    const outward = radius * (1-gauge);
    for (let index = 0; index < positions.count; index++) {
      const east = positions.getX(index), south = positions.getZ(index);
      const factor = 1 + outward / Math.hypot(east,south);
      positions.setXYZ(index,east*factor,positions.getY(index),south*factor);
    }
    rails.geometry.computeBoundingBox();
    rails.geometry.computeBoundingSphere();
  }
  rails.name = 'Đường ray';
  group.add(rails);
  const cars = ['Đầu tàu','Toa quà 1','Toa quà 2'].map((name,index) => {
    const node = pieces[index+1];
    const car = imported && node ? baked(node,ctx,node.matrixWorld.clone().invert()) :
      new THREE.Mesh(carriage(tier,index),material);
    car.geometry.scale(scale,scale,scale);
    car.geometry.computeBoundingBox();
    car.name = name;
    group.add(car);
    return car;
  });
  if (asset && !imported) disposeMeshes(asset);
  if (imported) group.add(packTrain([rails, ...cars]));
  const lengths = cars.map(car => car.geometry.boundingBox!.getSize(new THREE.Vector3()));
  const offset = [0];
  for (let index = 1; index < cars.length; index++) {
    const initial = pieces[index+1]?.position;
    const spacing = index === 1 ? .444 : .369;
    offset.push(imported && initial ? -Math.atan2(initial.x,initial.z)*gauge : offset[index-1]+spacing/radius);
  }
  const wheelSet = imported ? null : new THREE.InstancedMesh(wheels(tier), material, 14);
  let rods: THREE.Mesh | undefined;
  if (wheelSet) {
    wheelSet.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius + .45);
    group.add(wheelSet);
    const linkage = new Batch(tier);
    for (const side of [-1,1]) linkage.box([.303,.012,.01],[0,0,side*.082],brass,.003);
    rods = new THREE.Mesh(linkage.finish(),material);
    cars[0].add(rods);
  }
  let syncTrain: (() => void) | undefined;
  if (rods && ctx.renderer.extensions.has('WEBGL_multi_draw')) {
    const linkage = rods;
    const parts = [rails, ...cars, linkage];
    const axles = tier === 0 ? wheelSet : null;
    const shapes = axles ? [...parts, axles] : parts;
    const batch = new THREE.BatchedMesh(parts.length + (axles?.count ?? 0),
      shapes.reduce((total, mesh) => total + mesh.geometry.attributes.position.count, 0),
      shapes.reduce((total, mesh) => total + mesh.geometry.index!.count, 0), material);
    batch.sortObjects = batch.perObjectFrustumCulled = false;
    batch.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius + .55);
    const slots = parts.map(part => {
      part.visible = false;
      return batch.addInstance(batch.addGeometry(part.geometry));
    });
    const wheels: number[] = [];
    if (axles) {
      const geometry = batch.addGeometry(axles.geometry);
      for (let index = 0; index < axles.count; index++) wheels.push(batch.addInstance(geometry));
      axles.visible = false;
    }
    group.add(batch);
    const transform = new THREE.Matrix4();
    syncTrain = () => {
      if (axles) for (let index = 0; index < wheels.length; index++) {
        axles.getMatrixAt(index,transform);
        batch.setMatrixAt(wheels[index],transform);
      }
      for (let index = 0; index < cars.length; index++) batch.setMatrixAt(slots[index+1],cars[index].matrix);
      linkage.updateMatrix();
      batch.setMatrixAt(slots[parts.length-1],transform.multiplyMatrices(cars[0].matrix,linkage.matrix));
    };
  }
  const speed = tau/24;
  let angle = -.27;
  let tapped = -Infinity;
  const dispose = onTap(ctx,cars,() => {
    const now = ctx.uniforms.uTime.value;
    if (now-tapped < .55) return;
    tapped = now;
    ctx.emit('sound:sfx',{ name: 'train' });
  });
  const frame = new THREE.Object3D();
  const point = new THREE.Vector3();
  const chimney = new THREE.Vector3(.128,.374,0);
  if (imported) {
    const bounds = cars[0].geometry.boundingBox!;
    const stack = new THREE.Box3();
    const positions = cars[0].geometry.attributes.position;
    for (let index = 0; index < positions.count; index++) {
      point.fromBufferAttribute(positions,index);
      if (point.x > 0 && point.y > bounds.max.y*.87) stack.expandByPoint(point);
    }
    if (!stack.isEmpty()) stack.getCenter(chimney).setY(stack.max.y);
  }
  const lamp = imported ? new THREE.Vector3(lengths[0].x*.43,lengths[0].y*.595,0) : new THREE.Vector3(.23,.191,0);
  const level = imported ? rails.geometry.boundingBox!.max.y : railTop;
  const steam = Array.from({length:[4,6,8][tier]}, () => ({ origin:new THREE.Vector3(), start:-Infinity }));
  const axles = [[-.146,0,.146],[-.099,.099],[-.099,.099]];
  const sides = [-1,1];
  let strokes = 0;
  let puff = 0;
  function update(dt: number, fx: Gleams) {
    const now = ctx.uniforms.uTime.value;
    const elapsed = now-tapped;
    const braking = THREE.MathUtils.smoothstep(elapsed,0,.28) * (1-THREE.MathUtils.smoothstep(elapsed,.9,3.4));
    const travel = dt * speed * (1-.84*braking);
    angle += travel;
    const roll = -angle*radius/wheelRadius;
    let wheel = 0;
    for (let index = 0; index < cars.length; index++) {
      const car = cars[index];
      const heading = angle-offset[index];
      car.position.set(radius*Math.sin(heading),level,radius*Math.cos(heading));
      car.rotation.y = heading;
      car.updateMatrix();
      if (wheelSet) for (const axle of axles[index]) {
        for (const sign of sides) {
          frame.position.set(axle,wheelRadius,sign*.067);
          frame.rotation.set(0,sign < 0 ? Math.PI : 0,roll*sign+(sign<0 ? Math.PI : 0));
          frame.updateMatrix();
          wheelSet.setMatrixAt(wheel++,frame.matrix.premultiply(car.matrix));
        }
      }
      point.copy(car.position).multiplyScalar(railwayScale).setY(.007);
      fx.shadow(point,lengths[index].x*1.4*railwayScale,.33*railwayScale*gauge,heading);
    }
    if (wheelSet) wheelSet.instanceMatrix.needsUpdate = true;
    rods?.position.set(.019*Math.cos(roll),wheelRadius+.019*Math.sin(roll),0);
    syncTrain?.();
    fx.halo(point.copy(lamp).applyMatrix4(cars[0].matrix).multiplyScalar(railwayScale),.32*railwayScale,1.04);
    fx.pool(point.set(lamp.x+.17,-level+.009,0).applyMatrix4(cars[0].matrix).multiplyScalar(railwayScale),.6*railwayScale,.26);
    strokes += travel*radius/(Math.PI*wheelRadius*gauge);
    if (strokes >= 1 || (elapsed < .5 && strokes > .26)) {
      strokes %= 1;
      if (elapsed < .5) strokes = 0;
      const next = steam[puff++ % steam.length];
      next.start = now;
      next.origin.copy(chimney).applyMatrix4(cars[0].matrix).multiplyScalar(railwayScale);
    }
    for (const cloud of steam) {
      const age = (now-cloud.start)/1.44;
      if (age >= 1) continue;
      point.copy(cloud.origin);
      point.y += age*.47;
      point.x += age*(.17*ctx.uniforms.uWind.value + .067*Math.sin(now*4+age));
      point.z += age*.051*Math.cos(cloud.start*8);
      fx.cloud(point,(.077+age*.31)*railwayScale,(1-age)**2);
      point.x += .054*Math.cos(cloud.start*77);
      point.y += .034;
      fx.glint(point,.05+.035*Math.sin(now*10+cloud.start),1.42*(1-age));
    }
  }
  return { group, update, dispose };
}
