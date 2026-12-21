import * as THREE from 'three';

// Objects added after the boot precompile (village props, Santa, sleigh, VFX pools, portrait panels, couple
// actions) otherwise link their shader programs synchronously the first frame they appear: measured hitches of
// 80 ms on desktop, several hundred on phones. This compiles them in the background while the player walks.
type Renderable = THREE.Object3D & { material: THREE.Material | THREE.Material[] };
type Props = { programs?: Map<unknown, unknown> };

const INTERVAL_MS = 700, BATCH = 24;

// three.js keys programs on the output colour space: drawing to the screen gives an `srgb` + tone-mapped
// variant, drawing into the post-processing target (the village, with bloom) a `srgb-linear` one. Precompiling
// only the screen variant left every village material to relink on the first village frame (~1 s freeze).
// Compile both: once to the screen, once with a tiny render target bound.
let linearTarget: THREE.WebGLRenderTarget | undefined;
export function compileBoth(renderer: THREE.WebGLRenderer, object: THREE.Object3D, camera: THREE.Camera,
  scene: THREE.Scene): Promise<unknown> {
  const jobs: Promise<unknown>[] = [renderer.compileAsync(object, camera, scene).catch(() => undefined)];
  linearTarget ??= new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const previous = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(linearTarget);
    jobs.push(renderer.compileAsync(object, camera, scene).catch(() => undefined));
  } finally {
    renderer.setRenderTarget(previous);
  }
  return Promise.all(jobs);
}

const isRenderable = (o: THREE.Object3D): o is Renderable => {
  const x = o as THREE.Object3D & Record<string, unknown>;
  return !!(x.isMesh || x.isPoints || x.isLine || x.isSprite) && !!x.material;
};

export function startShaderWarmup(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): () => void {
  const attempted = new WeakMap<THREE.Material, number>();
  const texDone = new WeakSet<THREE.Texture>();
  const batch: Renderable[] = [];
  const forced: THREE.Object3D[] = [];
  const promises: Promise<unknown>[] = [];
  let stopped = false, inflight = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let idle: number | undefined;

  const pending = (m: THREE.Material): boolean =>
    attempted.get(m) !== m.version && (renderer.properties.get(m) as Props).programs === undefined;

  const initTex = (t: unknown): void => {
    const tex = t as THREE.Texture | null;
    if (!tex || !tex.isTexture || texDone.has(tex) || (tex as THREE.VideoTexture).isVideoTexture || !tex.image) return;
    texDone.add(tex);
    renderer.initTexture(tex);
  };

  const visit = (o: THREE.Object3D): void => {
    if (batch.length >= BATCH || !isRenderable(o)) return;
    const mats = o.material;
    if (Array.isArray(mats)) { for (const m of mats) if (pending(m)) { batch.push(o); return; } }
    else if (pending(mats)) batch.push(o);
  };

  const run = (): void => {
    idle = undefined;
    if (stopped || inflight || document.hidden) return schedule();
    batch.length = 0;
    scene.traverse(visit);
    if (!batch.length) return schedule();
    promises.length = 0;
    for (const o of batch) {
      forced.length = 0;
      // compileAsync only visits visible objects: show the object and hidden ancestors just for the synchronous
      // part of the call (which issues the compiles), then restore every flag before anything renders.
      for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) { p.visible = true; forced.push(p); }
      try {
        promises.push(compileBoth(renderer, o, camera, scene));
      } catch { /* ignore */ } finally {
        for (const p of forced) p.visible = false;
      }
      const mats = o.material;
      for (const m of Array.isArray(mats) ? mats : [mats]) {
        attempted.set(m, m.version);
        for (const v of Object.values(m)) initTex(v);
        const u = (m as THREE.ShaderMaterial).uniforms;
        if (u) for (const k in u) initTex(u[k]?.value);
      }
    }
    inflight = true;
    void Promise.all(promises).catch(() => undefined).then(() => { inflight = false; schedule(); });
  };

  function schedule(): void {
    if (stopped || document.hidden || timer !== undefined || idle !== undefined || inflight) return;
    timer = setTimeout(() => {
      timer = undefined;
      if (typeof requestIdleCallback === 'function') idle = requestIdleCallback(run, { timeout: 1500 });
      else run();
    }, INTERVAL_MS);
  }

  function cancel(): void {
    if (timer !== undefined) { clearTimeout(timer); timer = undefined; }
    if (idle !== undefined && typeof cancelIdleCallback === 'function') cancelIdleCallback(idle);
    idle = undefined;
  }

  const onVis = (): void => { if (document.hidden) cancel(); else schedule(); };
  document.addEventListener('visibilitychange', onVis);
  schedule();

  return () => {
    stopped = true;
    cancel();
    document.removeEventListener('visibilitychange', onVis);
  };
}
