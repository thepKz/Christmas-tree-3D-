import { walkOverview } from '../render/mobileTier.ts';
import { plaza } from '../render/plaza.ts';
import * as THREE from 'three';
import type { Ctx } from '../types';
import { loadGLB } from '../core/gltf';
import { triangles } from './architecture';
import type { Site } from './layout';
import type { Paints } from './materials';
import { cast, choir, choreography, place, snowbank, type Neighbour } from './villagerMotion';
import { greeting } from './greeting';
import { villagerToon } from './villagerToon';

export async function villagers(ctx: Ctx) {
  const gltf = await loadGLB(ctx.base+'textures/village/villagers.glb',plaza(ctx) ? 120000 : 8000);
  const shapes = new Map<string,THREE.BufferGeometry>();
  gltf?.scene.traverse(node=>{
    if (node instanceof THREE.Mesh && node.geometry.attributes._dress) {
      shapes.set(node.name,node.geometry);
      node.material.dispose();
    }
  });
  return shapes;
}

function shadows(capacity: number, hello?: ReturnType<typeof greeting>) {
  const shader = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    defines: hello ? { WELCOME:1 } : {}, uniforms: hello?.uniforms ?? {},
    vertexShader:`
      varying vec2 offset;
      #ifdef WELCOME
        uniform vec4 bubble;
        varying float phrase;
      #endif
      void main() {
        offset = uv*2.-1.;
        #ifdef WELCOME
          phrase = instanceMatrix[3].w-2.;
          if (phrase>=0.) {
            vec4 clip = projectionMatrix*modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
            clip.xy += vec2(uv.x-.5,uv.y)*bubble.xy*clip.w;
            gl_Position = clip;
            return;
          }
        #endif
        gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      #ifdef WELCOME
        uniform vec4 bubble;
        uniform sampler2D words;
        varying float phrase;
      #endif
      void main() {
        #ifdef WELCOME
          if (phrase>=0.) {
            vec2 local = vec2(offset.x*4.,offset.y-.146);
            vec2 corner = max(abs(local)-vec2(3.18,.105),0.);
            float edge = min(length(corner)-.65,max(abs(local.x)*1.46-local.y-1.12,local.y+.55));
            float aa = max(fwidth(edge),.016);
            vec2 coords = vec2(.5+offset.x*.5,1.-(phrase+.5-local.y*.5)/bubble.w);
            float text = texture2D(words,coords,-.68).a;
            vec3 colour = mix(vec3(.028,.048,.124),vec3(.99,.69,.27),text);
            colour = mix(colour,vec3(1.,.74,.31),smoothstep(-.114,-.044,edge));
            gl_FragColor = vec4(colour,(1.-smoothstep(-aa,aa,edge))*bubble.z);
            #include <colorspace_fragment>
            return;
          }
        #endif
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
  if (!high || !low || !snow) return { meshes: [], update: () => 0, dispose() {} };
  const { tier } = ctx.quality;
  const castList = cast(sites,tier>0), candidates: Neighbour[] = new Array(castList.length);
  const reach = [24,36,49][tier], detail = [6,9,14][tier], limit = [3,5,8][tier];
  const carol = {name:'carol',position:choir.clone()};
  const receiver = castList.find(actor=>actor.part==='catcher')!;
  const capacity = tier===0 ? 6 : castList.length;
  const {palette,pose} = choreography(capacity);
  const occupants: Neighbour[] = [];
  const sampled = new Float64Array(capacity);
  const cloth = villagerToon(maps,palette);
  const near = new THREE.InstancedMesh(high,cloth,capacity);
  const far = new THREE.InstancedMesh(low,cloth,capacity);
  const mirror = new THREE.InstancedMesh(low,villagerToon(maps,palette,true),2);
  const hello = tier>0 ? greeting(ctx) : undefined;
  const contact = shadows(capacity+2,hello);
  contact.renderOrder = 2;
  const snowman = new THREE.Mesh(snow,villagerToon(maps,palette));
  snowman.name = 'village/snowfriend';
  snowman.position.copy(snowbank);
  snowman.rotation.y = -.51;
  snowman.updateMatrix();
  const batches = [near,far,mirror,contact];
  const meshes = [...batches,snowman];
  batches.forEach((batch,index)=>{
    batch.name = ['villagers/near','villagers/far','ice/reflections','villagers/contact'][index];
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (batch!==contact) batch.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(batch.count*3),3)
      .setUsage(THREE.DynamicDrawUsage);
    batch.frustumCulled = false;
  });
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4(), bounds = new THREE.Sphere();
  const tag = new THREE.Color();
  const runner = new THREE.Matrix4(), shade = new THREE.Matrix4();
  let audible = false;
  function record(batch: THREE.InstancedMesh, actor: Neighbour, row: number) {
    batch.setMatrixAt(batch.count,actor.matrix);
    batch.setColorAt(batch.count++,tag.setRGB(row,actor.costume,0));
  }
  function update(camera = ctx.camera, celebration = Infinity) {
    const player = ctx.player?.active ? ctx.player.position : undefined;
    const range = player?.distanceTo(choir) ?? Infinity;
    if (!audible && range<8) {
      ctx.emit('sound:sfx',carol);
      audible = true;
    } else if (range>11) audible = false;
    const time = maps.uTime.value;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const wide = walkOverview(ctx,camera);
    let visible = 0, closeSled = false;
    for (const actor of castList) {
      place(actor,time,player);
      if (player) {
        const axisX = player.x-camera.position.x, axisZ = player.z-camera.position.z;
        const axisLength = axisX*axisX + axisZ*axisZ;
        const actorX = actor.feet.x-camera.position.x, actorZ = actor.feet.z-camera.position.z;
        const along = axisLength > 1e-6 ? (actorX*axisX + actorZ*axisZ) / axisLength : -1;
        const corridorX = camera.position.x + axisX*along, corridorZ = camera.position.z + axisZ*along;
        const corridor = along > .02 && along < 1.18 &&
          (actor.feet.x-corridorX)**2 + (actor.feet.z-corridorZ)**2 < .78**2 &&
          camera.position.distanceTo(actor.feet) < 9;
        if (corridor) continue;
      }
      bounds.center.copy(actor.feet);
      bounds.center.y += .91*actor.scale;
      bounds.radius = actor.part==='pitcher' ? 3.3 : 1.26*actor.scale;
      actor.distance = camera.position.distanceTo(bounds.center);
      if (actor.distance>=reach || actor.distance<=.43 || !frustum.intersectsSphere(bounds)) continue;
      if (actor.part==='rider' && actor.distance<detail) closeSled = true;
      let slot = visible++;
      while (slot>0 && candidates[slot-1].distance>actor.distance) {
        candidates[slot] = candidates[slot-1];
        slot--;
      }
      candidates[slot] = actor;
    }
    for (const batch of batches) batch.count = 0;
    let changed = false;
    for (let row=0;row<Math.min(capacity,visible);row++) {
      const actor = candidates[row];
      const cheer = actor.part==='vendor' && celebration>=0 && celebration<3
        ? Math.min(1,celebration*5,(3-celebration)*3) : 0;
      const interval = actor.distance > 14 ? 1/8 : 1/12;
      if (tier || !player || actor.distance < 7 || actor.wave || cheer || occupants[row] !== actor ||
          time < sampled[row] || time - sampled[row] >= interval) {
        pose(actor,row,time,receiver,cheer);
        occupants[row] = actor;
        sampled[row] = time;
        changed = true;
      }
      const detailed = (actor.part==='rider' ? closeSled : actor.distance<detail) && row<limit;
      record(detailed ? near : far,actor,row);
      if (actor.part==='skater') record(mirror,actor,row);
      if (wide && actor.distance > 10) continue;
      if (actor.part==='rider') {
        runner.makeScale(1.45,.41,2.64);
        runner.setPosition(0,.011,-actor.route*.235);
        contact.setMatrixAt(contact.count++,shade.multiplyMatrices(actor.matrix,runner));
      } else contact.setMatrixAt(contact.count++,actor.matrix);
    }
    bounds.center.copy(snowbank).y += .54;
    bounds.radius = .81;
    snowman.visible = camera.position.distanceTo(snowbank)<reach && frustum.intersectsSphere(bounds);
    if (snowman.visible && (!wide || camera.position.distanceToSquared(snowbank)<10**2)) {
      contact.setMatrixAt(contact.count++,snowman.matrix);
    }
    hello?.update(candidates,Math.min(capacity,visible),camera,contact);
    if (changed) palette.needsUpdate = true;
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
  const skater = castList.find(actor=>actor.part==='skater')!;
  return {meshes,update,choir:carol.position,skate:skater.feet,dispose() {hello?.dispose();}};
}
