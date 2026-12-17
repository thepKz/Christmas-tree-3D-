# Lane 2: Procedural hyper-detailed Christmas tree geometry

> model gpt-6.3-astra xhigh · 41 web searches · 392s · attempt 1

# Lane 2 — Procedural, hyper-detailed Christmas tree geometry

## 1. Verdict

- **Build a custom procedural blue spruce with hybrid foliage:** real curved branches, individually modeled needles near the camera, and folded, alpha-cutout needle clusters inside the canopy. No camera-facing sprites or stacked cones.
- **Use Three.js + WebGL2 as the baseline.** Generate the tree once, preferably during asset production, then render static GPU buffers with shader-driven animation. WASM or WebGPU compute is unnecessary for one tree.
- **Target 35–50k tree triangles on mid-range phones, 120–180k on desktops.** These are proposed budgets, not guaranteed performance thresholds. Preserve headroom for the couple’s media, ornaments, lighting and postprocessing.
- **Design the tree around the memories.** Generate explicit attachment points and intentional openings for photographs, hanging frames and lights. This is the biggest advantage over a purchased model.

## 2. Techniques ranked by impact/cost

### ① Tiered procedural branching — very high impact / low runtime cost

Use a seeded, simplified Weber–Penn hierarchy rather than an unrestricted L-system or space-colonization algorithm. L-systems suit recursive growth; space colonization suits filling irregular volumes. Explicit whorls give better control over this particular silhouette. [Research](https://gpuopen.com/download/Real-Time_GPU_Tree_Generation.pdf) · [Space colonization](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.large.pdf). ([gpuopen.com](https://gpuopen.com/download/Real-Time_GPU_Tree_Generation.pdf#page=1))

**Starting recipe:**

- Height 2.2 m; width 1.35–1.45 m; 9–11 irregular tiers. Real Christmas-tree growers recommend approximately two-thirds width/height and 8–10 inches between whorls. ([extension.unh.edu](https://extension.unh.edu/resource/pruning-and-shearing-christmas-trees-fact-sheet?utm_source=openai))
- 5–8 primary limbs per tier; rotate each tier independently; jitter azimuth ±8°, length ±12%, height ±3 cm.
- Taper using `length = 0.71 * pow(1-h, 0.85)`, where `h` is normalized crown height.
- Sweep tapered rings along cubic Bézier curves: 8–12 sides for trunk, 5–6 for boughs, 3–4 for twigs. Lower branches droop before curling upward at their tips.
- Generate alternating secondary branches, smaller forks and terminal buds. Rotate **needles** around twigs, not whole branch clusters, avoiding artificial flower-like formations. [Implementation](https://github.com/SamG-Coder/ProcThreeTree/blob/main/src/shoot-layout.js). ([raw.githubusercontent.com](https://raw.githubusercontent.com/SamG-Coder/ProcThreeTree/main/src/shoot-layout.js))

Store `{position, tangent, branchId, windWeight}` for attachment sockets. Test proposed photo positions against neighboring branches and camera-space overlap before committing the generation seed.

### ② Hybrid volumetric foliage — highest visual payoff / medium cost

Real blue spruce needles are approximately **15–30 mm long, 1–1.5 mm wide**, with four-sided cross-sections. At 880 rendered pixels for a 2.2 m tree, their projected width is only **0.4–0.6 pixels**. Modeling every needle wastes geometry and creates shimmer. ([treesandshrubsonline.org](https://www.treesandshrubsonline.org/articles/picea/picea-pungens/))

Build three representations:

| Region | Representation |
|---|---|
| Silhouette, hero close-ups | Individual tapered, four-triangle needles; randomized length and inclination |
| Outer canopy | Bent V-folded, 8–12-triangle twig meshes with baked needle textures |
| Interior | Larger, tightly trimmed clusters with darker baked occlusion |

Bake 6–10 distinct real 3D twig arrangements into a 2048² atlas containing color, opacity, normals and translucency. Give each cluster physical curvature and a branch-relative orientation. This follows [SpeedTree’s cluster workflow](https://docs.unity.com/en-us/speedtree-modeler/10/clusters). ([docs.unity.com](https://docs.unity.com/en-us/speedtree-modeler/10/clusters?utm_source=openai))

### ③ Instancing and batching — high impact / low cost

Merge trunk and woody branches into one indexed `BufferGeometry`. Create 3–5 reusable twig prototypes and render each using [`InstancedMesh`](https://threejs.org/docs/pages/InstancedMesh.html). Instance complete needle-bearing twigs rather than allocating thousands of JavaScript objects.

Use `InstancedBufferAttribute` for phase, tint, stiffness and atlas selection. Upload transforms once. [`BatchedMesh`](https://threejs.org/docs/pages/BatchedMesh.html) suits different geometries sharing materials, but Three.js falls back to individual draws without `WEBGL_multi_draw`; feature-test before relying on it. ([threejs.org](https://threejs.org/docs/pages/InstancedMesh.html))

### ④ Stable needle edges — high impact / medium GPU cost

```js
const foliage = new THREE.MeshStandardMaterial({
  map: needleAtlas,
  side: THREE.DoubleSide,
  transparent: false,
  alphaTest: 0.4,
  alphaToCoverage: usingMSAA,
  depthWrite: true,
  roughness: 0.78,
  metalness: 0
});
```

Test 4× MSAA with alpha-to-coverage against ordinary alpha testing. Crucially, **the actual foliage render target must be multisampled**. `EffectComposer` defaults to non-MSAA targets; canvas antialiasing alone will not fix them. ([threejs.org](https://threejs.org/docs/pages/Material.html))

Generate coverage-preserving mipmaps offline, with alpha-weighted RGB filtering and edge-color dilation. SeedThree reports ordinary filtering changed pine coverage from 21.4% to 32% at its 16-pixel mip. [Working implementation](https://github.com/SkyeShark/SeedThree/blob/main/src/core/coverage-mips.js). ([raw.githubusercontent.com](https://raw.githubusercontent.com/SkyeShark/SeedThree/main/docs/foliage-materials.md))

### ⑤ Cinematic foliage shading — high impact / low cost

Blend card normals toward an outward-facing local branch-cluster normal. Bake darker interior ambient occlusion, cool blue-green mature foliage and brighter yellow-green tips.

Fake subsurface scattering with a warm backlight term, adapted from [Crytek’s vegetation shader](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis): ([developer.nvidia.com](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis?utm_source=openai))

```glsl
float back = max(dot(-N,L),0.0);
float rim = pow(max(dot(V,-L),0.0),4.0);
color += tint * lightColor * back * (0.25+0.75*rim)
       * transmissionMask * 0.35;
```

Bake warm fairy-light influence into nearby twig vertices rather than evaluating dozens of dynamic lights.

### ⑥ Wind, snow and LOD — medium impact / low runtime cost

- **Wind:** vertex-shader displacement `bend = amplitude * weight² * sin(time*0.8 + phase)`. Add weaker, faster tip motion. Keep indoor sway below 5 mm; apply identical displacement to hanging anchors and shadow geometry through `customDepthMaterial`. ([threejs.org](https://threejs.org/docs/pages/Object3D.html))
- **Snow:** bake top-down exposure; combine with `smoothstep(0.35,0.85,dot(Nworld,up))` and noise. Add irregular raised snow-cap meshes to exposed boughs, not uniform white paint. [NVIDIA technique](https://download.nvidia.com/developer/SDK/Individual_Samples/DEMOS/Direct3D9/src/SnowAccumulation/Docs/SnowAccumulation.pdf). ([download.nvidia.com](https://download.nvidia.com/developer/SDK/Individual_Samples/DEMOS/Direct3D9/src/SnowAccumulation/Docs/SnowAccumulation.pdf?utm_source=openai#page=4))
- **LOD:** preserve the same skeleton; reduce radial segments, thin clusters and enlarge survivors approximately 1.25×. Use `THREE.LOD.addLevel(mesh,distance,0.08)` for hysteresis; promote individual needle clusters only during close-ups. ([raw.githubusercontent.com](https://raw.githubusercontent.com/dgreenheck/ez-tree/main/src/lib/tree.js))

## 3. Numbers and ready-made alternatives

**Proposed triangle allocations**, excluding decorations and additional rendering passes:

| Component | Fallback | Mid-range phone | Desktop |
|---|---:|---:|---:|
| Wood | 6k | 12k | 24k |
| Needle clusters | 8k | 20k | 42k |
| Individual needles | 0 | 12k | 88k |
| Snow | 2k | 4k | 6k |
| **Total** | **16k** | **48k** | **160k** |

Aim for 5–10 tree draw calls and 3–5 ms tree GPU time within the 16.67 ms frame budget. WebGL2 reaches **97.26% global browser usage** according to November 2026 data. ([caniuse.com](https://caniuse.com/webgl2))

Published benchmark: a 158k-triangle Bishop pine took 0.22 ms with conventional alpha testing versus 0.30 ms hashed on GTX 1080 at 1080p. This is desktop OpenGL research, **not mobile-browser evidence**. ([cwyman.org](https://cwyman.org/papers/tvcg17_hashedAlphaExtended.pdf))

| Asset | Published geometry/license | Recommendation |
|---|---|---|
| [Tevy Christmas Tree](https://tevy.dev/models/christmas-tree) | 38,926 tris; 1.6 MB GLB; CC0; three LODs | Best immediate prototype; includes decorations and wind data. ([tevy.dev](https://tevy.dev/models/christmas-tree)) |
| [PlantCatalog Norway Spruce](https://sketchfab.com/3d-models/realistic-hd-norway-spruce-1743-652321a0e80c4bb3a36dbe6c9542e3cb) | 67.1k tris; CC BY; LODs | Realistic starting model; credit author and reshape crown. ([sketchfab.com](https://sketchfab.com/3d-models/realistic-hd-norway-spruce-1743-652321a0e80c4bb3a36dbe6c9542e3cb?utm_source=openai)) |
| [Poly Haven Fir Sapling](https://polyhaven.com/a/fir_sapling) | 433k tris across asset; CC0 | Excellent donor for twig materials and offline baking, not direct mobile deployment. ([polyhaven.com](https://polyhaven.com/a/fir_sapling)) |

## 4. Pitfalls

- **Overdraw can dominate triangle count.** Trim empty card regions, prune hidden foliage, render opaque geometry before cutouts. Apple explicitly recommends this ordering. ([developer.apple.com](https://developer.apple.com/videos/play/wwdc2020/10602/?time=68&utm_source=openai))
- Avoid transparent blended needles, identical radial tiers, overly glossy plastic greens, stationary shadow silhouettes and excessive swaying.
- Safari Low Power Mode can throttle animation to 30 fps. Validate sustained performance on physical phones with video playback active; inspect `renderer.info` across all passes. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=215745&utm_source=openai))

## 5. Best references

1. **[TreeGen Studio — Christmas Blue Spruce](https://samg-coder.github.io/ProcThreeTree/?theme=christmas&species=Blue+Spruce)** — closest match; inspect [`spruce.js`](https://github.com/SamG-Coder/ProcThreeTree/blob/main/src/spruce.js), branching and solid-needle generation. MIT. ([raw.githubusercontent.com](https://raw.githubusercontent.com/SamG-Coder/ProcThreeTree/main/README.md))
2. **[EZ-Tree](https://github.com/dgreenheck/ez-tree) + [Codrops walkthrough](https://tympanus.net/codrops/2025/01/27/fractals-to-forests-creating-realistic-3d-trees-with-three-js/)** — accessible branch meshing, seeded generation and shared-skeleton LOD. MIT; pin a verified source revision because the changelog and package version disagree. ([tympanus.net](https://tympanus.net/codrops/2025/01/27/fractals-to-forests-creating-realistic-3d-trees-with-three-js/?utm_source=openai))
3. **[SeedThree](https://github.com/SkyeShark/SeedThree)** — excellent reference for dome normals, needle atlases, backlighting and coverage-preserving mipmaps. MIT. ([github.com](https://github.com/SkyeShark/SeedThree))
4. **[AMD Real-Time GPU Tree Generation, HPG 2025](https://gpuopen.com/download/Real-Time_GPU_Tree_Generation.pdf)** — study its procedural splines, pruning, snow and continuous LOD ideas; do not extrapolate its high-end desktop GPU work-graph benchmarks to phones. ([gpuopen.com](https://gpuopen.com/download/Real-Time_GPU_Tree_Generation.pdf#page=1))

## Cited URLs

