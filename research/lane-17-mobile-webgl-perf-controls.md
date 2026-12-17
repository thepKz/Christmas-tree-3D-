# Lane 17: Phone WebGL performance + touch game controls

> model gpt-6.3-astra xhigh · 65 web searches · 1120s · attempt 1

# Giáng sinh của hai ta — Mobile WebGL performance & touch controls

**Research lane 17/10 · December 17, 2026**  
**Target:** Three.js r187, WebGL2, TypeScript, Vite, HTTPS, landscape phones, two simultaneous players with voice chat.

## Executive recommendation

Build this as a **mobile game that also works on desktop**, not a desktop Three.js experience scaled down to fit a phone.

The most important engineering goal is that the couple can walk around the village together, talk, jump, and admire the Christmas tree for **20–30 minutes without a reload, excessive heating, or deteriorating controls**.

I recommend the following defaults:

- **60 FPS when sustainable; stable 30 FPS otherwise.** Do not target 120 FPS by default.
- **Effective DPR of 1.25–1.5**, with a maximum drawing-buffer pixel count and adaptive resolution.
- **Baked village lighting, instanced decorations, inexpensive character shadows.**
- **Quarter-resolution bloom on balanced quality**, with emissive materials and glow sprites as a fallback.
- **KTX2/Basis compressed textures**, targeting under 100 MiB of resident GPU texture data on the balanced preset.
- **Floating left joystick, right-side camera drag, automatic running, and two primary action buttons.**
- **Real HTML/CSS controls above the WebGL canvas** so controls and Vietnamese text remain sharp even when rendering resolution drops.
- **iPhone Home Screen web-app support** because conventional arbitrary-element fullscreen remains unavailable on iPhone Safari.

The numerical budgets below are proposed engineering targets for this particular game, not universal browser limits or measured results from an existing build.

---

# Part I — Research findings

## 1. Browser and device baseline

Three.js **r187 (`three@0.187.0`) was released October 30, 2026**. Its `WebGLRenderer` requires WebGL2; WebGL1 support was removed in r163. Pin the library and its addons to the same release. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))

### Browser versions as of December 17, 2026

| Browser | Confirmed version | Testing recommendation |
|---|---|---|
| Safari on iPhone | **27.3**, December 14, 2026 | Test 27.3, 26.x and an older 18.x installation if available. |
| Chrome for Android | **159.0.8154.107**, December 15, 2026 | Primary Android target. Chrome 160.0.8195.60 entered limited early-stable rollout December 16. |
| Samsung Browser | **31.0**, Chromium/Blink 148, September 23, 2026 | Test separately from Chrome; include Samsung Internet 30 if available. |

Sources: WebKit release notes, Google's Chrome release channel, and MDN browser compatibility data. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/))

WebGL2 itself dates back to Chrome Android 58 and Safari 15; Pointer Events to Chrome 55 and Safari 13. These are API introduction dates, not sensible production support guarantees. Current Vite documentation lists default production targets of Chrome 111+ and Safari 16.4+, among others. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/WebGL2RenderingContext.json))

### Representative devices for Vietnam

| Device | Relevant hardware | Initial test preset |
|---|---|---|
| OPPO A5 Pro 4G | Adreno 610, 1604×720, 90 Hz | Low |
| OPPO A5 Pro 5G | Mali-G57 MC2, 1604×720, 120 Hz | Low → Balanced |
| Redmi Note 14 4G | Mali-G57 MC2, 2400×1080, 120 Hz | Low → Balanced |
| Samsung Galaxy A16 5G | 90 Hz display; verify regional chipset | Low → Balanced |
| Samsung A35/A55/A56 | Representative mid-range Galaxy devices | Balanced |
| iPhone 12/13 | Older Apple GPU and memory-pressure test | Balanced |
| iPhone 14/15 and Pro models | Higher-quality and high-refresh test | Balanced → High |

The Android specifications above are from Vietnamese manufacturer pages. The suggested presets are starting hypotheses, not benchmark results. ([oppo.com](https://www.oppo.com/vn/smartphones/series-a/a5-pro/specs/?utm_source=openai))

**An important comparison:** the Redmi Note 14 and OPPO A5 Pro 5G both use a Mali-G57 MC2, but the Redmi's native display contains approximately **2.24 times as many pixels**. A renderer-string-only quality decision would miss this difference.

---

## 2. Recommended graphics quality tiers

### Starting performance budgets

| Setting | Low / Battery | Balanced — default | High |
|---|---:|---:|---:|
| Target FPS | 30 | 60, fallback 30 | 60 |
| Effective DPR cap | 1.0 | 1.5 | 1.75 |
| Maximum drawing pixels | 450,000 | 800,000 | 1,150,000 |
| Adaptive scale | 0.80–1.0 | 0.75–1.0 | 0.80–1.0 |
| Total draw calls/frame | ≤80 | ≤120 | ≤160 |
| Submitted triangles/frame | ≤80k | ≤150k | ≤220k |
| Resident texture budget | 48–64 MiB | 64–100 MiB | 100–150 MiB |
| Bloom | Fake glow | Quarter linear resolution | Half linear resolution |
| Dynamic shadows | Blob only | Blob or single 512² | Single 1024² |
| Visible snow particles | 150–250 | 350–600 | 800–1,200 |
| MSAA | Off | Off | Optional, benchmark |
| Dynamic point lights | 0–1 | 1–2 | 2–3 |

These are intentionally conservative. PlayCanvas's WebGL optimization documentation suggests roughly 100–200 draw calls as a low-end mobile target. Arm's mobile optimization guidance recommends limiting geometry and avoiding excessive fragment work. This project should reserve additional headroom for animation, touch handling, networking and voice. ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/optimization/guidelines/?utm_source=openai))

Count **all** render passes, not only the main scene.

### GPU detection: useful, but not authoritative

Use three layers of detection:

1. **Actual capabilities:** Can the browser create WebGL2? Does it support renderable half-float textures? Which compressed texture formats are available?
2. **GPU classification:** Estimate a reasonable initial quality setting.
3. **Measured performance:** Override that estimate using the real village scene.

The maintained `@pmndrs/detect-gpu` repository currently identifies its package as version 6.0.35. It classifies GPUs from stored benchmark results, using default tier boundaries of 15, 30 and 60 FPS. It does not directly benchmark this Christmas village. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pmndrs/detect-gpu/master/package.json))

| Detection result | Recommended action |
|---|---|
| No WebGL2 context | Present a lightweight 2D Christmas greeting and chat fallback. |
| `BLOCKLISTED` | Use fallback rather than risking repeated renderer failure. |
| Tier 0 with working WebGL2 | Try minimum settings only if a short real-scene test succeeds. |
| Tier 1 | Start Low. |
| Tier 2 | Start Balanced, initially conservative. |
| Tier 3 | Start Balanced; promote after measurement. |
| Unknown or benchmark fetch failure | Start Low/Balanced and measure locally. |

The `WEBGL_debug_renderer_info` extension can reveal useful GPU information but may be restricted by browser privacy settings. Apple GPU identification is particularly approximate: detect-gpu itself contains heuristics for ambiguous Apple chipsets. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_debug_renderer_info))

### TypeScript example

```ts
import { getGPUTier } from '@pmndrs/detect-gpu';
import * as THREE from 'three';

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  stencil: false,
  preserveDrawingBuffer: false,
  powerPreference: 'default',
  precision: 'highp',
});

const gl = renderer.getContext();

const supportsHDR = Boolean(
  gl.getExtension('EXT_color_buffer_float') ||
  gl.getExtension('EXT_color_buffer_half_float')
);

const gpu = await getGPUTier({
  glContext: gl,
  benchmarksURL: `${import.meta.env.BASE_URL}benchmarks`,
}).catch(() => null);

renderer.resetState();

const initialQuality =
  gpu?.type === 'BLOCKLISTED' ? 'fallback' :
  gpu?.type === 'BENCHMARK' && gpu.tier >= 2
    ? 'balanced'
    : 'low';
```

Wrap renderer construction in error handling as well.

Self-host the corresponding benchmark files under Vite's `public/benchmarks/` directory. Do not make a third-party CDN a prerequisite for opening the gift, and do not collect raw GPU identifiers on the server unnecessarily. The library explicitly supports self-hosted data and reusing an existing GL context. ([github.com](https://github.com/pmndrs/detect-gpu))

**For a private two-person gift, a short real-scene calibration is more valuable than a sophisticated GPU database.** The library is optional.

---

## 3. DPR caps and adaptive resolution

### Why native DPR is expensive

Consider a landscape viewport measuring **844 × 390 CSS pixels**.

| Effective DPR | Drawing buffer | Pixels/frame | Relative pixel work |
|---:|---:|---:|---:|
| 1.0 | 844 × 390 | 329,160 | 1× |
| 1.25 | 1055 × 488 | ~515k | 1.56× |
| 1.5 | 1266 × 585 | 740,610 | 2.25× |
| 2.0 | 1688 × 780 | 1,316,640 | 4× |
| 3.0 | 2532 × 1170 | 2,962,440 | 9× |

Reducing DPR from 3 to 1.5 eliminates **75% of the scene's pixel workload**, before accounting for post-processing. That does not guarantee a fourfold FPS improvement because geometry and CPU work remain.

Three.js's responsive-design manual explicitly describes limiting drawing-buffer pixel count. MDN's WebGL best practices, updated October 31, 2026, also recommend smaller back buffers and conservative memory budgeting. ([threejs.org](https://threejs.org/manual/pages/responsive.html?utm_source=openai))

### Recommended implementation

Keep Three.js's internal pixel ratio at `1`. Calculate physical rendering dimensions yourself. This makes the renderer, post-processing buffers and adaptive scaling easier to reason about.

```ts
type Quality = {
  dprCap: number;
  maxPixels: number;
  scale: number;
};

renderer.setPixelRatio(1);
composer?.setPixelRatio(1);

function resizeGame(q: Quality) {
  const { width, height } = gameRoot.getBoundingClientRect();
  if (width < 1 || height < 1) return;

  const ratio = Math.min(
    window.devicePixelRatio || 1,
    q.dprCap,
    Math.sqrt(q.maxPixels / (width * height)),
  ) * q.scale;

  const w = Math.max(1, Math.floor(width * ratio));
  const h = Math.max(1, Math.floor(height * ratio));

  if (canvas.width !== w || canvas.height !== h) {
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
  }

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
```

Keep canvas CSS dimensions independent of its drawing-buffer dimensions.

```css
#game canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
```

Use a `ResizeObserver` to mark resizing as pending, then apply it immediately before rendering. Also handle fullscreen and orientation changes. Avoid reallocating render targets continuously while browser bars or the keyboard animate.

### Adaptive resolution policy

Use discrete steps rather than continuously changing resolution.

| Condition | Action |
|---|---|
| First 3–5 seconds | Warm shaders and assets; do not classify loading stalls as slow rendering. |
| Sustained missed frame deadlines for 2–3 seconds | Reduce linear resolution by 10–15%. |
| Performance still poor | Reduce bloom, snow and shadows. |
| Still cannot sustain the target | Switch to 30 FPS with consistent pacing. |
| Stable performance and proven spare capacity for 20–30 seconds | Raise quality by one step. |
| Several reductions during a session | Avoid repeatedly attempting High until the next session. |

A 10% reduction in linear resolution removes approximately 19% of pixel work.

**Avoid this common mistake:** a steady 30 FPS produced by your own frame limiter is not evidence of spare capacity. Similarly, a browser delivering exactly 30 animation callbacks per second may be power-limited rather than GPU-limited.

Where available, use `EXT_disjoint_timer_query_webgl2` to obtain asynchronous GPU timings. Poll results on later frames, reject disjoint samples, and never spin waiting for a result. Measuring the JavaScript duration of `renderer.render()` measures submission work, not necessarily GPU completion. ([registry.khronos.org](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/?utm_source=openai))

---

## 4. Frame pacing, heat and battery over longer sessions

### Design for sustained performance

Google's Android power-efficiency guidance, updated February 26, 2026, explains that sustained CPU/GPU utilization produces heat, eventually causing devices to reduce clock speeds. Apple likewise recommends lowering rendering resolution, detail and frame rate under thermal pressure. These native-platform recommendations also inform web-game workload design, although their native thermal APIs are not directly available to ordinary browser JavaScript. ([developer.android.com](https://developer.android.com/games/optimize/power))

| Target | Frame interval | Suggested GPU working budget |
|---|---:|---:|
| 30 FPS | 33.33 ms | 22–26 ms |
| 45 FPS | 22.22 ms | 15–17 ms |
| 60 FPS | 16.67 ms | 10–13 ms |
| 120 FPS | 8.33 ms | 5–6 ms |

The working budgets are deliberately below the full frame interval to leave room for browser scheduling, changing workloads and heat.

### 60/90/120 Hz displays

Use the animation callback timestamps, not an assumed screen refresh rate.

- **60 Hz:** render every refresh for 60 FPS or every second refresh for 30 FPS.
- **90 Hz:** 45 or 30 FPS can provide more consistent cadence than forcing 60 FPS.
- **120 Hz:** render every second refresh for 60 FPS, or every fourth for 30 FPS.
- **Variable refresh:** periodically re-evaluate actual callback cadence.

`requestAnimationFrame()` normally follows the available refresh cadence and is commonly paused in hidden tabs. WebKit has intentionally throttled animation callbacks to around 30 FPS in iOS Low Power Mode. Its current source also includes low-power and thermal-mitigation throttling reasons. Do not assume that a ProMotion screen guarantees 120 JavaScript animation callbacks per second. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame))

