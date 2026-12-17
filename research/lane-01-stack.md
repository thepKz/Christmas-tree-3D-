# Lane 1: Engine & language choice for max perf + visuals

> model gpt-6.3-astra xhigh · 47 web searches · 465s · attempt 1

# Lane 1 — Engine & language choice

**Research snapshot: December 17, 2026.**

## 1. Verdict

- **Choose PlayCanvas Engine 2.24.4 + TypeScript 5.9.3 + Vite 8.4.4 + meshoptimizer 1.3.0.** Use the standalone engine, not necessarily its hosted editor. Pin dependencies and commit the lockfile. [Engine release](https://github.com/playcanvas/engine/releases/tag/v2.24.4) · [TypeScript](https://raw.githubusercontent.com/playcanvas/engine/v2.24.4/package.json) · [Vite](https://github.com/vitejs/vite/releases) · [meshoptimizer](https://github.com/zeux/meshoptimizer/releases). ([github.com](https://github.com/playcanvas/engine/releases/tag/v2.24.4))
- **WebGPU preferred, WebGL2 fully supported.** PlayCanvas combines excellent measured draw-call throughput, default clustered lighting, integrated HDR post-processing and automatic backend fallback. This is my strongest overall recommendation for this particular illuminated, object-rich scene. ([github.com](https://github.com/mvaligursky/web-engines-compare/blob/main/results/2026-10-01/README.md))
- **Three.js r187 is the runner-up.** Choose it instead if bespoke shaders, creative coding velocity and community examples outweigh rendering overhead. With proper instancing and baked lighting, either engine can deliver the intended look.
- **Do not build the whole experience in Rust/WASM or C++.** Spend that engineering effort on art direction, geometry, material quality, lighting and mobile optimization. Use WASM selectively for compression and demonstrably expensive CPU work.

### Engine comparison

| Technology | Strengths | Assessment for this gift |
|---|---|---|
| **PlayCanvas 2.24.4** | WebGPU/WebGL2, PBR, clustered lighting, `CameraFrame`, glTF, KTX2, hardware instancing | **Best overall.** Excellent performance and integrated visual tools. Custom shaders ideally need both GLSL and WGSL. [Docs](https://developer.playcanvas.com/user-manual/engine/). ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/engine/?utm_source=openai)) |
| **Three.js 0.187.0** | `WebGPURenderer`, TSL, automatic WebGL2 fallback, `RenderPipeline`, `GLTFLoader`, `KTX2Loader` | Best creative ecosystem; TSL simplifies cross-backend shaders. Officially still experimental; classic `WebGLRenderer` can outperform it. [Renderer guide](https://threejs.org/manual/pages/webgpurenderer). ([registry.npmjs.org](https://registry.npmjs.org/three/latest)) |
| **Babylon.js 8.56.2** | Thin instances, excellent `DefaultRenderingPipeline`, glTF/KTX2, WebGPU | Very capable, but heavier than necessary. Version 8 has been superseded by **9.40.0**; use 9 for a new Babylon project. [Releases](https://github.com/BabylonJS/Babylon.js/releases). ([github.com](https://github.com/BabylonJS/Babylon.js/releases/tag/8.56.2)) |
| **Bevy 0.20.1 / wgpu 30** | Rust ECS, automatic batching, PBR, post-processing, glTF, KTX2 | Strong native-game architecture; excessive startup and integration costs here. Bevy requires distinct WebGPU/WebGL2 WASM builds. [Features](https://github.com/bevyengine/bevy/blob/v0.20.1/docs/cargo_features.md). ([raw.githubusercontent.com](https://raw.githubusercontent.com/bevyengine/bevy/v0.20.1/docs/cargo_features.md)) |
| **Raw WebGPU** | Maximum pipeline control, storage buffers, compute, indirect draws, render bundles | Highest customization ceiling, lowest development velocity. Must implement or integrate materials, loaders, post-processing and fallback yourself. [Chrome guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/large-scene-rendering). ([developer.chrome.com](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/large-scene-rendering?utm_source=openai)) |
| **C++ / Emscripten 7.0.5** | SIMD, reusable native algorithms, WebGPU via Emdawnwebgpu | Sensible for existing native code, not this greenfield webpage. Browser graphics bindings still impose overhead. ([github.com](https://github.com/emscripten-core/emscripten/releases)) |

**Is Rust faster when GPU-bound? No, not inherently.** Browser wgpu passes WGSL to the browser's WebGPU implementation. Rewriting JavaScript orchestration in Rust does not accelerate identical GPU shaders or reduce fragment overdraw. For example, reducing CPU submission from 4 ms to 1 ms cannot rescue a 22 ms GPU workload. Rust is valuable for CPU-intensive procedural generation or simulation, not as a rendering-speed switch. [wgpu architecture](https://github.com/gfx-rs/wgpu). ([github.com](https://github.com/gfx-rs/wgpu))

## 2. Techniques ranked by impact/cost

| Rank | Technique | Implementation |
|---|---|---|
| 1 | **Geometry instancing — enormous/low** | Model several detailed needle-bearing twigs, ornament shapes and bulbs. Instance them by material and LOD using `MeshInstance.setInstancing(buffer, true)` and `setCustomAabb()`. Cluster spatially; never create an entity per needle. ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/graphics/advanced-rendering/hardware-instancing/?utm_source=openai)) |
| 2 | **Bake illumination — enormous/medium** | Blender Cycles lightmaps for the room, gifts and contact shadows. Environment reflections for baubles. Hundreds of emissive bulb meshes, but initially only 4–8 small clustered, non-shadow-casting lights. ([developer.playcanvas.com](https://developer.playcanvas.com/en/user-manual/graphics/lighting/clustered-lighting/?utm_source=openai)) |
| 3 | **Adaptive resolution — enormous/low** | Start mobile DPR at 1.25–1.5. Adjust `frame.rendering.renderTargetScale` between 0.7 and 1.0. Keep DOM text full-resolution. A 0.75 scale removes 44% of scene pixels. ([api.playcanvas.com](https://api.playcanvas.com/engine/interfaces/Rendering.html?utm_source=openai)) |
| 4 | **Compressed assets — high/low** | GLB + `meshoptInitialize({decoder: MeshoptDecoder})`; KTX2/Basis via `basisInitialize()`. Use UASTC for important normals and ETC1S for forgiving color maps. Self-host decoder files. ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/graphics/meshes/compressed-meshes/?utm_source=openai)) |
| 5 | **Selective cinematic processing — high/low** | HDR, ACES2, half-resolution bloom, restrained vignette and color grading. Reserve depth of field and SSAO for higher tiers. ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/graphics/linear-workflow/hdr-rendering/?utm_source=openai)) |
| 6 | **GPU animation — medium/medium** | Give bulbs seeded phases; modulate emission analytically with `0.85 + 0.15*sin(time*1.7 + phase)`. Animate branch tips in vertex shaders. Reserve compute for optional high-density snowfall. ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/graphics/shaders/compute-shaders/?utm_source=openai)) |

Suggested starting configuration:

```ts
const device = await createGraphicsDevice(canvas, {
  deviceTypes: [DEVICETYPE_WEBGPU, DEVICETYPE_WEBGL2],
  antialias: false, alpha: false
});
// Initialize AppBase with device, then:
const frame = new CameraFrame(app, camera.camera!);
frame.rendering.toneMapping = TONEMAP_ACES2;
frame.rendering.samples = 1;
frame.bloom.intensity = 0.025;
frame.bloom.threshold = 1.2;
frame.bloom.blurLevel = 5;
frame.update();
```

These are **proposed tuning values**, not measured optimal settings. [Device creation](https://raw.githubusercontent.com/playcanvas/engine/v2.24.4/src/platform/graphics/graphics-device-create.js) · [Bloom API](https://api.playcanvas.com/engine/classes/BloomEffect.html). ([raw.githubusercontent.com](https://raw.githubusercontent.com/playcanvas/engine/v2.24.4/src/platform/graphics/graphics-device-create.js))

## 3. Numbers — measured evidence

### Browser reach

- Safari enabled WebGPU by default on **iOS 26.0, September 15, 2025**. Android Chrome began support at 121 on selected Android 12+ hardware; GPU restrictions remain. [WebKit](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/) · [GPUWeb status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status). ([webkit.org](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/?utm_source=openai))
- November 2026 global browser-version coverage: **WebGPU 88.46%** including partial support versus **WebGL2 97.26%**. [Can I Use](https://caniuse.com/webgpu). ([caniuse.com](https://caniuse.com/webgpu))
- More importantly, [Web3D Survey](https://web3dsurvey.com/webgpu) measured working WebGPU adapters in **86.49% of iOS** and **75.36% of Android** reports; WebGL2 reached 98.92% and 98.98%, respectively. This is a participating-site sample, not universal market share. ([web3dsurvey.com](https://web3dsurvey.com/webgpu))

### Engine benchmarks

[Endel's reproducible benchmark](https://github.com/endel/webgpu-webgl-benchmarks), Apple M1 Pro, Chrome 155, WebGPU, 1080p:

| Metric | Three r187 | PlayCanvas 2.24.1 | Babylon 9.36 |
|---|---:|---:|---:|
| Moving separate meshes at 60 fps | 2,500 | **9,400** | 2,300 |
| Moving instanced meshes at 60 fps | 123k | **128k** | 86.6k |
| 1M compute particles | 7.4 ms | 7.2 ms | 7.2 ms |
| Sponza, shadows, 31 lights, bloom | 46 ms | **5.1 ms** | 6.5 ms |
| glTF + shadows + bloom JS, Brotli | **194 KB** | 272 KB | 864 KB |

Three used forward lighting in the 31-light test; its clustered add-on achieved 8 ms with 256 lights. These results compare implementations, not universal engine limits. ([github.com](https://github.com/endel/webgpu-webgl-benchmarks))

**Mobile cross-check:** A PlayCanvas maintainer's [Pixel 8 Pro benchmark](https://github.com/mvaligursky/web-engines-compare/blob/main/results/2026-10-01/README.md) measured WebGPU CPU cost per draw of **1.63 µs PlayCanvas, 5.66 µs Three, 9.25 µs Babylon**. Classic Three WebGL2 managed 2.43 µs. ([github.com](https://github.com/mvaligursky/web-engines-compare/blob/main/results/2026-10-01/README.md))

**WASM startup:** [DriftEngine's October comparison](https://driftengine.dev/blog/webgpu-engines-measured-results) measured a Bevy 0.20 WebGPU cube at **4.3 MiB Brotli / 813 ms** first frame versus PlayCanvas **485 KiB / 169 ms** and Three **242 KiB / 156 ms**, served locally. Vendor benchmark; raw harness private. Separately, a [reproducible Bevy 0.19.1 build](https://github.com/imbolc/rust-game-engine-comparsion) measured 14.55 MB WASM after `wasm-opt`, 4.58 MB gzip, even for a 2D application. ([driftengine.dev](https://driftengine.dev/blog/webgpu-engines-measured-results))

**My initial production budgets:** 16.67 ms/frame; GPU ≤12 ms, CPU ≤5 ms, ≤100–150 total draws, ≤3 MB initial download. Profile using `app.stats.gpuFrameTime`, `drawCallCount`, `vramTotalBytes`. Test ten-minute sustained sessions on actual mid-range phones. [Profiling](https://developer.playcanvas.com/user-manual/optimization/app-stats/). ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/optimization/app-stats/))

## 4. Pitfalls

- **iOS cannot guarantee 60 fps:** Low Power Mode and aggressive thermal mitigation can impose 30 fps. WebGPU device loss also requires recovery handling. Listen for `devicelost` and `devicerestorefailed`. ([raw.githubusercontent.com](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/platform/graphics/AnimationFrameRate.cpp))
- Safari 27.3 fixed several WebGPU texture-upload, video and device-loss bugs. Test earlier versions. [December release notes](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/). ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/?utm_source=openai))
- Use poster textures for inactive videos; decode one selected clip, `playsinline`, and unlock music with an intentional opening tap. ([developer.apple.com](https://developer.apple.com/documentation/webkit/delivering-video-content-for-safari?utm_source=openai))
- Avoid excessive transparent foliage, simultaneous shadow-casting bulbs, native DPR 3 rendering, overexposed photographs and indiscriminate bloom. These undermine performance **and** perceived quality.

## 5. Best references

- [TreeGen Studio — Christmas Blue Spruce](https://samg-coder.github.io/ProcThreeTree/?theme=christmas&species=Blue+Spruce): procedural conifers, GLB export and LOD authoring. ([raw.githubusercontent.com](https://raw.githubusercontent.com/SamG-Coder/ProcThreeTree/main/README.md))
- [WebGPU Toys Christmas](https://webgpu.toys/christmas/): exceptionally relevant interactive ornament, personalized message and synchronized-light ideas. ([webgpu.toys](https://webgpu.toys/christmas/))
- [PlayCanvas instanced forest](https://developer.playcanvas.com/user-manual/graphics/advanced-rendering/rendering-without-entities/): reusable implementation pattern for structural foliage. ([developer.playcanvas.com](https://developer.playcanvas.com/user-manual/graphics/advanced-rendering/rendering-without-entities/?utm_source=openai))
- [Codrops — Brice Deguigne 2026](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/): baked cinematic environment, progressive loading and adaptive quality; creator reports 50–60 fps on Galaxy A54. ([tympanus.net](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/?utm_source=openai))

## Cited URLs

