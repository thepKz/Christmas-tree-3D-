# Lane 6: Background scene & environment art direction

> model gpt-6.3-astra xhigh · 27 web searches · 326s · attempt 1

# Lane 6/10 — Background scene & environment art direction

## 1. Verdict

- **Build a moonlit snowy pine clearing, with a glowing cabin in the distance, a slowly moving aurora, and champagne-gold Christmas lights.** This offers the best visual impact per millisecond: cold surroundings make the warm, romantic centerpiece exceptionally prominent.
- **Use hybrid rendering:** genuine 3D foreground and middle distance, artist-directed baked scenery beyond, and a procedural animated sky. Every inspectable object remains actual geometry.
- Use **Three.js WebGL2 as the baseline**. This environment requires no WebGPU-exclusive feature. Spend the saved GPU budget on detailed needles, ornaments, ribbons and photo frames.
- Design for a controlled cinematic camera, not unrestricted exploration. Let the user rotate the tree independently. This dramatically expands the quality achievable with baked environments.
- Target **≤2.5 ms GPU time for the entire environment** on mid-range phones. This is my proposed engineering budget, not a measured guarantee.

### World comparison

*Art-direction assessment, not benchmark results.*

| Environment | Visual impact | Relative GPU cost | Recommendation |
|---|---:|---:|---|
| Snow forest + aurora + distant cabin | 10/10 | Low–medium | **Winner** |
| Cozy cabin, fireplace, snowy window | 9.5/10 | Medium | Best intimate alternative |
| Starry gradient + distant mountains | 7.5/10 | Very low | Mobile fallback |
| Refractive snow globe | 9/10 | High | Optional opening sequence |
| Live Gaussian-splat environment | 9/10 | High/variable | Avoid for baseline |

## 2. Techniques ranked by impact/cost

### ① Hybrid 3D + painted environment — exceptional ROI

Construct concentric depth zones around a roughly 3 m tree:

- **0–6 m:** sculpted snow, gifts, lanterns, footprints and nearby branches, fully modeled.
- **6–25 m:** 12–25 snow-covered pine meshes, three geometry variants using `THREE.InstancedMesh`. Vary scale, rotation and tint. Bake their lighting and shadows.
- **25–100 m:** curved, textured terrain and forest silhouettes, distant cabin with emissive windows, mountains disappearing into mist.
- **Infinity:** stars, moon and aurora.

Generate or paint the distant landscape offline. Separate mountains, forest and cabin into depth layers; inpaint concealed regions to prevent holes during camera movement. Map them onto shallow displaced meshes rather than floating rectangular cards. Restrict camera azimuth to approximately ±12°.