### Game-loop implementation

Use a fixed simulation step and independently paced rendering. This prevents a character from walking twice as fast on a high-refresh phone.

```ts
const step = 1 / 60;
let targetFPS = 60;
let previous: number | undefined;
let nextRender = 0;
let accumulator = 0;

function frame(now: number) {
  if (document.hidden || contextLost) return;

  const dt = previous === undefined
    ? 0
    : Math.min((now - previous) / 1000, 0.1);
  previous = now;

  accumulator += dt;
  let steps = 0;

  while (accumulator >= step && steps < 5) {
    simulateCharacter(step);
    accumulator -= step;
    steps++;
  }

  // Never try to replay a large backlog after a stall.
  if (steps === 5) accumulator %= step;

  const interval = 1000 / targetFPS;
  if (now + 1 < nextRender) return;

  if (!nextRender) nextRender = now;
  nextRender += (1 + Math.floor(
    (now + 1 - nextRender) / interval
  )) * interval;

  updateCameraAndInterpolation(accumulator / step);
  renderGame();
}

renderer.setAnimationLoop(frame);
```

Reset `previous`, `nextRender` and `accumulator` after a pause, context recovery or FPS-target change. Three.js recommends `setAnimationLoop()`, and separating simulation from drawing follows established browser game-loop design. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html))

### Project-specific battery savings

- Do not transmit movement updates at display frequency. Start with **15–20 network updates/second**, interpolating remote movement locally.
- Avoid expensive physics for individual snowflakes and decorative objects.
- Update distant decorative animations less frequently.
- Reduce the scene to 15–30 FPS while a text-chat panel is open.
- Stop rendering when the page is hidden.
- Offer a visible **Tiết kiệm pin — Battery Saver** option.
- Never depend on the browser reporting battery level or device temperature.

---

## 5. Bloom and post-processing: preserve the magic cheaply

The Christmas tree is the visual centerpiece. It should still look beautiful with bloom completely disabled.

### Why bloom is expensive on phones

Apple and Arm mobile GPUs use tile-based rendering architectures that aim to keep intermediate rendering work in fast on-chip memory. Multiple post-processing passes can require additional texture reads and writes to device memory, increasing bandwidth use and power consumption. ([developer.apple.com](https://developer.apple.com/documentation/metal/tailor-your-apps-for-apple-gpus-and-tile-based-deferred-rendering?utm_source=openai))

A particularly relevant **August 14, 2026 Arm case study** measured a 2 ms improvement from reducing bloom filtering quality and using quarter-resolution downsampling. Across several optimizations, its Unity demonstration went from 50 ms to 25 ms GPU time. Those numbers are illustrative, not predictions for Three.js. ([developer.arm.com](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/finding-and-fixing-hidden-performance-problems-in-mobile-games-with-arm-performance-studio))

### What Three.js r187 actually does

Inspection of the tagged r187 `UnrealBloomPass` source confirms:

- Five bloom mip levels.
- Initial bright-pass extraction at half width and half height.
- Horizontal and vertical blur at each level.
- Half-float intermediate targets without depth buffers.
- A composite pass and a final additive blending pass.

With the standard `RenderPass → UnrealBloomPass → OutputPass` arrangement, that is **13 bloom draws**, plus the output pass, in addition to rendering the village. The composer also creates two half-float working render targets by default. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/UnrealBloomPass.js))

At a 1280×720 drawing resolution, approximate color-storage requirements are:

| Allocation | Nominal memory |
|---|---:|
| One RGBA8 full-resolution buffer | 3.52 MiB |
| One RGBA16F full-resolution buffer | 7.03 MiB |
| Two RGBA16F composer buffers | 14.06 MiB |
| Standard five-level bloom intermediates | ~6.44 MiB |
| Quarter-resolution bloom intermediates | ~1.61 MiB |

These are calculated storage estimates excluding depth, canvas presentation buffers, driver overhead and any additional passes. Bandwidth cost is larger than storage cost because buffers are sampled and written repeatedly.

### Correct quarter-resolution bloom implementation

There is a subtle Three.js issue: `EffectComposer.addPass()` and `EffectComposer.setSize()` automatically resize every pass. Merely constructing a bloom pass with a smaller `Vector2` is insufficient. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/EffectComposer.js))

```ts
import { UnrealBloomPass } from
  'three/addons/postprocessing/UnrealBloomPass.js';

class MobileBloomPass extends UnrealBloomPass {
  resolutionScale = 0.5;

  override setSize(width: number, height: number) {
    super.setSize(
      Math.max(2, Math.round(width * this.resolutionScale)),
      Math.max(2, Math.round(height * this.resolutionScale)),
    );
  }
}

const bloom = new MobileBloomPass(
  new THREE.Vector2(256, 256),
  0.65, // strength
  0.35, // radius
  1.0,  // luminance threshold
);

// UnrealBloomPass internally halves the supplied dimensions.
bloom.resolutionScale = 0.5; // actual first level = quarter

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;

composer.addPass(new RenderPass(scene, camera));
composer.addPass(bloom);
composer.addPass(new OutputPass());
```

For High, set `resolutionScale = 1` and resize the pass. For Low, bypass the composer entirely if no other effects are needed.

Use `OutputPass` when using this composer arrangement so tone mapping and output color conversion happen correctly. Do not also enable Three.js's separate `renderer.setEffects()` processing path. ([threejs.org](https://threejs.org/docs/pages/OutputPass.html))

### Recommended Christmas tree construction

| Element | Implementation |
|---|---|
| Tree body | Stylized geometry with 2–3 LOD levels |
| Hundreds of bulbs | `InstancedMesh` with per-instance color and phase |
| Golden star | Emissive mesh plus small additive halo |
| Twinkling | Shader driven by one time uniform and instance phase |
| Illumination on snow | Baked warm light texture or vertex colors |
| Illumination on characters | One inexpensive nearby light |
| Low-mode glow | Small, tightly cropped additive sprites |

Keep emissive luminance above the bloom threshold for selected bulbs and the star, while keeping snow and ordinary white clothing below it. This avoids rendering the whole village a second time for selective bloom.

Avoid hundreds of `PointLight` objects, shadow-casting decorative lights, full-screen depth of field, SSAO, motion blur and lens dirt on the default mobile preset.

---

## 6. iOS Safari memory limits and texture management

### Is the 1–1.5 GB crash threshold real?

**There is credible evidence for a roughly 1.5 GB soft WebContent-process limit, but it is not a universal WebGL texture-memory allowance.**

On August 9, 2024, WebKit engineer Simon Fraser explained in bug 277848 that iPhone WebContent processes were subject to a soft limit around 1.5 GB, potentially lower on devices with less RAM. Whether the process survives above that level depends on system memory pressure. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?format=multiple&id=277848))

A separate WebKit report filed October 15, 2025, with follow-up in March 2026, describes texture-heavy WebGL pages being terminated and repeatedly reloaded, sometimes without a preceding `webglcontextlost` event. Apple documents this general memory-pressure termination mechanism as **jetsam**. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=300782&utm_source=openai))

Important distinctions:

- The limit is not a guaranteed allocation available to JavaScript.
- It is not a dedicated VRAM quota.
- The GPU process can encounter pressure separately.
- Temporary decoding and uploading peaks can be as dangerous as steady-state usage.
- WebGL provides no portable API to query available GPU memory. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices?utm_source=openai))

### Recommended project memory budget

| Category | Balanced engineering target |
|---|---:|
| Resident GPU textures | 64–100 MiB |
| Geometry, indices, skinning data | 15–35 MiB |
| Render targets and shadows | 20–45 MiB |
| JavaScript live heap | 40–80 MiB |
| Audio and other retained assets | 10–30 MiB |
| Total observed steady-state footprint | Aim below 350–450 MiB |
| Peak loading footprint | Aim below 550–650 MiB |

The categories are approximate and may overlap in profiler accounting. These figures provide a development safety margin, not a guarantee against iOS termination.

### Texture memory calculations

Three.js documents the approximate uncompressed RGBA texture cost as:

```text
width × height × 4 bytes × 1.33 (mipmaps)
```

A small JPEG download does not imply a small GPU texture. ([threejs.org](https://threejs.org/manual/pages/textures.html?utm_source=openai))

| Texture size | RGBA8 + mipmaps | ASTC 4×4 / ETC2 RGBA + mipmaps |
|---|---:|---:|
| 512² | 1.33 MiB | 0.33 MiB |
| 1024² | 5.33 MiB | 1.33 MiB |
| 2048² | 21.33 MiB | 5.33 MiB |
| 4096² | 85.33 MiB | 21.33 MiB |

ASTC 4×4 stores eight bits per pixel. ETC2 RGB can use four bits per pixel, while ETC2 RGBA uses eight. Actual allocations include block alignment and platform overhead. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_compressed_texture_astc?utm_source=openai))

**Example:** two characters with four uncompressed 2048² maps each would consume roughly 171 MiB for texture data alone. At eight-bit-per-pixel GPU compression, that becomes roughly 43 MiB.

### Recommended texture sizes

| Asset | Suggested maximum |
|---|---:|
| Character face and eyes | 1024² |
| Character clothes/body atlas | 1024²; 2048² only if needed |
| Character normal/packed material map | 512–1024² |
| Building atlas | 1024–2048² |
| Snow ground | 1024² tiled |
| Christmas ornaments | Shared 256–512² atlas |
| Snowflake or halo sprite | 64–256² |
| Environment map | 256–512² per face, where applicable |

### KTX2/Basis pipeline

Use glTF `KHR_texture_basisu` rather than shipping every model with PNG/JPEG textures.

Khronos recommends ETC1S for many color textures and UASTC for higher-fidelity non-color maps. Its artist guide specifically identifies toon-rendered assets as strong ETC1S candidates. ([github.com](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_texture_basisu/README.md?plain=1&utm_source=openai))

