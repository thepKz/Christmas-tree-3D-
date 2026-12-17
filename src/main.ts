// Coordinator-owned entry: renderer, loop, quality, module wiring. Lanes edit only their own folders.
import * as THREE from 'three';
import './styles/base.css';
import type { Ctx, GiftConfig, SceneModule, BusEvents } from './types';
import { detectQuality, DPR_CAP, AdaptiveScale, GpuTimer } from './core/quality';
import { PerfOverlay } from './core/perf';
import { World } from './core/world';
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
import { createVillage } from './village';
import { createSky } from './sky';
import { createCharacter } from './character';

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
  const modules: SceneModule[] = [];
  for (const create of [createEnvironment, createVillage, createSky, createTree, createProps, createOrnaments, createLights, createMemories, createParticles, createStory, createCharacter, createSound]) {
    const m = await create(ctx);
    scene.add(m.object);
    modules.push(m);
  }

  // Pre-compile every shader and upload every texture before the reveal so the first frames do not hitch (lane 8).
  // compileAsync only visits visible objects, so temporarily show everything (lights/video/finale start hidden).
  const hidden: THREE.Object3D[] = [];
  scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  await renderer.compileAsync(scene, camera);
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

  const perf = new PerfOverlay(renderer, quality);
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
