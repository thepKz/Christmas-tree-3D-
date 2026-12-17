import * as THREE from 'three';
import { enamel } from '../render/enamel';
import { BASE_RADIUS } from '../tree/profile';
import type { Ctx, Tier } from '../types';
import { amber, baked, Batch, berry, brass, cedar, snow, tau, type Paint, type Point } from './craft';
import type { Gleams } from './gleams';
import { sign, snowman } from './welcome';

const poleHeight = 1.29;
const sway = (level: number) => THREE.MathUtils.smoothstep(level,.08,1.05) * level;

function star(batch: Batch, center: Point, width: number, paper: boolean) {
  const edge: Paint = { ...brass,light:paper ? .72 : 3.6,sway:paper ? sway : undefined };
  const leaf: Paint = paper ? { color:'#fff7bc',tile:'silk',light:3.19,sway } : amber;
  const [east,level,south] = center;
  const outer = Array.from({length:10},(_,index): Point => {
    const radius = index%2 ? width*.451 : width;
    return [east+radius*Math.sin(index*tau/10),level+radius*Math.cos(index*tau/10),south];
  });
  for (const side of [-1,1]) {
    const hub: Point = [east,level,south+side*width*.29];
    for (let index = 0; index < 10; index++) {
      const start = outer[index], end = outer[(index+1)%10];
      const panel = new THREE.BufferGeometry();
      panel.setAttribute('position', new THREE.Float32BufferAttribute([...hub,...start,...end],3));
      panel.setAttribute('uv', new THREE.Float32BufferAttribute([.5,.13,.394,index%2 ? .58 : .86,.606,index%2 ? .86 : .58],2));
      panel.setIndex(side === 1 ? [0,2,1] : [0,1,2]);
      batch.add(panel,leaf);
      if (side > 0) batch.rod(start,end,width*.031,edge,undefined,5);
      if (index%2 === 0) batch.rod(hub,start,width*.019,edge,undefined,4);
      if (side > 0 && index%2 === 0 && batch.tier) {
        batch.oval([.012,.012,.012],start,{ ...amber,sway:paper ? sway : undefined },5);
      }
    }
    batch.oval([width*.105,width*.105,width*.068],hub,{ ...amber,sway:paper ? sway : undefined },8);
  }
}

function lantern(tier: Tier) {
  const batch = new Batch(tier);
  const bamboo: Paint = { ...cedar,sway };
  batch.rod([0,-.055,0],[0,poleHeight,.001],.025,bamboo,.017,8);
  for (let joint = 0; joint < 6; joint++) {
    const level = joint*.183+.12;
    batch.rod([0,level,0],[0,level+.021,0],.027,{...brass,sway},.028,8);
  }
  star(batch,[0,poleHeight,.046],.294,true);
  for (const side of [-1,1]) {
    const tassel = side*.174;
    batch.rod([tassel,1.057,.046],[tassel,.97,.046],.005,{...brass,sway});
    batch.oval([.019,.025,.019],[tassel,.964,.046],{...amber,sway},6);
    for (const thread of [-1,0,1]) {
      batch.rod([tassel,.953,.046],[tassel+thread*.023,.844+thread*.014,.046],.006,{...berry,sway},.012,4);
    }
  }
  return batch.finish();
}

