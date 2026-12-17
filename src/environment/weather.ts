import * as THREE from 'three';
import type { BusEvents, Ctx } from '../types';
import { snowVeil, weatherLayers } from './flurry';

const period = 900;
const { smoothstep, lerp } = THREE.MathUtils;

export type WeatherLight = { uFlurry: THREE.IUniform<number>; uClear: THREE.IUniform<number> };

function roomPhase(ctx: Ctx, signal: AbortSignal, transition: () => void) {
  const room = new URLSearchParams(globalThis.location?.search).get('r');
  const { uTime } = ctx.uniforms;
  if (!room || !/^[\w-]{22}$/.test(room)) return () => uTime.value % period;

  let shift = 0;
  for (const letter of room) shift = (shift * 31 + letter.charCodeAt(0)) % period;
  let offset = 0, next = 0, pending = false;
  async function anchor(start: number) {
    pending = true;
    next = start + 60;
    try {
      const response = await fetch(ctx.base + 'index.html', {
        method: 'HEAD', cache: 'no-store', credentials: 'omit', mode: 'same-origin',
        referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(4000),
      });
      const stamp = Date.parse(response.headers.get('Date') ?? '');
      const end = uTime.value;
      if (signal.aborted || !response.ok || !Number.isFinite(stamp) || end - start > 4) return;
      offset = (stamp / 1000 + .5 + shift - (start + end) * .5) % period;
      next = end + period;
      transition();
    } catch {
      next = uTime.value + 60;
    } finally {
      pending = false;
    }
  }
  const refresh = () => { next = 0; };
  globalThis.window?.addEventListener('online', refresh, { signal });
  globalThis.document?.addEventListener('visibilitychange', refresh, { signal });
  return () => {
    const now = uTime.value;
    if (!pending && now >= next && !globalThis.document?.hidden && globalThis.navigator?.onLine !== false) void anchor(now);
    return (now + offset) % period;
  };
}

export function weather(ctx: Ctx, group: THREE.Group, light: WeatherLight) {
  const { uTime, uWind } = ctx.uniforms;
  const { uFlurry, uClear } = light;
  const calm = uWind.value;
  const listeners = new AbortController();
  const { signal } = listeners;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const veil = snowVeil(ctx);
  group.add(veil);
  const layers = weatherLayers(ctx, uClear);
  let finale = false, reading = false, inside = false, memory = false;
  let start = -10, previousSnow = 0, previousClear = 0, previousWind = calm, previousShear = 0;

  function transition() {
    start = uTime.value;
    previousSnow = uFlurry.value;
    previousClear = uClear.value;
    previousWind = uWind.value;
    previousShear = veil.material.uniforms.shear.value;
  }
  const phase = roomPhase(ctx, signal, transition);
  function reset() {
    veil.visible = false;
    uFlurry.value = uClear.value = 0;
    uWind.value = calm;
  }
  ctx.bus.addEventListener('story:phase', event => {
    const { phase } = (event as CustomEvent<BusEvents['story:phase']>).detail;
    if (finale && phase !== 'finale') transition();
    finale = phase === 'finale';
    reading = phase === 'letter';
    if (finale) reset();
  }, { signal });
  ctx.bus.addEventListener('world:enter', () => { inside = true; }, { signal });
  ctx.bus.addEventListener('world:exit', () => { inside = false; transition(); }, { signal });
  ctx.bus.addEventListener('memory:open', () => { memory = true; }, { signal });
  ctx.bus.addEventListener('memory:close', () => { memory = false; }, { signal });

  return {
    setDawn: layers.setDawn,
    update() {
      if (finale) return;
      const seconds = phase();
      const blend = smoothstep(uTime.value - start, 0, 8);
      const snow = smoothstep(seconds, 150, 180) * (1 - smoothstep(seconds, 300, 330));
      const clear = smoothstep(seconds, 330, 363) * (1 - smoothstep(seconds, 420, 450));
      uFlurry.value = lerp(previousSnow, snow, blend);
      uClear.value = lerp(previousClear, clear, blend);
      const gust = snow * (.34 + .14 * Math.cos(seconds * .43) + .07 * Math.cos(seconds * .83));
      const wind = THREE.MathUtils.clamp(calm + gust - .18 * clear, 0, 1);
      uWind.value = inside || reduced?.matches ? calm : lerp(previousWind, wind, blend);
      const density = layers.hasSnow() ? uFlurry.value : .26 * (1 - uClear.value) + .74 * uFlurry.value;
      veil.visible = density > 0 && !reading && !inside && !memory && !reduced?.matches;
      if (veil.visible) {
        const shear = .36 * Math.sin(seconds * .43) + .08 * Math.sin(seconds * .83);
        veil.material.uniforms.density.value = density;
        veil.material.uniforms.shear.value = lerp(previousShear, shear, blend);
        veil.material.uniforms.pixels.value = ctx.canvas.height;
      }
    },
    dispose() {
      listeners.abort();
      layers.dispose();
      reset();
    },
  };
}
