import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Door } from './doors';

export function clearApproaches(scene: THREE.Scene, doors: Door[]) {
  const restore: (() => void)[] = [];
  const local = new THREE.Vector3(), matrix = new THREE.Matrix4();
  const apron = doors.map(door => ({inverse:door.site.matrix.clone().invert(),depth:door.depth}));
  function onPath(point: THREE.Vector3, width: number) {
    return apron.some(({inverse,depth}) => {
      local.copy(point).applyMatrix4(inverse);
      local.z -= depth;
      return Math.abs(local.x)<width && local.z>-1.2 && local.z<6.2;
    });
  }
  scene.traverse(node => {
    if (node instanceof THREE.Mesh && node.material.name === 'Windblown powder') {
      const position = node.geometry.attributes.position;
      const changed = new Map<number,number>();
      const point = new THREE.Vector3();
      for (let index=0; index<position.count; index++) {
        point.fromBufferAttribute(position,index);
        if (point.y<-.08 || !onPath(point,4.6)) continue;
        const strength = 1-THREE.MathUtils.smoothstep(Math.hypot(local.x,local.z-2),2.55,4.6);
        changed.set(index,point.y);
        position.setY(index,THREE.MathUtils.lerp(point.y,-.08,strength));
      }
      position.needsUpdate = true;
      restore.push(() => {
        for (const [index,height] of changed) position.setY(index,height);
        position.needsUpdate = true;
      });
    }
    if (!(node instanceof THREE.InstancedMesh) || !node.name.startsWith('Fir: ')) return;
    const moved = new Map<number,THREE.Matrix4>();
    for (let index=0; index<node.count; index++) {
      node.getMatrixAt(index,matrix);
      const trunk = new THREE.Vector3().setFromMatrixPosition(matrix);
      if (!onPath(trunk,2.7)) continue;
      moved.set(index,matrix.clone());
      trunk.setY(0).setLength(73);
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
  const previous = scene.onBeforeRender;
  const direction = new THREE.Vector3();
  let close = false;
  let ceiling = Infinity;
  let exterior: THREE.Object3D[] = [];
  let originalFov = 0;
  let porch = false;
  let actors: THREE.Object3D | undefined;

  const frame: typeof previous = function (...args) {
    previous.apply(scene,args);
    const player = ctx.player as (Ctx['player'] & {character?: string}) | null;
    if (args[2] !== camera || !player?.active || (!porch && !originalFov)) return;
    for (const node of exterior) node.visible = false;
    const feet = player.position;
    camera.getWorldDirection(direction);
    const eye = camera.position;
    if (eye.y > ceiling && direction.y < 0) {
      eye.addScaledVector(direction,(ceiling-eye.y)/direction.y);
    }
    const distance = Math.hypot(eye.x-feet.x,eye.z-feet.z) / Math.max(.01,Math.hypot(direction.x,direction.z));
    close = distance < (close ? 2.32 : 2.04);
    if (close) {
      actors ??= scene.getObjectByName('character');
      const lead = actors?.children.find(actor => actor.name === player.character);
      if (lead) lead.visible = false;
      eye.set(feet.x,Math.min(ceiling,feet.y + (player.character === 'him' ? 1.58 : 1.49)),feet.z);
    }
    camera.updateMatrixWorld();
  };
  scene.onBeforeRender = frame;
  function leave() {
    if (originalFov) {
      camera.fov = originalFov;
      camera.updateProjectionMatrix();
    }
    originalFov = 0;
    for (const node of exterior) node.visible = true;
    exterior = [];
    ceiling = Infinity;
    close = porch = false;
  }
  return {
    approach(nearby: boolean) { porch = nearby; },
    enter(floor: number) {
      exterior = scene.children.filter(node => node.visible && node.name !== 'character' && node !== camera);
      for (const node of exterior) node.visible = false;
      ceiling = floor+2.28;
      originalFov = camera.fov;
      camera.fov = 60;
      camera.updateProjectionMatrix();
    },
    leave,
    dispose() {
      leave();
      if (scene.onBeforeRender === frame) scene.onBeforeRender = previous;
    },
  };
}
