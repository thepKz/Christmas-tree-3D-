// Debug overlay: open with ?debug=perf or Ctrl+Shift+D (lauren-agent rule: perf issues need numbers).
// Shows fps, frame-time graph, hitches > 50 ms, draw calls, triangles, render scale; "JSON" copies a report.
import type * as THREE from 'three';
import type { Quality } from '../types';

export class PerfOverlay {
  private el: HTMLDivElement | null = null;
  private cv!: HTMLCanvasElement;
  private times: number[] = [];
  private hitches = 0;
  private frames = 0;
  private worst = 0;
  private gpuMs: number | null = null;

  constructor(private renderer: THREE.WebGLRenderer, private q: Quality) {
    if (new URLSearchParams(location.search).get('debug') === 'perf') this.toggle();
    addEventListener('keydown', (e) => { if (e.ctrlKey && e.shiftKey && e.code === 'KeyD') this.toggle(); });
  }

  toggle() {
    if (this.el) { this.el.remove(); this.el = null; return; }
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;font:11px/1.4 ui-monospace,monospace;color:#cfe;background:rgba(0,0,0,.72);padding:6px 8px;border-radius:6px;pointer-events:auto';
    el.innerHTML = '<div data-t></div><canvas width="220" height="50" style="display:block;margin:4px 0"></canvas><button data-j style="font:inherit">JSON</button>';
    this.cv = el.querySelector('canvas')!;
    el.querySelector<HTMLButtonElement>('[data-j]')!.onclick = () => {
      const r = this.report(); navigator.clipboard?.writeText(JSON.stringify(r, null, 2)); console.log('[perf]', r);
    };
    document.body.appendChild(el); this.el = el;
  }

  report() {
    const info = this.renderer.info;
    const sorted = [...this.times].sort((a, b) => a - b);
    const pct = (p: number) => +(sorted[Math.floor(sorted.length * p)] ?? 0).toFixed(2);
    return {
      // rolling fps over the last ~2 s of real frames (the old since-load average counted hidden-tab time)
      fps: +(1000 / (this.times.slice(-120).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(120, this.times.length)))).toFixed(1),
      p50: pct(0.5), p95: pct(0.95), worst: +this.worst.toFixed(1), hitches50ms: this.hitches,
      calls: info.render.calls, triangles: info.render.triangles, textures: info.memory.textures, geometries: info.memory.geometries,
      tier: this.q.tier, scale: this.q.scale, dpr: this.renderer.getPixelRatio(),
      gpuMs: this.gpuMs === null ? null : +this.gpuMs.toFixed(2),
    };
  }

  frame(ms: number, gpuMs: number | null = null) {
    this.gpuMs = gpuMs;
    this.frames++;
    if (document.hidden || ms > 1000) return; // hidden/throttled tab: not a frame the user saw
    if (ms > 50 && this.frames > 30) this.hitches++;
    if (this.frames > 30) this.worst = Math.max(this.worst, ms);
    this.times.push(ms); if (this.times.length > 220) this.times.shift();
    if (!this.el || this.frames % 10) return;
    const r = this.report();
    this.el.querySelector('[data-t]')!.textContent =
      `${r.fps} fps  gpu ${r.gpuMs ?? '?'}ms  p95 ${r.p95}ms  hitch ${r.hitches50ms}  calls ${r.calls}  tris ${(r.triangles / 1000).toFixed(0)}k  tier ${r.tier}  scale ${r.scale.toFixed(2)}`;
    const g = this.cv.getContext('2d')!; g.clearRect(0, 0, 220, 50);
    g.fillStyle = 'rgba(255,80,80,.35)'; g.fillRect(0, 50 - 33.3, 220, 1);   // 33 ms line
    g.fillStyle = 'rgba(80,255,150,.35)'; g.fillRect(0, 50 - 16.7, 220, 1);  // 16.7 ms line
    this.times.forEach((t, i) => { g.fillStyle = t > 33 ? '#f66' : t > 17.5 ? '#fc6' : '#6f9'; g.fillRect(i, 50 - Math.min(50, t), 1, Math.min(50, t)); });
  }
}
