import { plaza, afterOpening } from '../render/plaza.ts';
import * as THREE from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import { MEMORY_SCALE, memorySlots, TREE_SCALE } from '../tree/profile';
import { createLightbox } from './lightbox';
import { makePrints } from './prints';
import { printBatches } from './batches';
import { createSparkle } from './sparkle';
import { hangMemories } from './attic';
import { marketWall } from './market';
import { registerAlbum } from './album';
import { printInput, withinTap } from './input';
import './memories.css';

export async function createMemories(ctx: Ctx): Promise<SceneModule> {
  const group = new THREE.Group();
  group.name = 'memories';
  if (!ctx.config.memories.length) return { name: group.name, object: group };
  if (!plaza(ctx)) return develop(ctx, group);
  let active: SceneModule | undefined;
  let disposed = false;
  afterOpening(ctx, async () => {
    if (disposed) return;
    try {
      active = await develop(ctx, group);
      if (disposed) active.dispose?.();
    } catch (error) { console.warn('[memories]', error); }
  });
  return {
    name: group.name, object: group,
    update(dt, now) { active?.update?.(dt, now); },
    dispose() { disposed = true; active?.dispose?.(); },
  };
}

async function develop(ctx: Ctx, group: THREE.Group): Promise<SceneModule> {
  const prints = await makePrints(ctx);
  const available = prints.frames.filter(print => print.available);
  if (!available.length) {
    prints.dispose();
    return { name: group.name, object: group };
  }
  const targets = prints.frames.map(print => print.frame);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = createLightbox(ctx, prints.frames, reduced);
  const { canvas, camera, uniforms } = ctx;
  const pendulums = memorySlots(targets.length).map((slot, index) => {
    const { frame, size } = prints.frames[index];
    const yaw = Math.atan2(slot.normal.x, slot.normal.z);
    const pitch = -.26 + slot.h * .22;
    const roll = Math.sin(slot.angle * 1.7) * .06;
    frame.rotation.set(pitch, yaw, roll, 'YXZ');
    frame.scale.setScalar(MEMORY_SCALE);
    frame.position.copy(slot.position).addScaledVector(slot.normal, .18 * TREE_SCALE);
    const hook = new THREE.Vector3(0, size.outerHeight / 2 + .097, -.115).multiplyScalar(MEMORY_SCALE);
    const anchor = hook.clone().applyQuaternion(frame.quaternion).add(frame.position);
    group.add(frame);
    frame.visible = prints.frames[index].available;
    if (frame.visible) ctx.interactive.push(frame);
    return { frame, anchor, hook, yaw, pitch, roll, phase: slot.angle, tiltX: 0, tiltY: 0 };
  });

  const batches = printBatches(group, available);
  const market = marketWall(ctx, prints);
  if (market) {
    group.add(market.group);
    ctx.interactive.push(...market.targets);
  }
  const sparkle = createSparkle(ctx, prints);
  group.add(sparkle.sprite);
  const controller = new AbortController();
  const { signal } = controller;
  const closeAlbum = registerAlbum(ctx, available, index => viewer.open(index, undefined, undefined, 'album'), signal);
  const enter = document.createElement('button');
  enter.type = 'button';
  enter.className = 'memories-enter';
  enter.textContent = 'Xem kỷ niệm';
  enter.disabled = true;
  document.body.append(enter);
  let phase: BusEvents['story:phase']['phase'] | undefined;
  let press: PointerEvent | null = null;
  let hover = -1;
  let indoors = false;
  let attic: ReturnType<typeof hangMemories> | undefined;
  const input = printInput(canvas, () => !!attic || (!indoors && !!ctx.player?.active),
    event => exploring() && viewer.active < 0 ? pick(event) : -1, open, cancel);
  let towardX = 0;
  let towardY = 0;
  function exploring() {
    return (!indoors || !!attic) && (phase === 'explore' || ((!phase || phase === 'reveal') && uniforms.uReveal.value >= .999));
  }
  function clearHover() {
    if (hover < 0) return;
    hover = -1;
    canvas.classList.remove('memories-hover');
  }
  ctx.bus.addEventListener('story:phase', event => {
    phase = (event as CustomEvent<BusEvents['story:phase']>).detail.phase;
    input.cancel();
  }, { signal });

  function leaveRoom() {
    input.cancel();
    viewer.close();
    closeAlbum();
    attic?.dispose();
    attic = undefined;
    indoors = false;
  }
  function enterRoom(house: string) {
    leaveRoom();
    indoors = true;
    if (house !== 'house_06') return;
    const room = ctx.scene.getObjectByName('interior_06');
    if (!room?.getObjectByName('photo_ribbon_01')) return;
    attic = hangMemories(ctx, room, prints);
  }
  ctx.bus.addEventListener('world:enter', event => enterRoom((event as CustomEvent).detail?.house), { signal });
  const current = plaza(ctx) && ctx.scene.children.find(node => /^interior_\d+$/.test(node.name) && node.visible);
  if (current) enterRoom(current.name.replace('interior_', 'house_'));
  ctx.bus.addEventListener('world:exit', leaveRoom, { signal });

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function pick(event: PointerEvent) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) * 2 / bounds.width - 1, 1 - (event.clientY - bounds.top) * 2 / bounds.height);
    ray.setFromCamera(pointer, camera);
    const atMarket = !attic && market?.group.visible;
    const local = attic?.targets ?? (atMarket ? market.targets : targets);
    const hit = ray.intersectObjects(attic?.targets ?? ctx.interactive, false).find(hit => hit.object.visible);
    if (hit) {
      const index = local.indexOf(hit.object);
      if (index < 0) return -1;
      towardX = (hit.uv!.x - .5) * .25;
      towardY = (hit.uv!.y - .5) * -.2;
      return atMarket ? targets.length + index : index;
    }
    if (event.pointerType === 'mouse') return -1;
    let closest = -1;
    let distance = 23;
    local.forEach((frame, index) => {
      if (!frame.visible) return;
      const center = frame.getWorldPosition(new THREE.Vector3());
      const normal = frame.getWorldDirection(new THREE.Vector3());
      if (normal.dot(camera.position.clone().sub(center)) <= 0) return;
      center.project(camera);
      if (center.z < -1 || center.z > 1) return;
      const offset = Math.hypot((pointer.x - center.x) * bounds.width / 2, (pointer.y - center.y) * bounds.height / 2);
      if (offset < distance) {
        closest = index;
        distance = offset;
      }
    });
    return atMarket && closest >= 0 ? targets.length + closest : closest;
  }
  function open(index: number) {
    if (index < 0 || !exploring()) return;
    clearHover();
    if (attic) {
      const target = attic.targets[index];
      if (target?.visible) viewer.open(target.userData.memoryIndex, target, target === attic.screen?.frame ? attic.screen : undefined);
    } else if (index >= targets.length) {
      const print = market?.targets[index - targets.length];
      if (market?.group.visible && print?.visible) viewer.open(print.userData.memoryIndex, print, undefined, 'market');
    } else viewer.open(index);
  }
  enter.onclick = () => open(attic ? attic.targets.findIndex(target => target.visible) : available[0].index);
  canvas.addEventListener('pointerdown', event => {
    press = event.isPrimary && event.button === 0 && exploring() && viewer.active < 0 ? event : null;
    clearHover();
  }, { signal });
  canvas.addEventListener('pointermove', event => {
    if (press && !withinTap(press, event)) press = null;
    if (event.pointerType !== 'mouse' || event.buttons || !exploring() || viewer.active >= 0) return;
    hover = pick(event);
    canvas.classList.toggle('memories-hover', hover >= 0);
  }, { signal });
  canvas.addEventListener('pointerup', event => {
    const tap = press && withinTap(press, event);
    press = null;
    if (tap) open(pick(event));
  }, { signal });
  function cancel() {
    press = null;
    clearHover();
  }
  canvas.addEventListener('pointercancel', cancel, { signal });
  canvas.addEventListener('pointerleave', cancel, { signal });

  const offset = new THREE.Vector3();
  return {
    name: group.name,
    object: group,
    update(dt) {
      const enabled = exploring();
      if (enter.disabled === enabled) enter.disabled = !enabled;
      const walker = !indoors && ctx.player?.active ? ctx.player.position : null;
      if (walker) prints.walker.value.set(walker.x, walker.z);
      else prints.walker.value.set(128, 128);
      if (market) {
        const visible = !!walker && walker.distanceToSquared(market.group.position) < 12 ** 2;
        market.group.visible = visible;
        for (const print of market.targets) print.visible = visible;
      }
      if (indoors) {
        attic?.update(reduced.matches, attic.targets[hover]);
        sparkle.update(dt, false, reduced.matches, -1);
        return;
      }
      const time = uniforms.uTime.value;
      const wind = reduced.matches ? 0 : uniforms.uWind.value;
      pendulums.forEach((swing, index) => {
        if (index === viewer.active) return;
        const { frame, anchor, hook, pitch, yaw, roll, phase: seed } = swing;
        const active = !reduced.matches && hover === index;
        swing.tiltX = THREE.MathUtils.damp(swing.tiltX, active ? towardY : 0, 11, dt);
        swing.tiltY = THREE.MathUtils.damp(swing.tiltY, active ? towardX : 0, 11, dt);
        frame.rotation.set(
          pitch + swing.tiltX + wind * .029 * Math.sin(time * 1.49 + seed),
          yaw + swing.tiltY + wind * .058 * Math.sin(time * 1.17 + seed),
          roll + wind * .062 * Math.sin(time * 1.78 + seed), 'YXZ',
        );
        frame.position.copy(anchor).sub(offset.copy(hook).applyQuaternion(frame.quaternion));
      });
      batches.update(viewer.active >= 0 && ctx.config.memories[viewer.active].type === 'video' && !market?.group.visible);
      sparkle.update(dt, enabled && viewer.active < 0, reduced.matches, hover);
    },
    dispose() {
      controller.abort();
      input.dispose();
      leaveRoom();
      viewer.dispose();
      enter.remove();
      for (const frame of [...targets, ...(market?.targets ?? [])]) {
        const index = ctx.interactive.indexOf(frame);
        if (index !== -1) ctx.interactive.splice(index, 1);
      }
      group.clear();
      market?.dispose();
      sparkle.sprite.material.map?.dispose();
      sparkle.sprite.material.dispose();
      batches.dispose();
      prints.dispose();
    },
  };
}