| Texture content | Encoding |
|---|---|
| Buildings, simple stylized colors | ETC1S |
| Simple clothing and decorations | ETC1S |
| Detailed anime eyes, high-contrast facial details | UASTC if ETC1S artifacts are visible |
| Normal maps | UASTC |
| Packed occlusion/roughness/metalness | UASTC |
| HTML interface graphics | SVG/WebP; do not upload to WebGL unnecessarily |

Generate mipmaps offline. Preserve sRGB for color/emissive maps and linear encoding for data maps. Verify the resulting GPU format because r187's loader also contains uncompressed fallback paths. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/KTX2Loader.js))

```ts
import { KTX2Loader } from
  'three/addons/loaders/KTX2Loader.js';
import { GLTFLoader } from
  'three/addons/loaders/GLTFLoader.js';

const ktx2 = new KTX2Loader()
  .setTranscoderPath(`${import.meta.env.BASE_URL}basis/`)
  .setWorkerLimit(2)
  .detectSupport(renderer);

const gltfLoader = new GLTFLoader()
  .setKTX2Loader(ktx2);

const village = await gltfLoader.loadAsync(
  `${import.meta.env.BASE_URL}models/village.glb`
);
```

Copy the matching r187 `basis_transcoder.js` and `basis_transcoder.wasm` from `three/examples/jsm/libs/basis/` into `public/basis/`. Serve the WASM file with the appropriate MIME type. Use one shared loader; use one worker on the most constrained devices. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/KTX2Loader.js))

### Prevent loading spikes and leaks

- Load essential scenery and characters first; defer distant houses and optional effects.
- Avoid simultaneously decoding every model with an unbounded `Promise.all()`.
- Share geometry, materials, atlases and textures.
- Dispose obsolete geometry, materials, textures, skeletons and render targets separately.
- Dispose post-processing passes as well as their composer.
- Close obsolete `ImageBitmap` resources only when they are no longer needed, including for recovery.
- Do not create a second WebGL canvas for character selection or thumbnails.

Removing a Three.js mesh from the scene does not automatically free its GPU resources. `renderer.info.memory` reports object counts, not allocated bytes. ([threejs.org](https://threejs.org/manual/pages/how-to-dispose-of-objects.html?utm_source=openai))

**New in Safari 27.3, December 14, 2026:** Web Inspector's estimated WebGL canvas memory now includes GPU resources such as buffers and textures. This makes the current Safari release especially useful for profiling the gift. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/))

---

## 7. Draw calls, geometry and shader precision

### Village rendering strategy

| Scene component | Balanced allocation |
|---|---:|
| Buildings, roads, ground, scenery | 30–40 calls |
| Both characters | 10–16 calls |
| Christmas tree and ornaments | 6–10 calls |
| Repeated props, fences and lamps | 8–12 calls |
| Snow and glow sprites | 3–6 calls |
| Shadows | 0–12 calls |
| Bloom and final output | ~14 calls |
| Remaining headroom | ~10 calls |

Use `InstancedMesh` for repeated decorations and merge static geometry by material **within village sections**, preserving useful frustum culling. Avoid combining the entire village into one giant mesh that remains visible from everywhere. ([threejs.org](https://threejs.org/docs/pages/InstancedMesh.html))

A shadow-casting point light requires six directional views for its shadow map. Prefer baked lighting and soft contact-shadow planes beneath the two players. ([threejs.org](https://threejs.org/manual/pages/shadows.html?utm_source=openai))

For snow, use one `THREE.Points` draw or one instanced billboard batch. Keep flakes small and avoid large overlapping transparent quads. Arm's August 2026 analysis explains the mobile GPU costs of overdraw, cutout materials and extremely small triangles. ([developer.arm.com](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/finding-and-fixing-hidden-performance-problems-in-mobile-games-with-arm-performance-studio))

### Shader precision

Do **not** globally switch Three.js to `mediump` simply because the device is mobile.

WebGL2's minimum `mediump` floating-point guarantees are comparable to half precision, whereas `highp` provides substantially more range and precision. A desktop GPU may hide errors that are immediately visible on a phone. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices?utm_source=openai))

| Calculation | Recommended precision |
|---|---|
| World/view positions, camera matrices | `highp` |
| Skinning and bone transformations | `highp` |
| Depth and shadow comparisons | `highp` |
| Large UVs or procedural coordinates | `highp` |
| Time, snow motion, distance calculations | `highp` |
| Simple color mixing and bounded masks | `mediump` after testing |

```glsl
precision highp float;
precision highp int;

uniform highp float uTime;
uniform highp sampler2D uHDRTexture;

mediump vec3 tint = vec3(1.0, 0.76, 0.38);
```

For custom shaders, wrap periodically repeating time values on the CPU where practical. Avoid large `mediump` time accumulators, which can produce visibly stepped twinkling or snow motion over a long session.

Precompile materials after lights, environment and both character variants are configured:

```ts
await renderer.compileAsync(scene, camera);
```

Then render a few warm-up frames through the actual post-processing pipeline before hiding the loading overlay. `compileAsync()` uses parallel shader compilation where available. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html))

---

## 8. WebGL context loss, backgrounding and multiplayer recovery

Players will switch to messaging apps, respond to notifications, lock their phones and return to the game. Treat this as normal behavior.

WebKit has documented historical iPhone WebGL context-loss problems associated with backgrounding. Some specific regressions have been fixed, but the application must still tolerate context loss and complete process termination. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=262628&utm_source=openai))

Three.js r187 already listens for context loss and rebuilds its internal GL state when restoration occurs. Application-owned resources and session state still require handling. Previously allocated raw WebGL objects are invalid after restoration. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/WebGLRenderer.js))

```ts
let contextLost = false;

function resetClock() {
  previous = undefined;
  nextRender = 0;
  accumulator = 0;
}

canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  contextLost = true;
  resetAllInputs();
  showRecoveryOverlay();
});

canvas.addEventListener('webglcontextrestored', async () => {
  try {
    // Recreate app-owned targets and GPU-generated data.
    rebuildPostProcessing();
    resizeGame(currentQuality);
    await renderer.compileAsync(scene, camera);
    resetClock();
    contextLost = false;
    hideRecoveryOverlay();
  } catch {
    showSafeModeRetry();
  }
});

document.addEventListener('visibilitychange', () => {
  resetAllInputs();
  resetClock();

  if (document.hidden) {
    sendStoppedMovementIfConnected();
    saveResumeState();
  } else {
    verifyRoomAndVoiceConnection();
  }
});
```

The helper functions above are application-specific. Recovery should be idempotent and must not start a second game loop or duplicate the scene.

### Multiplayer-specific requirements

- Keep rendering state separate from WebSocket and WebRTC state.
- Send a stopped-movement state when possible before suspension.
- Have the server expire stale movement inputs even if the final stop message never arrives.
- Save non-sensitive room, character and checkpoint state periodically, not only during unload.
- Reconnect and obtain an authoritative room snapshot after resumption.
- Recheck microphone track `readyState`, `mute`/`unmute` events and peer connection state.
- Provide a **Kết nối lại thoại — Reconnect voice** button if audio requires renewed user interaction.
- If startup repeatedly fails, offer a Low-mode recovery path instead of an automatic reload loop.

MDN recommends handling WebSocket navigation through `pagehide` and `pageshow`; media-track interruptions and ended tracks also need distinct handling. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications?utm_source=openai))

Test simulated context loss using `renderer.forceContextLoss()` followed by `renderer.forceContextRestore()` after the loss event. This does not replace actual backgrounding and memory-pressure tests. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context?utm_source=openai))

---

# Part II — Touch controls for landscape phones

## 9. Recommended control design

Apple's **June 9, 2025** game-control guidelines recommend a floating movement thumbstick, direct camera panning, placing frequent actions near the thumbs, and combining walking and sprinting where possible. Its WWDC26 session *Make your game great with touch* demonstrates essentially this exact arrangement, including an example sprint threshold of 0.8. ([developer.apple.com](https://developer.apple.com/design/human-interface-guidelines/game-controls?utm_source=openai))

### Proposed layout

```text
┌─────────────────────────────────────────────────────────────┐
│   [☰]  [Chat]                       [Mic] [Sound] [⛶]       │
│                                                             │
│                        ★                                    │
│                       /|\                                   │
│                      / | \          CAMERA DRAG              │
│                     /  |  \         RIGHT HALF               │
│                    🎄     ♡                                 │
│                                                             │
│       ◯                                      [Interact]      │
│     ( ● )                                           [Jump]  │
│       ◯                                      [Run*]          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
              *Optional toggle, not required to hold
```

Keep the center unobstructed so both characters and the tree remain visible. Chat and microphone controls should not occupy the primary thumb zones.

### Control dimensions

All dimensions below are **CSS pixels**, independent of WebGL drawing-buffer resolution.

| Control | Recommended starting value |
|---|---:|
| Joystick outer diameter | 120–144 px |
| Joystick knob | 48–64 px |
| Maximum movement radius | 50–60 px |
| Radial dead zone | 10–15% |
| Automatic run activation | 80–85% displacement |
| Automatic run release | 65–72% displacement |
| Jump hit area | 64–76 px |
| Interact hit area | 56–68 px |
| Optional run toggle | 48–56 px |
| Menu/chat/microphone targets | 44–48 px minimum preferred |
| Separation between buttons | 10–16 px |
| Additional edge clearance | 16–24 px beyond safe area |

