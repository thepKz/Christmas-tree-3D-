import type { Quality, Tier } from '../types';
import { detailPhone } from '../render/mobileTier.ts';

const powerKey = 'gift:fps';

export function renderLimits(tier: Tier, width: number, height: number, dpr: number) {
  const phone = tier < 2 && Math.min(width, height) <= 600;
  const pixels = phone && tier === 1 && dpr >= 2 ? 2_000_000 : [450_000, 800_000, 1_150_000][tier];
  const ceiling = Math.max(phone ? .75 : 0, Math.min(1, Math.sqrt(pixels / Math.max(1, width * height)) / dpr));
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
  const minimum = detailPhone() ? 1 : 0;
  const debug = new URLSearchParams(window.location?.search).get('debug') === 'perf';
  const graceMs = 8000, spikeMs = 100, burstMs = 4000;
  let last = -1, resumeAt = 0, resources = 0;
  let lastSpike = -Infinity, previousSpike = -Infinity;
  let elapsed = 0, cost = 0, frames = 0, pressure = 0, recovery = 0;
  function clearWindows() {
    elapsed = cost = frames = pressure = recovery = 0;
  }
  function reset() {
    last = -1;
    lastSpike = previousSpike = -Infinity;
    clearWindows();
  }
  function sample(now: number, tier: Tier, resourceCount: number): Tier {
    const gap = now - last;
    const start = last < 0 || gap <= 0;
    const newAssets = resourceCount > resources;
    resources = resourceCount;
    const spike = gap >= spikeMs || (newAssets && gap > 50);
    const hitch = gap > 2000 || (spike && now - previousSpike > burstMs);
    if (!start && spike) {
      previousSpike = lastSpike;
      lastSpike = now;
    }
    const warming = last < resumeAt;
    last = now;
    if (start || hitch) {
      resumeAt = now + graceMs;
      clearWindows();
      if (debug) {
        const reason = start ? 'scene/resume' : newAssets ? 'load' : 'hitch';
        console.info('[mobile:tier]', Math.round(now), reason, `tier=${tier} gap=${start ? 0 : Math.round(gap)}ms until=${Math.round(resumeAt)}`);
      }
      return tier;
    }
    if (warming) return tier;
    elapsed += gap;
    cost += Math.min(spikeMs, gap);
    frames++;
    if (elapsed < 1000) return tier;
    const mean = cost / frames;
    const weight = mean >= 1000 / 30 ? 2 : 1;
    pressure = mean > 22 && tier > minimum ? pressure + elapsed * weight : 0;
    recovery = mean < 18.5 && tier < initial ? recovery + elapsed : 0;
    const down = pressure >= 10_000;
    const up = recovery >= 30_000;
    const next = (down ? tier - 1 : up ? tier + 1 : tier) as Tier;
    if (debug) console.info('[mobile:tier]', Math.round(now), down ? 'down' : up ? 'up' : 'hold',
      `${tier}->${next} mean=${mean.toFixed(1)}ms pressure=${Math.round(pressure)} recovery=${Math.round(recovery)}ms`);
    frames = elapsed = cost = 0;
    if (next !== tier) pressure = recovery = 0;
    return next;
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
  let resting = false, inScene = true;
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
    scene(active = inScene) {
      inScene = active;
      thermal.reset();
    },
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
    render(now: number, visible: boolean, resourceCount = 0) {
      if (!visible) thermal.reset();
      if (!due(now, !visible ? 0 : resting ? 15 : saver ? 30 : 60)) return false;
      if (inScene && !resting && !saver && initial > 0) {
        const next = thermal.sample(now, quality.tier, resourceCount);
        if (next !== quality.tier) {
          quality.tier = next;
          updateBounds();
          resize();
        }
      }
      return true;
    },
  };
}
