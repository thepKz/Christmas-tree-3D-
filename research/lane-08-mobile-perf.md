# Lane 8: Mobile performance engineering & asset pipeline

> model gpt-6.3-astra xhigh · 36 web searches · 379s · attempt 1

# Lane 8 — Mobile performance engineering & asset pipeline

## 1. Verdict

- **Ship Three.js `WebGLRenderer` + TypeScript + Vite 8, targeting WebGL 2.** Use WASM for asset decoding, not an entire game engine. WebGPU is promising, but Three.js itself acknowledges cases where WebGLRenderer remains faster. Switching languages cannot fix excessive pixel shading, geometry or texture bandwidth. [Three.js renderer guidance](https://threejs.org/manual/pages/webgpurenderer) ([threejs.org](https://threejs.org/manual/pages/webgpurenderer?utm_source=openai))
- **Spend geometry on silhouettes, not invisible detail.** Real tapered needles, molded ornaments, beveled frames and curved ribbons; progressively simplify distant geometry. No billboard substitution required.
- **Bake cinematic lighting; animate inexpensive details.** Eliminate per-bulb lights, real-time global illumination and unnecessary transparency.
- **Design for sustained 60 fps, not a cold-start benchmark.** Adaptive resolution, strict resource budgets and progressive loading are mandatory. A universal 60 fps guarantee is impossible: WebKit explicitly throttles animation under low-power and aggressive thermal conditions. ([raw.githubusercontent.com](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/platform/graphics/AnimationFrameRate.cpp))

## 2. Techniques ranked by impact/cost

### ① Adaptive resolution — very high impact / low cost

Keep typography and controls in native-resolution HTML/CSS. Scale only the 3D drawing buffer.

```js
const dpr = Math.min(devicePixelRatio, tier.maxDpr,
  Math.sqrt(tier.maxPixels / (w * h))) * scale;
renderer.setDrawingBufferSize(w, h, dpr);
composer?.setPixelRatio(dpr);
composer?.setSize(w, h);
```

**Proposed controller:** start at medium quality. Measure visible-frame intervals over rolling two-second windows. If average exceeds 18.5 ms for two windows, step down `scale: 1 → .85 → .72`; recover one step after eight seconds below 17 ms with few dropped frames. Debounce resizing; ignore startup, tab switches and asset-loading spikes. If lowering resolution doesn't help, reduce geometry/draw calls instead.

A 390×844 phone at DPR 3 draws 2.96M pixels; DPR 1.5 draws 0.74M — **75% fewer pixels**. [Three.js sizing guide](https://threejs.org/manual/pages/responsive.html) · [Google model-viewer implementation](https://github.com/google/model-viewer/blob/master/packages/model-viewer/src/three-components/Renderer.ts) ([threejs.org](https://threejs.org/manual/pages/responsive.html?utm_source=openai))

### ② Instance everything repeatable — very high impact / medium cost

- Use `InstancedMesh` for 4–8 authored twig variants, needle clusters, metallic baubles, bulbs, hooks and picture frames. Randomize transform, tint and roughness using instance attributes.
- Split foliage into spatial sectors and LOD groups. Keep individual modeled needles near the camera; use fewer, thicker three-dimensional needles farther away. Subpixel triangles waste GPU work, particularly on mobile. ([developer.android.com](https://developer.android.com/games/optimize/geometry?hl=en&utm_source=openai))
- `BatchedMesh` for different geometries sharing one material; check `renderer.extensions.has('WEBGL_multi_draw')`. Without that extension, Three.js falls back to individual submissions. Merge static gift/ribbon geometries by material where appropriate. [Instancing](https://threejs.org/docs/pages/InstancedMesh.html) · [Batching](https://threejs.org/docs/pages/BatchedMesh.html) ([threejs.org](https://threejs.org/docs/pages/InstancedMesh.html?utm_source=openai))

### ③ Bake the expensive beauty — very high impact / medium cost

Bake room illumination, warm light spill, ambient occlusion and floor contact shadows in Blender Cycles. Use `MeshStandardMaterial` + shared environment reflections for hero ornaments. Give bulbs per-instance phase and intensity, e.g. `0.85 + 0.15*sin(time*1.4 + phase)` in GLSL. Apply restrained half-resolution bloom.

One shadow-casting point light requires **six shadow views**. Prefer zero dynamic shadows on mobile, or one frozen directional shadow (`shadowMap.autoUpdate=false`). ([threejs.org](https://threejs.org/manual/pages/shadows.html))

### ④ Offline GLB + KTX2 pipeline — very high impact / medium cost

Blender → glTF/GLB → inspect → deduplicate/weld/prune → author LODs → compress textures → Meshopt → HTTP Brotli/gzip.

```bash
gltf-transform inspect tree.glb
gltf-transform uastc tree.glb a.glb \
  --slots '{normalTexture,occlusionTexture,metallicRoughnessTexture}' \
  --level 3 --rdo --rdo-lambda 0.5 --zstd 18
gltf-transform etc1s a.glb b.glb --quality 220
gltf-transform meshopt b.glb final.glb --level high
```

Use KTX-Software alongside glTF Transform. **UASTC** for normals, packed ORM, intricate gold patterns and detailed hero textures; **ETC1S** for simpler colors. Generate mipmaps offline. Start with 512² small props, 1024² materials, 2048² hero atlases. Preserve named photo attachment nodes when optimizing. [CLI](https://gltf-transform.dev/cli) · [Khronos artist guide](https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md) ([github.com](https://github.com/donmccurdy/glTF-Transform/blob/main/packages/cli/README.md?utm_source=openai))

```js
const ktx = new KTX2Loader().setTranscoderPath('/basis/')
  .setWorkerLimit(2).detectSupport(renderer);
const loader = new GLTFLoader().setKTX2Loader(ktx)
  .setMeshoptDecoder(MeshoptDecoder);
```

Prefer Meshopt for fast decoding and animation compression. Benchmark Draco for unusually large static geometry; don't ship both decoders unnecessarily. ([threejs.org](https://threejs.org/docs/pages/KTX2Loader.html))

### ⑤ Make media demand-driven — high impact / low cost

- Pack 256–512px photo thumbnails into padded atlases; fetch a 1280–1600px image only when selected. Set color textures to `THREE.SRGBColorSpace`.
- Default to **H.264 MP4, 640×360 or equivalent portrait, 24 fps**, muted `playsinline`; 720p for enlarged playback. Keep only one playing `VideoTexture`; everything else displays photographic posters.
- Optional HEVC only when `navigator.mediaCapabilities.decodingInfo()` reports supported, smooth and power-efficient. Three.js already uses `requestVideoFrameCallback` when available. Avoid forcing uploads every animation frame. ([developer.apple.com](https://developer.apple.com/documentation/webkit/delivering-video-content-for-safari?utm_source=openai))

### ⑥ Hide loading and shader compilation — high impact / low cost

Show a beautiful prerendered opening card immediately. Load the tree and first memories, then background detail, then optional media. Use nested `<Suspense>` boundaries if using R3F. Start music from an **“Open your gift”** tap. ([r3f.docs.pmnd.rs](https://r3f.docs.pmnd.rs/advanced/scaling-performance?utm_source=openai))

Configure final lights/environment and matching render target before `await renderer.compileAsync(scene,camera)`. Stagger `renderer.initTexture()` calls and execute an actual warm-up render behind the opening card. Shader compilation alone does not upload every resource. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer))

Vite: `build: { target:'baseline-widely-available', minify:'oxc', assetsInlineLimit:0, reportCompressedSize:true }`. Dynamically import the 3D entry; fingerprint/cache static assets. [Vite build options](https://vite.dev/config/build-options) ([vite.dev](https://vite.dev/config/build-options?utm_source=openai))

## 3. Numbers

**Proposed engineering budgets — not measured device guarantees:**

| Metric | Low | Mid-range | High/desktop |
|---|---:|---:|---:|
| DPR ceiling | 1.0 | 1.5 | 2.0 |
| Internal pixels | 0.45M | 0.9M | 2.5M |
| Draw calls, all passes | 45 | 80 | 150 |
| Visible triangles | 90k | 200k | 500k |
| Estimated GPU resources | 64 MiB | 120 MiB | 256 MiB |
| Bloom | Off | Half-res | Higher quality |

Target ≤250 KiB gzip initial application JS, ≤600 KiB including decoder payloads, ≤3 MB transferred before first interactive tree. PlayCanvas gives 100–200 calls as a rough low-end mobile ceiling; Google's Scene Viewer recommends 100k triangles per asset. Neither is a universal WebGL limit. ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/optimization/guidelines/?utm_source=openai))

**Verified comparisons:**

- November 2026 global browser coverage: WebGL2 **97.26%**, WebGPU **88.46%** including partial support; H.264 **97.54%**. ([caniuse.com](https://caniuse.com/webgl2))
- Khronos stained-glass benchmark: KTX2 reduced GPU memory **96 → 21 MB**, download **13 → 10 MB**. A mipmapped 2048² RGBA8 texture alone costs ~21.3 MiB versus ~5.3 MiB ASTC 4×4. ([github.com](https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md))
- Video RGBA-equivalent pixel volume: 360p24 ≈21 MiB/s versus 1080p30 ≈237 MiB/s. Actual transfers vary; DOM video uploads can flush WebGL pipelines. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices?utm_source=openai))

## 4. Pitfalls

- **Safari crashes:** WebKit engineer Simon Fraser documented an approximately 1.5 GB soft WebContent limit in 2024, lower on smaller devices. This is neither guaranteed nor a GPU allowance. The historical 384 MB canvas limit is not a modern universal tab threshold. Texture-heavy reload loops were reported again in 2025–26. Dispose unused resources, close `ImageBitmap`s, limit concurrent decoding and persist a lightweight recovery mode. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=277848))
- **Thermals:** test 10–15-minute continuous orbit/video sessions on physical Galaxy A54-class and iPhone 12/SE-class devices. Pause on `visibilitychange`. Respect a detected 30 fps system cap rather than endlessly degrading resolution. ([developer.android.com](https://developer.android.com/games/optimize/power?utm_source=openai))
- **Profiling:** 60 fps = 16.67 ms. Aim for ≤10 ms application work. Record p95 frame intervals, `renderer.info.render.calls/triangles`, and GPU timers where supported. Set `info.autoReset=false` across postprocessing passes. ([web.dev](https://web.dev/articles/rendering-performance?utm_source=openai))
- Avoid excessive bloom, transparent overlapping foliage, glass transmission everywhere and compression artifacts on faces.

## 5. Best references

- [Brice Deguigne ’26 — Codrops](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/): baked lighting, four quality tiers, 8.8 → 3 MB startup; author reports 50–60 fps on Galaxy A54. ([tympanus.net](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/?utm_source=openai))
- [Three.js Conference 2026](https://tympanus.net/codrops/2026/02/28/when-community-becomes-ui-building-the-website-for-the-first-three-js-conference/): richly varied instanced materials, KTX2 atlases and mobile precision fixes. ([tympanus.net](https://tympanus.net/codrops/2026/02/28/when-community-becomes-ui-building-the-website-for-the-first-three-js-conference/?utm_source=openai))
- [EZ-Tree](https://github.com/dgreenheck/ez-tree): borrow procedural branching and silhouette-preserving LOD generation; replace billboard leaves with modeled needles. ([github.com](https://github.com/dgreenheck/ez-tree))
- [Three.js instancing benchmark](https://threejs.org/examples/webgl_instancing_performance.html) · [webgl-memory](https://github.com/greggman/webgl-memory): compare rendering strategies and estimate resource allocations during development. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_instancing_performance.html))

## Cited URLs

