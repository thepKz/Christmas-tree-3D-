import type { Quality, Tier } from '../types';

const powerKey = 'gift:fps';

export function renderLimits(tier: Tier, width: number, height: number, dpr: number) {
  const pixels = [450_000, 800_000, 1_150_000][tier];
  const ceiling = Math.min(1, Math.sqrt(pixels / Math.max(1, width * height)) / dpr);
  return { ceiling, floor: Math.min(ceiling, [0.8, 0.75, 0.8][tier]) };
}

export function frameGate() {
  let deadline = 0, rate = 0;
  return (now: number, fps: number) => {
    if (rate !== fps) { rate = fps; deadline = now; }
    if (!fps || now + 1 < deadline) return false;
    const interval = 1000 / fps;
    if (now - deadline > interval) deadline = now;
    deadline += interval;
    return true;
  };
}

export function mobilePacing(quality: Quality, dpr: number, signal: AbortSignal) {
  let saver = quality.tier === 0;
  try {
    const stored = localStorage.getItem(powerKey);
    if (stored === '30' || stored === '60') saver = stored === '30';
  } catch {}
  const due = frameGate();
  let resting = false;
  let adaptive = quality.scale;
  const bounds = () => renderLimits(quality.tier, innerWidth, innerHeight, dpr);
  let limits = bounds();
  const updateBounds = () => { limits = bounds(); };
  window.addEventListener('resize', updateBounds, { capture: true, signal });
  Object.defineProperty(quality, 'scale', {
    configurable: true,
    get: () => saver ? limits.floor : Math.max(limits.floor, Math.min(limits.ceiling, adaptive)),
    set: (value: number) => { if (!saver && !resting) adaptive = value; },
  });
  const resize = () => window.dispatchEvent(new Event('resize'));
  if (quality.scale !== adaptive) resize();
  signal.addEventListener('abort', () => {
    const value = quality.scale;
    Object.defineProperty(quality, 'scale', { writable: true, value });
  }, { once: true });
  return {
    get saver() { return saver; },
    togglePower() {
      const previous = quality.scale;
      saver = !saver;
      try { localStorage.setItem(powerKey, saver ? '30' : '60'); } catch {}
      if (quality.scale !== previous) resize();
    },
    rest(value: boolean) { resting = value; },
    render(now: number, visible: boolean) { return due(now, !visible ? 0 : resting ? 15 : saver ? 30 : 60); },
  };
}