function creche(tier: Tier) {
  const batch = new Batch(tier);
  batch.oval([1.63,.25,.87],[0,.025,0],snow,14);
  batch.box([2.08,1.51,.47],[0,.911,-.151],{color:'#493235'},.122);
  const relief = new THREE.PlaneGeometry(2.09,1.735,14,12);
  const { position, uv } = relief.attributes;
  for (let index = 0; index < position.count; index++) {
    const east = position.getX(index), level = position.getY(index);
    position.setXYZ(index,east*(1-.42*Math.max(0,level)**2),level,.092+.15*east**2);
    uv.setY(index,.027+.971*uv.getY(index));
  }
  relief.computeVertexNormals();
  batch.add(relief,{color:'#fff7d9',tile:'bethlehem',light:1.22},0,1.047);
  const stones = [19,26,32][tier];
  for (let index = 0; index <= stones; index++) {
    const angle = Math.PI*index/stones;
    const east = Math.cos(angle)*1.243;
    const level = Math.sin(angle)*1.773+.112;
    const width = .29+.079*Math.cos(index*71);
    const rock = new THREE.DodecahedronGeometry(1,tier === 2 ? 1 : 0);
    rock.rotateX(index*5.3).rotateZ(index*.38).scale(width,.325,.49);
    const stone = rock.attributes.position;
    for (let vertex = 0; vertex < stone.count; vertex++) {
      const fold = Math.sin(43*stone.getX(vertex)+21*stone.getY(vertex)+index);
      stone.setZ(vertex,stone.getZ(vertex)+.071*fold);
    }
    rock.computeVertexNormals();
    batch.add(rock, {color:['#716579','#53627b','#a398a6','#65566e'][index%4],rough:.94},east,level,.14);
    if (index%2 || level>1.63) batch.oval([width*.93,.129,.4],[east,level+.232,.141],snow,8);
    if (index%2 === 0) batch.oval([.034,.037,.038],[east*.92,level,.613],amber,6);
    if (tier && level > 1.46) {
      const tip = level+.006+.061*Math.sin(index);
      batch.rod([east,level+.23,.495],[east,tip,.522],.026,{color:'#cbecff',rough:.19},.002,5);
    }
  }
  for (const side of [-1,1]) for (let index = 0; index < 3; index++) {
    const east = (.694+index*.173)*side;
    const level = .36+.086*Math.cos(index*5+side);
    batch.rod([east,.174,.584],[east,level,.584],.045,{color:'#ffe7bf'},.045,8);
    batch.oval([.024,.048,.024],[east,level+.05,.584],amber,7);
  }
  star(batch,[0,2.242,.29],.343,false);
  return batch.finish();
}

function ground(ctx: Ctx) {
  const surfaces: THREE.Mesh[] = [];
  const threshold = new THREE.Vector2(ctx.camera.aspect < .8 ? 5.5 : 8.6,-20);
  ctx.scene.traverse(child => {
    if (!(child instanceof THREE.Mesh) || !child.geometry.attributes.sunlight) return;
    surfaces.push(child);
    const door = child.material.uniforms?.threshold?.value ?? child.material.uniforms?.lodge?.value;
    if (door instanceof THREE.Vector2) threshold.copy(door);
  });
  const ray = new THREE.Raycaster();
  ray.ray.direction.set(0,-1,0);
  function site(east: number, south: number) {
    ray.ray.origin.set(east,3,south);
    const hit = ray.intersectObjects(surfaces,false)[0];
    const snow = hit?.point.y ?? 0;
    return new THREE.Vector3(east,Math.max(snow,ctx.world.groundHeight(east,south)),south);
  }
  function roadside(south: number) {
    const bend = 2.26+.21*Math.sin(.77*south+2.5)-1.23*THREE.MathUtils.smoothstep(south,-.48,4);
    const east = THREE.MathUtils.lerp(bend,threshold.x,THREE.MathUtils.smoothstep(-south,0,-threshold.y));
    return site(Math.max(east+.65, BASE_RADIUS+1.32),south);
  }
  return { site, roadside };
}