The [CVPR layered-depth implementation](https://github.com/vt-vl-lab/3d-photo-inpainting) demonstrates the disocclusion principle; [Three.js instancing](https://threejs.org/docs/pages/InstancedMesh.html) reduces repeated-object draw calls. ([github.com](https://github.com/vt-vl-lab/3d-photo-inpainting?utm_source=openai))

### ② Separate visible scenery from HDR lighting — exceptional ROI

Use an inexpensive, art-directed background and a separate HDR reflection environment:

```js
const hdr = await new UltraHDRLoader().loadAsync('winter.jpg');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = hdr;
scene.environmentIntensity = 0.55;
scene.fog = new THREE.Fog(0x263957, 9, 42);
```

Start with a **1024×512 gain-map HDR JPEG**. Three.js internally prefilters environment lighting for standard PBR materials using PMREM. Current PMREM generation uses a minimum 256-pixel cube face. Generate once, never per frame. ([threejs.org](https://threejs.org/docs/pages/UltraHDRLoader.html?utm_source=openai))

Good CC0 starting assets: [Winter Evening](https://polyhaven.com/a/winter_evening), [Snowy Forest](https://polyhaven.com/a/snowy_forest), [Fireplace](https://polyhaven.com/a/fireplace). Grade them to match the authored scene. ([polyhaven.com](https://polyhaven.com/a/winter_evening?utm_source=openai))

**Why not one HDRI for everything?** A 2048×1024 equirectangular panorama viewed through a 40° vertical FOV provides only approximately 228 source pixels vertically at the center. A purpose-composed portrait background uses its resolution much more effectively. ([docs.blender.org](https://docs.blender.org/manual/en/latest/render/cycles/object_settings/cameras.html?utm_source=openai))

### ③ Cinematic snow ground — very high ROI

- Sculpt shallow drifts offline; use [Poly Haven Snow 02](https://polyhaven.com/a/snow_02) normal and roughness textures. ([polyhaven.com](https://polyhaven.com/a/snow_02?utm_source=openai))
- Start with `MeshStandardMaterial`, `metalness:0`, `roughness:0.78`. Lower roughness locally to `0.25–0.4` for occasional icy patches.
- Bake contact occlusion beneath gifts and the tree. Add warm illumination pools analytically: `glow = exp(-dot(delta,delta)*falloff)`.
- Add sparse, view-dependent micro-glints using world-space noise and a narrow normal/half-vector specular response. Fade glints with distance to prevent shimmering.
- Avoid live planar reflections and SSR. A 2026 [Codrops production breakdown](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/) freezes the floor reflection after one render on phones. ([tympanus.net](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/))

### ④ Animated aurora without volumetric raymarching — high ROI

Use a curved ribbon mesh across the upper sky, with vertex displacement and two scrolling samples from a tileable noise texture. Suggested fragment-shader core:

```glsl
float a = texture2D(noiseTex, uv*vec2(3.,.4)+vec2(t*.012,0.)).r;
float b = texture2D(noiseTex, uv*vec2(7.,.6)-vec2(t*.009,0.)).g;
float curtain = 1.-smoothstep(.0,.18,abs(a-b));
float glow = curtain*smoothstep(.0,.08,uv.y)*exp(-3.*uv.y);
```

Tint mint → pale cyan → lavender, additive blending, depth testing enabled, depth writes disabled. Keep it behind the tree and below the brightness of the ornaments.

Adapted conceptually from [Roy Theunissen’s aurora breakdown](https://blog.roytheunissen.com/2022/09/17/aurora-borealis-a-breakdown/), replacing his volumetric integration with geometry. ([blog.roytheunissen.com](https://blog.roytheunissen.com/2022/09/17/aurora-borealis-a-breakdown/))

### ⑤ Atmospheric depth and god rays — high ROI

Use distance fog plus a shader-based height term, approximately `exp(-max(worldY,0.)*0.6)`, for denser ground mist. Add two or three tapered additive light-shaft meshes with feathered edges. Animate subtle noise, not their entire position.

Three.js's actual `GodraysNode` defaults to **60 raymarch steps**, requires shadow infrastructure and recommends additional filtering. Reserve that for desktop experiments. ([threejs.org](https://threejs.org/docs/pages/GodraysNode.html?utm_source=openai))

### ⑥ Gaussian splats — use as an offline production tool

[Spark](https://github.com/sparkjsdev/spark) integrates directly into Three.js. If the couple has a meaningful real-world location, reconstruct it, then use `spark.renderCubeMap()` or `renderEnvMap()` to bake the backdrop/reflections offline. Ship the result, not the live splat renderer. ([github.com](https://github.com/sparkjsdev/spark/blob/main/docs/docs/spark-renderer.md))

## 3. Numbers

| Metric | Evidence / proposed target |
|---|---|
| Frame at 60 fps | 16.67 ms; allocate 1.5–2.5 ms to scenery |
| Environment geometry | Proposed ≤40k visible triangles, ≤15 draws |
| Environment transfer | Proposed 1–2 MB compressed |
| Mobile drawing buffer | Start around 0.8 MP; adapt downwards |
| Browser coverage | November 2026: WebGL2 97.26%; WebGPU 88.46% including partial support. ([caniuse.com](https://caniuse.com/webgl2)) |
| 2048² texture with mipmaps | ~21.3 MiB RGBA8 vs ~5.3 MiB ASTC 4×4. Use `KTX2Loader.detectSupport(renderer)`. ([threejs.org](https://threejs.org/manual/pages/textures.html?utm_source=openai)) |
| Real production example | Brice Deguigne reports 50–60 fps on Galaxy A54 after baking and adaptive quality; initial download reduced from 8.8 to ~3 MB. ([tympanus.net](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/)) |

**Gaussian-splat reality check:** [PlayCanvas's June 2026 benchmark](https://blog.playcanvas.com/new-in-supersplat-webgpu-and-streaming-bring-huge-performance-wins/) on iPhone 13 Pro Max, 642×1126: 1M splats achieved 38.1 fps WebGL2 / 77.6 WebGPU; 3M achieved 25.5 / 52.7. These are vendor measurements of its viewer, not Spark or the proposed combined Christmas scene. Spark itself warns that sorting and blending can bottleneck around 1M splats. ([blog.playcanvas.com](https://blog.playcanvas.com/new-in-supersplat-webgpu-and-streaming-bring-huge-performance-wins/))

## 4. Pitfalls and art direction

- **Do not render at unrestricted device DPR.** DPR 3 means nine times the pixels of DPR 1. Apple advises opaque geometry first and translucent geometry last to reduce unnecessary shading. ([threejs.org](https://threejs.org/manual/pages/responsive.html?utm_source=openai))
- iOS Low Power Mode can intentionally throttle `requestAnimationFrame` to 30 fps. Never promise universal 60 fps. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=215745&utm_source=openai))
- Avoid uniform sparkling snow, bright neon auroras, pure-white ground, identical pine silhouettes, heavy chromatic aberration and bloom washing over photographs.
- For a snow globe, fake glass with Fresnel edge highlights rather than full-screen physical transmission, which adds rendering cost. ([threejs.org](https://threejs.org/docs/pages/MeshPhysicalMaterial.html))

**Recommended palette:** midnight `#09152D`, mist `#354F71`, fir `#0D4136`, moonlit snow `#C9DDF2`, champagne `#FFD394`, cranberry `#A51D3B`, blush `#F5A6BA`, aurora `#64DCC0`. Keep the background approximately 1.5–2 stops darker than the hero. Place the brightest warm reflections around the couple's memories.

## 5. Best references

- [Christmas Scene — source](https://github.com/cconsta1/christmas-scene) / [demo](https://christmas-scene.vercel.app/): inspect `Sky.js`, `Island.js`, snow illumination pools and adaptive resolution. ([github.com](https://github.com/cconsta1/christmas-scene))
- [Resonance Visualizer](https://github.com/erikkieu/resonance-visualizer): Aurora scene, static terrain caching, music-responsive atmospheric lighting. ([github.com](https://github.com/erikkieu/resonance-visualizer))
- [Ortica Christmas diorama](https://www.ortica.io/en/natale): December 2026 Blender-baked snowy environment; [creator's technical notes](https://discourse.threejs.org/t/decorate-the-nettle-a-christmas-game-in-a-blender-built-paduan-square/98822). ([discourse.threejs.org](https://discourse.threejs.org/t/decorate-the-nettle-a-christmas-game-in-a-blender-built-paduan-square/98822))
- [Gucci Beauty Wishes breakdown](https://tympanus.net/codrops/2026/02/27/gabriel-norman-from-gaming-culture-to-high-end-interactive-experiences/): premium mobile-focused aurora, vegetation, atmospheric particles and cinematic camera choreography. ([tympanus.net](https://tympanus.net/codrops/2026/02/27/gabriel-norman-from-gaming-culture-to-high-end-interactive-experiences/?utm_source=openai))

**Signature romantic detail:** two trails of footprints converge beneath the illuminated tree. When she opens the final love letter, the cabin windows glow brighter and the aurora slowly shifts toward blush pink. Almost no additional GPU cost, but a memorable emotional payoff.

## Cited URLs

