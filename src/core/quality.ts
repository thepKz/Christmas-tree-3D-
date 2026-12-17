import type { Quality, Tier } from '../types';

/** Initial tier guess; the adaptive loop corrects it from real frame times. ?tier=0|1|2 forces one. */
export function detectQuality(renderer: { capabilities: { maxTextureSize: number } }): Quality {
  const forced = new URLSearchParams(location.search).get('tier');
  const isMobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  let tier: Tier = isMobile ? 1 : 2;
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
  if (isMobile && (cores <= 4 || mem <= 3)) tier = 0;
  if (renderer.capabilities.maxTextureSize < 8192) tier = Math.min(tier, 1) as Tier;
  if (forced === '0' || forced === '1' || forced === '2') tier = Number(forced) as Tier;
  return { tier, isMobile, scale: 1 };
}

/** Max device pixel ratio per tier (lanes 8/10: DPR 1.25–1.75 on phones). */
export const DPR_CAP: Record<Tier, number> = { 0: 1.25, 1: 1.6, 2: 2 };

/**
 * Adaptive resolution: keeps the frame under budget by scaling the render resolution.
 * Call tick(frameMs) every frame; returns true when the scale changed.
 */
export class AdaptiveScale {
  private samples: number[] = [];
  private cooldown = 0;
  constructor(private q: Quality, private targetMs = 16.9) {}
  tick(frameMs: number): boolean {
    if (frameMs > 250 || document.hidden) return false; // hidden/throttled tab: not a real GPU measurement
    this.samples.push(frameMs);
    if (this.samples.length < 45) return false;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const p75 = sorted[Math.floor(sorted.length * 0.75)];
    this.samples.length = 0;
    if (this.cooldown-- > 0) return false;
    const old = this.q.scale;
    if (p75 > this.targetMs * 1.12) this.q.scale = Math.max(0.6, old - 0.1);
    else if (p75 < this.targetMs * 0.8) this.q.scale = Math.min(1, old + 0.05);
    if (old !== this.q.scale) { this.cooldown = 2; return true; }
    return false;
  }
}