These are tuning values. For comparison, the Ecctrl web character-controller toolkit documents a 50 px joystick travel radius and a 60 px virtual-button wrapper. ([github.com](https://github.com/pmndrs/ecctrl/blob/main/docs/api-reference.md?utm_source=openai))

### Floating versus fixed joystick

| Design | Advantages | Problems |
|---|---|---|
| Fixed | Easy to discover; consistent muscle memory | Requires accurate thumb placement without looking |
| Floating | Appears where the thumb naturally lands | Can spawn too close to an edge |
| Semi-floating | Discoverable resting position with flexible activation | Slightly more implementation work |

**Recommendation: semi-floating.**

1. Display a faint resting joystick in the bottom-left corner.
2. Allow activation anywhere in the left 45% of the screen below the top HUD.
3. Move the visual base to the initial contact point, constrained to the safe region.
4. Keep that origin stable during the gesture, or introduce limited follow only after substantial overshoot.
5. Return to the faint resting position on release.
6. Provide a fixed-stick setting for players who prefer it.

The nipplejs project provides interactive examples of static, dynamic, semi-static and following joystick behaviors. ([github.com](https://github.com/yoannmoinet/nipplejs/blob/master/README.md?utm_source=openai))

---

## 10. Movement that feels natural

### Radial dead zone and analog speed

Use a circular dead zone rather than independent X/Y thresholds. Normalize the vector so diagonal movement is not faster than straight movement.

```ts
const DEAD_ZONE = 0.12;
const RADIUS = 56;
let running = false;

function joystickVector(dx: number, dy: number) {
  const distance = Math.hypot(dx, dy);
  const raw = Math.min(distance / RADIUS, 1);

  if (raw <=

 DEAD_ZONE) {
    running = false;
    return { x: 0, forward: 0, magnitude: 0, running };
  }

  // Remap the useful range to 0–1, retaining fine control.
  const magnitude = (raw - DEAD_ZONE) / (1 - DEAD_ZONE);
  const response = Math.pow(magnitude, 1.25);

  // Hysteresis prevents walk/run animation flickering.
  running = running ? raw > 0.69 : raw >= 0.82;

  return {
    x: (dx / distance) * response,
    forward: (-dy / distance) * response,
    magnitude: response,
    running,
  };
}
```

### Recommended movement tuning

These are **starting values for playtesting**, not standardized ergonomic thresholds.

| Parameter | Starting value |
|---|---:|
| Joystick travel radius | 56 CSS px |
| Dead zone | 12% |
| Begin running | 82% displacement |
| Return to walking | Below 69% displacement |
| Maximum walking speed | 1.8–2.2 m/s |
| Maximum running speed | 4.2–5.0 m/s |
| Acceleration time | 100–160 ms |
| Deceleration time | 80–130 ms |
| Jump input buffer | 120 ms |
| Coyote time | 100 ms |

Coyote time means allowing a jump for a short period after walking off an edge. Jump buffering means remembering a jump pressed shortly before landing. Both make touch-based jumping more forgiving without requiring precise timing.

For this particular village, **walking slowly needs to be enjoyable**. Players should be able to approach each other, stand beside the Christmas tree and position themselves for screenshots without constantly overshooting.

### Integrate running into the joystick

Apple's WWDC26 session *Make your game great with touch* explicitly demonstrates using joystick displacement for sprinting instead of introducing another permanent button. It also demonstrates a halo around the joystick when sprint activates. ([developer.apple.com](https://developer.apple.com/videos/play/wwdc2026/358/))

Use the same interaction principle here:

- Inner movement range: slow walk.
- Middle range: normal walk.
- Outer range: run.
- A subtle golden ring indicates running.
- Optional setting: always walk, with a separate run toggle.

This frees the right thumb for camera movement and jumping.

### Camera-relative movement

The joystick should move the character relative to the camera, not the world axes.

```ts
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const desired = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);

function updateMovement(
  input: ReturnType<typeof joystickVector>,
  camera: THREE.Camera,
  velocity: THREE.Vector3,
  dt: number,
) {
  camera.getWorldDirection(forward);
  forward.y = 0;
  forward.normalize();
  right.crossVectors(forward, up).normalize();

  desired.copy(forward).multiplyScalar(input.forward);
  desired.addScaledVector(right, input.x);

  const maxSpeed = input.running ? 4.6 : 2.2;
  desired.multiplyScalar(maxSpeed);

  const response = input.magnitude > 0 ? 18 : 24;
  const alpha = 1 - Math.exp(-response * dt);

  velocity.x += (desired.x - velocity.x) * alpha;
  velocity.z += (desired.z - velocity.z) * alpha;
}
```

For an even smoother transition between walking and running, blend the maximum speed across the outer joystick range rather than changing it instantaneously. Drive animation blending from actual horizontal velocity, not just the joystick state.

Keep gravity, jumping and ground collision independent of the horizontal movement calculation.

---

## 11. Third-person camera controlled by the right thumb

### Use an invisible touchpad rather than a second joystick

A camera drag should behave like manipulating the view directly.

Apple's June 2026 game-design demonstration uses the entire right side as a relative touchpad, leaving the scene unobstructed by a second joystick. Apple's game-control guidelines, updated June 9, 2025, also emphasize comfortable thumb placement and flexible controls. ([developer.apple.com](https://developer.apple.com/videos/play/wwdc2026/358/))

Recommended behavior:

- A touch starting on the right half of the scene controls the camera.
- A touch starting on an action button never controls the camera.
- Dragging beyond the original half of the screen continues controlling the camera.
- Lifting the finger stops rotation immediately or after very short damping.
- A tap without meaningful movement should not rotate the camera.
- Do not automatically recenter while the player is looking around.

### Camera settings for this experience

| Setting | Starting value |
|---|---:|
| Horizontal sensitivity | 0.25–0.35° per CSS px |
| Vertical sensitivity | 0.16–0.24° per CSS px |
| Minimum pitch | −12° |
| Maximum pitch | +65° |
| Default elevated pitch | 15–22° |
| Camera distance | 3.5–4.5 m |
| Camera target height | 1.2–1.5 m |
| Vertical FOV | 50–60° |
| Automatic recenter delay | 2–3 seconds, if enabled |

The pitch signs depend on your orbit convention. Here, positive pitch elevates the camera above the player.

### Critical detail: camera sensitivity must not depend on DPR or frame rate

Pointer coordinates are expressed in CSS pixels. Do not divide them by the WebGL drawing-buffer resolution or multiply the drag displacement by frame delta time.

Otherwise, the camera will feel different when adaptive resolution changes or when moving between 30, 60 and 120 Hz devices.

```ts
const DEG = Math.PI / 180;

let targetYaw = 0;
let targetPitch = 18 * DEG;
let yaw = targetYaw;
let pitch = targetPitch;

function rotateCamera(dx: number, dy: number) {
  targetYaw -= dx * 0.28 * DEG;
  targetPitch = THREE.MathUtils.clamp(
    targetPitch + dy * 0.20 * DEG,
    -12 * DEG,
    65 * DEG,
  );
}

function updateCamera(dt: number) {
  const alpha = 1 - Math.exp(-30 * dt);
  yaw += (targetYaw - yaw) * alpha;
  pitch += (targetPitch - pitch) * alpha;
}
```

Keep yaw unwrapped internally, or interpolate the shortest angular distance if normalizing it to a fixed range.

### Camera collision is particularly important in a village

Christmas villages have lots of small buildings, fences, lamp posts and decorated trees. A camera that repeatedly passes through objects will make even a high-frame-rate game feel unfinished.

Implement:

1. A camera target around the character's upper torso.
2. A desired camera position calculated from yaw, pitch and distance.
3. A sphere cast or equivalent collision test from the target toward the desired position.
4. Immediate movement inward when obstructed.
5. Smooth outward recovery after the obstruction disappears.

Use simplified static collision geometry. Avoid intersecting every ornament, falling snowflake or foliage triangle.

A particularly nice optional feature for this project is a **couple camera**: a button that gently frames both characters whenever they are close together. Disable the automatic framing as soon as the player manually rotates the camera.

---

## 12. Landscape HUD and button arrangement

### Proposed design

```text
┌──────────────────────────────────────────────────────────────┐
│  ♡ Người ấy                         💬    🎙    ⚙          │
│                                                              │
│                                                              │
│        MOVEMENT                    CAMERA DRAG               │
│         ZONE                 ┌─────────────────────┐         │
│                              │                     │         │
│       ╭───────╮              │                     │         │
│       │   ●   │              └─────────────────────┘  ♡      │
│       ╰───────╯                                  ⤴           │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

The camera zone is invisible. The center remains clear so the two characters and Christmas tree are always visible.

| Control | Suggested hit area | Placement |
|---|---:|---|
| Joystick visual base | 116–140 px | Lower left |
| Joystick knob | 48–60 px | Inside joystick |
| Jump — `Nhảy` | 68–76 px | Lower right |
| Interact — `Tương tác` | 56–64 px | Above and slightly right of jump |
| Run toggle, optional | 50–56 px | Above joystick or beside jump |
| Voice mute | 48–52 px | Upper right |
| Text chat | 48–52 px | Upper right |
| Settings | 44–48 px | Upper right |
| Recenter camera | 44–48 px | Above action cluster, optional |

All dimensions are CSS pixels. Start with **10–16 px of separation between independent hit areas**, then adjust after testing.

Buttons should have larger interactive regions than their visible icons. Avoid overlapping invisible hit regions, which can make the result depend on DOM order.

### Prefer contextual buttons

Only display an interaction button when it means something:

- Near the tree: `Thắp sáng cây thông`
- Near a present: `Mở quà`
- Near the other character: `Nắm tay`
- Near a bench: `Ngồi cùng nhau`
- Near a photo location: `Chụp ảnh`

Keep its position predictable even when the icon or label changes.

For the couple interaction, require both players' acceptance where appropriate. The first tap can send an invitation; the other player sees a small accept/decline prompt. Do not force the second character into an animation without confirmation.

Apple's 2026 touch-design session recommends reducing clutter by hiding unavailable actions and adapting the displayed action to the current game state. ([developer.apple.com](https://developer.apple.com/videos/play/wwdc2026/358/))

---

## 13. Multi-touch implementation using Pointer Events

### Browser support

Pointer Events were introduced in Chrome 55 and Safari 13. The current Pointer Events Level 3 specification became a W3C Recommendation on **June 30, 2026**. ([developer.chrome.com](https://developer.chrome.com/blog/new-in-chrome-55?utm_source=openai))

There is no need to maintain separate touch and mouse implementations for the target browsers.

### Design by pointer ownership

Every pointer must receive a role when it begins. That role should remain stable until release or cancellation.

| Pointer | Role example |
|---|---|
| Finger 1 | Movement |
| Finger 2 | Camera |
| Finger 3 | Jump |
| Finger 4 | Interaction, if needed |

**Never filter all gameplay events using `event.isPrimary`.** In a multi-touch sequence, subsequent fingers are generally not primary pointers. Filtering them would prevent moving and looking around simultaneously. ([w3.org](https://www.w3.org/TR/pointerevents3/))

### TypeScript input router

Use a transparent scene input layer above the canvas but below actual DOM buttons. The joystick artwork should have `pointer-events: none`.

```ts
const surface = document.querySelector<HTMLElement>('#input-surface')!;

type Contact = {
  id: number;
  x: number;
  y: number;
};

let stick: Contact | null = null;
let look: Contact | null = null;
let input = joystickVector(0, 0);
let controlsEnabled = true;

surface.addEventListener('pointerdown', (e) => {
  if (!controlsEnabled || e.button !== 0) return;

  const rect = surface.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const fraction = x / rect.width;

  if (fraction <= 0.45 && !stick) {
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
    surface.setPointerCapture(e.pointerId);
    // Show the visual joystick near this position.
  } else if (fraction >= 0.5 && !look) {
    look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    surface.setPointerCapture(e.pointerId);
  }
});

surface.addEventListener('pointermove', (e) => {
  if (!controlsEnabled) return;

  if (stick?.id === e.pointerId) {
    const dx = e.clientX - stick.x;
    const dy = e.clientY - stick.y;
    input = joystickVector(dx, dy);
    // Update knob transform, clamped to RADIUS.
  } else if (look?.id === e.pointerId) {
    const dx = e.clientX - look.x;
    const dy = e.clientY - look.y;
    look.x = e.clientX;
    look.y = e.clientY;
    rotateCamera(dx, dy);
  }
});

function endContact(e: PointerEvent) {
  if (stick?.id === e.pointerId) {
    stick = null;
    input = joystickVector(0, 0);
    // Restore the resting joystick artwork.
  }
  if (look?.id === e.pointerId) look = null;
}

surface.addEventListener('pointerup', endContact);
surface.addEventListener('pointercancel', endContact);
surface.addEventListener('lostpointercapture', endContact);

function resetControls() {
  for (const contact of [stick, look]) {
    if (contact && surface.hasPointerCapture(contact.id)) {
      surface.releasePointerCapture(contact.id);
    }
  }
  stick = null;
  look = null;
  input = joystickVector(0, 0);
  // Also clear held actions, queued jumps and visuals.
}

window.addEventListener('blur', resetControls);
window.addEventListener('pagehide', resetControls);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetControls();
});
```

Pointer capture allows the original element to continue receiving the pointer's events even after the finger moves outside its original bounds. Handle cancellation and loss of capture just as carefully as normal release. ([w3.org](https://www.w3.org/TR/pointerevents3/))

**Important implementation details:**

- Exclude the top HUD and system-gesture margins from the input surface.
- When visually constraining a floating joystick near an edge, retain the original touch point for movement calculations. Otherwise, the character may start moving immediately on contact.
- Do not claim an unused third pointer as a new movement or camera pointer while its corresponding role is occupied.
- Do not use `pointerleave` to stop movement when pointer capture is active.
- Avoid allocating new vectors, changing layout or sending WebSocket messages for every `pointermove` event. Store the latest input and consume it during the simulation update.
- Clear active controls when opening a modal, switching rooms, rotating the device or losing the WebGL context.

### Jump handling

Jump should be an edge-triggered action, not a continuously polled held state.

```ts
const jumpButton = document.querySelector<HTMLButtonElement>('#jump')!;
let jumpQueuedUntil = -Infinity;
let lastGroundedAt = -Infinity;

function queueJump() {
  if (!controlsEnabled) return;
  jumpQueuedUntil = performance.now() + 120;
}

jumpButton.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  queueJump();
});

// Keyboard and accessibility activation without a pointer sequence.
jumpButton.addEventListener('click', (e) => {
  if (e.detail === 0) queueJump();
});

function updateJump(grounded: boolean, now: number) {
  if (grounded) lastGroundedAt = now;

  if (now <= jumpQueuedUntil && now - lastGroundedAt <= 100) {
    jumpQueuedUntil = -Infinity;
    lastGroundedAt = -Infinity;
    // Apply jump impulse and mark the controller airborne.
  }
}
```

Reset the jump buffer on cancellation of gameplay or opening chat. For production, test that touch, keyboard and screen-reader activation each trigger exactly one jump; Safari 27.3 changed VoiceOver's synthesized activation events. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/))

For actions with consequences, such as accepting an invitation or opening a gift permanently, prefer activation on successful release or a native button `click`, allowing the user to change their mind by moving away before release.

---

## 14. Browser gesture conflicts, fullscreen and safe areas

### The viewport configuration

```html
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-visual"
/>
```

Do not rely on `user-scalable=no` or `maximum-scale=1` as a general solution to touch conflicts. Preserve browser accessibility features outside the gameplay surface.

### CSS foundation

```css
:root {
  --safe-top: env(safe-area-inset-top, 0px);
  --safe-right: env(safe-area-inset-right, 0px);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
  --safe-left: env(safe-area-inset-left, 0px);
}

html, body {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  overscroll-behavior: none;
  background: #101629;
}

#game {
  position: fixed;
  inset: 0;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
}

#game canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}

#input-surface {
  position: absolute;
  inset:
    calc(var(--safe-top) + 52px)
    calc(var(--safe-right) + 16px)
    calc(var(--safe-bottom) + 16px)
    calc(var(--safe-left) + 16px);
  z-index: 2;
}

