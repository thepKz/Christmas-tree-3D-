import type { Quality, Tier } from '../types';

const frameTiming = new WeakSet<Quality>();
const timerExtension = 'EXT_disjoint_timer_query_webgl2';

/** Initial tier guess; the adaptive loop corrects it from real frame times. ?tier=0|1|2 forces one. */
export function detectQuality(renderer: { capabilities: { maxTextureSize: number }; getContext?(): WebGLRenderingContext | WebGL2RenderingContext }): Quality {
  const forced = new URLSearchParams(location.search).get('tier');
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ||
    (matchMedia('(pointer: coarse) and (hover: none)').matches && Math.min(screen.width, screen.height) <= 600);
  let tier: Tier = isMobile ? 1 : 2;
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
  if (isMobile && (cores <= 4 || mem <= 3)) tier = 0;
  if (renderer.capabilities.maxTextureSize < 8192) tier = Math.min(tier, 1) as Tier;
  if (forced === '0' || forced === '1' || forced === '2') tier = Number(forced) as Tier;
  const quality = { tier, isMobile, scale: 1 };
  if (!renderer.getContext?.().getExtension(timerExtension)) frameTiming.add(quality);
  return quality;
}

/** Max device pixel ratio per tier (lanes 8/10: DPR 1.25–1.75 on phones). */
export const DPR_CAP: Record<Tier, number> = { 0: 1.25, 1: 1.6, 2: 2 };

/**
 * GPU frame time via EXT_disjoint_timer_query_webgl2. Frame-interval timing is useless for adapting quality:
 * an embedded/throttled browser caps rAF at 20-33 ms even on an RTX GPU, which made the old loop drop the
 * resolution to 0.6 and reallocate buffers again and again (visible stutter). null when unsupported.
 */
export class GpuTimer {
  private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  private pending: WebGLQuery[] = [];
  private active: WebGLQuery | null = null;
  lastMs: number | null = null;
  constructor(private gl: WebGL2RenderingContext) {
    this.ext = gl.getExtension(timerExtension);
    gl.canvas.addEventListener('webglcontextlost', () => {
      this.ext = this.active = this.lastMs = null;
      this.pending.length = 0;
    });
    gl.canvas.addEventListener('webglcontextrestored', () => {
      this.ext = gl.getExtension(timerExtension);
    });
  }
  get supported() { return !!this.ext; }
  begin() {
    if (!this.ext || this.active || this.pending.length > 3) return;
    this.active = this.gl.createQuery();
    if (this.active) this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.active);
  }
  end() {
    if (!this.ext || !this.active) return;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
    this.pending.push(this.active); this.active = null;
  }
  /** Returns the newest finished GPU time in ms, or null if none finished this frame. */
  poll(): number | null {
    if (!this.ext) return null;
    const gl = this.gl;
    let result: number | null = null;
    while (this.pending.length && gl.getQueryParameter(this.pending[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = this.pending.shift()!;
      const disjoint = gl.getParameter(this.ext.GPU_DISJOINT_EXT);
      if (disjoint) {
        gl.deleteQuery(q);
        for (const query of this.pending) gl.deleteQuery(query);
        this.pending.length = 0;
        this.lastMs = null;
        return null;
      }
      result = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(q);
    }
    if (result !== null) this.lastMs = result;
    return result;
  }
}

/**
 * Adaptive resolution with strong hysteresis: changing scale reallocates every post-processing buffer, so it must
 * be rare. Feed it GPU ms when available (preferred), otherwise frame ms. Steps of 0.1, floor 0.7, at most one change
 * per ~3 s, with longer windows for mobile rAF timing, which includes display sync.
 */
export class AdaptiveScale {
  private samples: number[] = [];
  private streak = 0;
  private cooldown = 0;
  private activeMs = 0;
  private previous = performance.now();
  private ceiling = 1;
  constructor(private q: Quality, private budgetMs = 13) {}
  tick(ms: number | null): boolean {
    if (document.hidden) return false;
    if (this.q.isMobile) {
      const now = performance.now();
      const elapsed = now - this.previous;
      this.previous = now;
      if (elapsed > 60_000) {
        this.ceiling = 1;
        this.activeMs = 0;
      } else if (elapsed < 1000) this.activeMs += elapsed;
      if (this.activeMs >= 600_000 && this.ceiling === 1) {
        this.ceiling = Math.max(0.7, Math.round((this.q.scale - 0.1) * 10) / 10);
        if (this.q.scale > this.ceiling) {
          this.q.scale = this.ceiling;
          this.cooldown = 3;
          this.streak = this.samples.length = 0;
          return true;
        }
      }
    }
    if (ms === null || ms > 250 || ms <= 0) return false;
    this.samples.push(ms);
    if (this.samples.length < 60) return false;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const p75 = sorted[Math.floor(sorted.length * 0.75)];
    this.samples.length = 0;
    if (this.cooldown > 0) { this.cooldown--; return false; }
    const mobileFrame = this.q.isMobile && frameTiming.has(this.q);
    const slow = mobileFrame ? 22 : this.budgetMs * 1.15;
    const fast = mobileFrame ? 17.6 : this.budgetMs * 0.6;
    const dir = p75 > slow ? -1 : p75 < fast ? 1 : 0;
    this.streak = dir === 0 ? 0 : (Math.sign(this.streak) === dir ? this.streak + dir : dir);
    if (Math.abs(this.streak) < (mobileFrame ? (dir < 0 ? 3 : 6) : 2)) return false;
    const old = this.q.scale;
    this.q.scale = Math.round(Math.min(this.ceiling, Math.max(0.7, old + 0.1 * dir)) * 10) / 10;
    this.streak = 0;
    if (old !== this.q.scale) { this.cooldown = 3; return true; }
    return false;
  }
}
