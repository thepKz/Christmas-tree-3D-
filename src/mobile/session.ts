import type { Ctx } from '../types';

type WebKitDocument = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element };
type WebKitRoot = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type Landscape = ScreenOrientation & { lock?: (mode: 'landscape') => Promise<void> };

export function playSession(ctx: Ctx, signal: AbortSignal, onChange: () => void) {
  const doc = document as WebKitDocument;
  const root = doc.documentElement as WebKitRoot;
  const installed = !!(navigator as Navigator & { standalone?: boolean }).standalone ||
    matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const standard = typeof root.requestFullscreen === 'function' && doc.fullscreenEnabled !== false;
  const supported = standard || !!(root.webkitRequestFullscreen && doc.webkitFullscreenEnabled !== false);
  const full = () => installed || !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  const orientation = screen.orientation as Landscape | undefined;
  let playing = false, away = false, lost = false;
  let wake: WakeLockSentinel | undefined;
  let requesting = false, locked = false, locking = false;
  const visible = () => !document.hidden && !away && !lost && !signal.aborted;

  async function keepAwake() {
    if (!visible() || !playing) {
      void wake?.release().catch(() => {});
      wake = undefined;
      return;
    }
    if (!navigator.wakeLock || requesting || (wake && !wake.released)) return;
    requesting = true;
    try {
      const lease = await navigator.wakeLock.request('screen');
      if (visible() && playing) wake = lease;
      else await lease.release();
    } catch {}
    finally { requesting = false; }
  }

  async function landscape() {
    if (!orientation?.lock || locking) return;
    try {
      if (!full() || signal.aborted) {
        if (locked) orientation.unlock();
        locked = false;
      } else if (visible() && playing && !locked) {
        locking = true;
        await orientation.lock('landscape');
        locked = true;
        if (signal.aborted || !full()) orientation.unlock();
      }
    } catch { locked = false; }
    finally { locking = false; }
  }

  async function enter() {
    if (!full()) {
      try {
        if (standard) {
          await root.requestFullscreen({ navigationUI: 'hide' });
        } else await root.webkitRequestFullscreen?.();
      } catch { return; }
    }
    void landscape();
    void keepAwake();
  }

  function sync() {
    if (!visible()) locked = false;
    void keepAwake();
    void landscape();
    if (!signal.aborted) onChange();
  }
  const { renderer, canvas } = ctx;
  const original = renderer.setAnimationLoop;
  const register: typeof original = callback => {
    renderer.setAnimationLoop = original;
    original.call(renderer, callback && ((time, frame) => {
      if (signal.aborted || visible()) callback(time, frame);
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
  for (const event of ['webkitfullscreenchange', 'fullscreenchange', 'visibilitychange']) {
    doc.addEventListener(event, sync, { signal });
  }
  signal.addEventListener('abort', () => {
    if (renderer.setAnimationLoop === register) renderer.setAnimationLoop = original;
    sync();
  }, { once: true });
  return { installed, supported, full, enter, play(value: boolean) { playing = value; sync(); } };
}