#input-surface, .game-action {
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}

#joystick-art {
  position: absolute;
  z-index: 3;
  pointer-events: none;
}

.game-action {
  position: absolute;
  z-index: 4;
  border-radius: 50%;
}

#jump {
  width: 72px;
  height: 72px;
  right: calc(var(--safe-right) + 70px);
  bottom: calc(var(--safe-bottom) + 30px);
}

#interact {
  width: 60px;
  height: 60px;
  right: calc(var(--safe-right) + 28px);
  bottom: calc(var(--safe-bottom) + 112px);
}

#chat-panel {
  position: absolute;
  z-index: 10;
  overflow: auto;
  overscroll-behavior: contain;
  touch-action: pan-y pinch-zoom;
  user-select: text;
}
```

The W3C Pointer Events specification defines `touch-action: none` as preventing browser panning and zooming behavior that begins within the designated interaction area. The browser determines the applicable behavior when the gesture starts, so changing `touch-action` inside `pointerdown` is too late. ([w3.org](https://www.w3.org/TR/pointerevents3/))

`overscroll-behavior` helps avoid scroll chaining and pull-to-refresh behavior. WebKit's safe-area guidance explains the purpose of `viewport-fit=cover` and the environment inset variables. ([developer.chrome.com](https://developer.chrome.com/blog/overscroll-behavior))

### Gestures you cannot reliably suppress

Do not expect a web application to have exclusive control of:

- iPhone Home indicator swipes.
- Android system back gestures.
- Notification and control-center gestures.
- Browser navigation gestures reserved by the OS.

The solution is primarily **layout**, not increasingly aggressive event cancellation.

Keep important touch origins away from the extreme left, right and bottom edges. Test both landscape directions because the camera cutout and system safe areas can change sides.

### Fullscreen reality on iPhone — December 2026

This distinction is critical for the project.

| Browser | Arbitrary-element fullscreen strategy |
|---|---|
| Chrome Android 159 | Request fullscreen from a user gesture |
| Samsung Browser | Feature-detect and test the installed build |
| Safari on iPadOS 16.4+ | Standard fullscreen API with platform restrictions |
| Safari on iPhone, including iOS 27.x | Do not depend on arbitrary-element fullscreen; use the Home Screen web-app experience as the primary alternative |

The WebKit issue requesting general element fullscreen on iPhone remained documented in October 2026, and MDN's maintained compatibility data still distinguishes iPad support from iPhone support. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=fullscreen-ios&utm_source=openai))

Request fullscreen on the **game container**, not just the WebGL canvas. Otherwise the DOM joystick, buttons and chat panel may disappear from the fullscreen presentation.

```ts
async function enterGameFullscreen() {
  const game = document.querySelector<HTMLElement>('#game')!;

  if (document.fullscreenEnabled && game.requestFullscreen) {
    try {
      await game.requestFullscreen({ navigationUI: 'hide' });

      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: 'landscape') => Promise<void>;
      };

      await orientation?.lock?.('landscape');
    } catch {
      // Keep playing; show rotation guidance if needed.
    }
  }
}
```

Call this directly from an explicit button such as **`Vào làng Giáng sinh`**. Do not wait for asynchronous asset downloads before making the fullscreen request, because transient user activation may expire. Orientation locking also has browser and fullscreen restrictions. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen))

Since iOS 26, Safari allows users to add any website to the Home Screen and open it as a web app by default. Provide a proper manifest with `display: "standalone"`, application icons and a matching background color anyway. ([webkit.org](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/?utm_source=openai))

Suggested localized hint:

> **Trải nghiệm đẹp nhất trên iPhone**  
> Nhấn Chia sẻ → Thêm vào Màn hình chính → Mở dưới dạng ứng dụng web. Sau đó xoay ngang điện thoại nhé! 🎄

Do not promise completely edge-to-edge fullscreen in every iOS configuration. WebKit has documented Home Screen web-app status-bar and safe-area regressions affecting recent iOS releases. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?format=multiple&id=301994&utm_source=openai))

---

## 15. Chat, voice and the mobile keyboard

The text keyboard is one of the easiest ways to break a landscape WebGL application.

Chrome Android introduced configurable keyboard viewport behavior in **Chrome 108**. Safari **27.3, released December 14, 2026**, added support for the `interactive-widget` viewport setting. Both support the distinction between resizing only the visual viewport and resizing the entire layout. ([developer.chrome.com](https://developer.chrome.com/blog/viewport-resize-behavior?authuser=13&utm_source=openai))

For this game, prefer keeping the gameplay canvas stable and positioning the chat overlay independently using `visualViewport`.

```ts
const panel = document.querySelector<HTMLElement>('#chat-panel')!;

function positionChat() {
  const viewport = window.visualViewport;
  if (!viewport) return;

  panel.style.maxHeight = `${viewport.height * 0.85}px`;
  panel.style.bottom = `${Math.max(
    0,
    window.innerHeight - viewport.height - viewport.offsetTop,
  )}px`;
}

window.visualViewport?.addEventListener('resize', positionChat);
window.visualViewport?.addEventListener('scroll', positionChat);
```

This assumes a viewport-aligned game container; adjust for its actual bounding rectangle when necessary.

When chat opens:

1. Immediately reset movement, camera and held-action states.
2. Send a neutral movement update to the room if needed.
3. Disable gameplay input while the chat field has focus.
4. Keep the remote player's animation running at a reduced render cadence if appropriate.
5. Move the text composer above the keyboard.
6. Do not rebuild all WebGL render targets on every keyboard animation event.
7. Restore controls only after the chat UI is dismissed.

**Vietnamese input matters.** Do not send a message on Enter while an input-method composition is active. `KeyboardEvent.isComposing` provides the relevant signal. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing))

```ts
chatInput.addEventListener('keydown', (e) => {
  if (e.isComposing) return;

  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendChatMessage();
  }
});
```

Test Vietnamese Telex and VNI input, accented characters, emoji and the native suggestion bar.

### Voice controls

For a private two-player Christmas experience, I would use:

- A clearly visible microphone mute toggle.
- A small speaking indicator beside the partner's name.
- Optional push-to-talk, rather than requiring it by default.
- An explicit microphone permission request after the player chooses voice chat.
- A clear reconnect or resume-audio action after returning from the background.

Do not run a large continuously redrawn audio visualizer. A small level indicator updated at approximately 10–15 Hz is sufficient.

---

## 16. Haptic feedback

### Compatibility as of December 17, 2026

| Platform | `navigator.vibrate()` |
|---|---|
| Chrome Android 32+ | Supported; interaction required since Chrome 60 |
| Samsung Browser | Feature-detect; operating-system settings still apply |
| Safari on iPhone/iPad | Unsupported |
| Firefox Android | Do not depend on actual vibration |
| Desktop | Not a meaningful requirement |

The Vibration API requires prior user activation. Browser compatibility data also records cases where an API call can return successfully without producing physical vibration. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Navigator.json))

```ts
let hapticsEnabled = true;
let lastHaptic = -Infinity;

function haptic(duration = 15) {
  if (!hapticsEnabled || document.hidden) return;
  if (typeof navigator.vibrate !== 'function') return;

  const now = performance.now();
  if (now - lastHaptic < 120) return;

  lastHaptic = now;
  navigator.vibrate(duration);
}
```

Recommended initial patterns:

| Event | Duration |
|---|---:|
| Jump confirmed | 12–18 ms |
| Landing after a meaningful fall | 15–25 ms |
| Successful interaction | 20–30 ms |
| Gift opened | Two short pulses, optional |
| Walking | None |
| Continuous joystick input | None |
| Camera movement | None |

Avoid frequent vibration during voice chat, particularly when the phone is resting on a hard surface.

On iPhone, use polished visual feedback, a subtle button compression effect and a soft sound. Do not implement hidden form-control hacks to trigger undocumented haptics.

---

## 17. Accessibility and comfort

WCAG 2.2, published as a W3C Recommendation on December 12, 2024, establishes a 24×24 CSS pixel minimum target criterion at Level AA with exceptions, and a 44×44 CSS pixel enhanced target criterion at Level AAA. It also addresses alternatives to dragging interactions. ([w3.org](https://www.w3.org/TR/WCAG22/))

For a landscape phone game, use larger action targets than the bare accessibility minimum.

### Settings worth implementing

| Setting | Recommended default |
|---|---|
| Joystick position | Semi-floating |
| Left-handed mode | Off, available |
| Joystick scale | 100%, adjustable 80–130% |
| Camera sensitivity | 100%, adjustable 50–180% |
| Invert vertical camera | Off |
| Automatic sprint | On |
| Camera recenter | Optional |
| Camera shake | Off |
| Reduced motion | Follow system preference |
| Bloom intensity | Adaptive, manually reducible |
| Haptics | Optional |
| Text size | Adjustable |
| Voice chat | Player-controlled |
| UI opacity | Adjustable, with contrast floor |

Provide a simple alternative to continuous dragging where practical, such as tap-to-walk on accessible ground or directional buttons with camera recentering. This is particularly useful for players who struggle to maintain two simultaneous touches.

Use real DOM buttons rather than drawing every interactive control inside WebGL:

```html
<button id="jump" class="game-action" aria-label="Nhảy">
  <svg aria-hidden="true"><!-- jump icon --></svg>
</button>

<button id="mic" aria-label="Tắt mic" aria-pressed="false">
  <svg aria-hidden="true"><!-- microphone icon --></svg>
