import * as THREE from 'three';
import type { BusEvents, Ctx } from '../types';
import { TREE_HEIGHT } from '../tree/profile';

export function lightMotion(ctx: Ctx, group: THREE.Group, anchors: THREE.Vector3[]) {
  const clock = ctx.uniforms.uTime;
  const touch = new THREE.Vector4();
  const wave = new THREE.Vector4(0, 0, 0.12 / TREE_HEIGHT, 0);
  const rhythm = new THREE.Vector3(0, -1, 0);
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let tapped = -Infinity, strength = 0, reach = 0;
  let pulse = -Infinity, beatDuration = 0.5, lastBar = -1;
  let chase = -Infinity, chaseDuration = 2;

  function onTouch(event: Event) {
    const detail = (event as CustomEvent<BusEvents['tree:touch']>).detail;
    if (!(detail.strength > 0) || reduced?.matches) return;
    const point = group.worldToLocal(detail.point.clone());
    let nearest = Infinity;
    for (let index = 0; index < anchors.length; index++) {
      const distance = anchors[index].distanceToSquared(point);
      if (distance < nearest) {
        nearest = distance;
        touch.set(point.x, point.y, point.z, index / (anchors.length - 1));
      }
    }
    reach = 0;
    for (let index = 0; index < anchors.length; index++) {
      const arc = Math.abs(index / (anchors.length - 1) - touch.w);
      reach = Math.max(reach, arc + wave.z * anchors[index].distanceTo(point));
    }
    wave.w = reach * 0.14;
    tapped = clock.value;
    strength = Math.min(1, detail.strength);
  }

  function onBeat(event: Event) {
    const { bpm, bar, beat } = (event as CustomEvent<BusEvents['sound:beat']>).detail;
    if (!(bpm > 0) || !Number.isFinite(bpm) || reduced?.matches) return;
    pulse = clock.value;
    rhythm.z = (beat % 4) * Math.PI / 2;
    beatDuration = 60 / bpm;
    if (bar !== lastBar && bar % 4 === 0) {
      chase = pulse;
      chaseDuration = 4 * beatDuration;
    }
    lastBar = bar;
  }

  ctx.bus.addEventListener('tree:touch', onTouch);
  ctx.bus.addEventListener('sound:beat', onBeat);
  return {
    uniforms: { uTouch: { value: touch }, uWave: { value: wave }, uRhythm: { value: rhythm } },
    update() {
      const now = clock.value;
      const age = now - tapped;
      wave.y = age < 1.2 ? strength * THREE.MathUtils.smoothstep(age, 0, 0.045) : 0;
      wave.x = wave.y ? (reach + wave.w) * Math.max(0, age - 0.045) / 1.155 : 0;
      const phase = (now - pulse) / beatDuration;
      rhythm.x = 0.42 * THREE.MathUtils.smoothstep(phase, 0, 0.14) * (1 - THREE.MathUtils.smoothstep(phase, 0.14, 0.85));
      const sweep = (now - chase) / chaseDuration;
      rhythm.y = sweep < 1 ? sweep * 1.32 - 0.16 : -1;
    },
    dispose() {
      ctx.bus.removeEventListener('tree:touch', onTouch);
      ctx.bus.removeEventListener('sound:beat', onBeat);
    },
  };
}

export type LightUniforms = ReturnType<typeof lightMotion>['uniforms'];
