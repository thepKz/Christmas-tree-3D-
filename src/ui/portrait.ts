import { MathUtils, Vector3, type Object3D } from 'three';
import type { Ctx } from '../types';
import type { Pair } from '../../server/social-rules';
import { boomLimit } from '../character/physics';
import { motion, type Player } from '../social/motion';

export const poses = { photo: 'Vẫy tay', hands: 'Nắm tay', hug: 'Ôm nhau' };
export type Pose = keyof typeof poses;

export function orbitInput(area: HTMLElement, signal: AbortSignal) {
  const pointers = new Map<number, { x: number; y: number }>();
  const view = { turn: 0, pitch: .09, radius: 2.86 };
  function rotate(right: number, down: number) {
    view.turn = (view.turn - right) % (2 * Math.PI);
    view.pitch = MathUtils.clamp(view.pitch + down, -.32, .94);
  }
  function zoom(factor: number) {
    view.radius = MathUtils.clamp(view.radius * factor, 1.25, 5.4);
  }
  area.addEventListener('pointerdown', event => {
    if (pointers.size >= 2 || event.button !== 0) return;
    area.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }, { signal });
  area.addEventListener('pointermove', event => {
    const point = pointers.get(event.pointerId);
    if (!point) return;
    const next = { x: event.clientX, y: event.clientY };
    if (pointers.size === 1) rotate((next.x - point.x) * 5 / innerWidth, (next.y - point.y) * 2 / innerHeight);
    else {
      const other = [...pointers.values()].find(item => item !== point)!;
      const before = Math.hypot(other.x - point.x, other.y - point.y);
      const after = Math.hypot(other.x - next.x, other.y - next.y);
      if (Math.min(before, after) >= 8) zoom(before / after);
    }
    pointers.set(event.pointerId, next);
  }, { signal });
  const release = (event: PointerEvent) => pointers.delete(event.pointerId);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) area.addEventListener(type, release, { signal });
  const clear = () => pointers.clear();
  window.addEventListener('blur', clear, { signal });
  document.addEventListener('visibilitychange', clear, { signal });
  area.addEventListener('wheel', event => {
    if (event.ctrlKey) return;
    event.preventDefault();
    zoom(Math.exp(event.deltaY * .0015));
  }, { signal, passive: false });
  return { view, rotate, zoom };
}

export function portrait(ctx: Ctx, cast: Object3D, player: Player, view: ReturnType<typeof orbitInput>['view']) {
  const { camera, world } = ctx;
  const clip = motion(ctx, cast, true);
  const { x, z } = player.position;
  const yaw = Math.atan2(x, z);
  const anchor = player.position.clone();
  const actor: Player = { ...player, position: anchor.clone(), velocity: new Vector3(), yaw, emote: null };
  const pair: Pair = { id: 'portrait', kind: 'photo', active: true, mine: true, lead: 'her', x, z, yaw,
    text: '', reply: '', filter: 'winter' };
  const pivot = new Vector3(), ray = new Vector3();
  const saved = camera.clone();
  const actors = ['her', 'him'].map(role => cast.getObjectByName(role)!);
  const states = new Map<Object3D, { rotation: Object3D['rotation']; position: Vector3; visible: boolean }>();
  function remember(node: Object3D) {
    if (!states.has(node)) states.set(node, { rotation: node.rotation.clone(), position: node.position.clone(), visible: node.visible });
    const entry = states.get(node)!;
    entry.rotation.copy(node.rotation);
    entry.position.copy(node.position);
    entry.visible = node.visible;
  }
  function restore() {
    for (const [node, state] of states) {
      node.rotation.copy(state.rotation);
      node.position.copy(state.position);
      node.visible = state.visible;
    }
    camera.position.copy(saved.position);
    camera.quaternion.copy(saved.quaternion);
    camera.fov = saved.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    cast.updateMatrixWorld(true);
  }
  function room(angle: number, radius: number) {
    const pitch = view.pitch;
    ray.set(Math.sin(angle) * Math.cos(pitch), Math.sin(pitch), Math.cos(angle) * Math.cos(pitch));
    return boomLimit(world, pivot, ray, radius);
  }
  return (pose: Pose, printMargin: boolean) => {
    saved.position.copy(camera.position);
    saved.quaternion.copy(camera.quaternion);
    saved.fov = camera.fov;
    for (const body of actors) body.traverse(remember);
    queueMicrotask(restore);
    actor.position.copy(anchor);
    if (pose === 'hands') {
      actor.position.x -= Math.cos(yaw) * .42;
      actor.position.z += Math.sin(yaw) * .42;
    }
    pair.kind = pose;
    pair.yaw = pose === 'hug' ? yaw + Math.PI : yaw;
    const stage = clip.update(actor, null, pair, 1.15, 0, ctx.uniforms.uTime.value);
    pivot.lerpVectors(stage.local, stage.other, .5);
    const radius = Math.max(view.radius * (printMargin ? 1.12 : 1), (pose === 'hands' ? 2.25 : 1.87) / camera.aspect);
    pivot.y += MathUtils.lerp(1.46, printMargin ? .86 : .94, MathUtils.smoothstep(radius, 1.25, 3));
    const angle = yaw + view.turn;
    let distance = room(angle, radius);
    for (let offset = 1; distance < 1.05 && offset <= 12; offset++) {
      distance = room(angle + (offset % 2 ? 1 : -1) * Math.ceil(offset / 2) * Math.PI / 6, radius);
    }
    camera.position.copy(pivot).addScaledVector(ray, distance);
    camera.position.y = Math.max(camera.position.y, world.groundHeight(camera.position.x, camera.position.z) + .26);
    camera.fov = Math.min(75, MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(21)) * radius / distance)));
    camera.lookAt(pivot);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
}
