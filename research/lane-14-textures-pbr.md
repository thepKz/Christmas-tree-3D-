# Lane 14: Photoreal textures & materials for every object

> model gpt-6.3-astra xhigh · 29 web searches · 538s · attempt 1

# Photoreal materials — *Giáng sinh của hai ta*

## 1. Verdict

**Use real CC0 material scans for nature and fabrics, generated textures for bespoke decoration, and procedural masks for imperfections.** The most convincing Christmas comes from contrasting materials: powdery snow, dark waxy needles, brilliant silvered ornaments, deep crimson velvet, champagne satin and warm, fibrous stationery.

Default to `MeshStandardMaterial`. Reserve `MeshPhysicalMaterial` for close-ups where sheen, clearcoat, anisotropy or adjustable IOR are visible. These features add per-pixel cost. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/materials/MeshPhysicalMaterial.js))

## 2. Implementation, ranked by visual impact

1. **Reflections first.** Generate one 256px PMREM from a simplified clearing containing luminous amber bulbs, snowy ground and blue sky. Assign `scene.environment`. Capture once, not every frame. Otherwise even perfect gold looks dead. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/extras/PMREMGenerator.js))
2. **Realistic fir silhouette.** Instance overlapping, irregular twig cards with `alphaTest:0.42`, `transparent:false`, coverage-preserving mipmaps and occasional geometric needle tips. Vary branch colour ±6%. ([threejs.org](https://threejs.org/docs/pages/InstancedMesh.html?utm_source=openai))
3. **Living snow.** Layer broad sculpted drifts, granular normals and sparse, world-anchored crystalline glints. Gate glints using the light/view half-vector, smooth with `fwidth`, fade beyond 5m. Add two subtly different footprint trails converging beneath the tree. Real glints originate from discrete reflective microfacets. ([cg.cs.uni-bonn.de](https://cg.cs.uni-bonn.de/backend/v1/files/publications/kneiphof_2025d.pdf?utm_source=openai#page=1))
4. **Touchable keepsakes.** Model paper thickness, curling corners, ribbon folds, pressed wax initials and 0.5–1mm frame bevels. Let ornament reflections move independently of printed photographs.
5. **Material storytelling.** Repeat one tiny eight-point Christmas star across gilt frames, wrapping paper, stocking embroidery and the wax seal.

### Complete material recipe

These are **art-directed starting values, not measured constants**. Metallic colours reference Filament's published sRGB values; fresh snow's measured linear intensity of 0.81 corresponds approximately to `#E8E8E8`. ([dev.epicgames.com](https://dev.epicgames.com/documentation/en-us/unreal-engine/physically-based-materials-in-unreal-engine?trk=article-ssr-frontend-pulse_little-text-block&utm_source=openai))

**R/M/S/C** = roughness / metalness / sheen / clearcoat. **TD** = target texels/cm at closest intended view. Hex values are sRGB, without `#`. IOR is a Physical-material target; `—` means metallic base, where dielectric IOR is irrelevant. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/lights_physical_fragment.glsl.js))

|Material|Base colour range|R/M/S/C|IOR|TD|Albedo prompt fragment|
|---|---|---|---:|---:|---|
|Fresh snow|E3E6E8–F0F1EF|.86/0/0/0|1.31|5|Fine powder, wind ripples, tiny ice grains|
|Packed path|C7CED2–E1E4E5|.49/0/0/0|1.31|8|Compressed granular snow, crushed icy clumps|
|Fir bark|42332B–836047|.89/0/0/0|1.5|10|Grey-brown fissures, resin flecks, flaky scales|
|Fir needles|183D2B–477448|.49/0/0/0|1.46|32|Deep balsam green, pale stomatal stripes|
|Pine cones|563323–A16D42|.78/0/0/0|1.5|24|Woody overlapping scales, dry worn tips|
|Mercury glass|D8D1C4–FAF9F5|.14/1/0/.85|—|24|Antique silver backing, scattered desilvered pinholes|
|Gold leaf|EAC47A–FFDC9D|.29/1/0/0|—|32|Burnished leaf, hairline cracks, fine wrinkles|
|Velvet ribbon|651022–B51F38|.83/0/.85/0|1.5|36|Burgundy short pile, directional nap patches|
|Satin ribbon|C59655–F1D79E|.31/0/.32/0|1.5|40|Champagne silk, fine longitudinal filaments|
|Foil wrap|D2AA68–FFE0A0|.23/1/0/.25|—|20|Gold metallised film, delicate compression creases|
|Kraft wrap|AC7950–D6AF7B|.84/0/0/0|1.5|16|Unbleached cellulose, random darker fibres|
|Plaid wrap|8E1729–D2B576|.60/0/0/0|1.5|24|Red green tartan, thin ivory pinstripes|
|Printed wrap|174536–EBDABC|.55/0/0/.08|1.5|24|Forest green, ivory stars, red holly berries|
|Gift tags|C99F6E–EBD3AA|.82/0/0/0|1.5|30|Recycled cream cardstock, tiny pulp flecks|
|Photo paper|E8DECB–F8F2E4|.38/0/0/.18|1.5|48|Ivory lustre photo stock, microscopic stipple|
|Brass frames|CDA761–F4E4AD|.32/1/0/0|—|30|Brushed warm brass, subtle aged speckling|
|Cabin logs|573925–99643F|.76/0/0/0|1.5|2|Weathered pine, long grain, sparse knots|
|Roof snow|DEE2E4–ECEEEB|.91/0/0/0|1.31|2|Soft accumulated snow, gentle scalloping|
|Wax seal|821526–C72B3A|.36/0/0/.15|1.49|48|Vermilion sealing wax, pigment marbling|
|Letter paper|ECDDBE–F7EFD9|.80/0/0/0|1.5|48|Cotton rag, warm ivory, fine laid lines|
|Envelope|A52032–C93B42|.72/0/0/0|1.5|32|Cranberry dyed paper, visible soft fibres|
|Candle wax|E7CC9E–F8E9C7|.43/0/0/0|1.47|20|Ivory paraffin, cloudy translucent bands|
|Gingerbread|874621–C78847|.87/0/0/0|1.5|24|Baked cinnamon biscuit, porous caramel crumb|
|Wool stocking|981E31–EADFC7|.92/0/.65/0|1.5|28|Crimson wool, ivory Fair Isle snowflakes, knit loops|

**Physical details:** set velvet `sheenColor:0xe66a78`, `sheenRoughness:.65`; Three's default sheen colour is black. Satin: `anisotropy:.65` with tangents following weave. Mercury glass: `clearcoatRoughness:.09`, opaque silver substrate, patchy tarnish mask; no expensive transmission. Real mercury glass is internally silvered. Candle: subtle amber emissive gradient confined near wick. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/materials/MeshPhysicalMaterial.js))

### Image-generation workflow

Append each table fragment to:

> Seamless XY-tileable photographic PBR base-colour texture, orthographic overhead material scan, square edge-to-edge swatch, neutral D65 white balance, cross-polarized diffuse capture, physically accurate scale, subtle stochastic imperfections, restrained colour variation. No illumination gradients, shadows, reflections, highlights, ambient occlusion, perspective, borders, text or watermark.

Enable actual circular XY padding where supported. Offset by half a tile, repair seams, inspect a 5×5 repeat. Generate needles as separate transparent atlases; model cone scales and wax embossing independently. ([github.com](https://github.com/spinagon/ComfyUI-seamless-tiling?utm_source=openai))

### Python: derive missing PBR maps

Prefer supplied maps. Albedo cannot uniquely determine geometry or reflectance; this is a **microdetail approximation** for homogeneous surfaces. ([arxiv.org](https://arxiv.org/abs/2507.04749?utm_source=openai))

```python
import numpy as np
from scipy.ndimage import gaussian_filter, sobel

def maps(rgb, r=.8, m=0, strength=.25):
    x = rgb.astype(np.float32)/255
    x = np.where(x <= .04045, x/12.92,
                 ((x+.055)/1.055)**2.4)
    y = x @ [.2126,.7152,.0722]
    G = lambda a,s: gaussian_filter(a,s,mode='wrap')
    h = G(y,.7)-G(y,6)  # high-pass height proxy
    h = np.clip(h/max(h.std(),.01),-2,2)
    dx,dy = [sobel(h,i,mode='wrap')/8 for i in (1,0)]
    n = np.stack([-strength*dx,strength*dy,
                  np.ones_like(h)],-1)
    n = .5+.5*n/np.linalg.norm(n,axis=-1,keepdims=True)
    ao = 1-.06*np.clip(G(h,3)-h,0,2)
    rough = np.clip(r+.04*(G(abs(h),2)-.7),.05,1)
    orm = np.stack([ao,rough,np.full_like(h,m)],-1)
    return tuple(np.rint(t*255).astype('uint8') for t in (n,orm))
```

Input: RGB uint8, top-down rows. Export OpenGL-style normals and packed **R=AO, G=roughness, B=metalness**. Bind the same ORM texture to corresponding slots; set roughness/metalness multipliers to 1 when maps contain absolute values. Bake real geometric AO separately. Never derive height from printed motifs, lettering or faces. ([docs.scipy.org](https://docs.scipy.org/doc/scipy/reference/generated/scipy.ndimage.sobel.html?utm_source=openai))

### Mobile delivery

- **KTX2 ETC1S:** ordinary albedo. **UASTC + Zstd:** normals, ORM, foliage alpha and detailed prints. Generate complete mip chains; call `KTX2Loader.detectSupport(renderer)`. ([github.com](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_texture_basisu/README.md?plain=1&utm_source=openai))
- **WebP:** personal photos and UI; lazy-load enlarged versions. A decoded 1024² RGBA texture with mipmaps costs approximately 5.33 MiB regardless of WebP download size. ([threejs.org](https://threejs.org/manual/pages/textures.html))
- Start with 512–1024px shared tiles, 2048px maximum hero atlases, half-resolution ORM where acceptable. Target ≤48 MiB resident material textures; profile actual phones against 16.67ms/frame. ([developer.android.com](https://developer.android.com/games/optimize/textures?hl=en&utm_source=openai))

## 3. Sources and exact licences

All recommended downloadable art below: **[Creative Commons CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)** — commercial use, modification and redistribution permitted without mandatory attribution. ([creativecommons.org](https://creativecommons.org/publicdomain/zero/1.0/))

- **[Poly Haven licence](https://polyhaven.com/license):** [Fresh snow](https://polyhaven.com/a/snow_02), [packed trail](https://polyhaven.com/a/snow_01), [fir bark and twig maps](https://polyhaven.com/a/fir_tree_01), [stained pine](https://polyhaven.com/a/stained_pine). Extract maps rather than shipping source models. ([polyhaven.com](https://polyhaven.com/license))
- **Poly Haven:** [Velvet](https://polyhaven.com/a/velour_velvet), [satin](https://polyhaven.com/a/crepe_satin), [gilt frame](https://polyhaven.com/a/fancy_picture_frame_01), [brass and candle wax](https://polyhaven.com/a/brass_candleholders). ([polyhaven.com](https://polyhaven.com/a/velour_velvet))
- **[ambientCG licence](https://docs.ambientcg.com/license/):** [Paper](https://ambientcg.com/a/Paper001), [cardstock](https://ambientcg.com/a/Cardboard002), [gold foil](https://ambientcg.com/a/Foil002), [imperfections](https://ambientcg.com/a/SurfaceImperfections010), [footprints](https://ambientcg.com/a/Footsteps001). ([docs.ambientcg.com](https://docs.ambientcg.com/license/?utm_source=openai))
- **[TextureCan licence](https://www.texturecan.com/terms/):** [Christmas print](https://www.texturecan.com/details/649/), [kraft](https://www.texturecan.com/details/463/), [tartan](https://www.texturecan.com/details/595/), [knitted wool](https://www.texturecan.com/details/400/), [biscuit](https://www.texturecan.com/details/307/) — remove chocolate chips. ([texturecan.com](https://www.texturecan.com/terms/?utm_source=openai))
- **DiNArDa:** [Pine cone scan](https://sketchfab.com/3d-models/pine-cone-2-7982178a74c24bfcbfa51af8cc726494), CC0; rebake onto simplified geometry. ([sketchfab.com](https://sketchfab.com/3d-models/pine-cone-2-7982178a74c24bfcbfa51af8cc726494?utm_source=openai))
- **CC0 Textures:** [original site](https://cc0textures.com/) became ambientCG. The separate [hyphenated catalogue](https://cc0-textures.com/) also lists CC0 assets; prefer original creators. ([patreon.com](https://www.patreon.com/ambientCG/posts/cc0-textures-is-51552537?l=ko-KR&utm_source=openai))
- **[Textures.com](https://www.textures.com/support/terms-of-use): exclude.** Proprietary Indie licence, free samples only, $150k annual revenue/funding threshold without premium purchases, restrictive PBR redistribution conditions. Not CC0. ([textures.com](https://www.textures.com/support/terms-of-use?utm_source=openai))

## 4. Pitfalls that immediately look cheap

- **Wrong gamma:** `SRGBColorSpace` for colour/emissive; `NoColorSpace` for normal/ORM. Linear lighting, one final `OutputPass` when postprocessing. Avoid double conversion. ([threejs.org](https://threejs.org/manual/pages/color-management.html?utm_source=openai))
- **AI wallpaper:** oversized fibres, identical knots, repeated stains. Calibrate physical scale, vary UV offsets, add independent low-frequency colour variation and wear only where objects are handled.
- **Plastic Christmas:** uniform gloss, yellow-painted gold, mirror-perfect ornaments, blue-painted snow. Let illumination create warmth and moonlight.
- **Artificial romance:** generated handwriting and altered faces. Typeset Vietnamese separately with correct diacritics; preserve original photographs and natural skin tones.

## Cited URLs

