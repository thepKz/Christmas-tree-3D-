# Lane 5: GPU particles: snow, sparkles, magic dust, hearts

> model gpt-6.3-astra xhigh · 39 web searches · 406s · attempt 1

# Lane 5 — GPU particles: snow, sparkles, magic dust & hearts

## 1. Verdict

- **Use Three.js `WebGPURenderer` + TSL**, with WebGL2 fallback. No compelling reason to introduce Rust/WASM or raw WebGPU specifically for these effects. Three.js supports both shader backends through TSL. ([threejs.org](https://threejs.org/manual/pages/webgpurenderer?utm_source=openai))
- **Vertex shaders for continuous snowfall and scripted morphs; compute shaders for persistent interactive physics.** Don't pay for simulation when positions can be calculated directly from time.
- **Use real instanced geometry for visible snow crystals, glitter and hearts.** Reserve billboard techniques for optical effects such as defocused highlights, not recognizable physical objects.
- **Budget approximately 1–1.5 ms GPU time for particles on mobile.** Prioritize depth, lighting, motion and composition over particle count.
- **Signature romantic moment:** gold dust lifts from the tree's branches, spirals around the photographs, assembles into a beating rose-gold heart, then resolves into her name in luminous particles synchronized with the music.

## 2. Techniques ranked by impact/cost

### ① Layered GPU snowfall — ★★★★★ / Low cost

Generate immutable random seeds once. Animate entirely through `positionNode`, `time`, `instanceIndex`, `hash()` and `instancedBufferAttribute()`.

```glsl
// Vertex-shader pseudocode; scene units in metres
float age = fract(seed.y + time * speed / height);
float y = height * (1.0 - age);
float x = seed.x * width + wind * time
        + 0.15 * sin(time * frequency + phase);
float z = seed.z * depth
        + 0.08 * cos(time * 1.3 + phase);
```

Wrap horizontal coordinates within a camera-adjacent volume. Randomize fall speed (0.25–0.85 m/s), oscillation frequency, orientation and phase. Fade at volume boundaries.

- **Far:** tiny crystalline flecks, atmospheric fog, low contrast.
- **Mid:** instanced 8–20-triangle ice grains, cool highlights warming near fairy lights.
- **Hero:** 30–100 slowly tumbling, genuinely modeled six-branched snowflakes, approximately 100–300 triangles each. Rotate normals alongside positions.

See [SnowSystemThreeJS shader](https://github.com/achrefelouafi/SnowSystemThreeJS/blob/main/src/snow.js) for wrapping and flutter mechanics; replace its flat flakes with geometry. ([raw.githubusercontent.com](https://raw.githubusercontent.com/achrefelouafi/SnowSystemThreeJS/main/src/snow.js))

### ② Cinematic foreground bokeh — ★★★★★ / Low–medium cost

Instead of expensive full-screen depth-of-field, approximate the lens response per foreground particle:

```glsl
float coc = clamp(k * abs(1.0/z - 1.0/focus), 0., 24.);
float radius = sqrt(baseRadius*baseRadius + coc*coc);
float energy = baseRadius*baseRadius / (radius*radius);
```

Use positive view-space distances. Expand an instanced optical disc by the calculated pixel radius, soften its edge, attenuate brightness by `energy`, and fade before near-plane clipping. Add subtle hexagonal aperture shaping. This is an adaptation of the thin-lens model described by [AMD FidelityFX](https://gpuopen.com/manuals/fidelityfx_sdk/techniques/depth-of-field/). ([gpuopen.com](https://gpuopen.com/manuals/fidelityfx_sdk/techniques/depth-of-field/?utm_source=openai))

For intersections, Three.js now provides `softParticles({opacity, distance:0.08, contrast:2})` from `three/addons/tsl/utils/SoftParticles.js`. Reuse opaque depth where available. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/master/examples/jsm/tsl/utils/SoftParticles.js))

### ③ Tree → heart → her name — ★★★★★ / Medium cost

Precompute equal-sized position arrays, e.g. 8,192 samples each:

1. **Tree:** `MeshSurfaceSampler(treeProxy).setWeightAttribute('color').build()`; paint higher emission weights near branch tips and lights.
2. **Heart:** sample a beveled heart mesh, or `new HeartCurve(0.05).getSpacedPoints(N)` for an outline. Add depth variation.
3. **Name:** wait for `document.fonts.load(font, name)`, draw onto a transparent canvas, sample occupied alpha pixels, and assign shallow Z jitter. Preserve Vietnamese diacritics if applicable. ([threejs.org](https://threejs.org/docs/pages/MeshSurfaceSampler.html))

Store targets as instanced attributes or `DataArrayTexture` layers. Spatially sort corresponding samples before upload to minimize chaotic crossings.

```glsl
float u = smoothstep(delay, delay + duration, progress);
vec3 p = mix(source, target, u)
       + swirl * (4.0 * u * (1.0-u));
```

The swirl vanishes at both endpoints. Stagger departure by tree height; hold the heart for two pulses, then settle the name into crisp typography. Keep the detailed tree behind the effect.

### ④ Pointer trails, fairy dust and heart bursts — ★★★★★ / Medium cost

- Project input with `Raycaster.setFromCamera()` and `ray.intersectPlane()` onto a camera-facing plane near the tree.
- Maintain a fixed ring buffer. Spawn every 5–10 CSS pixels of travel, interpolating between samples rather than emitting per event.
- Give sparks 0.35–1.1-second lifetimes, inherited pointer velocity, upward buoyancy, damping and occasional four-point glints.
- On tapping a photo, emit 40–100 tiny beveled rose-gold hearts alongside golden dust. Shape the burst itself using evenly spaced `HeartCurve` positions as velocity vectors.
- Use additive blending for light, normal blending or opaque shading for physical particles. Keep photographs free of bloom.

The official [Linked Particles](https://threejs.org/examples/webgpu_tsl_vfx_linkedparticles.html) example demonstrates GPU spawning, lifetime storage and pointer interaction. Codrops explains distance-resampled strokes. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgpu_tsl_vfx_linkedparticles.html))

### ⑤ Stateful GPU compute — ★★★★☆ / Medium cost

Use for dust that scatters under touch and springs back to a target. Illustrative TSL kernel, assuming initialized `Float32Array` positions and targets with four components per particle:

```js
import * as THREE from 'three/webgpu';
import { Fn, instancedArray, instanceIndex, uniform,
         vec4, positionLocal } from 'three/tsl';

const P = instancedArray(start4, 'vec4');
const V = instancedArray(N, 'vec4');
const H = instancedArray(home4, 'vec4');
const dt = uniform(0), push = uniform(0);
const hit = uniform(new THREE.Vector3());

const update = Fn(() => {
  const i = instanceIndex;
  const p = P.element(i), v = V.element(i);
  const d = p.xyz.sub(hit);
  const a = H.element(i).xyz.sub(p.xyz).mul(36)
    .add(d.mul(push).div(d.dot(d).add(0.02)));
  const w = v.xyz.add(a.mul(dt))
    .mul(dt.mul(-8).exp()).toVar();
  v.assign(vec4(w, 0));
  p.assign(vec4(p.xyz.add(w.mul(dt)), p.w));
})().compute(N);

material.positionNode = positionLocal.add(P.toAttribute().xyz);
mesh.count = N;

// After await renderer.init(), each frame:
dt.value = Math.min(deltaSeconds, 1/30);
renderer.compute(update);
renderer.render(scene, camera);
```

Update `hit.value` in mesh-local coordinates and decay `push.value` after interaction. Default TSL workgroup size is 64. No per-frame particle readback. ([threejs.org](https://threejs.org/docs/pages/TSL.html?utm_source=openai))

### ⑥ Snow accumulation — ★★★★☆ / Low to high cost

**Mobile:** pre-model soft snowdrifts. Blend a snow material using world-space noise × upward-facing normals × baked sky exposure. Animate coverage and vertex displacement over time.

**Premium:** render a top-down orthographic height map (`RedFormat`, `HalfFloatType`, 256²–512²), sample it for particle collisions, and accumulate ground coverage in a separate low-frequency height field. Cache static collider heights. NVIDIA documents exposure and slope masking; Three.js demonstrates 100,000 simulated snow particles with a 1024² collision target. ([download.nvidia.com](https://download.nvidia.com/developer/SDK/Individual_Samples/DEMOS/Direct3D9/src/SnowAccumulation/Docs/SnowAccumulation.pdf?utm_source=openai#page=5))

## 3. Numbers

**Recommended starting budgets — engineering estimates, not measured guarantees:**

| Effect | Mid-range phone | Desktop |
|---|---:|---:|
| Background snowfall | 2–5k | 12–30k |
| Detailed hero crystals | 30–100 | 150–400 |
| Foreground bokeh | 15–35 | 50–120 |
| Interactive dust pool | 512–2k | 4–16k |
| Morphing particles | 4–12k | 32–100k |
| Render DPR cap | 1.25–1.5 | 1.5–2 |

**Published evidence:**

- [November 2026 WebGPU Engine Bench](https://endel.github.io/webgpu-webgl-benchmarks/): 1M compute particles, M1 Pro, Chrome 155, 1080p/4× MSAA — Three.js **7.4 ms**, Babylon.js **7.2 ms**, PlayCanvas **7.2 ms** frame cost. Effectively tied. ([endel.github.io](https://endel.github.io/webgpu-webgl-benchmarks/?utm_source=openai))
- [PocketBench](https://github.com/collinsomniac/pocketbench-ios/blob/main/skills/EVIDENCE.md): iPhone Safari, 65,536 particles × two integration steps at 880×1738, approximately 1,000 offscreen iterations/s. **Not displayed FPS.** A separate WebWindows iPhone benchmark reports 77 ms GPU time for 1M particles. Workloads differ substantially; neither establishes a mid-range-phone limit. ([raw.githubusercontent.com](https://raw.githubusercontent.com/collinsomniac/pocketbench-ios/main/skills/observed-summary.json))
- [Web3D Survey](https://web3dsurvey.com/webgpu): working WebGPU adapters in **75.36% Android / 86.49% iOS** reports versus **98.98% / 98.92%** WebGL2 support. Survey sample, not population market share. ([web3dsurvey.com](https://web3dsurvey.com/webgpu))
- Three `vec4` float32 buffers cost **48 bytes/particle**, or 384 KiB for 8,192 particles, excluding backend overhead.

## 4. Pitfalls

- **WebGPU native points are fixed at 1 pixel.** Use instanced geometry or `SpriteNodeMaterial` for optical effects. ([threejs.org](https://threejs.org/docs/pages/PointsNodeMaterial.html?utm_source=openai))
- **Transparency kills fill rate.** Ten thousand 32×32-pixel quads cover 10.24 million potential fragments/frame. Reduce radius and overlap before reducing visible detail. ([developer.android.com](https://developer.android.com/games/optimize/materials?hl=en&utm_source=openai))
- WebGPU shipped on iOS Safari 26; Android availability remains hardware-dependent. Test `{forceWebGL:true}`. Three.js can translate supported compute operations to transform feedback, but arbitrary WebGPU compute is not portable. ([github.com](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status?utm_source=openai))
- WebKit may halve animation rates under Low Power Mode or thermal mitigation. Use `THREE.Timer().connect(document)` appropriately, clamp delta and test sustained performance with videos playing. ([raw.githubusercontent.com](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/platform/graphics/AnimationFrameRate.cpp))
- Avoid synchronized sinusoidal snowfall, uniformly glowing white dots, excessive bloom, and particles crossing faces during photo viewing.

## 5. Best references

- [Three.js Compute Snow](https://threejs.org/examples/webgpu_compute_particles_snow.html) — geometric flakes, collision height maps, accumulation. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgpu_compute_particles_snow.html))
- [TSL Morphing Particles](https://github.com/chrismaldona2/tsl-morphing-particles) — 16K+ samples, texture-array targets, shader interpolation. ([github.com](https://github.com/chrismaldona2/tsl-morphing-particles))
- [Codrops Gommage Effect](https://tympanus.net/codrops/2026/01/28/webgpu-gommage-effect-dissolving-msdf-text-into-dust-and-petals-with-three-js-tsl/) — reverse its text dissolution for the name reveal; instanced petals and selective bloom. ([tympanus.net](https://tympanus.net/codrops/2026/01/28/webgpu-gommage-effect-dissolving-msdf-text-into-dust-and-petals-with-three-js-tsl/?utm_source=openai))
- [Apple WWDC25 WebGPU talk](https://developer.apple.com/videos/play/wwdc2025/236/) — particle compute, probability-map spawning and mobile optimization. ([developer.apple.com](https://developer.apple.com/videos/play/wwdc2025/236/?utm_source=openai))
- [Merry Wish](https://merrywish.net) — directly comparable interactive Christmas experience; developer reports benefits from DPR clamping and deferred bursts on older iOS devices. ([discourse.threejs.org](https://discourse.threejs.org/t/merry-wish-interactive-3d-christmas-wish-tree-3d-musical-holiday-cards-in-the-browser/98404))

## Cited URLs

