import * as THREE from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import type { VfxCue } from '../vfx/cue';
import { radiusAt, STAR_Y } from '../tree/profile';
import { skyLayers } from './layers';
import { lanterns } from './lanterns';
import { fireworks } from './fireworks';
import { moonFlight } from './flight';
import { starSigns } from './stars';
import { aurora } from './aurora';
import { wishCard } from './wish';
import { snowLights } from './motes';
import { cinematic, departure, firstShell, firstStar } from './finale';
import { petals } from './petals';

function skyPoint(ctx: Ctx, event: PointerEvent) {
  const bounds = ctx.canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2(2 * (event.clientX - bounds.left) / bounds.width - 1,
    1 - 2 * (event.clientY - bounds.top) / bounds.height);
  if (Math.max(Math.abs(pointer.x), Math.abs(pointer.y)) > 1) return;
  const picker = new THREE.Raycaster();
  picker.setFromCamera(pointer, ctx.camera);
  const { ray } = picker;
  if (ray.direction.y < .075 || picker.intersectObjects(ctx.interactive, true).length) return;
  const point = new THREE.Vector3();
  const box = new THREE.Box3();
  for (const building of ctx.world.colliders) {
    if (building.top <= ray.origin.y) continue;
    if (building.kind === 'box') {
      box.min.set(building.minX, -10, building.minZ);
      box.max.set(building.maxX, building.top, building.maxZ);
    } else {
      box.min.set(building.x - building.r, -10, building.z - building.r);
      box.max.set(building.x + building.r, building.top, building.z + building.r);
    }
    if (ray.intersectsBox(box)) return;
  }
  for (let distance = 0; distance < 80; distance += .25) {
    ray.at(distance, point);
    if (point.y > STAR_Y + .55) break;
    if (Math.hypot(point.x, point.z) < radiusAt(point.y) + .52) return;
  }
  return ray.at(10, point);
}

export async function createSky(ctx: Ctx): Promise<SceneModule> {
  const layers = skyLayers(ctx);
  const flight = moonFlight(ctx, layers);
  const lantern = lanterns(layers, flight.passage);
  const display = fireworks(ctx, layers);
  const beat = aurora(layers, flight.passage);
  const signs = starSigns(ctx, layers, flight.passage.moonDirection.value);
  const wish = wishCard(ctx);
  const motes = layers.tier ? snowLights(ctx, layers) : null;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true };
  const { uTime } = ctx.uniforms;
  const petalsAt = petals(layers);
  const film = await cinematic(ctx, flight.passage.moonDirection.value, flight.passage.moonRadius, motion, () => {
    flight.reset();
    lantern.finaleAt.value = uTime.value;
    display.start('finale', uTime.value + firstShell);
    signs.start('finale', uTime.value + firstStar);
  });
  let phase: BusEvents['story:phase']['phase'] = 'intro';
  let focused = false;
  let pressed: PointerEvent | undefined;
  let onStar = false;
  let lastTap = -10;

  function on<Key extends keyof BusEvents>(key: Key, handle: (detail: BusEvents[Key]) => void) {
    ctx.bus.addEventListener(key, event => handle((event as CustomEvent<BusEvents[Key]>).detail), options);
  }
  on('sound:beat', detail => beat(uTime.value, detail.beat));
  if (layers.tier) ctx.bus.addEventListener('vfx:cue', event => {
    if (phase === 'explore' && !focused && (event as CustomEvent<VfxCue>).detail?.kind === 'hug') signs.hug(uTime.value);
  }, options);
  on('memory:open', () => { focused = true; pressed = undefined; wish.clear(); });
  on('memory:close', () => { focused = false; });
  on('story:phase', detail => {
    if (phase === 'finale') {
      film.end();
      flight.reset();
    }
    phase = detail.phase;
    if (phase === 'letter') void film.prepare();
    wish.clear();
    pressed = undefined;
    focused = false;
    if (phase === 'intro') {
      lastTap = -10;
      lantern.clear();
      flight.reset();
    }
    if (phase === 'finale') {
      film.begin();
    } else {
      lantern.finaleAt.value = -100;
      display.start(phase, uTime.value);
      signs.start(phase, uTime.value);
    }
  });
  ctx.canvas.addEventListener('pointerdown', event => {
    pressed = event.isPrimary && event.button === 0 && phase === 'explore' && !focused ? event : undefined;
    onStar = !!pressed && signs.hit(event);
  }, options);
  ctx.canvas.addEventListener('pointercancel', () => { pressed = undefined; }, options);
  const moved = (event: PointerEvent) => !pressed || event.pointerId !== pressed.pointerId ||
    Math.hypot(event.clientX - pressed.clientX, event.clientY - pressed.clientY) > 7;
  ctx.canvas.addEventListener('pointermove', event => { if (pressed && moved(event)) pressed = undefined; }, options);
  ctx.canvas.addEventListener('pointerup', event => {
    const tap = pressed && !moved(event) && event.timeStamp - pressed.timeStamp < 450;
    pressed = undefined;
    if (!tap || focused || uTime.value - lastTap < .32) return;
    const point = skyPoint(ctx, event);
    if (point) {
      lastTap = uTime.value;
      if (onStar || signs.hit(event)) {
        signs.catchStar();
        wish.show();
      } else lantern.release(point, lastTap);
    }
  }, options);

  return {
    name: 'sky', object: layers.group,
    update(dt) {
      const now = uTime.value;
      layers.pixels.value = ctx.canvas.height;
      const finale = phase === 'finale';
      if (finale) film.update(now);
      const playing = finale && !film.finished;
      layers.still.value = motion.matches || (playing && film.reduced);
      const exploring = phase === 'explore' && !focused;
      motes?.(now, dt, exploring);
      const animate = playing && !film.reduced;
      const reserved = flight.update(now, !motion.matches && exploring, display.active,
        animate ? film.start + departure : undefined);
      display.update(now, (!motion.matches && exploring) || animate, reserved);
      signs.update(now, exploring, reserved || display.active, playing ? now - film.start : -1);
      petalsAt(animate ? film.start : -1, now);
    },
    dispose() {
      listeners.abort();
      film.end();
      wish.clear();
      flight.dispose();
      layers.dispose();
    },
  };
}
