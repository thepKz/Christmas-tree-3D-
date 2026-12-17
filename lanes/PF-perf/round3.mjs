import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { preview } from 'vite';
import { checkBudget } from './budget.mjs';

const label = process.env.PF_RUN || 'after3';
assert.match(label, /^[\w-]+$/);
const output = `assets-src/PF-perf/${label}`;
process.env.QA_PORT = '5286';
registerHooks({ load(url, context, next) {
  const result = next(url, context);
  if (!url.endsWith('/tests/e2e/harness.mjs')) return result;
  return { ...result, source: result.source.toString().replace('assets-src/V-qa/r4', output) };
} });
const qa = await import('../../tests/e2e/harness.mjs');
assert.equal(qa.output, output);
const server = await preview({ root: process.env.PF_ROOT || '.', preview: { host: '127.0.0.1', port: Number(process.env.QA_PORT), strictPort: true } });

function cold() {
  const entries = performance.getEntries().filter(entry => ['navigation', 'resource'].includes(entry.entryType)
    && entry.name.startsWith(location.origin + '/'));
  const files = entries.map(entry => ({ file: new URL(entry.name).pathname, status: entry.responseStatus,
    body: entry.encodedBodySize, transfer: entry.transferSize, decoded: entry.decodedBodySize }));
  return { count: files.length, body: files.reduce((sum, item) => sum + item.body, 0),
    transfer: files.reduce((sum, item) => sum + item.transfer, 0), files: files.sort((left, right) => right.body - left.body) };
}

async function profile() {
  const { scene, renderer } = __ctx;
  const names = 'environment village sky tree props ornaments lights memories particles mobile story character wardrobe santa vfx net social sound hud'.split(' ');
  const groups = scene.children.map(root => root.name);
  if (groups.length !== names.length + Number(groups.at(-1) === 'interior_06') ||
      groups[1] !== 'village' || groups[7] !== 'memories' || groups[11] !== 'character' || groups[13] !== 'santa') {
    throw Error(`Module order changed: ${groups.join(', ')}`);
  }
  const draw = renderer.renderBufferDirect, stats = renderer.info.render;
  const peak = { calls: 0, triangles: 0 }, shares = {};
  let draws = [], heaviest, previous = stats.frame;
  renderer.renderBufferDirect = function (camera, world, geometry, material, object, group) {
    const { calls, triangles } = stats;
    draw.call(this, camera, world, geometry, material, object, group);
    let root = object;
    while (root.parent && root.parent !== scene && root.name !== 'attic-keepsakes') root = root.parent;
    const index = scene.children.indexOf(root);
    const villager = index === 1 && /^(villagers\/|village\/snowfriend$|ice\/reflections$)/.test(object.name);
    const owner = villager ? 'villagers' : root.name === 'attic-keepsakes' ? 'memories' : object.name.startsWith('wardrobe:') ? 'wardrobe' :
      index < 0 ? 'post' : names[index] || 'room';
    draws.push([owner, object.name || object.parent?.name, material.name || material.type, stats.calls-calls, stats.triangles-triangles]);
  };
  const deadline = performance.now() + 30000;
  try {
    for (let frame = 0; frame < 60; frame++) {
      do {
        if (performance.now() > deadline) throw Error('No frames');
        await new Promise(resolve => requestAnimationFrame(resolve));
      } while (previous === stats.frame);
      previous = stats.frame;
      const totals = {};
      let count = 0, sum = 0;
      for (const [owner,,, calls, tris] of draws) {
        const total = totals[owner] ??= [0,0];
        total[0] += calls; total[1] += tris;
        count += calls; sum += tris;
      }
      if (count !== stats.calls || Math.abs(sum - stats.triangles) > .01) throw Error(`Unattributed: ${stats.calls-count}/${stats.triangles-sum}`);
      for (const [owner, [calls, tris]] of Object.entries(totals)) {
        const share = shares[owner] ??= [0,0];
        share[0] = Math.max(share[0], calls); share[1] = Math.max(share[1], tris);
      }
      if (stats.calls > peak.calls) heaviest = draws;
      peak.calls = Math.max(peak.calls, stats.calls);
      peak.triangles = Math.max(peak.triangles, stats.triangles);
      draws = [];
    }
    return { peak, shares, groups, heaviest };
  } finally { renderer.renderBufferDirect = draw; }
}

