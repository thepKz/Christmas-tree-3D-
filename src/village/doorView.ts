import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Door } from './doors';
import { groundHeight, pond } from './layout';

export function clearApproaches(scene: THREE.Scene, doors: Door[]) {
  const restore: (() => void)[] = [];
  const local = new THREE.Vector3(), matrix = new THREE.Matrix4();
  const apron = doors.map(door => ({inverse:door.site.matrix.clone().invert(),depth:door.depth}));
  function onPath(point: THREE.Vector3) {
    const radius = Math.hypot(point.x,point.z);
    if (radius > 14 && (Math.abs(radius-15.5)<1.6 || Math.min(Math.abs(point.x),Math.abs(point.z))<3.25)) return true;
    if (Math.hypot((point.x-pond.x)/pond.z,(point.z-pond.y)/pond.w)<1.2) return true;
    if (Math.abs(point.x-26)<6 && point.z>18 && point.z<43) return true;
    if (point.x < -9 && point.z > 9 && Math.abs(point.x+point.z)<5 && radius<34) return true;
    return apron.some(({inverse,depth}) => {
      local.copy(point).applyMatrix4(inverse);
      local.z -= depth;
      return Math.abs(local.x)<3.5 && local.z>-1.2 && local.z<6.2;
    });
  }
  const roots = new Map<string,number>();
  const key = () => `${matrix.elements[12].toFixed(2)}/${matrix.elements[14].toFixed(2)}`;
  scene.traverse(node=>{
    if (!(node instanceof THREE.InstancedMesh) || !/^Fir: .*bark/i.test(node.name)) return;
    node.geometry.computeBoundingBox();
    for (let index=0; index<node.count; index++) {
      node.getMatrixAt(index,matrix);
      roots.set(key(),node.geometry.boundingBox!.clone().applyMatrix4(matrix).min.y);
    }
  });
  scene.traverse(node => {
    const field = node instanceof THREE.Mesh && node.material.name === 'Windblown powder';
    const glints = node instanceof THREE.Points && node.material.name === 'Diamond dust';
    if (field || glints) {
      const position = node.geometry.attributes.position;
      const heights = new Float32Array(position.count);
      const {start,count} = node.geometry.drawRange;
      let firstOuter = position.count;
      for (let index=0; index<position.count; index++) {
        const radius = Math.hypot(position.getX(index),position.getZ(index));
        heights[index] = position.getY(index);
        if (glints) position.setY(index,.012);
        else if (radius > 4.2) {
          firstOuter = Math.min(index,firstOuter);
          position.setY(index,-.08);
        }
        else if (Math.abs(heights[index]) < .08) position.setY(index,.003);
      }
      const indices = node.geometry.index;
      if (field && indices) {
        let end = 0;
        while (end < indices.count && indices.getX(end)<firstOuter) end++;
        node.geometry.setDrawRange(0,end-end%3);
      }
      position.needsUpdate = true;
      restore.push(() => {
        node.geometry.setDrawRange(start,count);
        for (let index=0; index<position.count; index++) position.setY(index,heights[index]);
        position.needsUpdate = true;
      });
    }
    if (!(node instanceof THREE.InstancedMesh) || !node.name.startsWith('Fir: ')) return;
    const moved = new Map<number,THREE.Matrix4>();
    for (let index=0; index<node.count; index++) {
      node.getMatrixAt(index,matrix);
      const trunk = new THREE.Vector3().setFromMatrixPosition(matrix);
      const base = roots.get(key());
      const blocked = onPath(trunk);
      if (!blocked && base === undefined) continue;
      moved.set(index,matrix.clone());
      const height = trunk.y;
      if (blocked) trunk.setY(0).setLength(73);
      trunk.y = groundHeight(trunk.x,trunk.z) + height - (base ?? height) - .12;
      node.setMatrixAt(index,matrix.setPosition(trunk));
    }
    if (!moved.size) return;
    node.instanceMatrix.needsUpdate = true;
    node.computeBoundingSphere();
    restore.push(() => {
      for (const [index,original] of moved) node.setMatrixAt(index,original);
      node.instanceMatrix.needsUpdate = true;
      node.computeBoundingSphere();
    });
  });
  return () => { for (const reset of restore) reset(); };
}

