import type { Ctx, Quality, Tier } from '../types';

export function striding(ctx: Ctx) {
  const player = ctx.player;
  return !!player?.active && 'anim' in player && (player.anim === 'walk' || player.anim === 'run');
}

export function streetView(ctx: Ctx, camera = ctx.camera) {
  return ctx.quality.tier < 2 && !!ctx.player?.active && (camera.fov >= 49 || striding(ctx));
}

export function walkOverview(ctx: Ctx, camera = ctx.camera) {
  return ctx.quality.tier === 0 && streetView(ctx,camera);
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

export function detailPhone() {
  const device = globalThis.navigator as Navigator & { deviceMemory?: number };
  if (!device) return false;
  return /iPhone/i.test(device.userAgent) || (/Android/i.test(device.userAgent) &&
    device.hardwareConcurrency >= 6 && (device.deviceMemory ?? 4) >= 4);
}

export function refineMobileTier(quality: Quality, query: URLSearchParams, sample = sampleMotion) {
  if (!quality.isMobile || quality.tier === 2 || /^[012]$/.test(query.get('tier') ?? '')) return;
  if (detailPhone()) { quality.tier = 1; return; }
  if (quality.tier === 0) return;
  sample();
  let slow = 0;
  for (let count = 1; count <= 3; count++) {
    if (sample() >= 1.2) slow++;
    if (slow === 2) { quality.tier = 0; return; }
    if (count - slow === 2) return;
  }
}
