import * as THREE from 'three';
import type { Ctx } from '../types';
import { loadGLB } from '../core/gltf';
import { triangles } from './architecture';
import type { Site } from './layout';
import type { Paints } from './materials';
import { cast, choir, choreography, place, snowbank, type Neighbour } from './villagerMotion';
import { villagerToon } from './villagerToon';

export async function villagers(ctx: Ctx) {
  const gltf = await loadGLB(ctx.base+'textures/village/villagers.glb',8000);
  const shapes = new Map<string,THREE.BufferGeometry>();
  gltf?.scene.traverse(node=>{
    if (node instanceof THREE.Mesh && node.geometry.attributes._dress) {
      shapes.set(node.name,node.geometry);
      node.material.dispose();
    }
  });
  return shapes;
}

function shadows(capacity: number) {
  const shader = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec2 offset;
      void main() {
        offset = uv*2.-1.;
        gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      void main() {
        gl_FragColor = vec4(.008,.012,.037,.59*(1.-smoothstep(.015,1.,dot(offset,offset))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const plane = new THREE.PlaneGeometry(.96,.64).rotateX(-Math.PI/2).translate(0,.025,0);
  return new THREE.InstancedMesh(plane,shader,capacity);
}

export function people(ctx: Ctx, maps: Paints, sites: Site[], shapes: Map<string,THREE.BufferGeometry>) {
  const high = shapes.get('Festive'), low = shapes.get('Distant'), snow = shapes.get('Snowfriend');
  if (!high || !low || !snow) return { meshes: [], update: () => 0 };
  const { tier } = ctx.quality;
  const castList = cast(sites), candidates: Neighbour[] = [];
  const receiver = castList.find(actor=>actor.part==='catcher')!;
  const capacity = tier===0 ? 6 : castList.length;
  const {palette,pose} = choreography(capacity);
  const cloth = villagerToon(maps,palette);
  const near = new THREE.InstancedMesh(high,cloth,capacity);
  const far = new THREE.InstancedMesh(low,cloth,capacity);
  const mirror = new THREE.InstancedMesh(low,villagerToon(maps,palette,true),2);
  const contact = shadows(capacity+1);
  const snowman = new THREE.Mesh(snow,cloth);
  snowman.name = 'village/snowfriend';
  snowman.position.copy(snowbank);
  snowman.rotation.y = -.51;
  snowman.updateMatrix();
  const batches = [near,far,mirror,contact];
  const meshes = [...batches,snowman];
  batches.forEach((batch,index)=>{
    batch.name = ['villagers/near','villagers/far','ice/reflections','villagers/contact'][index];
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.frustumCulled = false;
  });
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4(), bounds = new THREE.Sphere();
  const tag = new THREE.Color();
  let audible = false;
  function record(batch: THREE.InstancedMesh, actor: Neighbour, row: number) {
    batch.setMatrixAt(batch.count,actor.matrix);
    batch.setColorAt(batch.count++,tag.setRGB(row,actor.costume,0));
  }
  function update(camera = ctx.camera) {
    const player = ctx.player?.active ? ctx.player.position : undefined;
    const range = player?.distanceTo(choir) ?? Infinity;
    if (!audible && range<8) {
      const carol = {name:'carol',position:choir.clone()};
      ctx.emit('sound:sfx',carol);
      audible = true;
    } else if (range>11) audible = false;
    const time = maps.uTime.value;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const reach = [24,36,49][tier];
    candidates.length = 0;
    for (const actor of castList) {
      place(actor,time,player);
      bounds.center.copy(actor.feet);
      bounds.center.y += .91*actor.scale;
      bounds.radius = actor.part==='pitcher' ? 3.3 : 1.26*actor.scale;
      actor.distance = camera.position.distanceTo(bounds.center);
      if (actor.distance<reach && actor.distance>.43 && frustum.intersectsSphere(bounds)) candidates.push(actor);
    }
    candidates.sort((first,second)=>first.distance-second.distance);
    for (const batch of batches) batch.count = 0;
    for (let row=0;row<Math.min(capacity,candidates.length);row++) {
      const actor = candidates[row];
      pose(actor,row,time,receiver);
      const detailed = actor.distance<[6,9,14][tier] && row<[3,5,8][tier];
      record(detailed ? near : far,actor,row);
      if (actor.part==='skater') record(mirror,actor,row);
      contact.setMatrixAt(contact.count++,actor.matrix);
    }
    bounds.center.copy(snowbank).y += .54;
    bounds.radius = .81;
    snowman.visible = camera.position.distanceTo(snowbank)<reach && frustum.intersectsSphere(bounds);
    if (snowman.visible) contact.setMatrixAt(contact.count++,snowman.matrix);
    if (near.count+far.count) palette.needsUpdate = true;
    let cost = snowman.visible ? triangles(snowman) : 0;
    for (const batch of batches) {
      batch.visible = batch.count>0;
      if (!batch.visible) continue;
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
      cost += triangles(batch)*batch.count;
    }
    return cost;
  }
  return {meshes,update};
}