</button>
```

Additional requirements:

- Do not communicate mute, availability or interaction state only through color.
- Ensure text remains readable over snow and emissive decorations.
- Offer keyboard controls for desktop testing and alternative input.
- Allow disabling camera sway, automatic cinematic movement and excessive snow.
- Do not require voice communication to complete shared activities.
- Avoid a compulsory long press for frequently used actions.
- Avoid rapidly flashing Christmas lights or full-screen white transitions.

For this project, a gentle reduced-motion presentation is also an aesthetic improvement. A romantic Christmas village does not need aggressive camera shake, motion blur or fast-cut cinematics.

---

## 18. Real games and demos worth studying

These references are useful for their interaction patterns, not as evidence that a native game and a browser game have equivalent performance characteristics.

| Reference | What to study | Applicability |
|---|---|---|
| **Sky: Children of the Light** | Variable walk/run speed, two-handed controls, reversible sides, lower-right jump, social interaction | Closest interaction reference for this project |
| **DREDGE mobile** | Uncluttered touch interactions and adapting an existing game to phones | Interface simplification |
| **Apple WWDC26 touch-controller demo** | Floating movement, sprint threshold, right-side camera, contextual actions, visual feedback | Very directly applicable design patterns |
| **Ecctrl live demo** | Web-based third-person controller, DOM joystick, virtual buttons | Useful implementation reference for Three.js developers |
| **PlayCanvas SuperSplat viewer** | Mobile joystick and touch-drag camera controls in an actual browser-rendered 3D environment | Browser interaction reference |
| **Minecraft Bedrock mobile** | Touch layout customization, movement continuity, preventing accidental camera gestures near movement controls | Useful robustness and accessibility lessons |

**Sky** is the strongest design reference. Its official control guide describes slowing down inside the movement circle, running beyond it, a bottom-right jump button, one-handed alternatives and the option to flip control sides. ([thatgamecompany.helpshift.com](https://thatgamecompany.helpshift.com/hc/th/17-sky-children-of-the-light/faq/489-how-do-i-get-my-character-to-move/?l=en&s=controls-navigation&utm_source=openai))

**Apple WWDC26**, June 2026, uses DREDGE as a mobile interaction example and demonstrates a complete redesign from dense controller overlays to a more natural two-thumb interface. The relevant video chapters begin at 4:52, 10:17 and 21:16. ([developer.apple.com](https://developer.apple.com/videos/play/wwdc2026/358/))

**Ecctrl** provides a live web demonstration, a DOM-based joystick and virtual action buttons. Its API documentation is useful even if this project stays with vanilla Three.js rather than adopting React Three Fiber and Rapier. ([github.com](https://github.com/pmndrs/ecctrl?ref=reactjsexample.com&utm_source=openai))

**PlayCanvas SuperSplat** documents joystick movement, touch-drag looking and jump controls in its walk mode. ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/supersplat/viewing/controls/?utm_source=openai))

**Minecraft Bedrock's May 21, 2024 touch-control update** is particularly instructive because it explicitly addresses accidental camera movement near movement controls and discontinuities between directional buttons. ([feedback.minecraft.net](https://feedback.minecraft.net/hc/en-us/community/posts/26898533878541-Updated-again-Touch-Controls-Feedback?sort_by=created_at&utm_source=openai))

---

# 19. Concrete implementation checklist

The following is the implementation order I would use for **Giáng sinh của hai ta**.

## P0 — Make the game reliably playable

### Rendering foundation

- [ ] Pin Three.js r187 and use matching addon and Basis transcoder files.
- [ ] Check WebGL2 availability before loading the full village.
- [ ] Provide a lightweight non-WebGL fallback containing the Christmas greeting.
- [ ] Create one WebGL renderer and one canvas.
- [ ] Disable default MSAA initially; evaluate antialiasing after profiling.
- [ ] Start with a capped effective DPR rather than native phone DPR.
- [ ] Set a maximum drawing-buffer pixel count in addition to the DPR cap.
- [ ] Keep DOM controls and text at native CSS display resolution.
- [ ] Use a shared resize function for renderer, camera and post-processing.
- [ ] Handle both landscape directions and browser-chrome changes.
- [ ] Do not rebuild render targets continuously during keyboard animation.

### Initial GPU classification

- [ ] Feature-detect WebGL2 and required render-target support.
- [ ] Optionally use `@pmndrs/detect-gpu` with the existing WebGL context.
- [ ] Self-host its benchmark data on the VPS if used.
- [ ] Treat a missing renderer string or benchmark lookup as unknown, not automatically unsupported.
- [ ] Run an actual village-scene performance sample after shader warm-up.
- [ ] Allow measured performance to override the initial classification.

The maintained detect-gpu project distinguishes benchmark matches, fallback classifications and failed benchmark downloads. Its estimated FPS is not a measurement of this Christmas village. ([github.com](https://github.com/pmndrs/detect-gpu))

### Assets and memory

- [ ] Convert suitable textures to KTX2/Basis Universal.
- [ ] Call `KTX2Loader.detectSupport(renderer)` before texture loading.
- [ ] Use 512–1024 px textures for most environmental assets.
- [ ] Reserve 2048 px textures for genuinely important close-up assets.
- [ ] Share materials and texture sets between repeated decorations.
- [ ] Avoid unnecessary 4096 px maps and shipping a unique material for every ornament.
- [ ] Limit concurrent decoding and transcoding on low-memory devices.
- [ ] Dispose replaced geometries, materials, textures and render targets.
- [ ] Measure peak loading memory, not only steady-state gameplay memory.
- [ ] Verify that switching characters or rejoining rooms does not continually increase memory.

Three.js documents the KTX2 support detection and WASM transcoder requirements. Safari 27.3's Web Inspector now includes GPU textures and buffers in its estimated WebGL canvas memory, making it particularly valuable for this test. ([threejs.org](https://threejs.org/docs/pages/KTX2Loader.html))

### Scene optimization

- [ ] Instance repeated trees, windows, gifts, fences, lights and ornaments.
- [ ] Merge compatible static geometry by spatial area.
- [ ] Use baked lighting or lightmaps for buildings and ground.
- [ ] Avoid a dynamic point light for each Christmas bulb.
- [ ] Use emissive materials and carefully placed glow sprites.
- [ ] Keep snow in one or a small number of draw calls.
- [ ] Reduce transparent overdraw, especially on Mali-class devices.
- [ ] Keep world-space calculations, transforms and sensitive shader calculations at `highp`.
- [ ] Validate custom shader precision on actual Android hardware.

These practices follow the WebGL guidance on reducing draw calls, controlling framebuffer size, managing VRAM and avoiding precision assumptions. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices))

### Input reliability

- [ ] Implement semi-floating left joystick.
- [ ] Implement right-side relative camera drag.
- [ ] Track ownership by `pointerId`.
- [ ] Use pointer capture.
- [ ] Handle `pointercancel` and `lostpointercapture`.
- [ ] Reset input when backgrounded or opening chat.
- [ ] Implement diagonal normalization, radial dead zone and walk/run hysteresis.
- [ ] Implement jump buffering and coyote time.
- [ ] Implement camera collision against simplified geometry.
- [ ] Keep action buttons independent from scene gestures.
- [ ] Test moving, rotating and jumping simultaneously.

## P1 — Sustain performance for a complete session

### Adaptive quality

- [ ] Add Low, Balanced and High presets.
- [ ] Provide an Auto option and remember manual overrides.
- [ ] Measure frame-time distributions over rolling windows.
- [ ] Separate deliberate frame caps from missed frame deadlines.
- [ ] Reduce resolution gradually when GPU-bound.
- [ ] Reduce draw calls, skinning or animation work when CPU-bound.
- [ ] Use hysteresis and a cooldown between quality changes.
- [ ] Avoid promoting quality immediately after a short fast period.
- [ ] Stop rendering when hidden and reset timing on return.
- [ ] Keep simulation and networking independent of rendering frequency.
- [ ] Support a stable 30 FPS battery-saving mode.

### Bloom

- [ ] Profile the identical camera path with bloom enabled and disabled.
- [ ] Do not render the entire village twice solely for selective bloom unless measurements justify it.
- [ ] Verify half-float render-target support before selecting the HDR pipeline.
- [ ] Use reduced-resolution bloom buffers.
- [ ] Consider a custom three-level bloom variant for mid-range devices.
- [ ] Disable and dispose of the expensive bloom pipeline on Low if necessary.
- [ ] Preserve the Christmas tree glow using the sprite/emissive fallback.
- [ ] Check final color-space conversion and tone mapping in every preset.

Remember that r187's stock `UnrealBloomPass` already starts its bright extraction at half width and half height and builds five blur levels. Simply supplying half-size constructor dimensions is not a durable optimization if subsequent composer resizing overrides them. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/UnrealBloomPass.js))

### Recovery and lifecycle

- [ ] Listen for `webglcontextlost` and `webglcontextrestored`.
- [ ] Pause rendering and display a friendly recovery overlay on loss.
- [ ] Recreate application-owned GPU resources and render targets after restoration.
- [ ] Test using `WEBGL_lose_context` in development.
- [ ] Save enough room and player state to recover from an actual page reload.
- [ ] Provide a lower-quality safe-start path after repeated failed initialization.
- [ ] Reconnect the WebSocket and revalidate voice-chat state on resume.
- [ ] Do not assume the browser will always deliver a final unload event.

Context restoration and full process termination are different failures. WebKit's October 15, 2025 report describes texture-heavy pages reloading without an observable context-loss event. Its August 9, 2024 explanation of the approximately 1.5 GB soft process limit also makes clear that the limit depends on device memory pressure, not a guaranteed texture allocation. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextrestored_event?utm_source=openai))

## P2 — Make it feel like a finished mobile gift

- [ ] Add localized onboarding with no more than three short instructions.
- [ ] Add a subtle running halo around the joystick.
- [ ] Add clear pressed states to every action button.
- [ ] Add optional Android haptics.
- [ ] Add left-handed controls and adjustable joystick size.
- [ ] Add camera sensitivity and reduced-motion settings.
- [ ] Add a couple-framing camera action.
- [ ] Add a screenshot mode that hides the HUD.
- [ ] Ensure every interaction works without a microphone.
- [ ] Test accented Vietnamese chat input.
- [ ] Add iPhone Home Screen installation guidance.
- [ ] Verify that all important text is legible over snow and bloom.

---

# 20. Proposed performance acceptance budgets

These are **engineering

 targets for this project**, not published hardware limits or measured results from the unfinished village. Adjust them after profiling the production build on physical phones.

## 20.1 Rendering budgets

| Metric | Low / Battery Saver | Balanced — default | High — opt-in |
|---|---:|---:|---:|
| Target FPS | 30 | 60, with 30 fallback | 60 |
| Frame budget | 33.33 ms | 16.67 ms | 16.67 ms |
| Effective DPR starting cap | 1.0 | 1.25 | 1.5 |
| Maximum internal pixels | 650,000 | 1,050,000 | 1,550,000 |
| Draw calls, complete frame | ≤ 70 | ≤ 110 | ≤ 160 |
| Submitted triangles, complete frame | ≤ 100k | ≤ 200k | ≤ 350k |
| Estimated resident material textures | ≤ 64 MiB | ≤ 96 MiB | ≤ 160 MiB |
| Estimated total GPU resources | ≤ 110 MiB | ≤ 160 MiB | ≤ 240 MiB |
| Real-time shadow maps | None | One 512², if affordable | One 1024² |
| Bloom | Authored glow sprites | Reduced-resolution bloom | Standard bloom if sustained |
| Snow particles | 150–250 | 350–600 | 700–1,000 |
| Dynamic shadow-casting lights | 0 | 0–1 | 1 |
| Maximum simultaneous avatars | 2 | 2 | 2 |
| Maximum usual material texture dimension | 1024 | 1024 | 2048 selectively |

**Count everything**, including shadows, both characters, transparent geometry, post-processing and any additional camera renders. A scene with 80 draw calls can easily become considerably more expensive when measured across the complete frame.

Three.js r187's stock `UnrealBloomPass` already uses five progressively smaller mip levels, starting at half width and height, with separate horizontal and vertical half-float targets. `EffectComposer` also creates two half-float targets by default. This is why the proposed memory budget explicitly includes render targets. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/UnrealBloomPass.js))

### Concrete resolution example

For a landscape viewport of **844 × 390 CSS pixels**:

| Effective DPR | Drawing buffer | Pixels | Relative pixel work |
|---:|---:|---:|---:|
| 1.0 | 844 × 390 | 329,160 | 1.00× |
| 1.25 | 1055 × 488 | 514,840 | 1.56× |
| 1.5 | 1266 × 585 | 740,610 | 2.25× |
| 2.0 | 1688 × 780 | 1,316,640 | 4.00× |
| 3.0 | 2532 × 1170 | 2,962,440 | 9.00× |

This is pixel count, not guaranteed total GPU execution time. Nevertheless, it demonstrates why blindly using an iPhone's native DPR is such an expensive default for a game with bloom, snow and transparent effects.

The HTML controls, chat and typography should stay at native CSS rendering quality regardless of the 3D drawing-buffer resolution.

## 20.2 Frame-pacing acceptance criteria

Measure after the initial asset-loading and shader-compilation period, during active gameplay.

| Metric | 60 FPS mode | 30 FPS mode |
|---|---:|---:|
| Median rendered-frame interval | Approximately 16.7 ms | Approximately 33.3 ms |
| P95 rendered-frame interval | ≤ 22 ms | ≤ 40 ms |
| P99 rendered-frame interval | ≤ 34 ms | ≤ 67 ms |
| Frames exceeding 100 ms | < 0.1% | < 0.1% |
| Sustained FPS after 15 minutes | ≥ 55 or deliberate fallback | ≥ 28 |
| Unintentional freezes exceeding 500 ms | 0 | 0 |
| Unexpected page reloads | 0 | 0 |
| Unrecoverable context losses | 0 | 0 |

These interval goals assume a compatible display/callback cadence. On a phone actually delivering 90 Hz callbacks, account for the natural uneven cadence of a software 60 FPS cap, or use a stable supported divisor such as 45 or 30 FPS. Never interpret deliberate frame skipping as GPU overload.

Measure intervals between **rendered frames**, not every `requestAnimationFrame` callback when the renderer deliberately skips callbacks. Conversely, collect raw callback cadence separately to identify browser-imposed throttling. Chrome DevTools distinguishes successfully rendered, partially presented and dropped frames; JavaScript timing alone cannot prove what reached the display. ([developer.chrome.com](https://developer.chrome.com/docs/devtools/performance/reference?authuser=0&utm_source=openai))

## 20.3 Memory acceptance criteria

- No sustained growth in texture or geometry counts after traversing the same route repeatedly.
- No sustained growth after ten quality changes or ten orientation changes.
- No duplicate avatar textures after the second player reconnects.
- No duplicate post-processing targets after restoration.
- No accumulation of animation mixers, WebSocket listeners, audio nodes or pointer listeners.
- No dependence on successfully allocating a gigabyte of memory.
- Keep the initial compressed critical download near **5–8 MB**, with optional scenery and music streamed afterward.
- Aim for a total first-session transfer below **20–30 MB**, subject to the actual quality of the character assets.

The GPU-resource targets above are deliberately conservative. They do not include every browser allocation, JavaScript heap, decoded audio buffer, WebRTC buffer, temporary texture-transcoding allocation or driver overhead.

WebGL does not provide a portable API for discovering the device's available VRAM. WebKit's August 9, 2024 explanation and October 15, 2025 memory-pressure report are particularly important evidence against treating 1.5 GB as an available graphics budget. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices?utm_source=openai))

## 20.4 Touch acceptance criteria

| Test | Pass condition |
|---|---|
| Start walking | Movement begins on the next simulation update |
| Release joystick | Movement input clears immediately |
| Rest thumb near center | No unwanted walking or animation flicker |
| Full joystick deflection | Predictable run transition with hysteresis |
| Move and rotate simultaneously | Neither pointer steals the other |
| Move, rotate and jump | All three inputs work independently |
| Drag camera across screen center | Camera ownership remains unchanged |
| Drag joystick outside its visible base | Movement continues until release or cancellation |
| Open chat while running | Movement stops; keyboard opens without moving the avatar |
| Close chat | No residual movement or camera rotation |
| Incoming call / app switch | All active pointer states clear |
| Return to game | No stuck joystick, run or jump state |
| Rotate phone | Controls reposition and previous contacts are cancelled |
| Landscape left and right | No important control intersects display cutouts |
| Disable vibration | Gameplay remains fully understandable |
| Disable motion effects | All required interactions remain available |
| Left-handed layout | Movement, camera and actions are genuinely mirrored |

The input implementation should conform to the June 30, 2026 W3C Pointer Events Level 3 Recommendation, especially regarding pointer identity, capture, cancellation and browser gesture arbitration. ([w3.org](https://www.w3.org/TR/pointerevents3/))

---

# 21. Physical-device test matrix

## 21.1 Minimum useful test fleet

The following is a proposed coverage matrix, not a claim that every listed device has already been benchmarked.

| Priority | Device | Why it matters |
|---|---|---|
| P0 | The owner's actual phone | Real delivery environment |
| P0 | The partner's actual phone | Most important acceptance device |
| P0 | Samsung Galaxy A15 / A16 | Lower-performance Android coverage |
| P0 | Samsung Galaxy A34 / A35 / A54 | Representative mid-range Android coverage |
| P0 | iPhone 12 or 12 mini | Older iPhone, more conservative memory target |
| P1 | iPhone 13 / 14 | Mainstream iOS coverage |
| P1 | iPhone 15 | Newer non-Pro iOS coverage |
| P1 | iPhone 13 Pro / 14 Pro / 15 Pro | High-refresh display behavior |
| P1 | Redmi Note 12 / Note 13 series | Additional Android GPU and browser coverage |
| P1 | OPPO A-series or Reno-series phone | Additional Android manufacturer behavior |
| P2 | Recent flagship Android | High-quality ceiling and 120 Hz testing |

Record the precise model variant and chipset. In particular, do not treat different 4G and 5G variants sharing a marketing name as interchangeable benchmark devices.

If only four phones can be obtained, prioritize:

1. Both actual recipient devices.
2. An older iPhone 12-class device.
3. An inexpensive Samsung, Redmi or OPPO Android device.

## 21.2 Browser version baseline — December 17, 2026

| Browser / dependency | Version to include | Source date and status |
|---|---|---|
| Three.js | **r187** | October 30, 2026 release; pin the project to this version. ([github.com](https://github.com/mrdoob/three.js/releases?after=r18&utm_source=openai)) |
| Chrome for Android | **159.0.8154.107** | December 15, 2026 stable update. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/12/chrome-for-android-update_01932218289.html)) |
| Chrome for Android | **160.0.8195.60** | December 16, 2026 early-stable rollout to a small percentage of users; useful regression target, not yet universal. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/12/chrome-for-android-update_084193630.html)) |
| Safari on iPhone | **27.3 / iOS 27.3** | December 14, 2026 release. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/?utm_source=openai)) |
| Safari on older installations | **26.5** and available 26.x builds | Safari 26.5 released May 11, 2026. ([webkit.org](https://webkit.org/blog/17938/webkit-features-for-safari-26-5/?utm_source=openai)) |
| Samsung Browser | **30.x and 31.x where available** | Samsung's documentation identifies the Android 30.0/Chromium 143 example and 31-series branding changes. Verify the installed build rather than assuming a rollout version. ([developer.samsung.com](https://developer.samsung.com/browser/user-agent-string-format.html?utm_source=openai)) |
| Android manufacturer's default browser | Actual installed Xiaomi/OPPO browser | Record version and observed capabilities rather than assuming Chrome parity. |

**Important December 2026 update:** Safari 27.3's Web Inspector now includes GPU resources, including textures and buffers, in its WebGL/WebGPU canvas memory estimates. It also fixes a WebGL texture-upload regression and a WebGL compositing issue involving `premultipliedAlpha: false`. This makes the new inspector particularly useful for this project. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/?utm_source=openai))

Do not make iPhone element fullscreen a prerequisite for entering the village. The WebKit feature request remained active through 2026, with another iOS 27 report filed October 24. Test the ordinary Safari tab and the Home Screen web-app experience separately. ([www2.webkit.org](https://www2.webkit.org/show_bug.cgi?id=206854&utm_source=openai))

## 21.3 Required execution modes

Each primary device should be tested under the following conditions:

- [ ] Normal browser tab.
- [ ] Fullscreen mode where supported.
- [ ] Home Screen / standalone launch where available.
- [ ] Landscape with the camera cutout on the left.
- [ ] Landscape with the camera cutout on the right.
- [ ] Normal battery mode.
- [ ] Battery Saver / Low Power Mode.
- [ ] Unplugged, after at least ten minutes of play.
- [ ] Wi-Fi.
- [ ] Mobile data.
- [ ] Microphone permission accepted.
- [ ] Microphone permission rejected.
- [ ] Both players connected with voice enabled.
- [ ] Bluetooth headphones, if normally used by the couple.
- [ ] Chat keyboard open and closed.
- [ ] Launch from the actual messaging app used to send the gift.

That last case is easy to overlook. The recipient may initially open the link inside an embedded messaging-app browser rather than Safari or Chrome. Provide an unobtrusive **“Mở bằng trình duyệt”** escape route when the embedded browser cannot provide the required functionality.

---

# 22. Reproducible performance-test procedure

## 22.1 Use a production build

```bash
npm ci
npm run build
npm run preview -- --host
```

Use the preview server for local build verification, but run final acceptance against the actual HTTPS deployment on the VPS. Do not use Vite development-mode performance as the shipping result.

Keep the tested commit, asset manifest and Three.js revision in the benchmark record.

## 22.2 Standard 20-minute route

Use the same route on every phone, preferably with a repeatable automated camera path in a development-only benchmark mode.

| Elapsed time | Activity | What it exercises |
|---|---|---|
| 0–1 min | Cold launch, enter village | Network, decoding, shader compilation |
| 1–3 min | Walk around outer houses | Culling, batching, environment geometry |
| 3–5 min | Stand close to glowing tree and rotate continuously | Bloom, transparent overdraw, peak scene cost |
| 5–7 min | Run and jump through the village | Animation, physics, camera and input |
| 7–10 min | Second player joins and moves nearby | Two avatars, networking, animation |
| 10–13 min | Enable voice and continue playing | WebRTC plus sustained rendering |
| 13–15 min | Open chat and send Vietnamese messages | Keyboard, viewport resizing and composition |
| 15–17 min | Repeat tree test | Warm-device performance comparison |
| 17–18 min | Switch apps and return | Visibility and reconnection |
| 18–19 min | Change quality and orientation | Render-target reallocation and input reset |
| 19–20 min | Both players stand at the tree | Final scene quality and frame pacing |

Run a separate uninterrupted 15–20 minute rendering loop for thermal comparison, because the background interruption in the functional test can temporarily reduce workload.

### Compare identical scenes cold and warm

Record the following for the tree scene near minutes 3 and 16:

- Median FPS.
- P95 and P99 frame intervals.
- Effective rendered resolution.
- Current quality tier.
- Bloom enabled/disabled.
- Draw calls and triangles.
- Battery percentage before and after.
- Subjective device warmth and any display dimming.
- Voice quality and interruptions.

If the warm run maintains FPS only because resolution has collapsed or bloom has been disabled, record that as a quality reduction. It is not equivalent to sustaining the original configuration.

For meaningful battery comparisons, use the same brightness, network, volume, starting charge range and room conditions. Repeat runs after allowing the device to cool. Avoid extrapolating a single short battery-percentage change into a precise hourly battery-consumption claim.

## 22.3 Lightweight Three.js performance instrumentation

Add a development-only collector that works with the existing rendering loop.

```ts
import type { WebGLRenderer } from 'three';

