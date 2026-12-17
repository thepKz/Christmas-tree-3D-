# Lane 4: Fairy lights, lighting and cinematic post-processing

> model gpt-6.3-astra xhigh · 39 web searches · 394s · attempt 1

# Lane 4/10 — Fairy lights, lighting & cinematic post-processing

## 1. Verdict

- **Use Three.js r187 + `WebGPURenderer` + TSL**, with its automatic WebGL2 fallback. Pin the version and test both backends. WebGPU is not automatically faster, and Three.js still labels this renderer experimental. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/master/package.json))
- Render **1,500–3,000 actual 3D emissive bulbs**, but only 2–4 dynamic local lights on phones. Bake the thousands of tiny pools of illumination into nearby foliage.
- Spend the post-processing budget on **selective HDR bloom, AgX tone mapping and subtle color grading**. These establish the romantic atmosphere; full-scene DOF and GTAO are luxury upgrades.
- Art-direct warm champagne lights against deep evergreen needles and cool moonlit surroundings. Keep photographs natural and readable. The tree should glow, not look radioactive.

## 2. Techniques ranked by visual impact/cost

### ① Instanced geometric fairy lights — exceptional impact, low cost

Use `THREE.InstancedMesh` for elongated glass bulbs, another for metallic sockets, and merged tubular geometry for twisted electrical wire. Use detailed geometry for close-ups; target 40–80 triangles per distant bulb. Instancing reduces draw calls without sacrificing dimensionality. ([threejs.org](https://threejs.org/docs/pages/InstancedMesh.html))

Use `MeshStandardNodeMaterial.emissiveNode` with per-instance HDR color, intensity and phase attributes. Recommended starting values:

- 80% warm white, 15% amber, 5% ruby or emerald accents.
- Linear HDR emission multiplier **3–7**; brighter star topper.
- Shader twinkle: `E = base * (1 + 0.12*sin(time*speed + phase))`, randomized speed 0.8–2.5 radians/sec.
- Keep a bright central filament, darker colored glass rim and small reflected highlight. Avoid expensive physical transmission across thousands of bulbs. ([threejs.org](https://threejs.org/docs/pages/MeshStandardNodeMaterial.html))

### ② Baked light spill and reflections — exceptional impact, low runtime cost

**Bloom does not illuminate needles.** Without local spill, lights look pasted onto the tree.

Offline, compute each needle cluster's illumination from its nearest 2–4 bulbs using a spatial hash. Store accumulated linear RGB irradiance and local occlusion in instance attributes. Suggested approximation:

```glsl
float w = pow(max(0., 1.-d/radius), 2.);
spill += bulbRGB * w * (0.35 + 0.65*max(dot(N,L),0.));
```

Use a 6–15 cm influence radius on a two-meter tree. Add spill to diffuse lighting, not the bloom-producing emissive channel. Modulate by strand phase for synchronized subtle flicker.

Bake contact shadows and room lighting into `lightMap`/`aoMap`. Supply an HDR `scene.environment` containing warm light sources and cool windows for PMREM reflections on ornaments. Three.js also provides `LightProbeGrid` for spatially varying L2 spherical-harmonic diffuse illumination; reserve it for moving objects or richer room lighting, not individual needles. ([threejs.org](https://threejs.org/docs/pages/MeshStandardMaterial.html?utm_source=openai))

### ③ Selective bloom via MRT — exceptional impact, medium cost

Generate beauty and emissive textures in **one scene render**, then bloom only the emissive attachment. This prevents white photographs, snow and metallic reflections from unintentionally glowing. [Official example](https://threejs.org/examples/webgpu_postprocessing_bloom_emissive.html). ([threejs.org](https://threejs.org/manual/pages/webgpu-postprocessing.html?utm_source=openai))

```js
import * as THREE from 'three/webgpu';
import { pass, mrt, output, emissive } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1;
const pipeline = new THREE.RenderPipeline(renderer);
const sceneRT = pass(scene, camera, { samples: 0 });
sceneRT.setMRT(mrt({ output, emissive }));
const beauty = sceneRT.getTextureNode('output');
const glow = bloom(sceneRT.getTextureNode('emissive'),
                   0.28, 0.32, 0.15);
glow.setResolutionScale(0.5);
pipeline.outputNode = beauty.add(glow);
// animation loop: pipeline.render();
```

Parameters are artistic starting points, not measured optimums. Drop bloom scale to `0.25` under GPU pressure. For weaker devices, eliminate MRT and threshold the HDR beauty buffer around `1.1`, accepting some specular bloom.

### ④ Tone mapping and grading — high impact, low cost

| Operator | Recommendation |
|---|---|
| `AgXToneMapping` | Default: soft photographic highlights, natural transition toward white. |
| `ACESFilmicToneMapping` | Punchier, dramatic alternative; watch saturated reds and dark foliage. |
| `NeutralToneMapping` | Best when faithful ornament colors outweigh cinematic contrast. |

Khronos recommends filmic operators for strongly HDR scenes and Neutral for accurate, well-exposed PBR colors. [Compare interactively](https://threejs.org/examples/webgpu_tonemapping.html). ([khronos.org](https://www.khronos.org/news/press/khronos-pbr-neutral-tone-mapper-released-for-true-to-life-color-rendering-of-3d-products?utm_source=openai))

Recommended chain: **linear HDR → optional DOF → bloom composite → tone map/sRGB → display-referred LUT → vignette → grain → UI**.

Use `LUTCubeLoader`, `lut3D()` and a 16³ or 32³ LUT at 15–30% intensity. For display-space grading, use `renderOutput()` and set `pipeline.outputColorTransform=false`. Fuse vignette (8–12% corner attenuation) and monochrome grain (±1/255) into the final shader. Chromatic aberration: off by default; maximum 0.5-pixel peripheral separation. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/master/examples/webgpu_postprocessing_3dlut.html))

### ⑤ DOF and ambient occlusion — attractive, expensive

- **DOF:** use `dof(beauty, sceneRT.getViewZNode(), focus, focalLength, bokehScale)` during premium photo-focus transitions. Animate focus to the selected frame's camera-axis depth. Stock Three.js performs seven internal draws, including separate near/far 64- and 16-sample blurs. On mobile, prefer an offline lens-blurred distant environment while retaining real foreground geometry. ([threejs.org](https://threejs.org/docs/pages/DepthOfFieldNode.html))
- **GTAO:** prefer baked AO. On high tiers, try `ao(depth, normal, camera)`, `resolutionScale=0.5`, `samples.value=8`, and denoising. Apply through `builtinAOContext()` to avoid darkening direct highlights and emission. ([threejs.org](https://threejs.org/docs/pages/GTAONode.html))

### ⑥ Clustered lighting — useful only for genuinely dynamic spill

Three.js now supports `renderer.lighting = new ClusteredLighting()` with defaults of 1,024 lights, 32-pixel tiles, 24 depth slices and 64 lights/cluster. Shadowless point/spot lights qualify. WebGL fallback has a transform-feedback implementation. Always give local lights finite `distance`; overlapping infinite lights defeat culling. Babylon.js and PlayCanvas also ship clustered lighting. ([threejs.org](https://threejs.org/docs/pages/ClusteredLightsNode.html?utm_source=openai))

## 3. Numbers and recommended quality tiers

**Published measurements — not predictions for this webpage:**

| Measurement | Result |
|---|---|
| HypeHype, Mali G57 MP2, SIGGRAPH 2024 | Bloom 1.2 ms; GTAO 2.7 ms; bilateral blur ~1 ms; combined post ~1–1.5 ms. Native renderer. ([developer.arm.com](https://developer.arm.com/cfs-file/__key/communityserver-blogs-components-weblogfiles/00-00-00-20-66/siggraph_5F00_mmg_5F00_2024_5F00_HypeHype.pdf)) |
| August 2026 mobile bloom study, Dimensity 8300 | Mipmap 2.97 ms; Kawase 4.25 ms; Gaussian 7.17 ms; compute 14.40 ms. Native GLES, 2712×1220 display, CPU-synchronized timings. ([etasr.com](https://etasr.com/index.php/ETASR/article/download/19101/6940?utm_source=openai#page=4)) |
| Google Filament DOF | ~4 ms on Pixel 4, older native implementation. ([raw.githubusercontent.com](https://raw.githubusercontent.com/google/filament/main/RELEASE_NOTES.md)) |
| Three.js r187, Chrome WebGPU, M1 Pro | Sponza: ~45 ms with 31 forward lights versus 8 ms with 256 clustered; desktop-specific benchmark. ([raw.githubusercontent.com](https://raw.githubusercontent.com/endel/webgpu-webgl-benchmarks/main/README.md)) |

Stock `BloomNode` uses **12 internal draws** and five blur levels. At 1280×720 its internal half-float targets occupy approximately **6.44 MiB at 0.5 scale versus 1.61 MiB at 0.25**, excluding scene attachments. Each additional full-size RGBA16F attachment costs 7.03 MiB. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/master/examples/jsm/tsl/display/BloomNode.js))

**My proposed budgets**, targeting 16.67 ms/frame:

| Tier | Render pixels | Lighting/post | Post budget |
|---|---:|---|---:|
| Low | 0.55 MP | Baked, quarter bloom, AgX | ≤1.5 ms |
| Mid phone | 0.9 MP | 2–4 lights, selective bloom, LUT | ≤3 ms |
| High phone | 1.4 MP | Half bloom, optional focus DOF | ≤4 ms |
| Desktop | 2–3 MP | Clustered accents, GTAO, DOF | ≤6 ms |

Profile effect-by-effect with Three.js `Inspector` GPU timestamps where available. Test sustained animation with video playing, not just an idle scene. ([discourse.threejs.org](https://discourse.threejs.org/t/webgpu-r181-fyi-stats-gl-no-longer-compatible-with-webgpu/87944?utm_source=openai))

## 4. Pitfalls

- November 2026 global usage coverage: WebGPU **88.46% including partial**, WebGL2 **97.26%**. Safari shipped WebGPU in 26.0. Keep fallback; iOS Low Power Mode can cap animation at 30 fps. ([caniuse.com](https://caniuse.com/webgpu))
- Never enable shadows per bulb: each shadowed point light requires six shadow views. ([threejs.org](https://threejs.org/manual/pages/shadows.html?utm_source=openai))
- RGBA8 emissive MRT halves bandwidth but clips HDR unless explicitly encoded. Check WebGL2 float-render-target support. ([threejs.org](https://threejs.org/manual/pages/webgpu-postprocessing.html?utm_source=openai))
- `toneMapped=false` does **not** exempt photos from post-processing. Use sRGB textures and an ungraded HTML overlay for opened memories. ([threejs.org](https://threejs.org/docs/pages/Material.html))
- Tiny bulbs can shimmer during downsampling. Prefilter highlights; avoid synchronized blinking, excessive haze and large RGB fringes. ([learnopengl.com](https://learnopengl.com/Guest-Articles/2022/Phys.-Based-Bloom?utm_source=openai))

## 5. Best references

- [Three Advanced Techniques](https://github.com/marcofugaro/three-advanced-techniques) — eight-pass optimized bloom, fast XeGTAO and precomputed lighting. Benchmark against stock nodes. ([raw.githubusercontent.com](https://raw.githubusercontent.com/marcofugaro/three-advanced-techniques/main/rendering/bloom/README.md))
- [Three.js clustered lighting](https://threejs.org/examples/webgpu_lights_clustered.html) — inspect light density and Forward+ implementation. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgpu_lights_clustered.html))
- [Codrops: Brice Deguigne ’26](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/) — Blender baking, adaptive tiers, reported 50–60 fps on Galaxy A54. ([tympanus.net](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/?utm_source=openai))
- [Elevate North Christmas Tree](https://elevatenorth.studio/christmas-tree/) — seasonal ornament interaction and environment-lit presentation reference. ([discourse.threejs.org](https://discourse.threejs.org/t/3d-interactive-christmas-tree-add-a-bouble-and-leave-a-message/98273))

## Cited URLs