export function doorView(ctx: Ctx) {
  const { scene, camera } = ctx;
  const previous = scene.onBeforeRender, after = scene.onAfterRender;
  const shoulder = new THREE.Vector3();
  const masked: THREE.Object3D[] = [];
  let exit: THREE.Vector3 | undefined;
  let obstruction: THREE.Object3D | undefined;
  const direction = new THREE.Vector3();
  let close = false;
  let ceiling = Infinity;
  const exterior = new Map<THREE.Object3D,boolean>();
  let originalFov = 0;
  let porch = false;
  let actors: THREE.Object3D | undefined;

  function restoreActors() {
    for (const body of masked) body.visible = true;
    masked.length = 0;
  }

  function blocksExit(body: THREE.Object3D) {
    body.getWorldPosition(shoulder);
    shoulder.y += 1.32;
    shoulder.applyMatrix4(camera.matrixWorldInverse);
    const depth = -shoulder.z;
    const margin = body === obstruction ? .14 : 0;
    return depth > -.26 && depth < 1.6+margin && Math.abs(shoulder.y) < .84+margin
      && Math.abs(shoulder.x) < .36+.28*Math.max(0,depth)+margin;
  }

  const frame: typeof previous = function (...args) {
    previous.apply(scene,args);
    const player = ctx.player as (Ctx['player'] & {character?: string}) | null;
    if (args[2] !== camera || !player?.active || (!porch && !originalFov)) return;
    for (const node of exterior.keys()) node.visible = false;
    const feet = player.position;
    camera.getWorldDirection(direction);
    const eye = camera.position;
    if (eye.y > ceiling && direction.y < 0) {
      eye.addScaledVector(direction,(ceiling-eye.y)/direction.y);
    }
    const distance = Math.hypot(eye.x-feet.x,eye.z-feet.z) / Math.max(.01,Math.hypot(direction.x,direction.z));
    close = distance < (close ? 2.32 : 2.04);
    if (close) {
      eye.set(feet.x,Math.min(ceiling,feet.y + (player.character === 'him' ? 1.58 : 1.49)),feet.z);
    }
    camera.updateMatrixWorld();
    const nearExit = exit && feet.distanceToSquared(exit) < 1.9**2;
    if (!nearExit) obstruction = undefined;
    if ((!close && !nearExit) || !player.character) return;
    actors ??= scene.getObjectByName('character');
    if (!actors) return;
    for (const body of actors.children) {
      if (body.name !== 'her' && body.name !== 'him') continue;
      const lead = body.name === player.character;
      if (!lead) obstruction = nearExit && blocksExit(body) ? body : undefined;
      if (body.visible && (lead ? close : body === obstruction)) {
        masked.push(body);
        body.visible = false;
      }
    }
  };
  const release: typeof after = function (...args) {
    if (args[2] === camera) restoreActors();
    after.apply(scene,args);
  };
  scene.onBeforeRender = frame;
  scene.onAfterRender = release;
  function leave() {
    restoreActors();
    exit = undefined;
    obstruction = undefined;
    if (originalFov) {
      camera.fov = originalFov;
      camera.updateProjectionMatrix();
    }
    originalFov = 0;
    for (const [node,visible] of exterior) node.visible = visible;
    exterior.clear();
    ceiling = Infinity;
    close = porch = false;
  }
  return {
    approach(nearby: boolean) { porch = nearby; },
    enter(floor: number, doorway: THREE.Vector3) {
      exit = doorway;
      for (const node of scene.children) {
        if (node.name === 'character' || node === camera) continue;
        exterior.set(node,node.visible);
        node.visible = false;
      }
      ceiling = floor+2.28;
      originalFov = camera.fov;
      camera.fov = 60;
      camera.updateProjectionMatrix();
    },
    leave,
    dispose() {
      leave();
      if (scene.onBeforeRender === frame) scene.onBeforeRender = previous;
      if (scene.onAfterRender === release) scene.onAfterRender = after;
    },
  };
}