const cases = {};
for (const tier of [1, 0, 2]) for (const [width, height] of [[667,375], [1366,768]]) {
  const name = `t${tier}-${width}`;
  cases[name] = async (open, data) => {
    const page = await open(width, height, true, 'block');
    data.load = await qa.ready(page, `${qa.dev}&tier=${tier}`);
    await qa.enter(page, { mobile: data.load.mobile });
    async function record(phase) {
      if (tier === 0 && width === 667) {
        for (let segment = 0; segment < 3; segment++) {
          await page.evaluate(async () => {
            const info = __ctx.renderer.info.render;
            let last = info.frame, frames = 0;
            const deadline = performance.now() + 15000;
            while (frames < 74) {
              if (performance.now() > deadline) throw Error('Could not warm the overlay window');
              await new Promise(resolve => requestAnimationFrame(resolve));
              if (last !== info.frame) frames++;
              last = info.frame;
            }
          });
          if (phase === 'walk') await page.keyboard.press('Shift');
        }
      }
      const report = data[phase] = await qa.perf(page);
      assert.equal(report.tier, tier);
      await qa.shot(page, `${name}-${phase}`);
      const { heaviest, groups, peak, shares } = await page.evaluate(profile);
      Object.assign(report, { peak, shares });
      writeFileSync(`${output}/${name}-${phase}.json`, JSON.stringify({ groups, heaviest, report }, null, 2));
      console.log(name, phase, peak.calls, peak.triangles, 'p95', report.p95, 'gpu', report.gpuMs);
    }
    await record('explore');
    await qa.startWalk(page);
    await page.waitForFunction(() => __ctx.scene.getObjectByName('santa')?.children.length);
    await record('walk');
    data.cold = await page.evaluate(cold);
    async function respawn() {
      const home = page.locator('[data-role="home"]');
      if (!await home.isVisible()) await page.locator('.winter-menu').tap();
      await home.tap();
      await page.waitForTimeout(750);
    }
    if (name === 't1-667') {
      await page.keyboard.down('s');
      try { await page.waitForFunction(() => __ctx.player.position.z >= 13.8); }
      finally { await page.keyboard.up('s'); }
      await page.waitForTimeout(450);
      data.plazaPosition = await page.evaluate(() => __ctx.player.position.toArray());
      await record('plaza');
      await page.evaluate(() => { __ctx.player.position.set(2, 0, 16.5); });
      await page.waitForTimeout(750);
      data.ringPosition = await page.evaluate(() => __ctx.player.position.toArray());
      await record('ring');
      await respawn();
    }
    await page.keyboard.down('a');
    await page.keyboard.down('w');
    await page.waitForFunction(() => __ctx.player.position.x < -3.29);
    await page.keyboard.up('a');
    await page.keyboard.up('w');
    await page.locator('.winter-prompt[data-kind=santa]').tap();
    await page.locator('.noel-talk[open]').waitFor();
    await record('santa');
    await page.keyboard.press('Escape');
    await page.locator('.noel-talk').waitFor({ state: 'hidden' });
    await respawn();
    await page.evaluate(() => { __ctx.player.position.set(6.2, 0, -18); });
    await page.getByRole('button', { name: 'Vào phòng áp mái' }).tap();
    await page.waitForFunction(() => !!__ctx.scene.getObjectByName('interior_06')?.getObjectByName('attic-cinema'));
    await page.locator('.village-curtain').waitFor({ state: 'hidden' });
    await record('attic');
    assert(!data.console.some(item => item.type === 'error' || /\[gltf\]|\[boot\]/.test(item.text)));
    if (process.env.PF_BASELINE !== '1') checkBudget(data);
  };
}
try {
  assert.equal(server.resolvedUrls.local[0], new URL(qa.dev).origin + '/');
  if (process.argv.slice(2).some(name => /^\d+x\d+$/.test(name))) await import('../../tests/e2e/gift.mjs');
  else {
    for (const name of process.argv.slice(2)) assert(Object.hasOwn(cases, name), `Unknown case: ${name}`);
    await qa.run(cases);
  }
} finally { await server.close(); }
