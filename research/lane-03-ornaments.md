# Lane 3: Photoreal ornaments, gifts, ribbons (materials)

> model gpt-6.3-astra xhigh · 30 web searches · 306s · attempt 1

# Lane 3/10 — Photoreal ornaments, gifts & ribbons

## 1. Verdict

- **Use Three.js r187, WebGL2, and a hybrid PBR material library.** Use `MeshStandardMaterial` for the majority, `MeshPhysicalMaterial` for selected premium finishes, and lightweight custom GLSL for decorative effects. No WASM rewrite is necessary for this workload.
- **Make most glass baubles opaque and reflective.** Traditional blown Christmas ornaments are actually silvered internally and lacquered externally. This is both aesthetically authentic and substantially cheaper than refraction. [Corning Museum of Glass](https://blog.cmog.org/2014/traditional-mold-blown-ornaments) ([blog.cmog.org](https://blog.cmog.org/2014/traditional-mold-blown-ornaments?utm_source=openai))
- **Prioritize the reflection environment, silhouettes, bevels and material contrast** over expensive optical simulation. Model every cap, hook, knot, bow and folded edge.
- **Default mobile to zero real transmission.** Enable it selectively for close-ups on capable devices. Preserve the couple’s faces by keeping decorative reflections away from photo centers.

## 2. Techniques ranked by visual impact / rendering cost

The following settings are **recommended artistic starting points**, not measured physical constants.

### ① HDR reflections — exceptional impact / low recurring cost

Use [Christmas Photo Studio 06](https://polyhaven.com/a/christmas_photo_studio_06), a CC0 HDRI with warm bulbs, blue accents and window lighting. Alternatively, [Ferndale Studio 07](https://polyhaven.com/a/ferndale_studio_07) has excellent elongated softbox highlights for jewelry-like reflections. ([polyhaven.com](https://polyhaven.com/a/christmas_photo_studio_06?utm_source=openai))

```js
const hdr = await new HDRLoader().loadAsync('/room_1k.hdr');
const pmrem = new THREE.PMREMGenerator(renderer);
const env = pmrem.fromEquirectangular(hdr);
scene.environment = env.texture;
scene.environmentIntensity = 0.85;
scene.environmentRotation.y = 0.65;
renderer.toneMapping = THREE.NeutralToneMapping;
hdr.dispose(); pmrem.dispose();
```

Keep `env` alive until teardown. Use a separately composed cinematic background. For a download-free alternative, generate `pmrem.fromScene(new RoomEnvironment())`; customize its light panels with amber and cool-white colors. Generate once, never per frame. [PMREM](https://threejs.org/docs/pages/PMREMGenerator.html) · [RoomEnvironment](https://threejs.org/docs/pages/RoomEnvironment.html) ([threejs.org](https://threejs.org/docs/pages/PMREMGenerator.html))

Compare Neutral against ACES Filmic: Khronos found filmic operators can wash out saturated product colors. ([khronos.org](https://www.khronos.org/blog/how-google-store-transformed-product-education-with-gltf-3d-models?utm_source=openai))

### ② Silvered baubles and metallic hardware — exceptional / low

| Finish | Metalness | Roughness | Additional treatment |
|---|---:|---:|---|
| Ruby lacquer | 0.85 | 0.20 | `#AA1231`, clearcoat 1, coat roughness .08 |
| Champagne gold | 1 | .18–.28 | `#FFD891`, fine scratches |
| Mercury glass | 1 | .12–.35 | `#F7F4E8`, mottled tarnish |
| Frosted ivory | 0 | .45 | Fine granular normals |
| Emerald enamel | .7 | .22 | `#087254`, clearcoat .9 |

Gold and silver colors come from [Google Filament's material reference](https://google.github.io/filament/Materials.html). Intermediate metallic values above are deliberate artistic approximations for coated ornaments. ([google.github.io](https://google.github.io/filament/Materials.html?utm_source=openai))

For mercury glass, bake two-scale noise controlling silver loss, roughness and tiny pits. Keep the outer clearcoat smooth. For caps, use `LatheGeometry`, modulate radius by `1+.035*cos(16*theta)`, add a scalloped skirt, rolled lip and wire loop. Merge hardware, then instance it. ([threejs.org](https://threejs.org/docs/pages/LatheGeometry.html))

### ③ Gift wrapping and dimensional bows — exceptional / low–medium

- **Paper:** `RoundedBoxGeometry(w,h,d,2,.012*w)`, separate overlapping lid, triangular folded seams, embossed gold motifs, slightly wrinkled normal map. Roughness `.55–.72`; foil mask `.18–.25` roughness, metalness `1`.
- **Bow construction:** draw two asymmetric `CatmullRomCurve3` loops and two curling tails. Sample 24–40 segments per loop using `getPointAt()` and `computeFrenetFrames()`. Sweep a flattened, rounded rectangular cross-section through the frames; twist 20–60°, pinch width near the knot, add V-cut tails and stitched edges. Unlike a circular tube, this reads as fabric. ([threejs.org](https://threejs.org/docs/pages/Curve.html))
- **Velvet:** `roughness:.83, sheen:1, sheenColor:0xff6677, sheenRoughness:.48`. Use a dark burgundy base and subtle fiber normals.
- **Satin:** `roughness:.32, anisotropy:.72, sheen:.25`; align UV tangents with the ribbon length. Rotate anisotropy by `Math.PI/2` if highlights stretch incorrectly. [Physical material API](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) ([threejs.org](https://threejs.org/docs/pages/MeshPhysicalMaterial.html))

### ④ Glitter and sparkling flakes — high / low–medium

```js
const flakes = new THREE.CanvasTexture(new FlakesTexture());
flakes.wrapS = flakes.wrapT = THREE.RepeatWrapping;
flakes.repeat.set(3, 2);
mat.normalMap = flakes;
mat.normalScale.set(.15, .15);
mat.clearcoat = 1;
mat.clearcoatRoughness = .1;
```

This follows Three.js's official [clearcoat example](https://threejs.org/examples/webgl_materials_physical_clearcoat.html). Generate once and share. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgl_materials_physical_clearcoat.html))

For larger glitter, hash fixed UV cells into microfacet directions `F`, then evaluate `pow(max(dot(F,normalize(L+V)),0.),96.)`. Fade individual glints using `fwidth(uv*density)` when subpixel. **Never generate fresh random sparkles each frame** — they resemble video noise. Real glint research supports filtering toward a smooth distant reflection. ([cg.cs.uni-bonn.de](https://www.cg.cs.uni-bonn.de/publications/kneiphof-2025-real?utm_source=openai))

### ⑤ Faux glass and photographic ornaments — high / low

Use an actual curved, beveled glass mesh and a cheap environment lookup. In normalized world space:

```glsl
float f = .04 + .96*pow(1.-clamp(dot(N,V),0.,1.),5.);
vec3 reflected = textureLod(env,reflect(-V,N),1.).rgb;
vec3 result = mix(photoOrTint,reflected,f);
```

Sample the ornament's own photo/video with slight normal-driven UV displacement near its edges, rather than refracting the whole scene. For tiny distant ornaments, `MeshMatcapMaterial` provides baked shading but cannot receive shadows or respond to lights. ([tympanus.net](https://tympanus.net/codrops/2026/09/08/building-an-infinite-liquid-glass-grid-with-three-js-webgpu-and-tsl/))

### ⑥ Candy canes and star topper — high / low

- **Candy:** `TubeGeometry(path,36,r,12,false)` plus rounded end caps. Spiral stripe mask `fract(8.*uv.x+uv.y)` with derivative-smoothed boundaries; vary stripe widths. Ivory/red enamel, roughness `.26`, clearcoat `.6`. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/geometries/TubeGeometry.js))
- **Star:** construct a ten-vertex alternating-radius outline with raised front/back centers, triangulated facets, beveled gold edges and inset emissive amber core. Add tiny gemstone studs. Bloom only the core, preserving reflective facets.

### ⑦ True glass and thin film — selective / expensive

For a close-up crystal bauble: `transmission:1, opacity:1, metalness:0, ior:1.5, roughness:.08, thickness:.002, dispersion:0` assuming meter-scale geometry and a 2 mm effective optical thickness. Use `FrontSide`.

For pearlescent ornaments, try `iridescence:.22, iridescenceIOR:1.3` with thickness variation 180–380 nm. **r187 deprecated `iridescenceThicknessRange`**: use `iridescenceThicknessMinimum` and `Maximum`, with a green-channel thickness map. ([threejs.org](https://threejs.org/docs/pages/MeshPhysicalMaterial.html))

## 3. Numbers

| Metric | Evidence / recommendation |
|---|---|
| WebGL2 reach | 97.26% global browser usage, November 2026; iOS Safari 15+. [Can I Use](https://caniuse.com/webgl2) ([caniuse.com](https://caniuse.com/webgl2)) |
| PBR benchmark | Three.js's September 2026 M1 benchmark, 30 spheres, 1080p: new PMREM WebGL **2.36 ms**, WebGPU **2.26 ms**; warm GPU-synchronized measurements, not phone FPS. [PR #34585](https://github.com/mrdoob/three.js/pull/34585) ([github.com](https://github.com/mrdoob/three.js/pull/34585)) |
| Transmission | r187 WebGL redraws opaque geometry into a shared multisampled target. `renderer.transmissionResolutionScale=.5` gives 25% target pixels, **not** 25% draw calls. Dispersion evaluates three refraction paths. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/WebGLRenderer.js)) |
| Texture memory | One mipmapped RGBA8 1024² texture ≈5.33 MiB; 2048² ≈21.33 MiB. Use shared KTX2 atlases. ([threejs.org](https://threejs.org/manual/pages/textures.html?utm_source=openai)) |
| Proposed mobile budget | 16.67 ms total; allocate ≤3 ms GPU to decorations, 15–25 decoration draw calls, 50k–100k decoration triangles, DPR 1–1.5. Validate on real phones. |

## 4. Pitfalls

- Even **one** visible transmissive bauble triggers WebGL's extra opaque pass. A black transmission map does not prevent it if `transmission>0`. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/webgl/WebGLRenderLists.js))
- Avoid overlapping refractive shells, identical roughness everywhere, perfectly sharp box edges and excessive rainbow dispersion.
- Use sRGB for color textures; `NoColorSpace` for normal/roughness/metalness. Pack AO/Roughness/Metalness into RGB. Prewarm materials with `renderer.compileAsync(scene,camera)`. ([threejs.org](https://threejs.org/docs/pages/MeshStandardMaterial.html))
- iOS Low Power Mode can halve WebKit's animation cadence to 30 fps. An unconditional 60 fps guarantee is impossible. ([raw.githubusercontent.com](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/platform/graphics/AnimationFrameRate.cpp))

## 5. Best references

- [Aether 1 — Codrops, 2025](https://tympanus.net/codrops/2025/08/06/building-aether-1-sound-without-boundaries/) — matcap + Fresnel glass; creator reports 60 fps on iPhone SE 2020. Different scene, not a transferable benchmark. ([tympanus.net](https://tympanus.net/codrops/2025/08/06/building-aether-1-sound-without-boundaries/))
- [Three.js Conference — Codrops, 2026](https://tympanus.net/codrops/2026/02/28/when-community-becomes-ui-building-the-website-for-the-first-three-js-conference/) — hundreds of individually varied spheres using compressed material atlases and instancing. ([tympanus.net](https://tympanus.net/codrops/2026/02/28/when-community-becomes-ui-building-the-website-for-the-first-three-js-conference/))
- [Khronos SheenCloth](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenCloth) — CC0 fabric reference with tiled 256² textures and packed sheen data. ([github.com](https://github.com/KhronosGroup/glTF-Sample-Assets/blob/main/Models/SheenCloth/README.md))
- [Three.js FastHDR](https://threejs.org/examples/webgl_materials_envmaps_fasthdr.html) — production reference for loading prefiltered KTX2 environment cubemaps, avoiding runtime convolution. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgl_materials_envmaps_fasthdr.html))

## Cited URLs

