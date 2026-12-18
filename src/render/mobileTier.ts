import type { Ctx, Quality, Tier } from '../types';
import { plazaLink } from './plazaLink.ts';

export function walkOverview(ctx: Ctx, camera = ctx.camera) {
  return ctx.quality.tier === 0 && !!ctx.player?.active && camera.fov >= 49;
}

export function hairDetail(tier: Tier, fov: number) {
  return tier === 0 ? Math.max(0, Math.min(1, (56 - fov) / 10)) : 1;
}

function sampleMotion() {
  const start = performance.now();
  let projection = 0;
  for (let index = 0; index < 24000; index++) projection += Math.sin(index * .01) * Math.cos(index * .03);
  return Number.isFinite(projection) ? performance.now() - start : 0;
}

export function refineMobileTier(quality: Quality, query: URLSearchParams, sample = sampleMotion) {
  if (!quality.isMobile || quality.tier !== 1 || /^[012]$/.test(query.get('tier') ?? '')) return;
  if (plazaLink()) { quality.tier = 0; return; }
  sample();
  let slow = 0;
  for (let count = 1; count <= 3; count++) {
    if (sample() >= 1.2) slow++;
    if (slow === 2) { quality.tier = 0; return; }
    if (count - slow === 2) return;
  }
}
