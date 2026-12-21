// Coordinator-owned entry: renderer, loop, quality, module wiring. Lanes edit only their own folders.
import * as THREE from 'three';
import './styles/base.css';
import type { Ctx, GiftConfig, SceneModule, BusEvents } from './types';
import { detectQuality, DPR_CAP, AdaptiveScale, GpuTimer } from './core/quality';
import { PerfOverlay } from './core/perf';
import { World } from './core/world';
import { createPost } from './render/post';
import { startShaderWarmup, compileBoth } from './render/warmup';

const base = import.meta.env.BASE_URL;

const FALLBACK_CONFIG: GiftConfig = {
  herName: 'Em', fromName: 'Anh', initials: 'A ♥ E', letter: ['Giáng sinh này, anh muốn ở cạnh em.'],
  finale: 'Giáng sinh an lành, Công Túa', memories: [],
};

/** config.json with 3 retries (flaky mobile networks), then a built-in fallback so the gift always opens. */
async function loadConfig(): Promise<GiftConfig> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(`${base}gift/config.json`, { cache: attempt ? 'reload' : 'default' });
      if (r.ok) return { ...FALLBACK_CONFIG, ...(await r.json()) };
    } catch { /* retry */ }
    await new Promise((res) => setTimeout(res, 600 * (attempt + 1)));
  }
  console.warn('[boot] config.json unavailable, using fallback');
  return FALLBACK_CONFIG;
}

