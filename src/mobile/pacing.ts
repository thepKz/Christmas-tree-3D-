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
    if (now - deadline >= interval - 1) deadline = now;
    deadline += interval;
    return true;
  };
}

function thermalTier(initial: Tier) {
  let last = -1, elapsed = 0, frames = 0, streak = 0;
  function reset() {
    last = -1;
    elapsed = frames = streak = 0;
  }
  function sample(now: number, tier: Tier): Tier {
    if (last < 0 || now <= last || now - last > 500) {
      reset();
      last = now;
      return tier;
    }
    elapsed += now - last;
    last = now;
    frames++;
    if (elapsed < 1000) return tier;
    const mean = elapsed / frames;
    if (mean > 22 && tier > 0) streak = Math.min(0, streak) - elapsed;
    else if (mean < 18.5 && tier < initial) streak = Math.max(0, streak) + elapsed;
    else streak = 0;
    frames = elapsed = 0;
    if (streak > -10_000 && streak < 30_000) return tier;
    const next = tier + Math.sign(streak);
    reset();
    return next as Tier;
  }
  return { sample, reset };
}

export function mobilePacing(quality: Quality, dpr: number | (() => number), signal: AbortSignal) {
  const initial = quality.tier;
  const thermal = thermalTier(initial);
  let saver = quality.tier === 0;
  try {
    const stored = localStorage.getItem(powerKey);
    if (stored === '30' || stored === '60') saver = stored === '30';
  } catch {}
  const due = frameGate();
  let resting = false;
  let adaptive = quality.scale;
  const bounds = () => renderLimits(quality.tier, innerWidth, innerHeight, typeof dpr === 'number' ? dpr : dpr());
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
    quality.tier = initial;
    updateBounds();
    const value = quality.scale;
    Object.defineProperty(quality, 'scale', { writable: true, value });
  }, { once: true });
  return {
    get saver() { return saver; },
    togglePower() {
      thermal.reset();
      const previous = quality.scale;
      saver = !saver;
      try { localStorage.setItem(powerKey, saver ? '30' : '60'); } catch {}
      if (quality.scale !== previous) resize();
    },
    rest(value: boolean) {
      if (value !== resting) thermal.reset();
      resting = value;
    },
    pause() { thermal.reset(); due(0, 0); },
    render(now: number, visible: boolean) {
      if (!visible) thermal.reset();
      if (!due(now, !visible ? 0 : resting ? 15 : saver ? 30 : 60)) return false;
      if (!resting && !saver && initial > 0) {
        const next = thermal.sample(now, quality.tier);
        if (next !== quality.tier) {
          quality.tier = next;
          resize();
        }
      }
      return true;
    },
  };
}
