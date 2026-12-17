import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dev, enter, ready, run, shot, startWalk } from './harness.mjs';

function board() {
  try {
    const csv = execFileSync('nvidia-smi', ['-i', '0', '--query-gpu=temperature.gpu,utilization.gpu,memory.used',
      '--format=csv,noheader,nounits'], { encoding: 'utf8', windowsHide: true, timeout: 4000 });
    const [celsius, gpuPercent, usedMiB] = csv.trim().split(',').map(Number);
    return { celsius, gpuPercent, usedMiB };
  } catch { return null; }
}

function estimate() {
  const { renderer, scene } = __ctx;
  const textures = new Map(), arrays = new Set();
  function count(value) {
    if (!value?.isTexture) return;
    const handle = renderer.properties.get(value).__webglTexture;
    if (!handle || textures.has(handle)) return;
    const images = Array.isArray(value.image) ? value.image : [value.image];
    const pixels = images.reduce((sum, image) => sum + (image?.width || 0) * (image?.height || 0), 0);
    textures.set(handle, pixels * 4 * (value.generateMipmaps ? 4 / 3 : 1));
  }
  scene.traverse(node => {
    const geometry = node.geometry;
    for (const attr of [node.instanceMatrix, node.instanceColor, geometry?.index, ...Object.values(geometry?.attributes ?? {})]) {
      if (attr?.array) arrays.add(attr.array);
    }
    for (const material of [node.material].flat()) {
      if (!material) continue;
      Object.values(material).forEach(count);
      for (const uniform of Object.values(material.uniforms ?? {})) count(uniform.value);
    }
  });
  const textureBytes = Math.round([...textures.values()].reduce((sum, bytes) => sum + bytes, 0));
  const geometryBytes = [...arrays].reduce((sum, array) => sum + array.byteLength, 0);
  return { ...renderer.info.memory, programs: renderer.info.programs.length, counted: textures.size,
    textureBytes, geometryBytes, estimatedBytes: textureBytes + geometryBytes };
}

function walk() {
  const { player, renderer, quality } = __ctx;
  let then = performance.now(), direction = '', distance = 0, inactive = 0;
  const start = then, position = player.position.clone(), times = [];
  function key(type) {
    document.dispatchEvent(new KeyboardEvent(type, { code: direction, key: direction.slice(-1).toLowerCase(), bubbles: true }));
  }
  function tick() {
    const now = performance.now();
    times.push(now - then);
    then = now;
    if (!player.active || document.hidden || renderer.getContext().isContextLost()) inactive++;
    distance += player.position.distanceTo(position);
    position.copy(player.position);
    const next = position.x > 3 ? 'KeyA' : position.x < -3 || !direction ? 'KeyD' : direction;
    if (next !== direction) {
      if (direction) key('keyup');
      direction = next;
      key('keydown');
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.sampleWalk = () => {
    const elapsedMs = Math.round(then - start), frames = times.length;
    times.sort((left, right) => left - right);
    const pct = rank => +times[Math.ceil(frames * rank) - 1].toFixed(2);
    const { calls, triangles } = renderer.info.render;
    const row = { elapsedMs, metres: +distance.toFixed(2), inactive, frames, p50: pct(.5), p95: pct(.95),
      p99: pct(.99), worst: pct(1), over50: times.filter(ms => ms > 50).length, calls, triangles, scale: quality.scale };
    times.length = 0;
    distance = 0;
    return row;
  };
}

const mode = process.argv[2];
assert(['r6-walk', 'r10-walk'].includes(mode), 'Usage: node tests/e2e/soak.mjs r6-walk|r10-walk');
async function soak(open, data, url) {
  const page = await open(667, 375);
  data.load = await ready(page, url);
  if (mode === 'r10-walk') assert.equal(data.load.memories, 6);
  await enter(page, { mobile: true });
  await startWalk(page);
  data.tier = await page.evaluate(() => __ctx.quality.tier);
  if (mode === 'r6-walk') assert.equal(data.tier, 0);
  const cdp = await page.context().newCDPSession(page);
  data.samples = [];
  async function record(minute, frame) {
    const heap = async () => (await cdp.send('Runtime.getHeapUsage')).usedSize;
    const row = { minute, utc: new Date().toISOString(), ...frame, heap: await heap(), ...await page.evaluate(estimate), board: board() };
    if (minute % 5 === 0) {
      await cdp.send('HeapProfiler.collectGarbage');
      row.afterGC = await heap();
      await shot(page, mode + '-' + minute);
    }
    data.samples.push(row);
    console.log(JSON.stringify(row));
  }
  await record(0, {});
  await page.evaluate(walk);
  for (let minute = 1; minute <= 15; minute++) {
    await page.waitForTimeout(60000);
    await record(minute, await page.evaluate(() => sampleWalk()));
  }
  assert(data.samples.at(-1).elapsedMs >= 900000);
  assert(data.samples.slice(1).every(row => row.inactive === 0 && row.metres > 30 && row.calls > 0));
  data.checks.push(`15 min tier ${data.tier}, active motion each minute`);
}

if (mode === 'r10-walk') {
  const { production } = await import('./production.mjs');
  await production((url, args) => run({ [mode]: (open, data) =>
    soak(open, data, url.replace('debug=qa', 'debug=perf')) }, { args }));
} else {
  await run({ [mode]: (open, data) => soak(open, data, dev + '&tier=0') });
}
