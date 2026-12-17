import type { BusEvents, Ctx } from '../types';
import { DPR_CAP } from '../core/quality';
import { mobilePacing } from './pacing';

type WebKitDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type WebKitRoot = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type Landscape = ScreenOrientation & { lock?: (mode: 'landscape') => Promise<void> };

export function playSession(ctx: Ctx, signal: AbortSignal, onChange: () => void) {
  const doc = document as WebKitDocument;
  const root = doc.documentElement as WebKitRoot;
  const fullscreen = matchMedia('(display-mode: fullscreen)');
  const installed = !!(navigator as Navigator & { standalone?: boolean }).standalone ||
    matchMedia('(display-mode: standalone)').matches || fullscreen.matches;
  const standard = typeof root.requestFullscreen === 'function' && doc.fullscreenEnabled !== false;
  const supported = standard || !!(root.webkitRequestFullscreen && doc.webkitFullscreenEnabled !== false);
  const element = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  const full = () => fullscreen.matches || element();
  const orientation = screen.orientation as Landscape | undefined;
  let playing = false, away = false, frozen = false, lost = false;
  let wake: WakeLockSentinel | undefined;
  let requesting = false, attempted = false, entering = false, revoked = false;
  const visible = () => !document.hidden && !away && !frozen && !lost && !signal.aborted;

  async function keepAwake() {
    if (!visible() || !playing) {
      void wake?.release().catch(() => {});
      wake = undefined;
      return;
    }
    if (!navigator.wakeLock || requesting || (wake && !wake.released)) return;
    revoked = false;
    requesting = true;
    try {
      const lease = await navigator.wakeLock.request('screen');
      if (visible() && playing) {
        wake = lease;
        lease.addEventListener('release', () => {
          if (wake === lease) { wake = undefined; revoked = true; }
        }, { once: true });
      }
      else await lease.release();
    } catch {}
    finally { requesting = false; }
  }

  async function landscape() {
    if (!orientation?.lock) return;
    if (!full() || !visible() || !playing) {
      if (attempted) try { orientation.unlock(); } catch {}
      attempted = false;
      return;
    }
    if (attempted) return;
    attempted = true;
    try {
      await orientation.lock('landscape');
      if (!attempted) orientation.unlock();
    } catch {}
  }

  async function enter() {
    if (entering) return;
    entering = true;
    try {
      if (!full()) {
        if (standard) {
          await root.requestFullscreen({ navigationUI: 'hide' });
        } else await root.webkitRequestFullscreen?.();
      }
    } catch {} finally { entering = false; sync(); }
  }

  async function exit() {
    try {
      if (doc.fullscreenElement) await doc.exitFullscreen();
      else if (doc.webkitFullscreenElement) await doc.webkitExitFullscreen?.();
    } catch {} finally { sync(); }
  }

  function sync() {
    if (!visible()) pacing.pause();
    void keepAwake();
    void landscape();
    if (!signal.aborted) onChange();
  }
  const { renderer, canvas } = ctx;
  const pacing = mobilePacing(ctx.quality, () => Math.min(devicePixelRatio, DPR_CAP[ctx.quality.tier]), signal);
  ctx.bus.addEventListener('story:phase', event => {
    const { phase } = (event as CustomEvent<BusEvents['story:phase']>).detail;
    pacing.scene(phase === 'explore');
  }, { signal });
  ctx.bus.addEventListener('mode:change', () => pacing.scene(), { signal });
  const original = renderer.setAnimationLoop;
  const register: typeof original = callback => {
    renderer.setAnimationLoop = original;
    original.call(renderer, callback && ((time, frame) => {
      const { programs, memory } = renderer.info;
      if (signal.aborted || pacing.render(time, visible(), (programs?.length ?? 0) + memory.geometries)) callback(time, frame);
    }));
  };
  renderer.setAnimationLoop = register;
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    renderer.properties.dispose();
    sync();
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    sync();
  }, { signal });
  window.addEventListener('pagehide', () => { away = true; sync(); }, { signal });
  window.addEventListener('pageshow', () => { away = false; sync(); }, { signal });
  doc.addEventListener('freeze', () => { frozen = true; sync(); }, { signal });
  doc.addEventListener('resume', () => { frozen = false; sync(); }, { signal });
  fullscreen.addEventListener('change', sync, { signal });
  doc.addEventListener('pointerdown', () => {
    if (playing && revoked) void keepAwake();
  }, { signal, passive: true });
  for (const event of ['webkitfullscreenchange', 'fullscreenchange', 'fullscreenerror', 'webkitfullscreenerror', 'visibilitychange']) {
    doc.addEventListener(event, sync, { signal });
  }
  signal.addEventListener('abort', () => {
    if (renderer.setAnimationLoop === register) renderer.setAnimationLoop = original;
    sync();
  }, { once: true });
  return {
    installed, supported, full, element, enter, exit,
    get lost() { return lost; },
    get saver() { return pacing.saver; },
    rest: pacing.rest, togglePower: pacing.togglePower,
    play(value: boolean) { playing = value; sync(); },
  };
}
