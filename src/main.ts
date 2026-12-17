// Coordinator-owned entry: renderer, loop, quality, module wiring. Lanes edit only their own folders.
import * as THREE from 'three';
import './styles/base.css';
import type { Ctx, GiftConfig, SceneModule, BusEvents } from './types';
import { detectQuality, DPR_CAP, AdaptiveScale } from './core/quality';
import { PerfOverlay } from './core/perf';
import { createPost } from './render/post';
import { createEnvironment } from './environment';
import { createTree } from './tree';
import { createOrnaments } from './ornaments';
import { createLights } from './lights';
import { createMemories } from './memories';
import { createParticles } from './particles';
import { createStory } from './story';
import { createSound } from './sound';
import { createProps } from './props';

const base = import.meta.env.BASE_URL;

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

  const config: GiftConfig = await fetch(`${base}gift/config.json`).then((r) => r.json());
  const bus = new EventTarget();
  const ctx: Ctx = {
    renderer, scene, camera, canvas, quality, config, base, bus,
    uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uWind: { value: 0.35 } },
    envMap: null, interactive: [],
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
  const modules: SceneModule[] = [];
  for (const create of [createEnvironment, createTree, createProps, createOrnaments, createLights, createMemories, createParticles, createStory, createSound]) {
    const m = await create(ctx);
    scene.add(m.object);
    modules.push(m);
  }

  // Pre-compile every shader before the reveal so the first frames do not hitch (lane 8).
  await renderer.compileAsync(scene, camera);
  document.documentElement.dataset.ready = '1';
  dispatchEvent(new Event('scene-ready'));

  const perf = new PerfOverlay(renderer, quality);
  const adaptive = new AdaptiveScale(quality);
  const clock = new THREE.Clock();
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), frameMs = now - last; last = now;
    const dt = Math.min(clock.getDelta(), 1 / 20), t = clock.elapsedTime;
    ctx.uniforms.uTime.value = t;
    renderer.info.reset();
    for (const m of modules) m.update?.(dt, t);
    post.render(dt);
    perf.frame(frameMs);
    if (adaptive.tick(frameMs)) resize();
  });
}

boot().catch((err) => {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend', `<pre class="fatal">${String(err?.stack ?? err)}</pre>`);
});
