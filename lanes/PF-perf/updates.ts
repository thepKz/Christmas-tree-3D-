import type { SceneModule } from '../../src/types';

type Overlay = { report(): object };
type Composer = { render(dt: number): void };

export function measureUpdates(modules: SceneModule[], post: Composer, perf: Overlay) {
  const windowSize = 220;
  const samples = modules.map(() => new Float64Array(windowSize));
  const rendering = new Float64Array(windowSize);
  let frames = 0;
  for (const [index, module] of modules.entries()) {
    const update = module.update;
    if (!update) continue;
    const times = samples[index];
    module.update = function (dt, time) {
      const start = performance.now();
      update.call(this, dt, time);
      times[frames % windowSize] = performance.now() - start;
    };
  }
  const render = post.render;
  post.render = function (dt) {
    const start = performance.now();
    render.call(this, dt);
    rendering[frames++ % windowSize] = performance.now() - start;
  };
  const report = perf.report.bind(perf);
  perf.report = () => {
    const count = Math.min(windowSize, frames);
    const mean = (times: Float64Array) => +(times.reduce((sum, ms) => sum + ms, 0) / Math.max(count, 1)).toFixed(4);
    const total = new Float64Array(count);
    const updateMs = Object.fromEntries(modules.map((module, index) => {
      for (let frame = 0; frame < count; frame++) total[frame] += samples[index][frame];
      return [module.name, module.update ? mean(samples[index]) : null];
    }));
    const p95 = total.sort()[Math.floor(count * .95)] ?? 0;
    return { ...report(), cpu: { count, updateMs, totalMs: mean(total), p95Ms: +p95.toFixed(3), renderMs: mean(rendering) } };
  };
}
