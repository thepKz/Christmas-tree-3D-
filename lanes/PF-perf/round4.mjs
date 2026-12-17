import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { build, preview } from 'vite';

const label = process.env.PF_RUN || 'profile4';
assert.match(label, /^[\w-]+$/);
const output = 'assets-src/PF-perf/' + label;
const root = process.env.PF_ROOT || '.';
const outDir = resolve(output, 'dist');
process.env.QA_PORT = '5287';
registerHooks({ load(url, context, next) {
  const result = next(url, context);
  if (!url.endsWith('/tests/e2e/harness.mjs')) return result;
  return { ...result, source: result.source.toString().replace('assets-src/V-qa/r4', output) };
} });
const qa = await import('../../tests/e2e/harness.mjs');
assert.equal(qa.output, output);
const meter = resolve('lanes/PF-perf/updates.ts').replaceAll('\\', '/');
await build({ root, build: { outDir }, plugins: [{
  name: 'pf-debug-perf', enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/src/main.ts')) return;
    const anchor = '  const perf = new PerfOverlay(renderer, quality);';
    assert(code.includes(anchor));
    return 'import { measureUpdates } from ' + JSON.stringify(meter) + ';\n' +
      code.replace(anchor, anchor + "\n  if (new URLSearchParams(location.search).get('debug') === 'perf') measureUpdates(modules, post, perf);");
  },
}] });
const server = await preview({ root, build: { outDir }, preview: { host: '127.0.0.1', port: Number(process.env.QA_PORT), strictPort: true } });

async function walk(open, data) {
  const page = await open(667, 375, true, 'block');
  data.load = await qa.ready(page, qa.dev + '&tier=1');
  await qa.enter(page, { mobile: data.load.mobile });
  await qa.startWalk(page);
  await page.waitForFunction(() => __ctx.scene.getObjectByName('santa')?.children.length);
  await page.keyboard.press('Control+Shift+d');
  await page.locator('[data-j]').waitFor();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]));
  const start = await metrics();
  const frames = await page.evaluate(async () => {
    const stats = __ctx.renderer.info.render;
    let previous = stats.frame, count = 0;
    const deadline = performance.now() + 60000;
    while (count < 240) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (performance.now() > deadline) throw Error('No frames');
      if (stats.frame !== previous) count++;
      previous = stats.frame;
    }
    return count;
  });
  const end = await metrics();
  const [message] = await Promise.all([
    page.waitForEvent('console', item => item.text().startsWith('[perf]')),
    page.locator('[data-j]').evaluate(button => button.click()),
  ]);
  const report = data.report = await message.args()[1].jsonValue();
  assert.equal(report.tier, 1);
  assert.equal(report.cpu.count, 220);
  assert.equal(Object.keys(report.cpu.updateMs).length, 19);
  assert(!data.console.some(entry => entry.type === 'error' || /\[boot\]|\[gltf\]/.test(entry.text)));
  data.pose = await page.evaluate(() => ({ player: __ctx.player.position.toArray(), camera: __ctx.camera.position.toArray() }));
  data.perFrame = Object.fromEntries(['LayoutCount', 'RecalcStyleCount', 'LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration']
    .map(key => [key, +((end[key] - start[key]) * (key.endsWith('Duration') ? 1000 : 1) / frames).toFixed(4)]));
  console.log(JSON.stringify(report), data.perFrame);
  await qa.shot(page, data.name);
  if (process.env.PF_TRACE === '1') {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.start');
    await page.waitForTimeout(4000);
    const { profile } = await cdp.send('Profiler.stop');
    writeFileSync(output + '/' + data.name + '.cpuprofile', JSON.stringify(profile));
  }
}
try {
  await qa.run({ walk });
} finally { await server.close(); }