async function boot() {
  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, stencil: false, depth: true, powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in the post pipeline (AgX)
  renderer.shadowMap.enabled = false;
  renderer.info.autoReset = false; // post renders several passes; count the whole frame (reset in loop)

  const quality = detectQuality(renderer);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 400);
  camera.position.set(0, 2.2, 9.5);

  const config = await loadConfig();
  const bus = new EventTarget();
  const ctx: Ctx = {
    renderer, scene, camera, canvas, quality, config, base, bus,
    uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uWind: { value: 0.35 } },
    envMap: null, interactive: [], world: new World(), player: null,
    emit: <K extends keyof BusEvents>(type: K, detail: BusEvents[K]) => bus.dispatchEvent(new CustomEvent(type, { detail })),
    on: <K extends keyof BusEvents>(type: K, fn: (d: BusEvents[K]) => void) =>
      bus.addEventListener(type, (e) => fn((e as CustomEvent<BusEvents[K]>).detail)),
  };
  if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __ctx: Ctx }).__ctx = ctx;

  const post = createPost(ctx);
  const resize = () => {
    const dpr = Math.min(devicePixelRatio, DPR_CAP[quality.tier]) * quality.scale;
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    post.setSize(innerWidth, innerHeight);
  };
  addEventListener('resize', resize);
  resize();

  // Order matters only for envMap: environment first so materials can use ctx.envMap.
  // Robustness (VPS / bad networks): a module that throws or takes too long is skipped, never blocks the gift.
  const modules: SceneModule[] = [];
  // Each module is its own chunk (lane PF16): all downloads start at once and parse in parallel,
  // instead of one ~1 MB bundle that a phone must fetch and parse before anything runs.
  type Factory = (c: Ctx) => Promise<SceneModule> | SceneModule;
  const loaders: [string, () => Promise<Factory>][] = [
    ['createEnvironment', () => import('./environment').then((m) => m.createEnvironment)],
    ['createVillage', () => import('./village').then((m) => m.createVillage)],
    ['createSky', () => import('./sky').then((m) => m.createSky)],
    ['createTree', () => import('./tree').then((m) => m.createTree)],
    ['createProps', () => import('./props').then((m) => m.createProps)],
    ['createOrnaments', () => import('./ornaments').then((m) => m.createOrnaments)],
    ['createLights', () => import('./lights').then((m) => m.createLights)],
    ['createMemories', () => import('./memories').then((m) => m.createMemories)],
    ['createParticles', () => import('./particles').then((m) => m.createParticles)],
    ['createMobile', () => import('./mobile').then((m) => m.createMobile)],
    ['createStory', () => import('./story').then((m) => m.createStory)],
    ['createCharacter', () => import('./character').then((m) => m.createCharacter)],
    ['createWardrobe', () => import('./wardrobe').then((m) => m.createWardrobe)],
    ['createSanta', () => import('./santa').then((m) => m.createSanta)],
    ['createVfx', () => import('./vfx').then((m) => m.createVfx)],
    ['createNet', () => import('./net').then((m) => m.createNet)],
    ['createSocial', () => import('./social').then((m) => m.createSocial)],
    ['createSound', () => import('./sound').then((m) => m.createSound)],
    ['createWalkHud', () => import('./ui').then((m) => m.createWalkHud)],
    ['createCombat', () => import('./combat').then((m) => m.createCombat)],
  ];
  const pending = loaders.map(([name, load]) => [name, load()] as const);
  for (const [, p] of pending) p.catch(() => undefined); // failures are reported per module below
  const MODULE_TIMEOUT_MS = 15000;
  for (const [name, factory] of pending) {
    const started = performance.now();
    try {
      const create = await factory;
      const m = await Promise.race([
        Promise.resolve(create(ctx)),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`timeout after ${MODULE_TIMEOUT_MS} ms`)), MODULE_TIMEOUT_MS)),
      ]);
      scene.add(m.object);
      modules.push(m);
    } catch (err) {
      console.warn(`[boot] module ${name} skipped:`, err);
    }
    dispatchEvent(new CustomEvent('boot-progress', { detail: { done: modules.length, total: loaders.length, ms: performance.now() - started } }));
  }

  // Pre-compile every shader and upload every texture before the reveal so the first frames do not hitch (lane 8).
  // compileAsync only visits visible objects, so temporarily show everything (lights/video/finale start hidden).
  const hidden: THREE.Object3D[] = [];
  scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  await compileBoth(renderer, scene, camera, scene);
  const textures = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const mats = (o as THREE.Mesh).material;
    for (const m of Array.isArray(mats) ? mats : mats ? [mats] : []) {
      for (const v of Object.values(m)) if ((v as THREE.Texture)?.isTexture) textures.add(v as THREE.Texture);
      const u = (m as THREE.ShaderMaterial).uniforms;
      if (u) for (const { value } of Object.values(u)) if ((value as THREE.Texture)?.isTexture) textures.add(value as THREE.Texture);
    }
  });
  for (const tex of textures) if (!(tex as THREE.VideoTexture).isVideoTexture) renderer.initTexture(tex);
  for (const o of hidden) o.visible = false;
  document.documentElement.dataset.ready = '1';
  dispatchEvent(new Event('scene-ready'));
  startShaderWarmup(renderer, scene, camera);

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); console.warn('[gl] context lost'); });
  canvas.addEventListener('webglcontextrestored', () => { console.warn('[gl] context restored'); resize(); });

  const perf = new PerfOverlay(renderer, quality);
  if (new URLSearchParams(location.search).get('debug') === 'perf') void import('../lanes/PF-perf/updates').then(({ measureUpdates }) => measureUpdates(modules, post, perf));
  const adaptive = new AdaptiveScale(quality);
  const gpu = new GpuTimer(renderer.getContext() as WebGL2RenderingContext);
  const clock = new THREE.Clock();
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), frameMs = now - last; last = now;
    const dt = Math.min(clock.getDelta(), 1 / 20), t = clock.elapsedTime;
    ctx.uniforms.uTime.value = t;
    renderer.info.reset();
    for (const m of modules) m.update?.(dt, t);
    gpu.begin();
    post.render(dt);
    gpu.end();
    const gpuMs = gpu.poll();
    perf.frame(frameMs, gpu.lastMs);
    if (adaptive.tick(gpu.supported ? gpuMs : frameMs)) resize();
  });
}

boot().catch((err) => {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend', `<pre class="fatal">${String(err?.stack ?? err)}</pre>`);
});
