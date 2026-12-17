import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';

const label = process.env.PF_RUN || 'after';
const base = `assets-src/PF-perf/${label}`;
mkdirSync(base, { recursive: true });
const server = await createServer({ cacheDir: 'assets-src/PF-perf/.vite', logLevel: 'error',
  plugins: process.env.PF_BASE ? [{ name: 'baseline', enforce: 'pre', load(id) {
    const file = id.replaceAll('\\', '/').split('/src/')[1];
    if (file?.endsWith('.ts') && !id.includes('node_modules')) return execFileSync('git', ['show', `d803328:src/${file}`], { encoding: 'utf8' });
  } }] : [],
  server: { host: '127.0.0.1', port: 5286, strictPort: true, watch: null, hmr: false } });
await server.listen();
const origin = server.resolvedUrls.local[0];
registerHooks({ load(url, context, next) {
  const result = next(url, context);
  if (url.endsWith('/tests/e2e/doors.mjs')) {
    return { ...result, source: result.source.toString().replaceAll('await door.innerText()', "await door.getAttribute('aria-label')")
      .replace('const ahead = forward.dot(exit)', 'if (!forward.lengthSq()) camera.getWorldDirection(forward).setY(0).normalize(); const ahead = forward.dot(exit)')
      .replace('visit.outside = await plaza();', 'await page.waitForTimeout(5100); visit.outside = await plaza();') };
  }
  if (!url.endsWith('/tests/e2e/harness.mjs')) return result;
  return { ...result, source: result.source.toString().replace('http://127.0.0.1:5190/', origin).replace('assets-src/V-qa', base) };
} });

async function profile(page) {
  return page.evaluate(async () => {
    const { scene, renderer } = __ctx;
    const names = 'environment village sky tree props ornaments lights memories particles mobile story character vfx net sound'.split(' ');
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const draws = [];
    const draw = renderer.renderBufferDirect;
    renderer.renderBufferDirect = function (camera, world, geometry, material, object, group) {
      const stats = renderer.info.render;
      const { calls, triangles } = stats;
      draw.call(this, camera, world, geometry, material, object, group);
      let root = object;
      while (root.parent && root.parent !== scene) root = root.parent;
      draws.push([names[scene.children.indexOf(root)] || 'post', object.name || object.parent?.name,
        material.name || material.type, stats.calls - calls, stats.triangles - triangles, object.count || 1]);
    };
    await frame();
    renderer.renderBufferDirect = draw;
    const { PerfOverlay } = await import('/src/core/perf.ts');
    const original = PerfOverlay.prototype.frame;
    const before = scene.onBeforeRender, after = scene.onAfterRender;
    let overlay, hidden, visible;
    PerfOverlay.prototype.frame = function (...args) { overlay = this; original.apply(this, args); };
    scene.onBeforeRender = function (...args) {
      before.apply(this, args);
      if (hidden) { visible = hidden.visible; hidden.visible = false; }
    };
    scene.onAfterRender = function (...args) {
      if (hidden) hidden.visible = visible;
      after.apply(this, args);
    };
    const reports = {};
    try {
      for (const index of [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 12]) {
        hidden = scene.children[index];
        for (let skip = 0; skip < 9; skip++) await frame();
        const samples = [];
        for (let sample = 0; sample < 15; sample++) { await frame(); samples.push(overlay.report()); }
        reports[names[index] || 'all'] = samples.sort((left, right) => left.gpuMs - right.gpuMs)[7];
      }
    } finally {
      PerfOverlay.prototype.frame = original;
      scene.onBeforeRender = before;
      scene.onAfterRender = after;
    }
    return { reports, draws, groups: scene.children.map(group => group.name) };
  });
}

try {
  const { run, ready, enter, startWalk, perf, shot, dev } = await import('../../tests/e2e/harness.mjs');
  const cases = {};
  if (process.argv.includes('stall')) cases.stall = async (open, data) => {
    const page = await open(667, 375);
    await ready(page, dev);
    const calls = [];
    await page.route('**/models/village/interior_01.glb', async route => {
      calls.push(route.request().method());
      await new Promise(resolve => setTimeout(resolve, 6000));
      await route.abort().catch(() => {});
    });
    data.room = await page.evaluate(async () => {
      const [{ layout }, { thresholds }, { loadRoom }, { paints }] = await Promise.all([
        import('/src/village/layout.ts'), import('/src/village/doors.ts'), import('/src/village/rooms.ts'), import('/src/village/materials.ts'),
      ]);
      const [door] = thresholds(layout(1), new Map());
      const room = await loadRoom(__ctx, door, await paints(__ctx));
      const result = { model: room.model.name, exit: !!room.exit, spawn: !!room.spawn };
      room.dispose();
      return result;
    });
    await page.waitForTimeout(1600);
    const warnings = data.console.filter(item => item.text.includes('[gltf] timeout')).reduce((total, item) => total + item.count, 0);
    console.log(data.room, calls, 'timeouts:', warnings);
    assert.deepEqual(calls, ['GET']);
    assert.equal(warnings, 1);
    assert.deepEqual(data.room, { model: 'handmade', exit: true, spawn: true });
  };
  for (const tier of [1, 2, 0]) for (const [width, height] of [[667, 375], [1366, 768]]) {
    const name = `t${tier}-${width}`;
    cases[name] = async (open, data) => {
      const page = await open(width, height);
      data.load = await ready(page, `${dev}&tier=${tier}`);
      await enter(page, { mobile: data.load.mobile });
      for (const phase of ['explore', 'walk']) {
        if (phase === 'walk') await startWalk(page);
        const report = await perf(page);
        assert.equal(report.tier, tier);
        data[phase] = report;
        await shot(page, `${name}-${phase}`);
        report.peak = await page.evaluate(async () => {
          const info = __ctx.renderer.info.render;
          let calls = 0, triangles = 0;
          for (let frame = 0; frame < 60; frame++) {
            await new Promise(resolve => requestAnimationFrame(resolve));
            calls = Math.max(calls, info.calls);
            triangles = Math.max(triangles, info.triangles);
          }
          return { calls, triangles };
        });
        console.log(name, phase, report.calls, report.triangles, report.gpuMs, report.dpr, report.peak);
        if (process.env.PF_PROFILE && width === (tier === 2 ? 1366 : 667)) {
          const details = await profile(page);
          writeFileSync(`${base}/${name}-${phase}.json`, JSON.stringify(details, null, 2));
        }
      }
      if (!process.env.PF_BASE && label !== 'before') {
        const calls = tier === 2 ? 95 : 80, triangles = tier === 2 ? 900000 : 450000;
        for (const report of [data.explore, data.walk]) {
          assert(Math.max(report.calls, report.peak.calls) <= calls);
          assert(Math.max(report.triangles, report.peak.triangles) <= triangles);
        }
        assert(!data.console.some(item => item.type === 'error' || /\[gltf\]|\[boot\]/.test(item.text)));
      }
    };
  }
  if (process.argv.includes('doors')) await import('../../tests/e2e/doors.mjs');
  else if (process.argv.some(arg => /^\d+x\d+$/.test(arg))) await import('../../tests/e2e/gift.mjs');
  else await run(cases);
} finally { await server.close(); }