export function createFrameMonitor(renderer: WebGLRenderer) {
  const capacity = 1800;
  const intervals = new Float32Array(capacity);

  let index = 0;
  let count = 0;
  let previous = -1;
  let peakCalls = 0;
  let peakTriangles = 0;

  // Include all passes in a rendered frame.
  renderer.info.autoReset = false;

  function beginFrame() {
    renderer.info.reset();
  }

  function endFrame(rafTimestamp: number) {
    if (previous >= 0) {
      const dt = rafTimestamp - previous;

      if (dt > 0) {
        intervals[index] = dt;
        index = (index + 1) % capacity;
        count = Math.min(count + 1, capacity);
      }
    }

    previous = rafTimestamp;

    peakCalls = Math.max(
      peakCalls,
      renderer.info.render.calls
    );

    peakTriangles = Math.max(
      peakTriangles,
      renderer.info.render.triangles
    );
  }

  function resetTiming() {
    previous = -1;
    index = 0;
    count = 0;
    peakCalls = 0;
    peakTriangles = 0;
  }

  function snapshot() {
    if (count === 0) return null;

    const sorted = Array.from(
      intervals.subarray(0, count)
    ).sort((a, b) => a - b);

    const percentile = (p: number) =>
      sorted[Math.ceil(p * sorted.length) - 1];

    const totalMs = sorted.reduce((a, b) => a + b, 0);

    return {
      frames: count,
      fps: (count * 1000) / totalMs,
      medianMs: percentile(0.5),
      p95Ms: percentile(0.95),
      p99Ms: percentile(0.99),
      over100ms: sorted.filter(dt => dt > 100).length,
      peakCalls,
      peakTriangles,
      currentCalls: renderer.info.render.calls,
      currentTriangles: renderer.info.render.triangles,
      textures: renderer.info.memory.textures,
      geometries: renderer.info.memory.geometries,
      programs: renderer.info.programs?.length ?? 0,
      width: renderer.domElement.width,
      height: renderer.domElement.height,
    };
  }

  return { beginFrame, endFrame, snapshot, resetTiming };
}
```

Integrate it only around frames that actually render:

```ts
const monitor = createFrameMonitor(renderer);