export function path(ctx: Ctx, material: THREE.Material, figure?: THREE.Group, paper?: THREE.Group, cave?: THREE.Group) {
  const { tier } = ctx.quality;
  const group = new THREE.Group();
  const { site, roadside } = ground(ctx);
  const greeting = sign(ctx,material);
  greeting.position.copy(site(BASE_RADIUS+1.31,1.37));
  greeting.scale.setScalar(1.28);
  const friend = snowman(ctx,material,figure);
  friend.position.copy(site(-BASE_RADIUS-1.72,.72));
  friend.scale.multiplyScalar(1.16);
  const grotto = cave ? baked(cave,ctx) : new THREE.Mesh(creche(tier),material);
  if (cave) {
    grotto.scale.setScalar(2.6/grotto.geometry.boundingBox!.max.y);
  }
  grotto.name = 'Hang đá';
  grotto.position.copy(site(-9.4,-3.5));
  grotto.position.y -= .091;
  grotto.rotation.y = .692;
  group.add(friend,greeting,grotto);
  const fixtures = [friend,greeting,grotto].filter(mesh => mesh.material === material);
  if (fixtures.length > 1 && ctx.renderer.extensions.has('WEBGL_multi_draw')) {
    const batch = new THREE.BatchedMesh(fixtures.length,
      fixtures.reduce((total, mesh) => total + mesh.geometry.attributes.position.count, 0),
      fixtures.reduce((total, mesh) => total + mesh.geometry.index!.count, 0), material);
    batch.sortObjects = false;
    for (const mesh of fixtures) {
      mesh.updateMatrix();
      batch.setMatrixAt(batch.addInstance(batch.addGeometry(mesh.geometry)),mesh.matrix);
      mesh.layers.disable(0);
    }
    group.add(batch);
  }
  if (figure) {
    const packed = enamel([friend]);
    group.add(packed);
  }
  const template = paper ? baked(paper,ctx) : new THREE.Mesh(lantern(tier),material);
  const pole = template.geometry;
  if (paper) {
    const scale = 1.58/pole.boundingBox!.max.y;
    pole.scale(scale,scale,scale);
    const { position } = pole.attributes;
    for (let index = 0; index < position.count; index++) pole.attributes.sway.setX(index,sway(position.getY(index)));
  }
  const stops = [2.38,-.77,-3.86,-7.26,-11.48,-16.33];
  const route = [[0,2,5],[0,1,3,5],[0,1,2,3,4,5]][tier].map(index =>
    index === 0 ? site(BASE_RADIUS+2.45,stops[index]) : roadside(stops[index]));
  const packed = paper ? enamel([template]) : template;
  if (paper) {
    group.add(template);
    template.visible = false;
  }
  const procession = new THREE.InstancedMesh(packed.geometry,packed.material,route.length);
  procession.name = 'Đường đèn ông sao';
  const frame = new THREE.Object3D();
  const candles = route.map((stop,index) => {
    frame.position.copy(stop);
    frame.rotation.y = -.36+.12*Math.sin(index*5);
    frame.scale.setScalar(.89+.067*index);
    frame.updateMatrix();
    procession.setMatrixAt(index,frame.matrix);
    const height = paper ? 1.14 : poleHeight;
    const center = new THREE.Vector3(0,height,.15).applyMatrix4(frame.matrix);
    const bend = new THREE.Vector3(height,0,.6*height).applyQuaternion(frame.quaternion).multiplyScalar(frame.scale.x);
    return { center,bend };
  });
  group.add(procession);
  pole.computeBoundingSphere();
  const bounds = route.map((_, index) => {
    procession.getMatrixAt(index, frame.matrix);
    const sphere = pole.boundingSphere!.clone();
    sphere.radius += .3;
    return sphere.applyMatrix4(frame.matrix);
  });
  const frustum = new THREE.Frustum(), view = new THREE.Matrix4();
  const inView = (sphere: THREE.Sphere) => frustum.intersectsSphere(sphere);
  procession.frustumCulled = false;
  procession.onBeforeRender = (_renderer, _scene, camera) => {
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(procession.matrixWorld));
    procession.count = bounds.some(inView) ? route.length : 0;
  };
  procession.onAfterRender = () => { procession.count = route.length; };
  const point = new THREE.Vector3();
  const spill = site(grotto.position.x+.69,grotto.position.z+.77);
  spill.y += .035;
  const light = new THREE.Vector3(.52,.94,.64).add(grotto.position);
  const starLight = new THREE.Vector3(.29,2.24,.31).add(grotto.position);
  function update(fx: Gleams) {
    const now = ctx.uniforms.uTime.value;
    fx.shadow(point.copy(friend.position).addScalar(.015),1.5,1.02);
    fx.shadow(point.copy(greeting.position).addScalar(.009),.73,.45);
    fx.pool(spill,3.45,.42);
    fx.halo(light,2.7,.66);
    fx.glint(starLight,1.57,1.37);
    for (let index = 0; index < route.length; index++) {
      const stop = route[index];
      const phase = stop.z*.86+stop.x;
      const glow = .83+.12*Math.sin(now*2.4+phase);
      const lean = (.024+.076*ctx.uniforms.uWind.value)*(Math.sin(now*1.87+phase)+.34*Math.sin(now*2.68-phase));
      point.copy(candles[index].center).addScaledVector(candles[index].bend,lean);
      fx.halo(point,1.26,glow);
      fx.glint(point,.57,glow);
      fx.pool(point.copy(stop).setY(stop.y+.024),1.49,glow*.25);
    }
  }
  return { group, update };
}