function renderGameFrame(now: number, dt: number) {
  monitor.beginFrame();

  updateWorld(dt);
  updateCharacters(dt);
  updateCamera(dt);

  if (usePostProcessing) {
    composer.render(dt);
  } else {
    renderer.render(scene, camera);
  }

  monitor.endFrame(now);
}

document.addEventListener('visibilitychange', () => {
  monitor.resetTiming();
});
```

Run `snapshot()` periodically, not on every frame. Export snapshots before resetting between benchmark stages.

Three.js explicitly supports disabling automatic statistics resets for multipass rendering. Its r187 implementation reports texture and geometry **object counts**, not byte allocations. Do not label `renderer.info.memory.textures` as GPU memory consumed. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html))

This collector measures application render cadence, not GPU completion time. Use the browser profiler to investigate suspected GPU bottlenecks and dropped presentation frames.

## 22.4 A/B tests that isolate the bottleneck

| Experiment | Interpretation if performance improves substantially |
|---|---|
| Reduce render width and height by 25% | Likely fragment workload or framebuffer bandwidth pressure |
| Disable bloom and bypass the composer entirely | Post-processing or render-target bandwidth pressure |
| Disable snow, glow sprites and transparent windows | Excessive transparent overdraw |
| Disable dynamic shadows | Shadow rendering or sampling cost |
| Replace scene materials with simple unlit materials | Fragment shader or lighting complexity |
| Hide houses beyond the immediate square | Excessive geometry or draw submissions |
| Freeze skeletal animations | Animation CPU cost or skinning workload |
| Disconnect voice but keep both avatars | Audio processing, WebRTC or competing device workload |
| Stop networking while replaying deterministic movement | Networking, serialization or reconciliation overhead |
| Disable debug UI and logging | Instrumentation overhead |

These are diagnostic signals, not conclusive proof. Change one variable at a time.

### Particularly useful bloom comparison

Benchmark three otherwise identical versions of the Christmas tree:

1. Emissive ornaments and authored glow sprites, no composer.
2. Emissive ornaments and reduced-resolution bloom.
3. Emissive ornaments and stock `UnrealBloomPass`.

Capture screenshots at the same distance and exposure. Compare both the visual difference and the **warm-device** performance cost.

If version 1 looks nearly as good on the actual phone screen, ship it as the normal low-tier rendering path. Do not preserve a costly implementation solely because the desktop version looks marginally better.

---

# 23. Real-game and demo references for final control tuning

The most useful comparison is to play these references on the same phone immediately before testing the village.

| Reference | What to evaluate | Application to this project |
|---|---|---|
| **PlayCanvas Touchscreen Joypad Controls** | Fixed joystick, first-touch positioning, joystick response and camera controls | Compare the proposed floating-left-stick design against working web implementations. ([developer.playcanvas.com](https://developer.playcanvas.com/tutorials/touch-joypad/?utm_source=openai)) |
| **PlayCanvas SuperSplat Viewer — Walk mode** | Touch joystick for movement and drag for viewing | Particularly relevant browser-based navigation reference without a crowded combat HUD. ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/supersplat/viewing/controls/?utm_source=openai)) |
| **Fortnite mobile** | Dynamic joystick, thumb-zone placement and contextual actions | Borrow the mobile interaction principles while removing unnecessary combat controls. ([dev.epicgames.com](https://dev.epicgames.com/documentation/fortnite/designing-for-mobile-in-fortnite?lang=en-US&utm_source=openai)) |
| **Fortnite v41.30 — July 30, 2026** | Customizable touch arrangements and tappable HUD components | Evidence for supporting adjustable layouts rather than assuming one arrangement suits everyone. ([dev.epicgames.com](https://dev.epicgames.com/documentation/fortnite/41-30-fortnite-ecosystem-updates-and-release-notes?lang=en-US&utm_source=openai)) |
| **Roblox mobile experiences** | Camera-follow options, reduced motion and more opaque UI backgrounds | Offer camera comfort options and increase chat contrast against bright scenery. ([en.help.roblox.com](https://en.help.roblox.com/hc/en-us/articles/203314230-In-experience-Settings-and-Help?utm_source=openai)) |
| **Minecraft Education touch controls** | Left movement area and a distinct right jump action | Useful reference for understandable onboarding and simultaneous movement/jumping. ([education.minecraft.net](https://education.minecraft.net/content/dam/education-edition/software-downloads/MCEDU%20Movement%20Control%20Guide.pdf?utm_source=openai#page=2)) |

For this gift, the ideal interaction model is closer to a **relaxed third-person exploration game** than a competitive mobile shooter. The player should be able to walk toward their partner and turn to face them without thinking about the controls.

A good usability test is to hand the phone to someone unfamiliar with the implementation and ask them to:

1. Walk to the Christmas tree.
2. Turn around and find the other player.
3. Run toward them.
4. Jump next to them.
5. Interact with a present.
6. Send a message.
7. Return to playing.

Do not explain the controls beyond the in-game onboarding. Each point of hesitation is useful evidence about the interface.

---

# 24. Final recommended shipping configuration

If the implementer needs one concrete starting configuration rather than multiple alternatives, use the following.

```ts
export const MOBILE_DEFAULTS = {
  graphics: {
    tier: 'balanced',
    targetFPS: 60,
    fallbackFPS: 30,
    maxDPR: 1.25,
    maxPixels: 1_050_000,
    minRenderScale: 0.70,
    renderScale: 1.0,
    adaptiveResolution: true,
    antialias: false,
    dynamicShadows: false,
    bloomMode: 'reduced',
    fallbackGlow: true,
    snowParticles: 400,
    materialTextureBudgetMiB: 96,
    drawCallBudget: 110,
  },

  controls: {
    joystickMode: 'floating-fixed-origin',
    joystickRadiusCSSPx: 60,
    joystickKnobDiameterCSSPx: 46,
    deadZone: 0.12,
    runEnter: 0.85,
    runExit: 0.72,
    autoRunAtFullDeflection: true,
    cameraDegreesPerScreenWidth: 180,
    cameraDragThresholdCSSPx: 4,
    jumpDiameterCSSPx: 64,
    interactDiameterCSSPx: 56,
    runDiameterCSSPx: 52,
    buttonGapCSSPx: 12,
    safeAreaExtraPaddingCSSPx: 20,
    cameraAutoFollow: true,
    cameraAutoFollowDelayMs: 900,
    leftHanded: false,
    haptics: false,
    reducedMotion: false,
  },

  lifecycle: {
    pauseRenderingWhenHidden: true,
    clearInputsOnVisibilityChange: true,
    clearInputsOnBlur: true,
    recoverWebGLContext: true,
    reconnectRoomOnResume: true,
    rememberSafeGraphicsTier: true,
  },
} as const;
```

Treat these as starting settings, not immutable constants. Apply the user's saved preferences and system reduced-motion preference before enabling camera or UI effects.

For an unknown or weak device, begin with the Low preset and promote only after observing successful gameplay. If the browser exposes neither useful GPU identification nor reliable GPU timing, the game must still work.

## Recommended launch experience

The opening screen should show the title and one primary action:

> **Giáng sinh của hai ta**  
> *Một mùa Giáng sinh, chỉ có hai chúng mình.*  
> **[ Vào làng Giáng sinh ]**

That tap is the natural opportunity to unlock audio, initialize the interactive experience and request immersive display behavior where supported. Microphone activation should remain a separate, understandable choice.

Once loaded, show only three short gameplay hints:

> **Kéo bên trái để di chuyển.**  
> **Vuốt bên phải để nhìn xung quanh.**  
> **Đến gần nhau để cùng khám phá.**

Fade each hint after the corresponding action is successfully performed.

## Final go/no-go checklist

Do not send the gift link until all of the following are true:

- [ ] Both actual phones can enter the village using the shared HTTPS link.
- [ ] Both players can see each other's correctly animated characters.
- [ ] Both phones sustain at least the accepted 30 FPS fallback after 15–20 minutes.
- [ ] The Christmas tree still looks beautiful without real-time bloom.
- [ ] The low tier retains both avatars, readable faces, the tree and all interactions.
- [ ] Turning the camera does not interfere with walking.
- [ ] Jumping does not cancel walking or accidentally rotate the camera.
- [ ] No action requires an uncomfortable three-finger grip.
- [ ] No essential button is obstructed by a notch, home indicator or browser toolbar.
- [ ] The iPhone experience remains usable without programmatic fullscreen.
- [ ] Backgrounding and returning does not leave either avatar running indefinitely.
- [ ] Voice failure does not prevent text chat or gameplay.
- [ ] Vietnamese messages with diacritics display correctly.
- [ ] The keyboard can be dismissed without breaking the viewport.
- [ ] No unexpected Safari reload occurs during the sustained test.
- [ ] Changing quality does not progressively consume more memory.
- [ ] A receiver unfamiliar with the game can find their partner without technical instructions.

---

# 25. Bottom line

For **Giáng sinh của hai ta**, preserve the experience in this order:

1. **Both people can enter and stay connected.**
2. **Moving and looking around feels effortless.**
3. **The two characters remain expressive and recognizable.**
4. **The Christmas tree and village retain their warm, magical atmosphere.**
5. **The phone maintains stable frame pacing without excessive heating.**
6. Additional graphical effects are enabled only when the device can afford them.

The most important technical decision is to make the village beautiful **before** enabling expensive effects. Baked illumination, carefully authored emissive materials, attractive silhouettes, restrained particles, shared compressed textures and subtle glow sprites should already create the desired Christmas atmosphere.

Then bloom becomes an enhancement rather than a requirement.

**A stable, responsive 30 FPS village that the couple can enjoy together for half an hour is a better gift than a spectacular 60 FPS opening that becomes hot, unresponsive or reloads after five minutes.**

## Cited URLs

