# Lane 18: How top anime action-RPG characters get their face look (community knowledge)

> model gpt-6.3-astra xhigh · 106 web searches · 1696s · attempt 1

# Giáng sinh của hai ta — Research lane 18/10
## Achieving the premium anime action-RPG face look

**Research date:** December 17, 2026  
**Target:** Three.js r187 · WebGL2 · TypeScript · Vite · Blender · VRM 1.0/MToon · landscape smartphones

## Executive recommendation

The characteristic look of modern anime RPG faces comes from **controlling what the viewer sees rather than simulating how a realistic human face would reflect light**.

For this project, I recommend building two original characters using **customized VRoid bases, Blender refinement, MToon for clothing, and a dedicated face shader**. The face shader should use an artist-authored facial shadow threshold texture, independent eye rendering, a deliberately warm skin palette and restrained outlines.

Spend the most effort on the eyes, face silhouette and expressions. A sophisticated village renderer will not compensate for characters whose faces look like unmodified VRoid defaults.

| Priority | Technique | Visual payoff | Runtime cost |
|---|---|---|---|
| P0 | Original face proportions and eye silhouette | Very high | Negligible |
| P0 | Custom iris, eyelash, eyebrow and skin artwork | Very high | Low |
| P0 | Edited normals or face SDF | Very high | Low |
| P0 | Blinking, smiles and gaze | Very high | Low |
| P0 | Dedicated interaction camera | Very high | Negligible |
| P1 | Controlled hair highlights | High | Low |
| P1 | Variable-width inverted-hull outlines | High | Moderate |
| P1 | Forehead/fringe shadow | High | Low when painted |
| P2 | Eyebrows visible through bangs | Medium–high | Moderate |
| P2 | View-dependent facial corrections | Medium | Low–moderate |
| P3 | Eye parallax, additional specular layers | Low during gameplay | Additional shader complexity |

These priorities and the numerical presets below are **implementation recommendations for this gift**, not claims about confidential production settings or measurements extracted from any game.

---

# Part I — Research findings

## 1. What professional studios have actually disclosed

There is unusually good public evidence for these techniques. They are not just speculative fan theories.

| Source | Date | Relevant finding |
|---|---|---|
| Arc System Works — *Guilty Gear Xrd's Art Style: The X Factor Between 2D and 3D* | GDC 2015 | Artists manually control normals, shadow thresholds, character lighting, tint colors and inverted-hull outlines. ([media.gdcvault.com](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf#page=16)) |
| miHoYo — *Genshin Impact: Crafting an Anime Style Open World* | July 2021 | The production presentation explicitly identifies a dynamic facial lightmap, separate character/environment rendering and artist-controlled shadows. ([gdcvault.com](https://www.gdcvault.com/play/1027539/-Genshin-Impact-Crafting-anprettysureit?utm_source=openai)) |
| NetEase — *Finding Harmony in Anime Style and Physically Based Rendering* | GDC 2022 | Describes flattened facial lighting, modified normals, precomputed face shadows, separate skin treatment, see-through hair and camera-dependent face correction. ([media.gdcvault.com](https://media.gdcvault.com/GDC%2B2022/Speaker%2BSlides/Finding%2BHarmony%2Bin_Chen_Zhou.pdf#page=15)) |
| Tango Gameworks — *3D Toon Rendering in Hi-Fi RUSH* | GDC 2024 | Provides the complete threshold-map concept, angular lookup, directional mirroring, baking and artist-retouching workflow. Credits an earlier miHoYo presentation. ([media.gdcvault.com](https://media.gdcvault.com/gdc2024/Slides/GDC%2Bslide%2Bpresentations/Tanaka_Kosuke_3D_Toon_Rendering.pdf#page=124)) |
| Arc System Works — Toon Line Control Techniques | CEDEC 2024; published April 16, 2025 | Explains controlling the traditional backface outline technique rather than accepting arbitrary mesh edges. ([youtube.com](https://www.youtube.com/watch?v=AZ_9ifeR518&utm_source=openai)) |
| HoYoverse — *Honkai: Star Rail: Reimagining RPGs for Mass Audiences and Broad Appeal* | GDC 2025 | Reports approximately 40,000 polygons per model and approximately one third of modeling work dedicated to facial detail. This is a workload reference, not a mobile budget prescription. ([media.gdcvault.com](https://media.gdcvault.com/gdc2025/Slides/An_ChengNan_Honkai%2BStar%2BRail.pdf#page=15)) |
| Arc System Works Academy — Anime Character Modeling Tips Part 3 | May 21, 2025 | Dedicated treatment of eye geometry, facial contours and natural-looking oblique views. ([youtube.com](https://www.youtube.com/watch?v=IbhA_TST70s&utm_source=openai)) |
| Cygames — *Granblue Fantasy: Relink* art retrospective | November 2026 | Describes an automatic face-deformation system that subtly adjusts facial geometry according to camera angle. ([magazine.cygames.co.jp](https://magazine.cygames.co.jp/ja/archives/41937337/?utm_source=openai)) |

**The central lesson:** the head is a three-dimensional illustration. Geometry, textures, normals, lighting and animation are deliberately allowed to disagree when that produces a better image.

### Community corroboration

Several independent artist and technical-art implementations reach similar conclusions:

- **Ben Ayers, ArtStation:** Blender recreation discussing specialized lighting textures and custom-normal alternatives. ([bjayers.artstation.com](https://bjayers.artstation.com/blog/9oOD/blender-npr-recreating-the-genshin-impact-shader?utm_source=openai))
- **Juan Salice, ArtStation:** original character rendered in Blender, Unreal and Unity, with custom normals, packed masks, painted hair reflections and selective rim lighting. ([juansalice.artstation.com](https://juansalice.artstation.com/projects/LR5y6R))
- **Adrian Mendez, ArtStation:** Unity URP analysis using separate facial shadow channels, anisotropic hair and selective outlines. ([adrianmendez.artstation.com](https://adrianmendez.artstation.com/projects/wJZ4Gg?album_id=2178619))
- **Ycylone, Bilibili, August 5, 2022:** compares facial SDFs, spherical proxy normals, modified topology, line rendering and hair highlights. Its references also identify the Chinese Zhihu facial-shading literature. ([bilibili.com](https://www.bilibili.com/opus/690841259252645891))
- **LiKira, November 13, 2023:** Unity URP 14.0.9 reconstruction documenting separate eye shadow masks and facial lighting. ([li-kira.github.io](https://li-kira.github.io/2023/11/13/ToonShader/))
- **Stalo, StarRailNPRShader, archived March 21, 2025:** an MMD-compatible fan implementation with expression masks, partially transparent front hair and smoothed normals. ([github.com](https://github.com/stalomeow/StarRailNPRShader/blob/main/README.md?utm_source=openai))
- **r/blender, 2026:** community experiments generating eight facial lighting masks from UV layout and combining them into one threshold texture. ([reddit.com](https://www.reddit.com/r/blender/comments/1tmp4ej/made_a_pipeline_for_sdf_lightmap_generation_using/))
- **Three.js community:** existing GLSL experiments demonstrate separate face and hair branches, SDF sampling and painted highlight masks directly in a browser renderer. ([github.com](https://github.com/ZaneAtega/Three-js-Anime-Shader/blob/main/shaders/fragmentShader.glsl?utm_source=openai))

Use these sources to study techniques, **not to obtain or redistribute game models, textures, shaders or animations**. The implementation below requires only original artwork and geometry.

---

## 2. Head and facial proportions

### 2.1 Establish a repeatable measurement system

Define:

- `H` = height from the top of the skull to the bottom of the chin, excluding hair.
- `W` = maximum facial width around the cheekbones, excluding ears.
- `E` = horizontal width of one visible eye opening.
- Vertical coordinates are measured downward from the crown.

Traditional anime drawing guidance starts with roughly one eye-width between the eyes. Contemporary avatar-production guides push eye position lower, enlarge the cranium, shorten the lower face and vary eyelid height considerably between character designs. These are useful stylistic conventions, not universal anatomical ratios. ([vtubepro.com](https://vtubepro.com/docs/face-creation))

### Recommended original couple presets

Create two complementary designs rather than recoloring a single mesh.

| Measurement | Character A — soft, expressive | Character B — composed, elegant |
|---|---:|---:|
| Total body height | 6.8 heads | 7.2 heads |
| Face width `W/H` | 0.77 | 0.75 |
| Eye center from crown | 0.565 H | 0.535 H |
| Eye opening width | 0.245 W | 0.225 W |
| Eye opening height | 0.64 E | 0.49 E |
| Gap between eyes | 0.95 E | 1.02 E |
| Iris width | 0.60 E | 0.54 E |
| Iris height before lid clipping | 0.73 E | 0.59 E |
| Nose tip | 0.735 H | 0.720 H |
| Closed mouth center | 0.845 H | 0.825 H |
| Closed mouth width | 0.68 E | 0.82 E |
| Chin width near bottom | 0.15 W | 0.21 W |
| Outer eye corner tilt | +4° | +1° |

These are deliberately less exaggerated than some VTuber presets, so they should work for a romantic RPG rather than a chibi presentation.

For example, with a `240 mm` skull height, Character A would have a face width of about `185 mm`, eye openings around `45 mm` wide, and an eye center approximately `136 mm` below the crown.

### 2.2 Face shape

The recognizable anime silhouette usually combines:

- A round, relatively generous cranium.
- A broad, smooth forehead.
- Shallow eye sockets.
- Soft cheeks with enough volume to support the three-quarter view.
- A jaw that tapers toward a **rounded point**, not a needle.
- A small nose that still projects enough to read in profile.
- A short, simplified mouth with a visible but understated chin below it.

The three-quarter view is especially important. Arc System Works devoted an entire modeling lesson to making the eyes and contour work from these angles. ([arcsystemworks.jp](https://www.arcsystemworks.jp/academy/?utm_source=openai))

### Blender construction targets

1. Begin with front and side concept drawings of the original character.
2. Build the skull and jaw with a Mirror modifier.
3. Add cheek volume before cutting the eye openings.
4. Curve the outer eye corners backward along the skull instead of rotating two flat eyes outward.
5. Keep the nose bridge shallow; start with a nose-tip projection of `0.035–0.055 H` beyond the surrounding face plane.
6. Model a small mouth cavity rather than painting an entire fixed mouth onto the face texture.
7. Inspect at yaw `0°, 20°, 35°, 45°, 60°, 90°` and pitch `±20°`.

**Common failure:** the front view looks cute, but the character becomes alien from the side. Fix the relationship between cheek, jaw, eye depth and forehead before adding more shader effects.

### Topology budget per head

| Component | Recommended triangles |
|---|---:|
| Face skin, ears and scalp | 3,500–6,000 |
| Eyes and iris surfaces | 400–900 |
| Eyelashes, eyebrows, eyelid lines | 300–700 |
| Mouth interior | 200–500 |
| Hair | 5,000–10,000 |

Use approximately `20–28` edges around each eye opening, three supporting eyelid loops and three or four loops around the mouth. Preserve continuous deformation loops rather than adding uniform subdivisions everywhere.

---

## 3. Eye construction — the highest-value asset work

### 3.1 Build eyes as layered illustrations

A convincing anime eye does not require a realistic spherical eyeball and refractive cornea.

Blender creators Facepalme Dev and 2AM demonstrate constructing the sclera, iris, eye shading, reflection highlights, eyelashes and brows separately. The Facepalme tutorial's chapters at 00:41, 01:25, 03:25, 04:06 and 04:54 are particularly useful. ([youtube.com](https://www.youtube.com/watch?v=DPennbffXwk&utm_source=openai))

Recommended stack:

```text
Camera
  │
  ├── Eyelashes / upper eyeline geometry
  ├── Eyelid crease and brows
  ├── Catchlight artwork
  ├── Upper-lid shadow
  ├── Pupil and iris artwork
  ├── Sclera — shallow curved surface
  └── Eye socket / head
```

The layers need not be separate draw calls. Several can be combined into one texture and one eye shader.

### 3.2 Geometry setup in Blender

For a head approximately 240 mm high:

1. Build the eye opening directly into the face mesh.
2. Duplicate the loop surrounding the opening and fill it with a gently curved sclera surface.
3. Extend the sclera `2–4 mm` underneath the surrounding skin to avoid gaps.
4. Place a curved iris patch approximately `0.3–0.8 mm` in front of the sclera, behind the eyelid.
5. Hide roughly `10–20%` of the iris under the upper lid in the neutral expression.
6. Use real geometry for the main upper lash and its outer wing.
7. Make brows narrow curved strips that follow the forehead.
8. Include lash, lid and brow geometry in their corresponding expression morphs.

For a phone-oriented version, I would combine iris, pupil and highlights on a single curved eye insert. Use a separate mesh or small UV offset for gaze rather than moving the whole eye socket.

### 3.3 Iris painting recipe

Artists commonly use dark upper shading, brighter lower colors, a strong pupil and small high-contrast reflections. Layering and contrast are more important than adding fine photographic detail. ([tips.clip-studio.com](https://tips.clip-studio.com/en-us/articles/11807))

Create original `512 × 512` working iris artwork. Downsample to `256 × 256` if phone testing shows no visible loss.

| Layer | Size / opacity | Winter teal example | Amber example |
|---|---|---|---|
| Outer iris ring | 5% of radius | `#142B43` | `#452431` |
| Upper iris | Top 30% | `#193953` | `#70322B` |
| Middle iris | Main area | `#258C91` | `#C27732` |
| Lower iris | Bottom third | `#63DBCA` | `#F6BA52` |
| Lower crescent | 45–65% opacity | `#ADFFF1` | `#FFE5A5` |
| Pupil | 35–42% of iris width | `#11243B` | `#351D2A` |
| Primary reflection | 13–18% iris width | `#FFFDF8` | `#FFFDF8` |
| Secondary reflection | 5–8% iris width | `#D9FFFF` | `#FFF3D0` |

Additional details:

- Give the iris a slightly vertical elliptical shape.
- Put the main catchlight on the same apparent side of both eyes; do not simply mirror the highlights.
- Use an off-white sclera such as `#FFF8F5`.
- Add a cool upper sclera band, e.g. `#CDC7DD`, covering approximately `15–22%` of its height.
- Use two or three restrained decorative marks in the lower iris, not dozens of radial spokes.
- Give the couple different iris silhouettes, not just different colors.

A subtle original Christmas motif could be a four-point glint in one character's iris and a warm crescent in the other's.

### 3.4 Eyelashes and eyebrows

The upper lash is usually the strongest line on the face.

Recommended starting values:

- Inner lash thickness: `2–3%` of eye-opening height.
- Outer lash thickness: `8–14%` of eye-opening height.
- Outer wing extension: `0.08–0.14 E`.
- Two or three modeled lash peaks on the outer third.
- Lower eyelash: a broken tapered segment covering only the outer `25–40%`.
- Eyebrow thickness: `0.035–0.065 E`.
- Eyelash color: dark plum/brown `#291B2B`, rather than pure black.

Use opaque polygons for the main shape wherever possible. For secondary painted lash details, use alpha cutout rather than multiple blended transparent planes.

### 3.5 Eye movement

The goal is subtle attention, not realistic ocular rotation.

| Movement | Suggested range |
|---|---:|
| Horizontal iris movement | ±0.09 E |
| Vertical iris movement | ±0.055 E |
| Eye-bone yaw, if used | ±12° |
| Eye-bone pitch | ±7° |
| Gaze acquisition | 100–180 ms |
| Head follow-through | 250–450 ms |

When the two players approach each other, let the eyes find the partner first and the head follow slightly later. This creates the impression of attention even when neither player presses an emote.

---

## 4. Facial shadow SDF — the most valuable shader upgrade

### 4.1 Why ordinary toon shading fails

A regular toon shader might use:

```glsl
float lit = smoothstep(-0.05, 0.05, dot(N, L));
```

That works reasonably well for clothing. Applied to an anime face, it can create unwanted dark patches around:

- The nose bridge.
- The lips.
- The eye sockets.
- The cheeks during smiling.
- The mouth during speech.

The Hi-Fi RUSH GDC presentation specifically identifies problems caused by facial animation changing the lighting normals and demonstrates how a UV-based threshold map avoids them. ([media.gdcvault.com](https://media.gdcvault.com/gdc2024/Slides/GDC%2Bslide%2Bpresentations/Tanaka_Kosuke_3D_Toon_Rendering.pdf#page=124))

### 4.2 What the so-called face SDF actually stores

The production texture is generally better described as a **shadow threshold map generated using signed-distance interpolation**.

Each texel encodes the horizontal light angle at which that region becomes shadowed.

```text
Threshold 0.25 → transition near 45°
Threshold 0.50 → transition near 90°
Threshold 0.75 → transition near 135°
```

The shader compares this threshold with the current light direction relative to the animated head.

The face does not need to evaluate detailed nose and mouth normals for the main shadow.

### 4.3 Authoring the shadow shapes

Start with nine keyframes on one side of the face. This is a practical production compromise. The professional Hi-Fi RUSH workflow used a denser five-degree sweep; the community Blender baker defaults to nine masks. ([media.gdcvault.com](https://media.gdcvault.com/gdc2024/Slides/GDC%2Bslide%2Bpresentations/Tanaka_Kosuke_3D_Toon_Rendering.pdf#page=124))

| Light angle | Normalized progress | Desired facial shadow design |
|---:|---:|---|
| 0° | 0.000 | Fully lit |
| 22.5° | 0.125 | Very small edge shadow |
| 45° | 0.250 | Small nose accent, slight far cheek |
| 67.5° | 0.375 | Far cheek expands, eye remains readable |
| 90° | 0.500 | Strong asymmetric division, controlled nose wedge |
| 112.5° | 0.625 | Shadow advances across the nose |
| 135° | 0.750 | Narrow lit region remains on near cheek |
| 157.5° | 0.875 | Small remaining lit contour |
| 180° | 1.000 | Fully in the designed shade color |

The shadow masks should normally be **nested**: once a texel becomes shadowed during a front-to-back sweep, it should stay shadowed. One scalar threshold cannot encode an arbitrary series of repeated transitions. ([xiaopengcheng.top](https://xiaopengcheng.top/2022/02/26/Unity%E4%B8%8B%E7%9A%84%E6%97%A5%E5%BC%8F%E5%8D%A1%E9%80%9A%E6%B8%B2%E6%9F%93%E5%AE%9E%E7%8E%B0-%E9%98%B4%E5%BD%B1%E7%AF%87%EF%BC%88%E4%BA%8C%EF%BC%89/?utm_source=openai))

### 4.4 Recommended authoring method A — Blender 5.2/5.3

**Anime SDF Gen 0.21.0**, released November 15, 2026, is a particularly relevant new community tool. It requires Blender 5.2 or newer; its author reports validation using Blender 5.3.0 on Windows. It supports editable curves, live light sweeps, directional maps and PNG/EXR export. ([github.com](https://github.com/xht8723/Anime-SDF-Gen/releases))

Workflow:

1. Install the extension through Blender Preferences → Install from Disk.
2. Select only the face skin using Edit Mode or a vertex group.
3. Define the head orientation and facial landmarks.
4. Set up nine light-angle keyframes.
5. Draw the shadow boundaries with Bézier curves.
6. Add small protected lit regions under the eyes where necessary.
7. Preview a complete 360° rotation.
8. Export at `1024 × 1024` for initial validation.
9. Keep the editable project and a high-precision master.
10. Generate a `512 × 512` PNG8 runtime version and compare against the master.

The add-on's default output convention is especially convenient for Three.js:

| Channel | Data |
|---|---|
| R | Threshold for light on the character's left |
| G | Threshold for light on the character's right |
| B | Face coverage |

**Do not mirror U again when using this packed format.** Both sides have already been authored. The add-on also reserves threshold values zero and one for permanently shaded/lit regions. ([raw.githubusercontent.com](https://raw.githubusercontent.com/xht8723/Anime-SDF-Gen/main/output-format.md))

Use unique, non-overlapping facial UVs even though the tool accepts overlapping UVs; otherwise different parts of the face can compete for the same texels.

### 4.5 Alternative method B — Blender 4.5 LTS and Cycles

The open-source **ReefSnax Blender SDF Face Shadow Baker** documents a practical automated route tested with Blender 4.5.2 LTS. It bakes binary input masks and passes them to Hiroyuki Akasaki's SDF interpolation tool. ([github.com](https://github.com/ReefSnax/blender-sdf-face-shadow-baker/blob/main/README.md))

Use a copy of the Blender file.

#### Bake settings

```python
RESOLUTION = 2048
FRAME_COUNT = 9
THRESHOLD_FRAC = 0.05
SAMPLES = 64
DESPECKLE = 2
BAKE_MARGIN = 8
MODEL_FACES = '-Y'
```

These are the community baker's documented defaults, not invented game settings. ([raw.githubusercontent.com](https://raw.githubusercontent.com/ReefSnax/blender-sdf-face-shadow-baker/main/bake_sdf_masks.py))

#### Manual equivalent

1. Disable render visibility for hair, brows, eyelashes, eyeballs, teeth and clothes.
2. Assign white Diffuse BSDF to the face.
3. Create an active Non-Color Image Texture bake target.
4. Disable the World environment and other scene lights.
5. Add a Sun with angular size `0°`.
6. Sweep the Sun from the front to the back of the head.
7. Bake **Diffuse → Direct** at each angle.
8. Convert each image into black/white masks.
9. Retouch the masks to remove incidental nose, socket and lip artifacts.
10. Combine them into one threshold texture.

Akasaki's generator supports ordered input images, 8/16-bit output, gradient reversal and optional filtering. ([github.com](https://github.com/akasaki1211/sdf_shadow_threshold_map?utm_source=openai))

```bash
python -m pip install numpy opencv-python
python run.py -i ./face_masks -o ./output -n face_sdf -b 8
```

Check direction carefully. If the face becomes dark under frontal illumination, verify the mask order and gradient convention before changing the shader. The generator supports a `-r` reversal option.

The single-channel route requires a symmetric full-face UV layout for runtime mirroring, or two separately generated directional maps packed into R/G.

### 4.6 Blender preview node setup

Use this simplified graph to inspect a generated map independently of actual scene lighting:

```text
UV Map
  └─ Image Texture [Non-Color]
       └─ Separate Color
            ├─ R ─┐
            └─ G ─┴─ Mix Float [light side]
                         │
                Math: Subtract [threshold - progress]
                         │
                Map Range [-0.012, +0.012] → [0, 1]
                         │
                Mix Color [Shade, Lit]
                         │
                Emission → Material Output
```

Use Value nodes to scrub `progress` from `0` to `1` and select each side. For a predictable preview, set Blender's color-management view transform to Standard, then verify the final look in the actual Three.js pipeline.

The procedural Blender node graph is a preview; it will not automatically become the corresponding custom GLSL shader in glTF.

### 4.7 Three.js r187 implementation

The following original implementation uses the dual-channel convention described above. It modifies a `MeshBasicMaterial` rather than replacing the entire vertex shader, preserving Three.js's normal skinning and morph-target handling.

The relevant r187 shader chunks and WebGL material customization hooks are documented in the official source. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderLib/meshbasic.glsl.js))

```ts
import * as THREE from 'three';

export function makeAnimeFace(
  albedo: THREE.Texture,
  shadowMap: THREE.Texture,
  shadeTint = new THREE.Color().setRGB(0.807, 0.545, 0.610)
) {
  albedo.colorSpace = THREE.SRGBColorSpace;
  shadowMap.colorSpace = THREE.NoColorSpace;

  // Both images must match the exported glTF UV convention.
  albedo.flipY = false;
  shadowMap.flipY = false;
  shadowMap.wrapS = shadowMap.wrapT = THREE.ClampToEdgeWrapping;
  shadowMap.magFilter = THREE.LinearFilter;
  shadowMap.minFilter = THREE.LinearMipmapLinearFilter;
  shadowMap.needsUpdate = true;
  albedo.needsUpdate = true;

  const uniforms = {
    uFaceMap: { value: shadowMap },
    uProgress: { value: 0 },
    uSide: { value: 0 },
    uSoftness: { value: 0.008 },
    uShadeTint: { value: shadeTint },
    uKeyTint: { value: new THREE.Color(0xffffff) }
  };

  const material = new THREE.MeshBasicMaterial({
    map: albedo,
    fog: true
  });

  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);

    shader.fragmentShader = `
      uniform sampler2D uFaceMap;
      uniform float uProgress;
      uniform float uSide;
      uniform float uSoftness;
      uniform vec3 uShadeTint;
      uniform vec3 uKeyTint;
    ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       vec3 fm = texture2D(uFaceMap, vMapUv).rgb;
       float threshold = mix(fm.r, fm.g, uSide);
       float width = max(uSoftness, 0.65 * fwidth(threshold));
       float lit = smoothstep(-width, width,
                              threshold - uProgress);

       // Endpoint conventions of Anime SDF Gen.
       if (threshold <= 0.0001) lit = 0.0;
       if (threshold >= 0.9999) lit = 1.0;

       vec3 shade = diffuseColor.rgb * uShadeTint;
       vec3 sun = diffuseColor.rgb * uKeyTint;
       vec3 faceRGB = mix(shade, sun, lit);
       diffuseColor.rgb = mix(diffuseColor.rgb, faceRGB, fm.b);
      `
    );
  };

  material.customProgramCacheKey = () => 'christmas-face-r187-v1';

  return { material, uniforms };
}
```

This is an intentionally art-directed material: scene lights and shadow maps do not automatically change its illumination. Supply the desired key direction and tint explicitly. It assumes the same untransformed UV set for the face's albedo and threshold map.

**Important:** Create separate uniform objects for each player. Two independently looking heads cannot share the same light-angle uniform.

#### Calculate the light angle once per head

Create a calibrated `FaceFrame` object parented to the head bone:

```text
FaceFrame local +Z → nose / character forward
FaceFrame local +Y → top of skull
FaceFrame local +X → character's left
```

This avoids assuming that every exported Blender armature uses the same bone orientation.

```ts
type Face = ReturnType<typeof makeAnimeFace>;

const q = new THREE.Quaternion();
const localL = new THREE.Vector3();

export function updateFaceLight(
  face: Face,
  frame: THREE.Object3D,
  worldToLight: THREE.Vector3
) {
  frame.getWorldQuaternion(q).invert();
  localL.copy(worldToLight).normalize().applyQuaternion(q);

  // Reject undefined azimuth for near-vertical lighting.
  if (localL.x ** 2 + localL.z ** 2 < 0.0001) return;

  const angle = Math.atan2(localL.x, localL.z);
  face.uniforms.uProgress.value = Math.abs(angle) / Math.PI;
  face.uniforms.uSide.value = localL.x >= 0 ? 0 : 1;
}
```

Call this **after** updating animation, head rotation and VRM constraints.

For a directional light, `worldToLight` is the light's world position minus its target's world position, normalized. Three.js directional lights use a target rather than their Euler rotation to determine direction. ([threejs.org](https://threejs.org/docs/pages/DirectionalLight.html))

For the Christmas village, I would actually use one stable, virtual character key light rather than the nearest tree bulb. Let nearby festive lighting affect `uKeyTint` gently, without allowing every moving bulb to throw a new shadow across the eyes.

#### Critical convention warning

Not all community SDF shaders use the same angular encoding. Some compare against an angular fraction; others use a remapped cosine. The Stalo fan implementation is an example of the latter. ([raw.githubusercontent.com](https://raw.githubusercontent.com/stalomeow/StarRailNPRShader/main/Shaders/Character/CharFaceCore.hlsl))

| Angle | Angular `angle / π` | Cosine `(1 - cos(angle))/2` |
|---:|---:|---:|
| 45° | 0.250 | 0.146 |
| 90° | 0.500 | 0.500 |
| 135° | 0.750 | 0.854 |

Matching only the 90° screenshot is insufficient. **The baker and runtime decoder must agree.**

---

## 5. Face normals — the simpler fallback

If authoring a complete SDF is too time-consuming, use transferred normals. Keep this fallback even when the SDF is implemented.

### Blender Data Transfer workflow

Blender's Data Transfer modifier supports transferring custom face-corner normals from a source surface, interpolation and vertex-group-controlled mixing. ([docs.blender.org](https://docs.blender.org/UATEST/manual/en/4.5/modeling/modifiers/modify/data_transfer.html?utm_source=openai))

1. Add a UV sphere with approximately `32 segments × 16 rings`.
2. Scale it-shaped proxy surrounding the face.
3. Match its overall forehead and cheek shape. Do not reproduce the nose, mouth or eye sockets.
4. Apply scale and Shade Smooth.
5. On the real face, create a vertex group named `FaceNormalBlend`.
6. Add a **Data Transfer** modifier to the real face.
7. Set:

```text
Source:               FaceNormalProxy
Face Corner Data:     Custom Normals
Mapping:              Nearest Face Interpolated
Mix Mode:             Replace
Mix Factor:           1.0
Vertex Group:         FaceNormalBlend
```

Recommended vertex weights:

| Region | Proxy normal weight |
|---|---:|
| Forehead | 1.00 |
| Cheeks | 0.95–1.00 |
| Eye sockets | 1.00 |
| Nose bridge | 0.80–0.95 |
| Nose tip | 0.60–0.80 |
| Mouth surroundings | 1.00 |
| Jaw | 0.65–0.85 |
| Ears | 0.00 |
| Neck transition | 0.20–0.50 |

Do this before finalizing shape keys where possible. Test the export with existing morphs before applying modifiers destructively.

**Do not call `geometry.computeVertexNormals()` after loading the finished character.** That would replace carefully authored lighting normals.

### Which method should this project use?

| Method | Advantage | Limitation |
|---|---|---|
| Unmodified normals | No artwork required | Unpleasant facial shadow fragments |
| Sphere/ellipsoid transfer | Quick, smooth, supports conventional lighting | Limited control over nose and cheek shapes |
| Manually edited normals | Precise, no extra shadow texture | Labor-intensive |
| Face SDF | Predictable illustrated shading across expressions | Requires dedicated authoring and shader |
| SDF + edited normals | Best control, useful fallback and secondary lighting | Slightly more pipeline work |

**Recommendation: SDF for the main facial shadow, edited normals for fallback and secondary effects.** Do not multiply a second full-strength toon terminator over the SDF.

---

## 6. Skin colors and material response

Arc System Works describes skin shadow tint as an artistic material choice rather than a generic reduction in brightness. NetEase similarly documents increased saturation and hue control in the shaded and transition regions. ([media.gdcvault.com](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf#page=16))

### Suggested original skin ramps

The following are sRGB artwork colors before scene tinting and final tone mapping.

| Region | Warm light example | Warm medium/deeper example |
|---|---|---|
| Lit skin | `#FFDFC9` | `#BA7959` |
| Main shade | `#E8AAA1` | `#914B4D` |
| Transition accent | `#F5B2A1` | `#A85B50` |
| Cheek blush | `#F28586` | `#D86661` |
| Nose accent | `#C37676` | `#753B40` |
| Inner mouth | `#722F42` | `#612533` |
| Tongue | `#DA7180` | `#D16A76` |
| Lip line | `#853E49` | `#592B35` |
| Face outline | `#793F4A` | `#48252F` |

Pick the palette that suits each original person rather than assuming light skin is necessary for this style.

Recommended artwork:

- Blush: `12–22%` opacity at rest.
- Nose accent: one short tapered stroke or small wedge.
- Lower lip: optional muted highlight, not a full glossy material.
- No photographic pores or strong skin normal maps.
- No permanent directional shadow on the cheek in the albedo.
- Permanent gentle occlusion under the fringe, beneath the jaw and inside the ears is acceptable.

### Skin texture resolution

Use `1024 × 1024` for the face albedo and `512 × 512` for the runtime facial threshold map initially.

Remember that a PNG's download size is not its GPU memory usage. A 1024² RGBA8 image with a full mip chain occupies about `5.33 MiB`; a 512² image occupies about `1.33 MiB`.

Keep color art in sRGB and numerical masks in `THREE.NoColorSpace`. Three.js performs lighting and blending in linear-sRGB and requires the correct output conversion when post-processing. ([threejs.org](https://threejs.org/manual/pages/color-management.html))

---

## 7. Outlines — avoid uniform black borders

### 7.1 Production technique

The inverted-hull method redraws geometry expanded outward while rendering its back faces. Artists control thickness and suppress unwanted lines using additional vertex or texture data.

This is directly documented by Arc System Works and the MToon specification. A particularly useful October 21, 2025 Unity community breakdown also demonstrates storing smoothed outline normals in tangent space inside vertex colors. ([media.gdcvault.com](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf#page=16))

### 7.2 Why outlines need different normals

A character may have:

- Split normals at hard edges.
- Modified face-lighting normals.
- UV seams.
- Several disconnected hair clumps.

Extruding directly along the lighting normals can produce cracks or unwanted facial lines. Keep outline normals independent.

### 7.3 Recommended Blender packing

For a custom GLB pipeline:

1. Compute a smoothed normal for vertices sharing the same geometric position within the intended contiguous surface.
2. Do not average across unrelated objects such as the eyeball and face.
3. Transform this smoothed normal into the original vertex's tangent basis.
4. Store the encoded tangent-space normal in RGB and the desired line width in alpha.
5. Export normals, tangents, UVs, skin weights and morph targets.

```text
smoothTS = transpose(TBN) × smoothNormal
RGB      = smoothTS × 0.5 + 0.5
A        = outline width mask
```

For this project, a custom attribute such as `_OUTLINE` is safer than repurposing `COLOR_0`, because standard material rendering can otherwise tint the character with the packed normal values. Blender's glTF exporter supports underscore-prefixed custom attributes, and Three.js r187's `GLTFLoader` lowercases unrecognized attribute names. ([github.com](https://github.com/KhronosGroup/glTF-Blender-IO/blob/main/docs/blender_docs/scene_gltf2.rst))

Verify `geometry.getAttribute('_outline')` after import. If packing with vertex colors instead, ensure you disable their influence on the ordinary color material.

#### Outline shader core

The following is the expansion logic for a custom outline vertex shader, after computing the skinned, view-space tangent frame and clip-space position. `N` must be the outward normal, before any backface normal inversion.

```glsl
vec3 encoded = outlineData.rgb * 2.0 - 1.0;
vec3 B = normalize(cross(N, T)) * tangentSign;
vec3 smoothN = normalize(mat3(T, B, N) * encoded);

vec2 dir = smoothN.xy;
dir /= max(length(dir), 0.0001);

float px = uOutlinePixels * outlineData.a;
clipPosition.xy += dir * (2.0 * px / uResolution)
                     * clipPosition.w;

gl_Position = clipPosition;
```

Use `THREE.BackSide`, depth testing, and a matching skinned/morphed vertex path. The glTF tangent's `.w` carries the bitangent handedness; the outline direction must follow skeletal deformation. ([github.com](https://github.com/KhronosGroup/Vulkan-Tutorial/blob/main/en/Advanced_glTF/Skeletal_Compute_Skinning/02_skinning_math.adoc))

### 7.4 Width and color presets

Measure in actual drawing-buffer pixels, not CSS pixels.

| Region | Width mask | Color |
|---|---:|---|
| Hair silhouette | 1.00 | Darkened hair color |
| Jaw exterior | 0.55–0.75 | `#793F4A` or palette equivalent |
| Ears | 0.45 | Warm brown |
| Nose interior | 0.00 | Painted accent only |
| Lips | 0.00 | Painted or modeled line |
| Eyelids / lashes | 0.00 | Own geometry |
| Eye inserts | 0.00 | None |
| Clothing | 0.80–1.00 | Dark local color |

Start at `1.1–1.5 px` at a 720-pixel-high render target for hair, and `0.7–1.0 px` for the jaw. Increase only if the silhouette is lost against the snow.

Avoid a full-screen Sobel outline pass for the initial mobile implementation. It adds screen-space processing and can introduce distracting lines around village geometry, eye sockets and snowflakes.

---

## 8. Hair shading — ramp, angel ring and specular masks

Hair is one of the most important framing devices for the face. It should read as a designed mass of locks, not a collection of individually simulated fibers.

Unity Toon Shader documents its Angel Ring as a camera-relative hair highlight using a second UV set. Juan Salice's original-character breakdown instead uses an authored hair-reflection channel. Both are viable. ([docs.unity3d.com](https://docs.unity3d.com/ja/Packages/com.unity.toonshader%400.8/manual/AngelRing.html))

### 8.1 Hair geometry

Build:

- One underlying cap that prevents visible scalp gaps.
- `8–14` major locks defining the silhouette.
- `12–24` medium locks.
- A few small wisps near the temples and fringe.
- Separate front bangs from the main rear hair mass if using the eye-over-hair effect.

Use curved ribbon-like solids or tapered meshes rather than expensive hair particles.

### 8.2 Original winter palettes

| Layer | Warm chestnut | Midnight blue |
|---|---|---|
| Deep shadow | `#291A2A` | `#17182B` |
| Shadow | `#533039` | `#262B49` |
| Main | `#8C4F44` | `#414F73` |
| Lit | `#B86E54` | `#6176A1` |
| Highlight | `#F4B98D` | `#B1D2ED` |

### 8.3 Recommended packed texture

```text
HairControl.png — Non

-Color, 512 × 512

R = ambient visibility (white = exposed, black = occluded)
G = hand-painted specular / reflection permission
B = hair height coordinate (black = root, white = tip)
A = optional secondary highlight mask
```

This is a **proposed packing convention for this project**, not a claim about the exact texture layout of any commercial game.

Salice's breakdown demonstrates the usefulness of separating specular intensity, ambient occlusion, specular size, hair reflections and skin variation into independently editable channels. A Chinese-language Bilibili breakdown by Ycylone, published **August 5, 2022**, similarly discusses packed lighting controls and two approaches to the hair ring: anisotropic shading and authored UV highlights. ([juansalice.artstation.com](https://juansalice.artstation.com/projects/LR5y6R?utm_source=openai))

### 8.4 Authoring the angel ring in Blender

For these two characters, I would use **an authored highlight mask with a small procedural movement**, rather than physically based anisotropic hair.

1. Select all major hair locks.
2. Unwrap the locks into reasonably straight strips.
3. Orient the strips consistently from root to tip.
4. Create a second UV set if the primary UV layout cannot provide consistent highlight placement.
5. Paint a height gradient along the locks, with the region above the forehead aligned across adjacent locks.
6. Paint the reflection permission mask in the green channel.
7. Break the highlight into irregular, tapered shapes.
8. Leave some locks completely without highlights.
9. Add a narrow secondary highlight on selected locks only.
10. Check the hairstyle from front, three-quarter and rear views.

Starting values:

| Parameter | Value |
|---|---:|
| Main ring center | `0.32` along authored height coordinate |
| Main ring half-width | `0.035–0.065` |
| Transition softness | `0.012–0.025` |
| Camera-dependent movement | `±0.025–0.045` |
| Highlight blend strength | `0.30–0.50` |
| Shadow-side highlight strength | `20–35%` of lit-side strength |
| Secondary highlight blend | `0.08–0.15` |

The important artistic decision is that the highlight should look **drawn across the hairstyle**, rather than independently calculated for every polygon.

### 8.5 Blender node setup

```text
HairControl Image Texture [Non-Color]
    → Separate Color

R → Map Range [0..1 → 0.72..1.0]
    → Multiply with hair diffuse color

B → Math: Subtract (0.32)
    → Math: Absolute
    → Map Range [Smooth Step, Clamped]
        From Min = 0.035
        From Max = 0.055
        To Min   = 1
        To Max   = 0
    → Multiply with G
    → Multiply by 0.42
    → Mix Color factor

Mix Color:
    A = shaded hair
    B = highlight color
```

For a moving preview, replace `0.32` with a value driven by the camera's elevation relative to the head.

This node graph is an authoring preview. Bake the masks, not the camera-dependent result, and reconstruct the arithmetic in the web shader.

### 8.6 Three.js GLSL implementation

The following is an original lightweight implementation. All color arguments are linear RGB. `N`, `L` and `V` must be normalized and in the same coordinate space, with `L` pointing toward the light and `V` toward the camera.

```glsl
vec3 shadeAnimeHair(
    vec3 N,
    vec3 L,
    vec3 V,
    vec3 headUp,
    vec4 control,
    vec3 shadowColor,
    vec3 mainColor,
    vec3 litColor,
    vec3 highlightColor
) {
    float nl = dot(N, L);

    // Two principal diffuse transitions.
    float lit = smoothstep(-0.12, 0.04, nl);
    float bright = smoothstep(0.52, 0.67, nl);

    vec3 color = mix(shadowColor, mainColor, lit);
    color = mix(color, litColor, bright * 0.65);

    // Restrained ambient occlusion.
    color *= mix(0.72, 1.0, control.r);

    // Authored height + small view-dependent movement.
    float center = 0.32 + 0.035 * dot(V, headUp);
    float delta = abs(control.b - center);
    float aa = max(fwidth(control.b), 0.008);

    float ring = 1.0 - smoothstep(
        0.040 - aa, 0.055 + aa, delta
    );

    float highlight = ring * control.g;
    highlight *= mix(0.25, 1.0, lit);

    color = mix(color, highlightColor,
                0.42 * highlight);

    // Optional hand-painted accent.
    color = mix(color, highlightColor,
                control.a * 0.10 * lit);

    return color;
}
```

If the texture does not contain an authored alpha channel, remove the secondary-highlight line. An opaque PNG's default alpha would otherwise brighten the entire hairstyle.

**Mobile simplification:** this version needs only one control-texture sample in addition to the base-color texture, and no tangent-space anisotropic calculations.

### 8.7 Hair lighting normals

Consider transferring normals from a simplified rounded hair volume onto the upper hair mass. Preserve more of the original normals toward the tips so that individual locks remain readable.

Arc System Works' technical presentation explicitly discusses spherical hair normals and the resulting problems when those same normals are used for outline expansion. Its solution is to maintain a separate normal direction for the outline. ([docswell.com](https://docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng))

For this project:

- Upper cap: `70–90%` rounded normal influence.
- Main locks: `35–65%`.
- Sharp tips and flyaways: `0–30%`.
- Outline normals: independently smoothed geometric normals.

These percentages are suggested art-direction values, not published studio settings.

---

## 9. Skin shading — warm shadow colors, not gray multiplication

A common mistake in browser anime projects is to use a normal PBR skin material and simply quantize its output. This still leaves realistic lighting gradients, dull gray shadows and overly shiny skin.

Instead, author the appearance of the skin in light and shadow separately.

MToon follows this broad principle through its lit color, shade color and configurable transition between the two. Community Unity implementations also demonstrate separate shadow ramps, stylized scattering bands and blush masks. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_materials_mtoon-1.0/README.md))

### 9.1 Suggested original skin palettes

These are proposed sRGB colors for the Christmas village, not extracted or sampled game colors.

| Region | Peach | Warm golden | Deep warm brown |
|---|---|---|---|
| Lit skin | `#FFD9C4` | `#EFB691` | `#B87553` |
| Warm transition | `#FFC1AC` | `#E89D7D` | `#AC634D` |
| Main shadow | `#E9A2A1` | `#CF8278` | `#884C4A` |
| Deep occlusion | `#BC747C` | `#A85E60` | `#613743` |
| Blush | `#F28A8F` | `#DC7375` | `#BB5861` |
| Nose/mouth line | `#A85D65` | `#91494B` | `#63353B` |
| Small highlight | `#FFF0DE` | `#FFDBB9` | `#DFA384` |

Choose colors matching the couple's preferred character designs. Keep their different complexions recognizable under both the moonlight and the yellow tree lighting.

### 9.2 Where to put color variation

Paint into the diffuse texture or a dedicated cosmetic mask:

- Upper eyelid: a restrained reddish or mauve gradient.
- Under the outer eye: a small warm color shift.
- Cheeks: soft elliptical blush.
- Ears: warmer and slightly more saturated.
- Tip of nose: a very small warm accent.
- Under the bangs: subtle contact shading.
- Under the chin: stronger contact shading than on the face itself.
- Neck: slightly darker than the face, with a continuous base color at the seam.

Do not bake a strong directional shadow into the skin texture. It will conflict with the dynamic face-shadow map.

### 9.3 Skin ramp with an optional warm transition

For a conventional lighting ramp, use the lighting value as the horizontal coordinate. For the face, reuse the signed difference between the authored shadow threshold and the current light-angle progress.

```glsl
vec3 skinRamp(
    float signedLight,
    vec3 shade,
    vec3 transition,
    vec3 lit
) {
    float w = max(fwidth(signedLight), 0.008);

    float a = smoothstep(-0.034 - w,
                         0.002 + w, signedLight);
    float b = smoothstep(-0.002 - w,
                         0.034 + w, signedLight);

    return mix(mix(shade, transition, a), lit, b);
}
```

For an angle-threshold texture where greater stored values remain lit longer:

```glsl
float signedLight = faceThreshold - lightProgress;
vec3 skin = skinRamp(
    signedLight,
    uSkinShade,
    uSkinTransition,
    uSkinLit
);
```

Respect any special always-lit or always-shadowed endpoints defined by the particular baker. This is especially relevant when using the newer Blender Anime SDF Gen extension, which explicitly reserves `0` and `1` for those states. ([raw.githubusercontent.com](https://raw.githubusercontent.com/xht8723/Anime-SDF-Gen/main/output-format.md))

The thin warm transition is an inexpensive artistic suggestion of subsurface scattering. It does not simulate physical skin scattering.

### 9.4 Blush as an expression

A blush should be controllable separately from smiling.

```glsl
float blushAmount = blushMask * uBlushStrength;

skin = mix(
    skin,
    uBlushColor,
    clamp(blushAmount, 0.0, 0.40)
);
```

Suggested values:

| State | Blush strength |
|---|---:|
| Normal idle | `0.04–0.09` |
| Walking in the snow | `0.10–0.15` |
| Looking at partner | `0.15–0.22` |
| Receiving gift | `0.24–0.32` |
| Special romantic moment | `0.30–0.38` |

Make the change gradual over `0.4–0.8 s`, rather than abruptly swapping a material.

### 9.5 Color management in Three.js

This is critical when matching Blender and browser renders.

Three.js performs shading in Linear-sRGB. Color textures require sRGB annotation; numerical data textures should normally use `NoColorSpace`. The Three.js manual also specifies `OutputPass` when using post-processing. ([threejs.org](https://threejs.org/manual/pages/color-management.html?utm_source=openai))

```ts
import * as THREE from 'three';

const loader = new THREE.TextureLoader();

async function loadCharacterTexture(
  url: string,
  isColor: boolean,
) {
  const tex = await loader.loadAsync(url);

  tex.colorSpace = isColor
    ? THREE.SRGBColorSpace
    : THREE.NoColorSpace;

  // For external images authored against glTF UVs.
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  return tex;
}

const [faceBase, faceSDF, hairControl] =
  await Promise.all([
    loadCharacterTexture('/a/face.png', true),
    loadCharacterTexture('/a/face-sdf.png', false),
    loadCharacterTexture('/a/hair-control.png', false),
  ]);
```

`GLTFLoader` itself sets `flipY = false` for its textures in r187. Only set this manually when you are loading additional textures against the same UV convention. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

For uniform colors:

```ts
const skinUniforms = {
  uSkinLit: {
    value: new THREE.Color('#FFD9C4'),
  },
  uSkinShade: {
    value: new THREE.Color('#E9A2A1'),
  },
  uSkinTransition: {
    value: new THREE.Color('#FFC1AC'),
  },
  uBlushColor: {
    value: new THREE.Color('#F28A8F'),
  },
  uBlushStrength: { value: 0.08 },
};
```

Do not manually apply another sRGB-to-linear conversion to these `THREE.Color` values when Three.js color management is enabled.

---

## 10. Expressions — the difference between a model and a character

For a Christmas gift intended for two people, convincing facial expressions are arguably a better investment than further shader complexity once the basic lighting is working.

### 10.1 What VRM already standardizes

VRM 1.0 defines optional expressions for emotions, speech, blinking and gaze. It also supports custom expressions and combinations of morph targets, material colors and texture transforms. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_vrm-1.0/expressions.md))

| Purpose | VRM 1.0 preset names |
|---|---|
| Emotion | `happy`, `angry`, `sad`, `relaxed`, `surprised` |
| Speech | `aa`, `ih`, `ou`, `ee`, `oh` |
| Blink | `blink`, `blinkLeft`, `blinkRight` |
| Gaze | `lookUp`, `lookDown`, `lookLeft`, `lookRight` |
| Neutral | `neutral` |

These are expression names, not a requirement to create exactly one Blender shape key for each expression.

For example, `happy` can combine a mouth smile, slightly narrowed eyes, raised cheeks and an eyebrow adjustment.

### 10.2 Recommended Blender shape-key set

I recommend approximately **20–26 independent facial controls** for the close-up model.

| Shape key | Function |
|---|---|
| `Basis` | Neutral geometry |
| `Blink_L`, `Blink_R` | Complete eyelid closure |
| `SmileEye_L`, `SmileEye_R` | Happy, curved eye closure |
| `EyeWide_L`, `EyeWide_R` | Surprise |
| `Squint_L`, `Squint_R` | Soft gaze or laughter |
| `BrowUp_L`, `BrowUp_R` | Interest and surprise |
| `BrowInnerUp` | Concern or tenderness |
| `BrowDown` | Concentration or annoyance |
| `Smile_L`, `Smile_R` | Independent mouth corners |
| `Frown` | Sad mouth |
| `Mouth_A` | Open vowel |
| `Mouth_I` | Wide vowel |
| `Mouth_U` | Small rounded vowel |
| `Mouth_E` | Medium wide vowel |
| `Mouth_O` | Rounded open vowel |
| `CheekRaise` | Smile support |
| `Pout` | Playful expression |
| `MouthPress` | Closed, shy smile |
| `IrisSmall` | Stylized surprise, optional |

Use bones for eye rotation where possible, rather than spending additional shape keys on ordinary gaze.

Use a material parameter for blush instead of deforming the cheeks solely to represent redness.

### 10.3 Blender workflow

The Blender 4.5 LTS manual recommends creating relative shape keys from a Basis shape and editing existing vertices without changing topology. Its documentation also describes separating a complex expression into independently mixable components. ([docs.blender.org](https://docs.blender.org/manual/en/4.5/animation/shape_keys/workflow.html?utm_source=openai))

1. Finish facial topology first.
2. Finalize the neutral facial proportions.
3. Create `Basis`.
4. Create the individual left and right blink keys.
5. Move upper lids downward along the curved eye surface, not straight through the eyeball.
6. Move lower lids slightly upward.
7. Move the eyelash geometry with the eyelids.
8. Correct the eyelid contour at `0.25`, `0.50`, `0.75` and `1.0` influence.
9. Create the mouth corner controls.
10. Create the five speech vowels.
11. Create eyebrow and cheek controls.
12. Test combined expressions before export.

For regular blinking, start with roughly `75–85%` of closure coming from the upper lid and `15–25%` from the lower lid.

For a happy closed eye, change the curvature of the lid and lash line. Simply applying the regular blink is usually less expressive.

### 10.4 Expression recipes specifically for this gift

These are original normalized control weights.

| Expression | Suggested combination |
|---|---|
| Soft idle | Smile `0.12`, relaxed eyes `0.10` |
| Recognizing partner | Smile `0.45`, brow up `0.12`, cheek raise `0.12` |
| Shy | Smile `0.30`, inner brow up `0.18`, downward gaze `0.15`, blush `0.26` |
| Delighted | Smile `0.85`, smile eyes `0.50`, cheek raise `0.40` |
| Laugh | Smile eyes `0.95`, smile `0.75`, mouth A `0.30` |
| Surprised by gift | Eye wide `0.65`, brow up `0.55`, mouth O `0.45` |
| Wink | One blink `1.0`, opposite squint `0.15`, smile `0.65` |
| Looking at tree | Upward gaze `0.20`, smile `0.35`, brow up `0.15` |

Create a custom VRM expression such as `shySmile` for any frequently used combination, or implement it through your own expression controller.

### 10.5 Avoid expression collisions

This is a real implementation issue, not just an artistic concern.

The VRM 1.0 specification explicitly addresses situations such as:

- Smiling and speaking opening the mouth twice.
- An emotion closing the eyes while procedural blinking also closes them.
- Eye movement penetrating closed eyelids.

Use `overrideBlink`, `overrideMouth` and `overrideLookAt`, with `none`, `blend` or `block` according to the expression. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_vrm-1.0/expressions.md))

Recommended policy:

| Expression | Blink override | Mouth override | Gaze override |
|---|---|---|---|
| Soft smile | None | None | None |
| Full laugh | Block | Blend or block | Block |
| Happy closed eyes | Block | None | Block |
| Surprise | Blend | Blend | None |
| Shy smile | None | None | None |

If using a raw GLB instead of VRM, reproduce this policy in the expression mixer.

### 10.6 Natural blinking timing

Start with:

- Blink interval: random `2.7–5.8 s`.
- Closing duration: `70–95 ms`.
- Fully closed: `30–55 ms`.
- Opening duration: `110–160 ms`.
- Occasional second blink: approximately `8%` probability, shortly after the first.

These are animation starting parameters, not clinical measurements.

```ts
import { MathUtils } from 'three';

export class BlinkController {
  private next = 1 + Math.random() * 3;
  private elapsed = -1;
  private allowDouble = true;

  update(dt: number): number {
    if (this.elapsed < 0) {
      this.next -= dt;
      if (this.next > 0) return 0;
      this.elapsed = 0;
    }

    this.elapsed += dt;
    const t = this.elapsed;

    if (t < 0.085) {
      return MathUtils.smoothstep(t, 0, 0.085);
    }

    if (t < 0.125) return 1;

    if (t < 0.265) {
      return 1 - MathUtils.smoothstep(t, 0.125, 0.265);
    }

    this.elapsed = -1;

    const double = this.allowDouble && Math.random() < 0.08;
    this.next = double ? 0.18 : 2.7 + Math.random() * 3.1;
    this.allowDouble = !double;

    return 0;
  }
}
```

Instantiate a separate controller per person. Do not share a blink timer between both characters.

### 10.7 Applying expressions through `@pixiv/three-vrm`

The library's expression manager provides `setValue()`, `getExpression()` and automatic application of procedural overrides. `vrm.update(delta)` updates VRM components each frame. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm/src/VRM.ts))

```ts
import type { VRM } from '@pixiv/three-vrm';
import { MathUtils } from 'three';

class CharacterFace {
  private blink = new BlinkController();
  private smile = 0;
  private speech = 0;

  constructor(readonly vrm: VRM) {}

  update(dt: number, smileTarget: number, voice: number) {
    const em = this.vrm.expressionManager;

    this.smile = MathUtils.damp(
      this.smile, smileTarget, 7, dt,
    );

    this.speech = MathUtils.damp(
      this.speech, voice, voice > this.speech ? 20 : 12, dt,
    );

    em?.setValue('blink', this.blink.update(dt));
    em?.setValue('happy', this.smile);
    em?.setValue('aa', this.speech * 0.55);

    this.vrm.update(dt);
  }
}
```

Call this after updating the character's body animation mixer. Do not call `vrm.update()` a second time elsewhere in the same frame.

For a smile that must remain open-eyed during dialogue, author an appropriate custom expression instead of relying on the exported `happy` preset, which might include fully closed eyes.

### 10.8 Voice chat lip movement without facial tracking

For the WebRTC voice-chat feature, use a lightweight audio-envelope follower.

The Web Audio API's `AnalyserNode.getFloatTimeDomainData()` provides PCM waveform samples and has been broadly available across browsers since April 2021. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/getFloatTimeDomainData))

```ts
function createVoiceEnvelope(
  context: AudioContext,
  stream: MediaStream,
) {
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();

  analyser.fftSize = 512;
  source.connect(analyser);

  const data = new Float32Array(analyser.fftSize);

  return {
    sample() {
      analyser.getFloatTimeDomainData(data);

      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        sum += data[i] * data[i];
      }

      const rms = Math.sqrt(sum / data.length);
      return MathUtils.clamp((rms - 0.012) / 0.10, 0, 1);
    },

    dispose() {
      source.disconnect();
      analyser.disconnect();
    },
  };
}
```

Use separate analysers for the local microphone and the incoming remote audio stream. Resume the AudioContext from a user gesture.

Do not connect the local microphone analyser to the audio destination; doing so can create audible self-monitoring and feedback. Keep remote playback on its existing playback route.

For the first release, a smooth `aa` mouth opening is sufficient. This is amplitude-driven animation, not phoneme recognition. It cannot determine which Vietnamese vowel is being spoken.

There is also no need to transmit mouth weights over WebSocket if each client can analyze the audio it already receives.

---

## 11. VRoid Studio — how artists move beyond the default appearance

### 11.1 What VRoid creators actually recommend

Several recent creator discussions are particularly relevant.

- **January 11–12, 2026, r/VRoid:** creators attribute much of the distinctive appearance of customized avatars to hand-painted skin textures rather than sophisticated shaders. ([reddit.com](https://www.reddit.com/r/VRoid/comments/1qafd60/any_idea_how_to_make_characters_like_this/?utm_source=openai))
- **May 16–17, 2026, r/VRoid:** creators recommend replacing hair and skin textures, adjusting shading and refining geometry in Blender. ([reddit.com](https://www.reddit.com/r/VRoid/comments/1tf8hlp/what_are_some_of_the_best_tips_you_have_for_vroid/?utm_source=openai))
- **June 17, 2026, r/VRoid:** creators discuss using the eyeliner texture to create more distinctive lash shapes, including lower-eye accents. ([reddit.com](https://www.reddit.com/r/VRoid/comments/1u8ffx2/is_it_possible_to_make_an_eye_like_this/?utm_source=openai))
- **November 2, 2026, r/VRoid:** artists recommend first marking features directly on the 3D face, exporting the texture for cleanup, then repeatedly checking it on the model. ([reddit.com](https://www.reddit.com/r/VRoid/comments/1xm06eb/need_help_in_vroid_face_texture/?utm_source=openai))

These are community observations, not controlled performance or visual-quality studies. However, they agree with the functionality documented in VRoid's official face and texture editors. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/4406164546969-How-to-edit-faces?utm_source=openai))

### 11.2 Recommended VRoid workflow

#### Step 1 — Start with the closest underlying face shape

Use the face presets as a topology and rigging shortcut.

Do not spend hours matching the final appearance before replacing the default eye textures.

First adjust:

- Face width.
- Lower-face height.
- Cheek outline.
- Chin width and projection.
- Eye spacing and vertical position.
- Upper lid angle.
- Nose projection.
- Mouth height and width.

VRoid's face editor separates the iris, eye highlights, sclera, eyeliner, lashes, eyelids, nose, mouth, lips, cheeks and skin, so these can be worked on independently. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/4406164546969-How-to-edit-faces?utm_source=openai))

#### Step 2 — Choose the eye-set silhouette

For the proposed character pair:

| Adjustment relative to a chosen neutral preset | Character A | Character B |
|---|---:|---:|
| Eye opening width | `+3–6%` | `+1–4%` |
| Eye opening height | `+4–8%` | `−3–6%` |
| Iris scale | `+3–6%` | `0–3%` |
| Outer eye angle | Slightly downward | Slightly upward |
| Upper lash weight | Medium-heavy | Medium |
| Brow thickness | Medium | Medium-heavy |
| Lower-face length | Slightly shorter | Slightly longer |

These are visual adjustment targets relative to the selected preset, **not literal VRoid slider values**. Different presets respond differently to the same slider input.

Do not push every parameter to its maximum. Very extreme eye-height settings can introduce visible deformation, particularly in profile views and during eyelid closure, as VRoid creators also warn. ([reddit.com](https://www.reddit.com/r/VRoid/comments/1wvf8x9/is_it_possible_to_make_the_eyes_look_something/?utm_source=openai))

#### Step 3 — Replace the iris and eye highlights

Use `Face → Irises → Edit Texture`.

Create a new original iris from a blank layer:

```text
Layer 08 — tiny secondary highlight
Layer 07 — principal white reflection
Layer 06 — lower colored reflection
Layer 05 — pupil
Layer 04 — inner colored ring
Layer 03 — upper shadow gradient
Layer 02 — outer dark iris ring
Layer 01 — iris base gradient
```

Disable or replace any default eye-highlight layer that duplicates your painted reflection.

Use the same lighting direction for the catchlights in both eyes.

For example:

- Character A: dark chestnut-to-honey irises.
- Character B: midnight blue-to-icy cyan irises.
- Shared visual motif: a very small warm gold secondary reflection, suggesting the Christmas tree.

#### Step 4 — Redraw the eyeliner and lashes

This is one of the highest-return VRoid customizations.

- Use the eyeliner layer for the dominant silhouette.
- Draw a tapered upper line.
- Increase thickness toward the outer third.
- Break the lower line rather than tracing the entire eye.
- Use dark warm brown or deep navy instead of pure black.
- Add two or three recognizable lash spikes rather than dozens of tiny separate hairs.

Test every modification with the blink and smile expressions enabled.

#### Step 5 — Repaint the face skin

Use a layered workflow:

1. Duplicate the original texture as a backup.
2. Mark the eyebrow, upper eyelid, nose and cheeks directly on the 3D model.
3. Export a PNG.
4. Clean up and paint in Krita, Photoshop or another layered painting application.
5. Import the revised PNG.
6. Check profile and three-quarter views.
7. Repeat until the placement survives all angles.

The official Texture Editor supports both 3D painting and UV-space painting, as well as image import and export. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/4405430561817-How-to-use-the-Texture-Editor?utm_source=openai))

Remove unnecessary default skin shading if a custom dynamic face-shadow shader will replace it.

#### Step 6 — Replace the hair material textures

VRoid's official documentation distinguishes the main hair texture, highlight texture and outline color. Shared hair materials can be reused across multiple locks. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/900005965706-How-to-edit-hair-color-and-texture-material?utm_source=openai))

Start with:

- One main material for the dominant hair mass.
- One optional material for accent locks.
- A hand-painted main texture with subtle root darkening.
- A restrained highlight texture with irregular breaks.
- A hair-colored outline rather than a pure black one.

**Important export detail:** VRoid documents that its main hair color is applied to the exported texture, while highlight and outline colors are reproduced by the receiving application's shader. If you replace MToon with your own shader, reconstruct those effects explicitly. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/4405438979225-I-want-to-know-more-about-Color-Calibration?utm_source=openai))

#### Step 7 — Adjust the Look and Expression settings

The February 2026 VRoid community discussion recommends changing face/body shade colors, shader hardness, hair reflections, rim light and outline settings rather than leaving the defaults untouched. ([reddit.com](https://www.reddit.com/r/VRoid/comments/1r93qzg/just_started_using_vroid_studio_any_beginner_tips/))

Recommended visual targets:

| Setting | Target appearance |
|---|---|
| Face shading | Broad light region, limited dark areas |
| Body shading | Slightly stronger than face |
| Hair shading | Distinct light/shadow separation |
| Face rim | Off or almost invisible |
| Hair rim | Restrained, colored |
| Outline | Thin, selectively colored |
| Eye highlights | One recognizable main reflection |

In `Face → Expression Editor`, customize the emotional poses and blinking.

VRoid's official troubleshooting guidance specifically recommends that eye-closure presets contain only eye-related parameters, and vowel presets only mouth-related parameters. This prevents unintended mouth movement during blinking and similar artifacts. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/42691016551449-Facial-expressions-look-off-in-the-Photo-Booth-e-g-parts-moving-unexpectedly-or-expressions-not-displaying-as-intended?utm_source=openai))

#### Step 8 — Export VRM 1.0

Keep the original `.vroid` file. A `.vrm` export is not the same editable project format.

VRoid's export interface allows polygon, material and bone reduction and supports choosing between VRM 0.0 and VRM 1.0. The neutralized export preview does not mean that configured expressions have been discarded. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/15760756822297-I-want-to-learn-more-about-the-VRM-export-feature))

For this project:

- Prefer VRM 1.0.
- Save one full-quality export.
- Save a separate mobile-optimized export.
- Avoid aggressive face simplification.
- Merge compatible clothing and hair materials.
- Keep face, iris and hair materials independently addressable where custom shading is required.
- Verify that all intended expressions remain available after optimization.

---

## 12. MToon versus a custom Three.js shader

### 12.1 What MToon is good at

MToon provides a practical foundation for a complete anime character:

- Lit and shade colors.
- Controllable shading transition.
- Shade multiplication textures.
- Shading shift textures.
- MatCap.
- Parametric rim lighting.
- Outline thickness and color.
- UV animation.

These are documented in the VRM 1.0 material specification. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_materials_mtoon-1.0/README.md))

It does **not** provide a standardized directional anime face-shadow threshold decoder, a dedicated multi-layer anime-eye system or a general-purpose artist-defined second outline normal attribute.

### 12.2 Version selection for this project

As of **December 17, 2026**:

- Three.js **r187** was released on **October 30, 2026**. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))
- `@pixiv/three-vrm` **3.6.1** was released on **December 1, 2026**. Its release notes include an MToon outline-mask channel correction and a development dependency update to Three.js r186. ([github.com](https://github.com/pixiv/three-vrm/releases))
- The package declares a Three.js peer dependency of `>=0.137`. That permits r187, but is not proof that every r187 shader path has been independently validated. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm/package.json))

Suggested pinned installation:

```bash
npm install three@0.187.0 @pixiv/three-vrm@3.6.1
npm install -D @types/three@0.187.0
```

Commit the lockfile and perform a render smoke test before building additional custom shader modifications.

### 12.3 Recommended MToon 1.0 starting parameters

These are proposed **runtime settings** for evaluating the initial character exports.

| Parameter | Face | Hair | Clothing |
|---|---:|---:|---:|
| `shadingShiftFactor` | `+0.28` | `+0.03` | `0.00` |
| `shadingToonyFactor` | `0.86` | `0.92` | `0.88` |
| `giEqualizationFactor` | `0.95` | `0.80` | `0.70` |
| `parametricRimFresnelPowerFactor` | `5.0` | `3.2` | `4.0` |
| `parametricRimLiftFactor` | `0.0` | `0.04` | `0.02` |
| `rimLightingMixFactor` | `0.8` | `0.6` | `0.7` |
| `outlineLightingMixFactor` | `0.15` | `0.25` | `0.30` |

**Version-sensitive detail:** older MToon documentation recommends a negative shading shift for a larger lit area. The MToon shader implemented in `three-vrm` 3.6.1 adds the shift to `N·L`, so a **positive** `shadingShiftFactor` expands the lit region in this implementation. Do not blindly copy a VRM 0.x Unity inspector value into VRM 1.0 runtime settings. ([vrm.dev](https://vrm.dev/univrm/shaders/shader_mtoon/?utm_source=openai))

For the peach skin palette, if the same base texture is used for the lit and shade texture, a reasonable linear shade multiplier is approximately:

```ts
// #FFD9C4 → approximately #E9A2A1 before lighting.
material.shadeColorFactor.setRGB(0.815, 0.521, 0.646);
```

This is a color multiplier, not the absolute shadow swatch. If your shade texture already contains the final painted shadow colors, start with a white multiplier instead.

### 12.4 Loading and tuning a VRM

```ts
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  VRMLoaderPlugin,
  MToonMaterial,
  type VRM,
} from '@pixiv/three-vrm';

export async function loadAvatar(url: string) {
  const loader = new GLTFLoader();
  loader.register(parser => new VRMLoaderPlugin(parser));

  const gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm as VRM;

  if (!vrm) throw new Error(`Invalid VRM: ${url}`);

  console.table((vrm.materials ?? []).map(m => ({
    name: m.name,
    type: m.type,
  })));

  return vrm;
}

function tuneFace(m: MToonMaterial) {
  if (m.isOutline) return;

  m.shadingShiftFactor = 0.28;
  m.shadingToonyFactor = 0.86;
  m.giEqualizationFactor = 0.95;

  // Disable accidental glossy face rim.
  m.parametricRimColorFactor.setRGB(0, 0, 0);
  m.matcapFactor.setRGB(0, 0, 0);

  // Optional: use the base map as shade source.
  if (!m.shadeMultiplyTexture && m.map) {
    m.shadeMultiplyTexture = m.map;
    m.shadeColorFactor.setRGB(0.815, 0.521, 0.646);
    m.needsUpdate = true;
  }
}

const avatar = await loadAvatar('/characters/a.vrm');

// Replace with the exact material names from the export.
const faceMaterials = new Set(['FaceSkin']);

for (const mat of avatar.materials ?? []) {
  if (mat instanceof MToonMaterial &&
      faceMaterials.has(mat.name)) {
    tuneFace(mat);
  }
}

scene.add(avatar.scene);
```

The material properties and classes in this example are exposed by the 3.6.1 package. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-materials-mtoon/src/MToonMaterial.ts))

The actual VRoid-generated material names may differ. Inspect the export rather than assuming every material containing `Face` is skin: eye parts must not accidentally receive the skin shading configuration.

### 12.5 Practical MToon implementation caveats

**Outline generation occurs during model loading.**

In three-vrm 3.6.1, the loader checks whether the outline mode is enabled and the width is greater than zero, then creates an additional material and geometry group. Merely increasing outline width on a material that loaded without an outline does not automatically create that additional draw. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-materials-mtoon/src/MToonMaterialLoaderPlugin.ts))

**MToon 1.0 control texture packing:**

```text
R = shading shift
G = outline width multiplier
B = UV animation mask
```

This packing is explicitly documented in the specification. The December 2026 three-vrm release corrected outline width sampling to use the green channel. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_materials_mtoon-1.0/README.md))

**Inspect the imported shading-shift texture's color space.** The VRM specification defines its values as linear data, but the 3.6.1 loader source passes the color-texture flag for that particular assignment. Verify the loaded texture and, when necessary, use a separately cloned `NoColorSpace` texture for the control data rather than modifying a texture shared with a color slot. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-materials-mtoon/src/MToonMaterialLoaderPlugin.ts))

**Vertex colors:** MToon 1.0 normally ignores them. A custom second-normal technique packed into `COLOR_0` therefore requires a suitable custom shader; it will not automatically become outline displacement data. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_materials_mtoon-1.0/README.md))

### 12.6 My recommendation: a hybrid material architecture

| Character component | Recommended material |
|---|---|
| Face skin | Custom directional threshold shader |
| Eyes | Custom simplified eye shader or unlit painted material |
| Eyelashes | Cutout/unlit, dark colored |
| Eyebrows | Cutout/unlit |
| Hair | Custom ramp and ring shader |
| Body skin | MToon, matched to face palette |
| Clothes | MToon |
| Shoes | MToon |
| Small accessories | MToon or unlit |
| Christmas lights on accessories | Controlled emissive material |

Keep the VRM humanoid, expressions and spring bones. Replace only the materials where MToon is limiting the desired result.

When replacing a material, check whether the VRM expressions contain material-color bindings pointing to the original material. Those bindings will not automatically update an unrelated new shader's uniforms.

### 12.7 Preserve skinning and shape keys in custom shaders

Do not replace a skinned character's material with a minimal vertex shader that only computes `projectionMatrix * modelViewMatrix * position`. That loses character deformation.

A starting vertex shader for a non-instanced r187 skinned character:

```glsl
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>

varying vec2 vUv;
varying vec3 vNormalVS;
varying vec3 vViewPosition;

void main() {
    vUv = uv;

    #include <beginnormal_vertex>
    #include <morphnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>

    vNormalVS = normalize(transformedNormal);

    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    #include <project_vertex>

    vViewPosition = -mvPosition.xyz;
}
```

This follows the relevant transformation order used by Three.js r187's stock shader and the three-vrm MToon vertex shader. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderLib/meshphong.glsl.js)

; see also pixiv's [`mtoon.vert`, v3.6.1]). ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderLib/meshphong.glsl.js))

Three.js r187 supplies the skinning attributes, morph-target texture infrastructure and other necessary declarations to `ShaderMaterial` through its shader preprocessing. Use `ShaderMaterial`, not `RawShaderMaterial`, for these snippets. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/morphtarget_pars_vertex.glsl.js))

### 12.8 Connect a Blender-authored face shadow texture to the animated character

There is an important compatibility detail here: **different face-SDF authoring tools produce different texture conventions**. A shader written for a mirrored single-channel gradient is not automatically compatible with a two-channel directional texture.

A particularly useful recent option is **Anime SDF Gen 0.21.0**, released November 15, 2026, for Blender 5.2 LTS. Its author documents the complete numerical encoding, not just screenshots of the result. It supports editable curves, independent left/right sweeps, closed shadow patches, lit cutouts, live preview and PNG8/PNG16/EXR output. ([github.com](https://github.com/xht8723/Anime-SDF-Gen/releases))

For this tool's **default packing**, use:

| Channel | Meaning |
|---|---|
| R | Threshold for light on the character's left side |
| G | Threshold for light on the character's right side |
| B | Face coverage |
| A | Not exported |

The resulting texture stores the angle at which a texel changes from illuminated to shadowed, rather than a conventional spatial signed distance.

The author's convention is:

- Front light: `progress = 0.0`
- Side light: `progress = 0.5`
- Back light: `progress = 1.0`
- Threshold `0.0`: permanently shadowed.
- Threshold `1.0`: permanently illuminated.
- Do **not** mirror the UV again when choosing the other channel.

These details matter especially around the nose and the transition between frontal and side lighting. ([raw.githubusercontent.com](https://raw.githubusercontent.com/xht8723/Anime-SDF-Gen/v0.21.0/output-format.md))

#### Texture loading

```ts
import * as THREE from 'three';

const loader = new THREE.TextureLoader();

const faceBase = await loader.loadAsync('/characters/a/face-base.png');
const faceSDF = await loader.loadAsync('/characters/a/face-sdf.png');

faceBase.colorSpace = THREE.SRGBColorSpace;
faceSDF.colorSpace = THREE.NoColorSpace;

// Match glTF/VRM UV orientation for externally loaded PNGs.
faceBase.flipY = false;
faceSDF.flipY = false;

faceSDF.wrapS = THREE.ClampToEdgeWrapping;
faceSDF.wrapT = THREE.ClampToEdgeWrapping;
faceSDF.magFilter = THREE.LinearFilter;
faceSDF.minFilter = THREE.LinearMipmapLinearFilter;
faceSDF.generateMipmaps = true;
```

Three.js distinguishes colour textures from numerical data textures. Its glTF loader also explicitly sets `flipY = false`. ([threejs.org](https://threejs.org/manual/pages/color-management.html?utm_source=openai))

For the first mobile build, export an **8-bit, 512 × 512 or 1024 × 1024 PNG** from the authoring tool. Keep a higher-precision master. Do not assume that loading a 16-bit PNG through a normal browser image loader preserves all 16 bits in GPU memory; a genuine high-precision path requires suitable decoding and texture upload.

#### Fragment shader

The following is an original implementation for the documented two-channel convention. It is deliberately inexpensive: two texture samples and a small amount of arithmetic.

```glsl
uniform sampler2D uFaceBase;
uniform sampler2D uFaceSDF;

// x: normalized angular progress, y: 0 = left, 1 = right
uniform vec2 uFaceLight;

// Linear-space multipliers, not sRGB picker values.
uniform vec3 uLitTint;
uniform vec3 uShadeTint;
uniform float uFeather;

varying vec2 vUv;

void main() {
    vec4 base = texture2D(uFaceBase, vUv);
    vec3 data = texture2D(uFaceSDF, vUv).rgb;

    float threshold = mix(data.r, data.g, uFaceLight.y);
    float progress = uFaceLight.x;

    // Stabilize the terminator at low screen resolutions.
    float aa = max(uFeather, 0.6 * fwidth(threshold));

    float shadow = smoothstep(
        threshold - aa,
        threshold + aa,
        progress
    );

    // Respect the authoring tool's endpoint sentinels.
    if (threshold <= 0.00001) shadow = 1.0;
    if (threshold >= 0.99999) shadow = 0.0;

    shadow *= data.b;

    vec3 tint = mix(uLitTint, uShadeTint, shadow);
    vec3 result = base.rgb * tint;

    gl_FragColor = vec4(result, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
```

This assumes that the face is an opaque material and that `TEXCOORD_0` is the UV map used for both textures. If the Blender bake used another UV set, pass that attribute separately.

Suggested starting material:

```ts
const faceMaterial = new THREE.ShaderMaterial({
  vertexShader: faceVertexShader,
  fragmentShader: faceFragmentShader,
  uniforms: {
    uFaceBase:  { value: faceBase },
    uFaceSDF:   { value: faceSDF },
    uFaceLight: { value: new THREE.Vector2(0, 0) },
    uLitTint:   { value: new THREE.Color(1.0, 0.99, 0.98) },
    uShadeTint: { value: new THREE.Color(0.86, 0.65, 0.71) },
    uFeather:   { value: 0.012 }
  },
  transparent: false,
  depthTest: true,
  depthWrite: true,
  side: THREE.FrontSide,
  toneMapped: true
});
```

**My recommended tuning range:** `uFeather = 0.006–0.025`. Under this angle encoding, `0.012` represents approximately 2.16° on either side of the nominal shadow boundary, before derivative-based antialiasing.

The sample intentionally ignores scene-light intensity, distance attenuation and physical shadow maps. This makes it an excellent first debugging material: validate the facial design before adding environmental lighting.

#### Calculate the light angle once per head, not once per fragment

Use the animated **head**, not the character root. Otherwise, looking left or right while standing still leaves the facial shadow pointing in the wrong direction.

```ts
const headQ = new THREE.Quaternion();
const forward = new THREE.Vector3();
const up = new THREE.Vector3();
const characterLeft = new THREE.Vector3();
const toLight = new THREE.Vector3();
const lightTarget = new THREE.Vector3();

// Calibrate these two axes against the actual imported head bone.
const localForward = new THREE.Vector3(0, 0, 1);
const localUp = new THREE.Vector3(0, 1, 0);

function updateFaceLighting(
  head: THREE.Object3D,
  key: THREE.DirectionalLight,
  material: THREE.ShaderMaterial
) {
  head.getWorldQuaternion(headQ);

  forward.copy(localForward).applyQuaternion(headQ).normalize();
  up.copy(localUp).applyQuaternion(headQ).normalize();

  // Matches the authoring convention: up × forward.
  characterLeft.crossVectors(up, forward).normalize();

  key.getWorldPosition(toLight);
  key.target.getWorldPosition(lightTarget);
  toLight.sub(lightTarget).normalize();

  const x = toLight.dot(characterLeft);
  const z = toLight.dot(forward);

  // Nearly vertical light: keep the previous stable direction.
  if (x * x + z * z < 0.0025) return;

  const progress = Math.abs(Math.atan2(x, z)) / Math.PI;
  const side = x >= 0 ? 0 : 1;

  material.uniforms.uFaceLight.value.set(progress, side);
}
```

For VRM:

```ts
const head = vrm.humanoid.getRawBoneNode('head');

function updateAvatar(dt: number) {
  mixer.update(dt);

  // Set expression weights and the look-at target before this.
  vrm.update(dt);

  if (head) updateFaceLighting(head, keyLight, faceMaterial);
}
```

`three-vrm` updates the humanoid, look-at system, expressions, constraints, spring bones and applicable materials through its update chain. Its humanoid API distinguishes normalized bones from the actual raw skeleton. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-core/src/VRMCore.ts))

For two players, create **two material instances with independent `uFaceLight` uniforms**. Share immutable textures wherever appropriate, but do not share the lighting uniform between independently rotating characters.

**Calibration test:** place a directional light directly in front of a neutral character and rotate the character through 360°. The face should be almost fully lit at 0°, show opposite half-face shadows at ±90°, and be substantially shadowed at 180°. If those positions are wrong, correct the head's local reference axes before changing the texture.

### 12.9 A Blender 5.2 authoring recipe for that exact shader

To make the above implementation reproducible:

1. Install Anime SDF Gen 0.21.0 from disk in Blender's extension preferences.
2. Make a working copy of the character, in its neutral pose.
3. Select only the facial skin polygons, or create a dedicated vertex group.
4. Open the add-on from the 3D View sidebar.
5. Choose **nine shadow keyframes per sweep**.
6. Orient the face upright and straight toward the authoring camera.
7. Position the nose, mouth and chin markers.
8. Start with **Nose Accent**, with **Mirror Full Sweep** enabled.
9. Edit the middle keyframe first, where the light is perpendicular to the forward axis.
10. Shape the boundary so the nose casts a small, deliberate angular accent; keep the cheeks broad and clean.
11. Add a small lit cutout on the shadow-side cheek if it improves readability.
12. Adjust the other keyframes so that the shadow expands monotonically.
13. Run the 360° preview and inspect both the shaded and binary-mask views.
14. Export the default RGB packing using the same UV map as the face colour texture.
15. Retain the `.sdfproject.json` project beside the `.blend` file.

The authoring tool validates the progression of the shadow shapes and supports editable boundaries rather than requiring a hand-painted gradient. Its default preview rotates through a complete orbit in 12 seconds. ([raw.githubusercontent.com](https://raw.githubusercontent.com/xht8723/Anime-SDF-Gen/v0.21.0/usage.md))

**Critical UV warning:** the tool permits overlapping UVs, but the last triangle written wins when multiple triangles occupy the same texel. For an independently controllable face shadow, give the two cheeks unique texture space. A completely stacked, mirrored facial UV layout generally loses the information needed to distinguish the two sides of the face.

For teams remaining on Blender 4.5 LTS, the community's ReefSnax face-shadow baker is an alternative. It documents a Cycles-based pipeline that generates nine binary masks at 22.5° intervals by default, followed by threshold-map generation. Its documented defaults include 2048-pixel bakes, 64 Cycles samples and two despeckle passes. The output convention is different; do not feed its single-channel map into the two-channel example unchanged. ([raw.githubusercontent.com](https://raw.githubusercontent.com/ReefSnax/blender-sdf-face-shadow-baker/main/README.md))

### 12.10 Outline normals on animated characters: the portability trap

A useful distinction from the Unity community is that **the normal used to shade a surface and the normal used to expand its silhouette need not be the same vector**.

`lilOutlineUtil` explicitly supports storing outline directions in vertex colours. Toon RP documents the separate-channel approach for preventing cracks without destroying the original shading normals. ([github.com](https://github.com/lilxyzw/lilOutlineUtil/blob/main/README_EN.md?utm_source=openai))

For this project, use the following channel contract if an artist has baked **object-space** smooth outline directions into RGB:

```text
COLOR_0.rgb = outlineNormalObjectSpace * 0.5 + 0.5
COLOR_0.a   = outlineWidthMask
```

On a custom Three.js outline material, set:

```ts
vertexColors: true,
side: THREE.BackSide,
depthTest: true,
depthWrite: false
```

Then integrate the decoding into the outline vertex shader, after the base skinning matrices have been prepared:

```glsl
vec3 outlineN = normalize(color.rgb * 2.0 - 1.0);

#ifdef USE_SKINNING
    outlineN = normalize(
        (skinMatrix * vec4(outlineN, 0.0)).xyz
    );
#endif

vec3 outlineVS = normalize(normalMatrix * outlineN);

float widthMask = 1.0;
#ifdef USE_COLOR_ALPHA
    widthMask = color.a;
#endif
```

Here `skinMatrix` comes from Three.js's `skinnormal_vertex` chunk. That chunk forms the weighted skin matrix and applies it to directions using a homogeneous `w` of zero. Custom RGB data does not receive that transformation automatically. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/skinnormal_vertex.glsl.js))

For approximately constant screen-pixel thickness, after computing `gl_Position`:

```glsl
uniform vec2 uResolution;  // actual render-buffer dimensions
uniform float uOutlinePx;

// Inside main():
vec2 dir = outlineVS.xy;
float len = length(dir);

if (len > 0.0001) {
    vec2 pixelOffset = (dir / len) * uOutlinePx * widthMask;
    gl_Position.xy += 2.0 * pixelOffset
                    / uResolution * gl_Position.w;
}
```

Use the actual render-target resolution, not CSS viewport dimensions.

Suggested initial outline settings:

| Region | Width at 720p internal height | Width mask |
|---|---:|---:|
| Hair exterior | 1.4–1.9 px | 1.0 |
| Hair tips | 0.8–1.3 px | 0.5–0.8 |
| Cheek and jaw | 0.8–1.2 px | 0.55–0.8 |
| Chin tip | 0.5–0.9 px | 0.4–0.65 |
| Ear | 0.6–1.0 px | 0.5–0.7 |
| Eye socket interior | 0 px | 0 |
| Mouth interior | 0 px | 0 |
| Nose | 0 px | 0 |

Treat these as **project art-direction targets**, not measurements from a commercial game.

If outline normals were baked in tangent space, first reconstruct them through the appropriate tangent/bitangent/normal basis. Do not apply the object-space example directly. Also remember that RGB outline directions do not automatically morph when a character smiles; test exaggerated jaw and cheek shapes before committing to this approach.

For an ordinary MToon-only character, the simpler solution is to use `outlineWidthMultiplyTexture` and paint the **green channel** to control outline width. That channel is expressly defined by the MToon 1.0 specification. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_materials_mtoon-1.0/README.md))

---

## 13. Make the face readable in the actual phone game

### 13.1 Measure projected head size, not just polygon count or texture size

A beautiful 2048-pixel iris texture will not save an eye that occupies four pixels in the gameplay camera.

Three.js's `PerspectiveCamera.fov` is a **vertical** field of view. The projected height of an upright object approximately follows:

```text
projectedHeightPx = renderHeightPx × objectHeight
                    / (2 × cameraDepth × tan(verticalFOV / 2))
```

The camera also exposes `getViewSize()` for calculating the visible dimensions at a given distance. ([threejs.org](https://threejs.org/docs/pages/PerspectiveCamera.html?utm_source=openai))

For a stylized head measuring approximately **0.23 m from skull crown to chin**, at a 720-pixel internal rendering height:

| Camera mode | Vertical FOV | Head depth | Projected head height |
|---|---:|---:|---:|
| General third-person | 52° | 3.30 m | ≈51 px |
| Nearby interaction | 35° | 1.55 m | ≈169 px |
| Dialogue close-up | 28° | 1.00 m | ≈332 px |

These are calculated examples, not published camera settings from a particular RPG.

At 51 pixels of head height, an individual iris may be only a handful of pixels wide. At 332 pixels, subtle eyebrow angles, cheek colour and iris detail become meaningful.

**Therefore, prioritize different details in each mode.**

| Feature | Gameplay | Interaction | Dialogue/photo |
|---|---|---|---|
| Hair silhouette | Essential | Essential | Essential |
| Thick upper lash | Essential | Essential | Essential |
| Main catchlight | Useful | Essential | Essential |
| Secondary catchlight | Optional | Useful | Essential |
| Iris micro-detail | Negligible | Useful | Visible |
| Blush gradient | Weak | Useful | Important |
| SDF nose accent | Simplify | Visible | Important |
| Mouth shape | Broad | Visible | Detailed |
| Individual hair glints | Avoid | Limited | Useful |

### 13.2 Implement a camera quality switch based on projected size

Do not switch solely on world-space distance: changing FOV and device resolution changes the visual significance of the face.

```ts
const projectedHead = new THREE.Vector3();
const viewSize = new THREE.Vector2();

function getHeadHeightPx(
  camera: THREE.PerspectiveCamera,
  head: THREE.Object3D,
  renderHeight: number,
  headHeightM = 0.23
): number {
  head.getWorldPosition(projectedHead);
  projectedHead.applyMatrix4(camera.matrixWorldInverse);

  const depth = -projectedHead.z;
  if (depth <= camera.near) return 0;

  camera.getViewSize(depth, viewSize);
  return renderHeight * headHeightM / viewSize.y;
}
```

Suggested quality transitions:

- **Below 48 px:** simplified hair highlight, no secondary iris glints, no eye-over-hair pass.
- **48–120 px:** main SDF shadow, normal eye shader, simplified hair shine.
- **120–220 px:** enable secondary catchlight, richer face tint and expression detail.
- **Above 220 px:** full dialogue/photo settings.

Add hysteresis of roughly 10–15 pixels around switching thresholds. For continuously adjustable properties, blend the values using `smoothstep` rather than popping between materials.

### 13.3 A dedicated two-character Christmas camera

A relevant professional precedent is the July 24, 2025 CEDEC presentation on *Gakuen Idolmaster*'s story production. Its creators describe combining reusable animations with a simplified camera system to deliver cinematic landscape dialogue under mobile production constraints, rather than building every sequence as a unique motion-captured cinematic. ([cedil.cesa.or.jp](https://cedil.cesa.or.jp/cedil_sessions/view/3196))

This is exactly the production strategy I would use for *Giáng sinh của hai ta*.

Implement four reusable shots:

| Shot | Composition | Vertical FOV | Intended use |
|---|---|---:|---|
| `treeWide` | Both characters and tree | 42–48° | First arrival, establishing shot |
| `coupleMedium` | Both characters waist-up | 32–38° | Talking, emotes, opening a gift |
| `portraitA/B` | Single character shoulders-up | 25–30° | Reactions, affectionate dialogue |
| `couplePhoto` | Both faces close, tree lights behind | 28–34° | Screenshot and final gift moment |

Recommended positioning:

- Place the camera approximately at eye height, or 2–5 cm above it.
- Keep the faces inside the central 65–75% of the horizontal frame.
- For a two-shot, target the midpoint between the two eye positions, shifted slightly downward to include shoulders.
- Turn the characters approximately 10–20° toward each other.
- Avoid a perfect side profile for the principal emotional shot.
- Position bright ornaments behind and between the heads, not directly behind the eyes.
- Temporarily hide the joystick, jump and sprint buttons during the photo composition.
- Preserve the microphone/mute indicator and an obvious exit button.

Use a small local dialogue director rather than synchronizing a continuously animated camera over WebSocket. Synchronize the selected shot, emote, start time and participants; let each client compute the final framing for its own screen.

### 13.4 Protect the face from Christmas-tree bloom

The tree should glow. The cheeks should not.

Three.js r187's `UnrealBloomPass` extracts bright regions according to luminance and constructs a five-level, half-float blur pyramid. Its output is additively composited. The effect is not restricted to emissive materials unless the application implements such a restriction. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/UnrealBloomPass.js))

Suggested starting settings for the Christmas village:

```ts
import { UnrealBloomPass } from
  'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from
  'three/addons/postprocessing/OutputPass.js';

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const bloom = new UnrealBloomPass(
  new THREE.Vector2(width, height),
  0.35, // strength
  0.30, // radius
  1.05  // threshold, linear HDR luminance
);

composer.addPass(renderPass);
composer.addPass(bloom);
composer.addPass(new OutputPass());
```

The r187 `OutputPass` performs the final tone mapping and output colour-space conversion. When rendering into ordinary offscreen targets, the renderer's program configuration uses the working colour space and defers renderer tone mapping, allowing this final conversion to occur in the post-processing pipeline. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/OutputPass.js))

Start with these **linear HDR lighting targets**:

| Surface | Desired approximate brightness behaviour |
|---|---|
| Skin | Below bloom threshold under normal lighting |
| Sclera | Slightly darker than pure display white |
| Main eye catchlight | Bright, usually below bloom threshold |
| Hair angel ring | Bright but controlled; no broad glow |
| Snow | Soft near-white, not a continuous bloom source |
| Tree bulbs | Approximately 2–5× ordinary white radiance |
| Tree star | Approximately 4–8× ordinary white radiance |

Those are initial art-direction targets. The final values depend on the palette, lighting and tone mapper.

If the tree behind a character is washing out the face even though the face itself remains below the threshold, the problem is **bloom spill from the background**. Lowering face emission will not fix it. Move the brightest bulbs away from the face silhouette, lower bloom radius/strength for portraits, or use selective compositing.

---

## 14. Browser and mobile deployment considerations

### 14.1 Versions to test as of December 17, 2026

| Component | Verified version/date | Relevance |
|---|---|---|
| Three.js | r187 — October 30, 2026 | Project renderer and shader chunks |
| `@pixiv/three-vrm` | 3.6.1 — December 1, 2026 | VRM loading, expressions, MToon, spring bones |
| Blender | 5.2 LTS | Current authoring route for Anime SDF Gen |
| Anime SDF Gen | 0.21.0 — November 15, 2026 | Face-shadow authoring |
| Chrome for Android | 159.0.8154.107 — December 15, 2026 | Primary Android test browser |
| Safari/iOS | Safari 27.3 — December 14, 2026 | Primary iPhone test browser |
| Safari/iOS compatibility target | Safari 26.6 — July 27, 2026 | Useful older-device test tier |

Sources: official Three.js and pixiv release histories, Blender/add-on documentation, Google Chrome Releases and Apple Safari release notes. Safari 27.4 was listed as a **beta** on December 15, not the stable release. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))

Pin the actual package versions used by the build and retain the lockfile. Shader-chunk names and implementation details are version-sensitive.

```bash
npm install --save-exact three@0.187.0 @pixiv/three-vrm@3.6.1
```

### 14.2 WebGL2 and HDR fallback

Three.js's WebGL renderer has required WebGL2 since r163. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/WebGLRenderer.js))

The face-SDF material itself does not need HDR textures, floating-point render targets, compute shaders or WebGPU. This is a significant advantage for a phone-first project.

Bloom is the more demanding part.

```ts
const canvas = document.createElement('canvas');
const gl = canvas.getContext('webgl2', {
  alpha: false,
  antialias: false,
  powerPreference: 'high-performance',
  stencil: false
});

if (!gl) {
  throw new Error('This experience requires WebGL2.');
}

const hdrCandidate = !!(
  gl.getExtension('EXT_color_buffer_float') ||
  gl.getExtension('EXT_color_buffer_half_float')
);

const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
```

The extension test is an initial capability filter, not proof that every combination of render-target format, multisampling and device configuration will work. Check framebuffer completeness for the actual target configuration when establishing the renderer's quality tier. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/EXT_color_buffer_float?utm_source=openai))

If the HDR route fails or is too slow:

1. Disable `UnrealBloomPass`.
2. Use a direct render path or an explicitly configured unsigned-byte composer target.
3. Replace individual bulb glows with small additive, camera-facing sprites.
4. Retain the custom SDF face material.
5. Retain the primary iris highlight.
6. Retain the authored skin colours.

The last three items are the character's identity. They should survive low-power mode.

### 14.3 Eye-over-hair rendering and stencil buffers

Unity's official Unity-Chan Toon Shader documentation describes stencil masking as a way to make eyebrows visible through selected hair sections. This is a legitimate established anime-rendering technique rather than something unique to one game. ([github.com](https://github.com/unity3d-jp/UnityChanToonShaderVer2_Project/blob/release/legacy/2.0/Manual/UTS2_Manual_en.md))

For this particular web gift, I would make it an **optional close-up feature**.

If implemented:

- Allocate a stencil buffer on the framebuffer actually receiving the scene.
- If rendering through `EffectComposer`, configure the composer's scene render targets accordingly; enabling stencil only on the canvas is insufficient.
- Write the visible eyebrow/lash coverage into a stencil bit using depth testing.
- In the selected front-bang material, suppress fragments that overlap the permitted stencil region.
- Use separate character identifiers or isolated passes so that one character's eyebrows cannot cut holes in the other character's hair.
- Keep normal depth occlusion for unrelated scene objects.
- Fade or disable the effect at strong side angles.

Three.js exposes stencil reference, comparison, write-mask and operation controls on materials; render targets separately specify whether stencil storage exists. ([threejs.org](https://threejs.org/docs/pages/Material.html))

**Do not simply render both eyes with `depthTest = false`.** That makes eyes visible through walls, hats, other characters and potentially the rear of the head.

My first production choice would be better hair silhouette design, with gaps around the eyes, followed by optional masked eyebrows. The full iris-through-bangs technique is not necessary for the intended look.

### 14.4 Landscape and fullscreen on iPhone

There is a platform limitation relevant to judging the face at its intended display size.

An October 24, 2026 WebKit report specifically tested general-element fullscreen on an iPhone 17 running iOS 27.0 and describes the continuing limitation for non-video web content. Safari's iPad behaviour must not be assumed to apply to iPhone. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?format=multiple&id=328773&utm_source=openai))

On supported browsers, request fullscreen from a user gesture and catch failure:

```ts
async function enterGameFullscreen(root: HTMLElement) {
  if (document.fullscreenEnabled && root.requestFullscreen) {
    try {
      await root.requestFullscreen({ navigationUI: 'hide' });
      return true;
    } catch {
      // Continue in viewport-filling mode.
    }
  }
  return false;
}
```

The API requires transient user activation and may reject a request even when the method exists. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen?utm_source=openai))

For iPhone, support the **Home Screen web-app experience**. WebKit documents that, from iOS 26, users can add any website to the Home Screen and open it as a web app. ([webkit.org](https://webkit.org/blog/17333/?utm_source=openai))

At minimum:

```html
<meta name="viewport"
      content="width=device-width,initial-scale=1,viewport-fit=cover">
```

```css
html, body, #app {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #101525;
}

#app {
  position: fixed;
  inset: 0;
  height: 100dvh;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}

.hud {
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  padding:
    max(12px, env(safe-area-inset-top))
    max(12px, env(safe-area-inset-right))
    max(12px, env(safe-area-inset-bottom))
    max(12px, env(safe-area-inset-left));
  pointer-events: none;
}

.hud button, .hud input, .joystick {
  pointer-events: auto;
}
```

The canvas may extend beneath display cutouts. The characters' eyes, subtitles, joystick, chat input and mute control should not.

### 14.5 Initial mobile performance budgets

These are **engineering targets to validate on the couple's actual phones**, not benchmark results.

| Resource | Normal mobile tier | Reduced tier |
|---|---:|---:|
| Internal render height | 720–900 px | 540–720 px |
| DPR cap | 1.5 | 1.0–1.25 |
| Target sustained FPS | 60 where practical | 30 |
| Character triangles, each | 25k–45k | 15k–28k |
| Head including eyes/lashes, each | 5k–10k | 3k–6k |
| Face base texture | 1024² | 512²–1024² |
| Face threshold texture | 512²–1024² | 512² |
| Eye atlas | 512² | 256²–512² |
| Hair colour map | 1024² | 512²–1024² |
| Hair control map | 512² | 256²–512² |
| Character material draw calls, each, before outlines | 6–10 | 4–7 |
| Character outline calls, each | 2–4 | 1–2 |
| Live directional shadow lights | 0–1 | 0 |
| Facial dynamic shadow-map sampling | 0 | 0 |
| Bloom | Moderate HDR | Reduced or sprite fallback |

The most productive optimizations are likely to be reducing fill rate, eliminating costly full-screen passes, reducing transparent overdraw in hair, limiting unnecessary material groups and keeping the village's draw-call count controlled.

Do not destroy facial readability to save a few hundred triangles while rendering a large number of individual Christmas bulbs and transparent snowflakes.

---

## 15. Practical implementation checklist

This is the order I would give the implementer.

### Phase A — Establish the original character designs

- [ ] Produce original front, three-quarter and profile drawings for both characters.
- [ ] Use the couple's own recognizable visual characteristics rather than copying a commercial character.
- [ ] Decide which character has rounder eyes and which has slightly narrower, sharper eyes.
- [ ] Give the two characters different eyebrow angles, eyelash silhouettes, face widths and fringe shapes.
- [ ] Select a shared visual language for skin shading, line colour and eye highlights.
- [ ] Approve both faces with flat lighting before authoring elaborate shaders.

**Suggested starting proportions for this project**, measured on an orthographic front view without hair:

| Measurement | Character A — softer | Character B — more angular |
|---|---:|---:|
| Head width / crown-to-chin height | 0.74 | 0.71 |
| Eye centre from crown / head height | 0.555 | 0.535 |
| Visible width of one eye / face width | 0.245 | 0.220 |
| Inner-eye gap / face width | 0.185 | 0.205 |
| Eye opening height / eye width | 0.49 | 0.39 |
| Iris width / eye opening width | 0.60 | 0.53 |
| Nose height from crown / head height | 0.705 | 0.700 |
| Neutral mouth centre from crown / head height | 0.805 | 0.795 |
| Neutral mouth width / face width | 0.19 | 0.21 |
| Jaw width near lower third / face width | 0.67 | 0.72 |

These are original blockout targets, **not standardized anime ratios or extracted HoYoverse measurements**. Move the landmarks if the three-quarter view looks wrong.

### Phase B — VRoid foundation, if using VRoid

- [ ] Select the closest eye-set preset by **outer silhouette**, not iris colour.
- [ ] Adjust eye width, height, spacing, upper-lid angle and iris size independently.
- [ ] Check the side view after any extreme slider edits.
- [ ] Replace the default iris texture with original art.
- [ ] Replace or repaint eyeliner and upper eyelashes.
- [ ] Customize sclera shading rather than leaving a stark white surface.
- [ ] Remove excessive baked nose and lip detail from the default face skin.
- [ ] Paint subtle blush and lower-eye warmth.
- [ ] Edit the hair colour texture and shader/shadow colour.
- [ ] Tune every primary expression before export.
- [ ] Keep the eye-closing expressions restricted to eye-related controls unless another movement is intentional.
- [ ] Export a VRM 1.0 master and retain the editable `.vroid` source.
- [ ] Verify that optimization and material merging have not combined surfaces that require different shaders.

VRoid officially separates irises, eye highlights, sclera, eyeliner and eyelashes within its face-editing workflow. Community discussions from February, April, May and June 2026 also emphasize changing textures, addressing additive eyelid deformation, and using eyeliner artwork to extend the eye silhouette. These are practical creator observations, not mandatory engine rules. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/4406164546969-How-to-edit-faces?utm_source=openai))

### Phase C — Blender facial model

- [ ] Fit the cheek, jaw and chin outline from all three primary views.
- [ ] Keep a genuine but shallow nose profile.
- [ ] Avoid a deeply recessed realistic eye socket.
- [ ] Build clean loops around the eyelids and mouth.
- [ ] Ensure the eyelash mesh follows the upper eyelid during blinking.
- [ ] Make the iris partially disappear behind the upper eyelid in a neutral look.
- [ ] Check closed eyes at 0°, 30°, 60° and 90° head yaw.
- [ ] Paint custom normals with a vertex-group mask, or transfer them from a smooth head-sized ellipsoid.
- [ ] Preserve actual geometric normals around surfaces that need them.
- [ ] Verify the imported normals inside Three.js; do not automatically recompute them.
- [ ] Prepare unique facial bake UVs.
- [ ] Preserve or export a suitable separate direction attribute for the outline pass.

For the normal-transfer method, Blender's Data Transfer modifier supports custom normal data on face corners and nearest-face interpolation. Blender's current normal-editing documentation also identifies the Normal Edit and Data Transfer approaches for custom split normals. ([docs.blender.org](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/mesh/normals.html?utm_source=openai))

### Phase D — Texture and shader authoring

- [ ] Paint face base colour without permanently baking a directional nose shadow.
- [ ] Paint the primary iris gradient, dark upper region and saturated lower region.
- [ ] Paint one large readable catchlight and one smaller secondary highlight.
- [ ] Keep highlights consistent between the two eyes.
- [ ] Produce a nine-keyframe face-shadow sweep.
- [ ] Export and verify the chosen SDF channel convention.
- [ ] Build the hair ramp and separate specular/angel-ring permission mask.
- [ ] Keep broad skin specular highlights disabled or extremely weak.
- [ ] Mask rim light away from the centre of the face.
- [ ] Use a warm coloured outline rather than uniform black everywhere.
- [ ] Check that all colour textures are tagged sRGB and numerical masks are non-colour data.

The latter artistic separation has good community precedent: Juan Salice's original-character NPR breakdown uses distinct detail masks for skin and hair and specifically excludes the modified-normal facial region from certain rim/outline effects. Unity's official Toon Shader documentation likewise treats angel-ring hair shine as a controlled texture projection with optional masking. ([juansalice.artstation.com](https://juansalice.artstation.com/projects/LR5y6R?utm_source=openai))

### Phase E — Expressions and emotional interaction

Minimum VRM 1.0 expression inventory:

```text
happy
relaxed
sad
angry
surprised

blink
blinkLeft
blinkRight

aa
ih
ou
ee
oh

lookLeft
lookRight
lookUp
lookDown
```

The gaze expressions are necessary only if the model uses expression-based rather than bone-based eye movement.

Additional original expressions especially useful for this gift:

```text
softSmile
bigSmile
smileEyes
shy
blush
wink
laugh
surprisedHappy
pout
kiss
```

- [ ] Set up automatic blink intervals with slight random variation.
- [ ] Create independent blink timing for the two avatars.
- [ ] Add a gentle look-at target for the partner's eye position.
- [ ] Smooth gaze movement instead of directly snapping to each network update.
- [ ] Check `happy + blink`, `sad + blink` and `happy + aa` combinations.
- [ ] Configure `overrideBlink`, `overrideMouth` and `overrideLookAt` where required.
- [ ] Prevent a speech animation from doubling the mouth-opening deformation of a laugh.
- [ ] If voice chat drives mouth movement, begin with a smoothed audio-amplitude envelope, not a claim of accurate phoneme recognition.
- [ ] Synchronize discrete expressive events across WebSocket rather than sending the entire blendshape array every frame.

The VRM 1.0 expression specification explicitly addresses collisions between emotional expressions and procedural blink, gaze and lip-sync controls. Its `none`, `blend` and `block` behaviours exist to prevent precisely these additive deformation problems. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/expressions.md?utm_source=openai))

Suggested emotional animation timings:

| Event | Recommended initial timing |
|---|---:|
| Blink interval | Random 2.5–6 s |
| Blink closing | 60–90 ms |
| Blink reopening | 90–150 ms |
| Soft smile fade-in | 220–350 ms |
| Smile hold | 1.8–3.5 s |
| Smile fade-out | 300–500 ms |
| Wink | 350–650 ms |
| Shy glance | 600–1200 ms |
| Blush fade-in | 450–750 ms |
| Gaze direction smoothing | 100–220 ms |
| Head follow after eye movement | 80–180 ms |

These timings should be treated as animation starting values and adjusted while watching the characters in motion.

### Phase F — Three.js integration

- [ ] Pin Three.js and `three-vrm` versions.
- [ ] Load both avatars and verify their separate humanoid skeletons.
- [ ] Preserve original MToon materials on clothing and accessories unless there is a clear reason to replace them.
- [ ] Implement either the MToon-only face or the custom face-SDF shader.
- [ ] Store per-character head-light uniforms independently.
- [ ] Preserve morph-target and skinning chunks in any custom vertex shader.
- [ ] Verify that material expression bindings still work.
- [ ] Ensure outline rendering uses animated, transformed normals.
- [ ] Limit the outline material to meshes

 that benefit from silhouette definition: head, selected hair clumps, outer clothing and accessories.
- [ ] Disable inverted-hull outlines on the irises, sclera, eye highlights, eyelashes, inner mouth and teeth.
- [ ] Confirm that face-shadow maps are sampled as data, not as sRGB colour textures.
- [ ] Test both characters simultaneously under the same directional key light, with their heads facing different directions.
- [ ] Precompile the character shaders before revealing the Christmas village.
- [ ] Verify the final result through the complete bloom and tone-mapping pipeline, not just the unprocessed scene.

#### Version-specific integration notes — December 17, 2026

| Component | Recommended project version | Verification |
|---|---|---|
| Three.js | `0.187.0` | r187 released October 30, 2026. ([github.com](https://github.com/mrdoob/three.js/releases?after=r66&utm_source=openai)) |
| `@pixiv/three-vrm` | `3.6.1` | Released December 1, 2026; its release notes explicitly mention upgrading the development dependency to Three.js r186. Test the r187 combination rather than assuming it has been validated upstream. ([github.com](https://github.com/pixiv/three-vrm/releases?utm_source=openai)) |
| WebGL | WebGL2 | Three.js `WebGLRenderer` has required WebGL2 since r163. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html)) |
| Blender face-shadow authoring | Anime SDF Gen `0.21.0`, optional | November 15, 2026 release; requires Blender 5.2+, with author-reported validation on Blender 5.3.0 for Windows. ([github.com](https://github.com/xht8723/Anime-SDF-Gen/releases/tag/v0.21.0)) |

One particularly relevant correction in `three-vrm` 3.6.1 is the MToon outline texture channel. If an older tutorial or custom implementation reads the red channel for outline width, check it against the current specification and implementation. ([github.com](https://github.com/pixiv/three-vrm/releases?utm_source=openai))

**The standard MToon packed-mask convention is:**

| Channel | MToon property |
|---|---|
| R | `shadingShiftTexture` |
| G | `outlineWidthMultiplyTexture` |
| B | `uvAnimationMaskTexture` |

Do not accidentally reuse a custom facial SDF packed texture as this MToon mask. They serve different purposes even when both are RGB data textures.

#### External texture loading

When loading replacement textures separately for a glTF/VRM character, use the same UV orientation convention as the glTF loader. Three.js r187's `GLTFLoader` sets `flipY = false`. Colour images and numerical control maps also require different colour-space annotations. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

```ts
import * as THREE from 'three';

const textureLoader = new THREE.TextureLoader();

async function loadAvatarTexture(
  url: string,
  kind: 'color' | 'data',
): Promise<THREE.Texture> {
  const texture = await textureLoader.loadAsync(url);

  texture.flipY = false;
  texture.colorSpace = kind === 'color'
    ? THREE.SRGBColorSpace
    : THREE.NoColorSpace;

  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;

  return texture;
}

const [faceColor, faceSDF, irisColor, hairMask] =
  await Promise.all([
    loadAvatarTexture('/avatars/a/face.png', 'color'),
    loadAvatarTexture('/avatars/a/face-sdf.png', 'data'),
    loadAvatarTexture('/avatars/a/iris.png', 'color'),
    loadAvatarTexture('/avatars/a/hair-mask.png', 'data'),
  ]);
```

This assumes ordinary PNG files loaded using `TextureLoader` and a face UV layout contained within the 0–1 tile. For atlases, make sure there is sufficient dilation around the UV islands.

#### Important compatibility detail for Blender-generated SDF maps

**Not every anime face-shadow generator produces the same texture encoding.**

The November 2026 Anime SDF Gen release is a useful example of why the generator and runtime shader must be designed together.

Its default packed output is:

- **R:** threshold for light on the character's left.
- **G:** threshold for light on the character's right.
- **B:** face coverage.
- **0.0 threshold:** permanently shadowed.
- **1.0 threshold:** permanently illuminated.
- Intermediate values represent a transition during a horizontal light sweep.

The two sides have already been authored and transferred into UV space. The generator's documentation explicitly advises against mirroring U again when selecting the opposite map. It also distinguishes the exported switching thresholds from a conventional spatial signed-distance texture. ([github.com](https://github.com/xht8723/Anime-SDF-Gen/blob/main/output-format.md))

Consequently, **do not use the single-channel mirrored-UV shader unchanged with this particular export format.**

An alternative decoder for its default packing would be:

```glsl
// Fragment shader: Anime SDF Gen 0.21 default RGB packing.
// Vectors must be normalized and expressed in the same space.

uniform sampler2D uFaceSDF;
uniform vec3 uFaceForward;
uniform vec3 uFaceLeft;     // Anatomical left, not camera left
uniform vec3 uToLight;      // From face toward key light
uniform float uSDFSoftness;

float getFaceShadow(vec2 uv) {
    vec3 packedMap = texture2D(uFaceSDF, uv).rgb;

    float x = dot(uToLight, uFaceLeft);
    float z = dot(uToLight, uFaceForward);

    // Near-overhead light has no stable horizontal direction.
    float horizontal = length(vec2(x, z));
    float progress = 0.0;

    if (horizontal > 0.0001) {
        progress = abs(atan(x, z)) / 3.14159265;
    }

    float threshold = x >= 0.0
        ? packedMap.r
        : packedMap.g;

    float width = max(
        uSDFSoftness,
        0.5 * fwidth(threshold)
    );

    float shadow = smoothstep(
        threshold - width,
        threshold + width,
        progress
    );

    // Preserve the generator's endpoint conventions.
    if (threshold <= 0.0) shadow = 1.0;
    if (threshold >= 1.0) shadow = 0.0;

    // Blend toward frontal lighting for overhead illumination.
    float horizontalWeight = smoothstep(0.02, 0.15, horizontal);
    float frontalShadow = threshold <= 0.0 ? 1.0 : 0.0;

    shadow = mix(frontalShadow, shadow, horizontalWeight);

    return shadow * packedMap.b;
}
```

Suggested starting value:

```ts
uSDFSoftness: { value: 0.012 }
```

The softness is in normalized angular progress, not pixels or world units. This example adds project-specific antialiasing and an overhead-light fallback to the documented threshold convention.

For an initial mobile implementation, export a **512 × 512, RGB8 PNG** and retain the editable high-precision project/master files. If a slow light sweep reveals stepping, investigate higher-precision GPU storage rather than simply increasing the image dimensions. Spatial resolution and threshold precision solve different problems.

#### Eye-through-hair rendering with post-processing

An implementation detail that is easy to miss in Three.js:

When using `EffectComposer`, the scene normally renders into an offscreen target. Enabling stencil on the browser canvas alone does not guarantee that the composer target has a stencil attachment.

In r187, the default composer creates a half-float render target; the underlying `RenderTarget` defaults to `stencilBuffer: false`. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/EffectComposer.js))

If using the optional stencil-based hair/eye technique, create a suitable composer target explicitly:

```ts
import { EffectComposer } from
  'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from
  'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from
  'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from
  'three/addons/postprocessing/UnrealBloomPass.js';

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  stencil: true,
  alpha: false,
});

renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(width, height, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;

const target = new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType,
  depthBuffer: true,
  stencilBuffer: true,
  samples: 0,
});

const composer = new EffectComposer(renderer, target);
composer.setSize(width, height);

composer.addPass(new RenderPass(scene, camera));

const bloom = new UnrealBloomPass(
  new THREE.Vector2(width, height),
  0.32, // strength
  0.30, // radius
  1.15, // luminance threshold
);

composer.addPass(bloom);
composer.addPass(new OutputPass());
```

These bloom and exposure numbers are proposed settings for this Christmas scene, not published commercial-game values.

The important artistic distinction is that **the Christmas tree should glow; the character's entire face should not**.

Use an HDR working buffer where supported, reserve high luminance for bulbs, decorative lights and magical effects, and keep the ordinary skin and eye-white luminance below the bloom threshold. The final `OutputPass` handles display colour conversion and tone mapping in the post-processing chain. ([threejs.org](https://threejs.org/docs/pages/UnrealBloomPass.html))

For a phone that cannot reliably render the chosen half-float targets, provide a tested non-HDR fallback without this bloom pass.

If both characters use stencil-based eye rendering:

- [ ] Assign separate stencil references to the two avatars.
- [ ] Clear stencil appropriately each frame.
- [ ] Restrict the effect to the selected front bangs.
- [ ] Ensure the eyes of character A cannot appear through character B.
- [ ] Ensure neither character's eyes appear through walls, scarves, hats or the back of the head.
- [ ] Test a near-profile view and a complete rear view.
- [ ] Disable the effect entirely at distant gameplay LODs.

I would still ship the first playable version with carefully shaped bangs and normal depth testing before adding this technique.

#### Shader warm-up

Once both avatars, their materials and the scene lighting have been initialized:

```ts
await renderer.compileAsync(scene, camera);
```

Three.js recommends `compileAsync()` where possible; it takes advantage of parallel shader compilation support. Warm up any additional material variants and post-processing passes used only in dialogue before the first cinematic transition. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html))

### Phase G — Gameplay camera and romantic dialogue framing

- [ ] Implement a separate gameplay framing preset.
- [ ] Implement an interaction/two-person framing preset.
- [ ] Implement a portrait close-up preset.
- [ ] Use an eye-level or slightly elevated camera in dialogue.
- [ ] Calculate framing from actual character head size rather than assuming both models have identical proportions.
- [ ] Limit wide-angle facial distortion.
- [ ] Allow sufficient room for the chat interface and Vietnamese subtitles.
- [ ] Hide or fade movement controls during deliberate cinematic moments.
- [ ] Test all presets at 16:9, 19.5:9, 20:9 and approximately 21:9 landscape aspect ratios.

#### Recommended camera presets for this project

All FOV values below are **vertical FOV** in Three.js degrees. These are art-direction recommendations to tune against the finished avatars, not measurements of any particular commercial game.

| Parameter | Exploration | Couple interaction | Dialogue close-up | Special Christmas portrait |
|---|---:|---:|---:|---:|
| Vertical FOV | 48–55° | 32–40° | 24–32° | 22–28° |
| Initial camera distance | 2.8–3.8 m | 1.5–2.2 m | 0.9–1.35 m | 0.85–1.2 m |
| Camera elevation relative to eyes | +15–35 cm | +3–12 cm | 0–6 cm | +2–8 cm |
| Head height in frame | 6–12% | 18–30% | 38–52% | 45–58% |
| Face yaw relative to camera | Variable | 15–35° | 8–25° | 0–18° |
| Camera transition | Continuous follow | 450–700 ms | 500–850 ms | 700–1200 ms |

Three.js `PerspectiveCamera.fov` is explicitly vertical, and `getEffectiveFOV()` accounts for camera zoom. This matters when translating advice from tools that describe horizontal FOV or focal length. ([threejs.org](https://threejs.org/docs/pages/PerspectiveCamera.html))

#### Frame a head consistently across different phone screens

For a perspective camera, if the desired projected head height is a fraction `f` of the screen height:

```text
distance = headHeight / (2 × f × tan(verticalFOV / 2))
```

For example:

- Head height: `0.24 m`.
- Desired screen fraction: `0.46`.
- Vertical FOV: `28°`.
- Approximate camera distance: `1.05 m`.

```ts
function distanceForHeadFraming(
  headHeight: number,
  frameFraction: number,
  fovDegrees: number,
): number {
  const halfFov = THREE.MathUtils.degToRad(fovDegrees) * 0.5;

  return headHeight / (
    2 * frameFraction * Math.tan(halfFov)
  );
}

const portraitDistance = distanceForHeadFraming(
  0.24,
  0.46,
  28,
);
```

Measure the head between two author-defined markers, approximately crown to chin, excluding decorative hair tufts or a tall Christmas hat. The calculation is an initial estimate for a head reasonably perpendicular to the camera axis; use projected landmarks to check the final result.

#### Why this matters more than another expensive shader

Consider a phone rendering internally at 720 pixels in height:

| Head coverage | Available vertical pixels |
|---:|---:|
| 6% | 43 px |
| 10% | 72 px |
| 20% | 144 px |
| 35% | 252 px |
| 46% | 331 px |
| 55% | 396 px |

At 43–72 pixels, delicate iris filaments, tiny lower eyelashes and subtle blush gradients have very little room to communicate anything.

At 250–400 pixels, those same details become a meaningful part of the expression.

**The project needs intentional opportunities to see the faces.** Otherwise much of the character art budget will be invisible during normal third-person exploration.

#### Suggested Christmas-tree interaction sequence

An original sequence tailored to *Giáng sinh của hai ta*:

| Time | Camera | Character performance |
|---|---|---|
| 0.0–0.7 s | Ease out of gameplay follow | Both settle into a relaxed idle |
| 0.7–1.6 s | Medium two-shot, 36° | Both glance toward the tree |
| 1.6–2.6 s | Hold two-shot | Warm bulbs brighten progressively |
| 2.6–3.4 s | Move to a 28° portrait of the partner | Partner turns toward the player |
| 3.4–4.0 s | Hold portrait | Small blink; eyebrows relax |
| 4.0–5.2 s | Very slight push-in | Smile and subtle blush appear |
| 5.2–7.5 s | Hold or slowly drift | Display the personal Christmas message |
| 7.5–9.0 s | Return to a two-shot | Both look toward one another |
| Afterward | Optional photo framing | Allow the couple to stay, emote or resume walking |

The face lighting during this sequence should be deliberately controlled. Treat the tree as a warm secondary influence and give each face a stable, flattering key direction. Avoid tying the facial SDF directly to whichever individual Christmas bulb happens to be closest.

### Phase H — Mobile rendering and performance

- [ ] Establish a 30 FPS sustained minimum target on the slower of the couple's actual phones.
- [ ] Aim for 60 FPS on the better phone where practical.
- [ ] Test during a real, simultaneous two-person session with voice enabled.
- [ ] Test thermal behaviour for at least 15–20 minutes.
- [ ] Measure the cost of rendering both characters, not just a single avatar in an empty scene.
- [ ] Measure bloom separately.
- [ ] Measure optional hair/eye stencil passes separately.
- [ ] Evaluate the appearance after resizing and orientation changes.
- [ ] Test the final scene at its real drawing-buffer resolution.

#### Proposed mobile character budgets

These are initial engineering budgets for this particular web gift. They are not claimed production statistics for any commercial game.

| Resource | Preferred target per character | Upper investigation threshold |
|---|---:|---:|
| Total visible character triangles | 25k–45k | 65k |
| Face/head geometry excluding hair | 3k–7k | 10k |
| Hair geometry | 6k–12k | 18k |
| Main material draws | 6–10 | 14 |
| Additional outline draws | 2–4 | 6 |
| Additional eye/hair special passes | 0–2 | 3 |
| Face base-colour texture | 1024² | 2048² for portrait testing |
| Eye/iris atlas | 512² | 1024² |
| Face SDF | 512² | 1024² if justified |
| Hair base texture | 1024² | 2048² |
| Hair control texture | 512² | 1024² |
| Additional skin masks | 256²–512² | 1024² |
| Simultaneously active facial morphs | 3–8 | Investigate above 12 |

Do not blindly decimate the eyelids and mouth to satisfy a triangle budget. Remove hidden body geometry, excessive internal hair surfaces and unnecessary accessory subdivisions first.

#### Approximate texture memory

For uncompressed RGBA8 textures with a complete mip chain:

| Resolution | Approximate GPU memory |
|---|---:|
| 256² | 0.33 MiB |
| 512² | 1.33 MiB |
| 1024² | 5.33 MiB |
| 2048² | 21.33 MiB |
| 4096² | 85.33 MiB |

The file size of a PNG is not its GPU memory cost.

A reasonable initial head-related allocation per avatar would be:

```text
Face colour       1024²    5.33 MiB
Eye atlas          512²    1.33 MiB
Face SDF           512²    1.33 MiB
Hair colour       1024²    5.33 MiB
Hair control       512²    1.33 MiB
Extra facial mask  256²    0.33 MiB
----------------------------------
Total                     14.98 MiB
```

Approximately **30 MiB for both avatars' head-related textures**, before clothing, body, environment, animation data, framebuffer allocations and other resources. This calculation assumes four bytes per texel and mipmaps, without GPU texture compression.

It is a much more sensible starting point than giving every facial material a separate 2048² or 4096² image.

#### Distance-based facial quality tiers

Rather than reducing quality purely from world distance, consider the actual projected size of the head.

| Projected head height | Tier | Rendering behaviour |
|---:|---|---|
| Below 55 px | Distant | Main colour, simplified eye rendering, inexpensive lighting, no special hair overlay |
| 55–130 px | Gameplay | Face SDF, painted eye highlights, simplified hair shine, economical outline |
| 130–250 px | Interaction | Full face shading, complete eye textures, subtle blush, expression details |
| Above 250 px | Portrait | Full facial treatment, optional eye-through-hair, highest expression and hair quality |

```ts
function projectedHeadHeight(
  headWorldPosition: THREE.Vector3,
  headHeight: number,
  camera: THREE.PerspectiveCamera,
  drawingBufferHeight: number,
): number {
  const viewPosition = headWorldPosition.clone()
    .applyMatrix4(camera.matrixWorldInverse);

  const depth = -viewPosition.z;
  if (depth <= camera.near) return 0;

  const halfFov = THREE.MathUtils.degToRad(
    camera.getEffectiveFOV(),
  ) * 0.5;

  return headHeight * drawingBufferHeight /
    (2 * depth * Math.tan(halfFov));
}
```

Use a preallocated temporary `Vector3` in the real render loop. Add approximately 10–15% hysteresis to the tier boundaries to prevent repeated switching as the camera moves slightly.

Keep the underlying expression state updating even when its rendering is simplified. Returning to a close-up should not suddenly reset the character's smile or gaze.

#### Performance degradation order

If the game becomes too expensive for a phone, I would reduce quality in this order:

1. Reduce decorative environment particles.
2. Reduce unnecessary shadow-casting lights.
3. Reduce bloom quality or disable bloom on the lower tier.
4. Lower the rendering pixel ratio moderately.
5. Remove the special eye-through-hair pass.
6. Simplify secondary hair highlights.
7. Reduce the number of outlined meshes.
8. Simplify distant character geometry.
9. Reduce facial texture resolution only if memory is genuinely the bottleneck.

Preserve the original eye design, head proportions, mouth shapes, readable expressions and face-shadow design as long as possible.

The r187 `UnrealBloomPass` source builds five progressively smaller levels of bloom render targets. It is therefore worth profiling the entire bloom pipeline rather than thinking of it as one inexpensive colour operation. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/UnrealBloomPass.js))

### Phase I — Phone browser and landscape validation

#### Browser targets verified as of December 17, 2026

| Browser | Version/date | Testing priority |
|---|---|---|
| Safari on iPhone | **27.3**, December 14, 2026 | Primary current iPhone target |
| Safari on iPhone | 26.6, July 27, 2026 | Important previous-generation target |
| Safari on iPhone | 18.6, July 29, 2025 | Older-device compatibility test where available |
| Chrome for Android | **159.0.8154.107**, December 15, 2026 | Primary broadly released Android target |
| Chrome for Android | 160.0.8195.60, December 16, 2026 | Early Stable rollout; useful secondary test |

Apple lists Safari 27.4 as a beta released December 15, not the ordinary stable baseline. Google explicitly identifies the December 16 Chrome 160 Android release as an early rollout to a limited group of users. ([developer.apple.com](https://developer.apple.com/documentation/safari-release-notes/?utm_source=openai))

These are browser release checks, **not a claim that the proposed character shaders have been tested on those devices**.

#### Fullscreen limitation relevant to facial framing

Do not design the character portrait composition under the assumption that every iPhone browser can enter arbitrary-element fullscreen.

WebKit's outstanding iPhone fullscreen issue and a report filed for iOS 27 on October 24, 2026 document the remaining limitation for interactive non-video content. The unrestricted desktop/iPad fullscreen behaviour should not be assumed on iPhone. ([www2.webkit.org](https://www2.webkit.org/show_bug.cgi?format=multiple&id=328773&utm_source=openai))

Provide these paths:

1. **Android:** request fullscreen from an explicit user gesture where supported.
2. **iPhone:** provide a viewport-filling layout and an optional Add to Home Screen instruction.
3. **Both:** allow the complete experience to work even if fullscreen or orientation locking fails.

Apple's current iOS 27 instructions describe adding the website to the Home Screen and enabling **Open as Web App**. ([support.apple.com](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27?utm_source=openai))

For example:

```ts
async function enterImmersiveMode(
  gameRoot: HTMLElement,
): Promise<void> {
  if (!document.fullscreenEnabled ||
      !gameRoot.requestFullscreen) {
    return; // Continue with the responsive fallback.
  }

  try {
    await gameRoot.requestFullscreen();
  } catch {
    // Fullscreen is optional, not a gameplay requirement.
  }
}
```

Call this directly from the user's start-button handler; fullscreen requires transient user activation. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen?utm_source=openai))

Make the fullscreen element the container holding the canvas **and** the controls, subtitles, emote UI and chat, not just the canvas.

Recommended layout:

```html
<meta name="viewport"
      content="width=device-width, initial-scale=1,
               viewport-fit=cover">
```

```css
html, body {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #101625;
}

#game {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  height: 100dvh;
  overflow: hidden;
}

#game canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}

#hud {
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  padding:
    max(12px, env(safe-area-inset-top))
    max(16px, env(safe-area-inset-right))
    max(12px, env(safe-area-inset-bottom))
    max(16px, env(safe-area-inset-left));
  pointer-events: none;
}

#hud button,
#hud input,
#hud .joystick {
  pointer-events: auto;
}
```

During dialogue, compose the important facial features within a central safe region:

```text
Horizontal eye region: 20%–80% of usable width
Typical eye-line:      35%–45% of usable height
Subtitle region:       bottom 18%–24%
Top head clearance:    approximately 6%–12%
```

These are layout targets; adjust for the hairstyle and the phone's actual safe-area insets.

On resize, update the scene camera and composer together:

```ts
function resizeGame(): void {
  const w = gameRoot.clientWidth;
  const h = gameRoot.clientHeight;
  if (w < 1 || h < 1) return;

  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  renderer.setSize(w, h, false);
  composer.setSize(w, h);
}

const resizeObserver = new ResizeObserver(resizeGame);
resizeObserver.observe(gameRoot);

document.addEventListener('fullscreenchange', resizeGame);
resizeGame();
```

If implementing a custom portrait viewport or scissor-based rendering pass, note that r187 changed how `WebGLRenderer.setViewport()` and `setScissor()` account for pixel ratio when a render target is bound. Review the r186 → r187 migration notes before porting previous examples. ([github.com](https://github.com/mrdoob/three.js/wiki/Migration-Guide?utm_source=openai))

### Phase J — Visual acceptance testing

The face should be approved in the actual Three.js game, not only in Blender or VRoid Studio.

#### J1. Geometry turntable

Capture each avatar at:

```text
Yaw:    0°, 15°, 30°, 45°, 60°, 75°, 90°
Pitch:  -20°, 0°, +20°
Roll:   0°, 10°
```

Check:

- [ ] Both eyes appear to belong to the same facial structure.
- [ ] The far eye compresses naturally in three-quarter view.
- [ ] The eyeball does not protrude through the eyelid.
- [ ] The chin is not needle-like in profile.
- [ ] The nose does not become a large realistic triangular wedge.
- [ ] The upper lip does not create an unwanted realistic muzzle shape.
- [ ] The mouth remains attached to the face in every angle.
- [ ] The hairline does not reveal gaps behind the bangs.
- [ ] The jaw and cheek silhouette remain clean without outline spikes.

#### J2. Lighting turntable

Keep the camera fixed and rotate the key light through a full 360°.

At minimum capture these horizontal positions:

```text
0°     Front
30°    Near-front
60°    Strong three-quarter
90°    Side
120°   Rear three-quarter
150°   Near-back
180°   Back
210°   Opposite near-back
240°   Opposite rear three-quarter
270°   Opposite side
300°   Opposite three-quarter
330°   Opposite near-front
```

Repeat with the key light at approximately 15°, 35° and 65° elevation.

Then perform the inverse test: keep the world light fixed and rotate the character's head.

Acceptance criteria:

- [ ] The face shadow follows the head's orientation correctly.
- [ ] The illuminated cheek is on the correct anatomical side.
- [ ] No abrupt flip occurs at the nose bridge.
- [ ] No discontinuity occurs at the front/back map-switching positions.
- [ ] The eye sockets do not become dark realistic cavities.
- [ ] The nose mark remains intentional rather than forming a second shadow nose.
- [ ] There is no visible shadow zipper along a mirrored UV seam.
- [ ] Changing camera position alone does not move the face's diffuse shadow.
- [ ] The hair shine moves coherently without flickering.
- [ ] Backlighting does not make the face completely unreadable.
- [ ] The face and neck do not look like two unrelated skin materials.

#### J3. Expression matrix

Test every core expression at neutral, intermediate and maximum influence:

| Test | Values to inspect |
|---|---|
| Blink | 0, 0.25, 0.5, 0.75, 1 |
| Happy | 0, 0.3, 0.6, 1 |
| Smile + blink | 0.6 smile + full blink |
| Happy + talking | 0.6 happy + 0.4 Aa |
| Wink + smile | Independent eye closure + 0.5 smile |
| Surprised | 0.4, 0.8, 1 |
| Blush | 0.2, 0.5, 0.8 |
| Shy | Downward gaze + 0.35 smile + blush |
| Look left/right | Minimum, intermediate and extreme gaze |
| Talking | All vowel shapes and transitions |

Check the transitions, not just the endpoints. A common production problem is that neutral and fully closed eyelids both look correct while the half-closed eyelids intersect the iris or eyelashes.

#### J4. Christmas-specific lighting matrix

| Scene | What to inspect |
|---|---|
| Cold moonlit snow | Skin should not become grey or corpse-blue |
| Immediately beside the glowing tree | Skin should not bloom or turn saturated yellow |
| In front of a red ornament | Red bounce should not appear as a permanent facial stain |
| Under warm lanterns | Eye whites remain distinguishable from skin |
| Looking toward a bright snowy background | Character outline and hair silhouette remain legible |
| Standing against dark pine trees | Dark hair should retain visible separation |
| Two characters standing closely together | No stencil or hair-shadow leakage between avatars |
| Hugging or leaning close | No eyes visible through the other person's head or hair |
| Chat open in landscape | Neither face is covered by UI |
| Rotating the phone or leaving fullscreen | Camera framing returns correctly |

#### J5. Debug views to implement

A small development-only character inspection panel will save considerable time.

```ts
type FaceDebugMode =
  | 'final'
  | 'baseColor'
  | 'worldNormals'
  | 'outlineNormals'
  | 'faceThreshold'
  | 'faceShadow'
  | 'faceCoverage'
  | 'hairMask'
  | 'hairSpecular'
  | 'rimMask'
  | 'expressionWeights'
  | 'withoutBloom';
```

The shader should be able to visualize numerical masks before final lighting and tone mapping.

For example:

```glsl
// Temporary debugging paths in fragment shader.

if (uDebugMode == 1) {
    gl_FragColor = vec4(baseColor, 1.0);
    return;
}

if (uDebugMode == 2) {
    gl_FragColor = vec4(
        normalize(worldNormal) * 0.5 + 0.5,
        1.0
    );
    return;
}

if (uDebugMode == 3) {
    gl_FragColor = vec4(vec3(faceThreshold), 1.0);
    return;
}

if (uDebugMode == 4) {
    gl_FragColor = vec4(vec3(faceShadow), 1.0);
    return;
}
```

For exact numerical inspection, disable bloom and use a diagnostic output path without a display transfer or tone-mapping transformation that would obscure the underlying values.

This makes it possible to distinguish:

| Observed symptom | Likely starting point for investigation |
|---|---|
| Face shadow is always on the wrong side | Incorrect head-left vector, light direction or UV mirror |
| Shadow is almost permanently dark | SDF accidentally sampled as sRGB, inverted comparison or threshold convention mismatch |
| Lighting follows the camera | Mixed view-space and world-space vectors |
| Shadow jumps at the front | Inconsistent left/right maps or abrupt directional switching |
| Cheeks have small dark triangles | Unedited normals or unwanted ordinary diffuse contribution |
| Black cracks in outline | Split outline normals, incorrect tangent transformation or inconsistent skinning |
| Face turns pale near the tree | Exposure, bloom threshold or excessive indirect illumination |
| White eye highlights become large glowing blobs | Excessive emission or bloom contribution |
| Eyes appear through other objects | Overly broad stencil mask or disabled depth testing |
| Blinking leaves visible eyeballs | Eyelid shape key does not cover the eye, missing lash deformation or overlay not suppressed |
| Smile produces a double mouth | Multiple expression systems act on the same target |
| Hair ring looks like plastic | Highlight too broad, too white or insufficiently masked |
| One avatar's shadow changes when the other turns | Shared mutable shader uniforms |
| Face looks good in Blender but dark in Three.js | Colour-space, material conversion, normals or lighting mismatch |

---

## Final recommended implementation for *Giáng sinh của hai ta*

If I were making the final technical-art decision for this project, I would choose a **hybrid VRoid/Blender/Three.js character pipeline**, not a complete custom recreation of a commercial anime-game renderer.

### Character authoring

1. Start with two original VRoid characters or original anime bases for which the owner has the necessary rights.
2. Establish clearly different face shapes, eyes, eyebrows and silhouettes.
3. Redraw the irises, lashes, brows, subtle skin details and cheek colouring.
4. Export VRM 1.0.
5. Refine the heads in Blender where the VRoid controls are insufficient.
6. Correct facial normals and inspect the profile.
7. Author a face-shadow map for each distinct head and UV layout.
8. Create a small, reliable set of romantic expressions.
9. Preserve the editable source files instead of treating the exported VRM as the master asset.

### Runtime rendering

| Character part | Recommended solution |
|---|---|
| Face skin | Custom lightweight face-SDF shader, with MToon fallback |
| Neck/body skin | MToon or compatible two-band skin shader matched to the face |
| Iris | Custom painted atlas with controlled colour and highlights |
| Sclera | Slightly tinted off-white, subtle upper shadow |
| Eyelashes | Dark tapered geometry or alpha-tested mesh |
| Eyebrows | Dedicated textured geometry, expression-driven |
| Nose | Minimal authored mark and controlled shadow |
| Mouth | Shape keys with restrained dark interior and intentional lip line |
| Hair | MToon plus a custom painted or masked highlight treatment |
| Hair angel ring | One controlled artistic band, optional dynamic variation |
| Hair-over-eye treatment | Shape the bangs first; optional restricted stencil technique |
| Clothing | Standard MToon with selective outlines |
| Accessories | MToon or restrained stylized metallic material |
| Outer silhouette | Inverted hull with smooth expansion normals |
| Eye sparkles | Painted or restrained unlit highlights, not unrestricted HDR emission |
| Christmas lights | HDR emissive materials with bloom |
| Expressions | VRM expressions plus a few project-specific custom morphs |
| Dialogue | Dedicated portrait and two-person camera presets |

### Priority ranking if development time becomes limited

| Priority | Feature | Reason |
|---|---|---|
| **P0** | Original facial proportions | Determines identity and attractiveness before shading |
| **P0** | Custom iris, upper lashes and eyebrow design | Determines recognition and emotional readability |
| **P0** | Flattering face lighting | Prevents unwanted realistic shadows |
| **P0** | Smile, blink and gaze | Makes the characters feel alive |
| **P0** | Dialogue camera | Makes all the facial work visible on phones |
| **P1** | Face SDF | Gives the artist control during head and light rotation |
| **P1** | Hair highlight and silhouette | Makes the head treatment feel cohesive |
| **P1** | Smooth controlled outlines | Improves readability against the Christmas village |
| **P1** | Blush, shy expression, wink | Particularly valuable for a romantic gift |
| **P2** | Advanced eye-through-hair rendering | Useful visual refinement with nontrivial edge cases |
| **P2** | Dynamic hair specular movement | Attractive in close-up but optional |
| **P2** | Additional cinematic face lighting | Valuable after the basic rendering is stable |
| **P3** | Complex multi-light face response | Unnecessary for the initial experience |
| **P3** | Screen-space face effects and advanced reflections | Low return relative to mobile cost and complexity |

### Suggested repository structure for the character lane

```text
art/
  characters/
    character-a/
      source.vroid
      character.blend
      expressions.blend
      face-sdf.sdfproject.json
      textures-master/
      turnaround/
      expression-sheet/
    character-b/
      ...

public/
  avatars/
    character-a/
      character.vrm
      face.png
      face-sdf.png
      iris.png
      hair.png
      hair-mask.png
      avatar.json
    character-b/
      ...

src/
  characters/
    Avatar.ts
    AvatarLoader.ts
    AvatarMaterials.ts
    AvatarLighting.ts
    AvatarExpressions.ts
    AvatarGaze.ts
    AvatarLOD.ts
    AvatarDebug.ts

  shaders/
    anime/
      face.vert.glsl
      face.frag.glsl
      faceShadow.glsl
      hairHighlight.glsl
      outline.glsl
      toonRamp.glsl

  camera/
    GameplayCamera.ts
    InteractionCamera.ts
    PortraitCamera.ts
    CameraTransition.ts

  cinematics/
    ChristmasTreeMoment.ts
```

For every `avatar.json`, record the actual head axes, SDF encoding, colour palette, UV assumptions, gaze limits, expression mapping and camera framing measurements. Do not hardcode assumptions about the second character based on the first.

---

## Evidence and attribution boundaries

It is worth keeping four categories separate when implementing these findings:

| Category | What can reasonably be concluded |
|---|---|
| Published standards and engine source | Exact supported properties, channel conventions and renderer behaviour |
| Public technical-art talks and artist breakdowns | Documented production methods and authoring principles |
| Community implementations and fan analyses | Evidence that a technique can reproduce a visual characteristic, not proof that a particular game uses identical code |
| Numerical recommendations in this report | Practical initial values for this specific project, requiring artistic review and device testing |

For example, public community implementations explicitly demonstrate combinations of face-shadow maps, smoothed outline normals, hair-specific rendering and stencil eye treatments. Unity's own toon shader documentation likewise describes artistic control over outlines and hair MatCap treatment. These corroborate the usefulness of the techniques without establishing the exact proprietary rendering pipeline of any named commercial game. ([github.com](https://github.com/Teeinn0730/AnimeToonShader?utm_source=openai))

The relatively recent Blender face-shadow authoring tool provides particularly valuable documentation because it describes the complete relationship between artist-authored contours, numerical threshold generation, exported texture channels and runtime decoding. That is more useful to this project than attempting to infer proprietary parameter values from screenshots. ([github.com](https://github.com/xht8723/Anime-SDF-Gen))

Use these sources to understand the techniques. Do not distribute extracted characters, game textures, facial maps, shader dumps or proprietary sample assets. Draw new facial features and author the masks for the couple's own models.

---

## Final conclusion

The premium anime action-RPG face look is fundamentally a problem of **art-directed geometry, illustrated facial features and controlled lighting**, followed by expressive animation and flattering camera placement.

A conventional realistic head with a toon shader will generally remain a realistic head

 with flatter shading. A deliberately designed anime head, on the other hand, can look beautiful even with a relatively inexpensive mobile shader.

For **Giáng sinh của hai ta**, I would prioritize the investment in this exact order:

1. **Distinctive original faces** — recognizable silhouettes, flattering proportions and carefully designed profiles.
2. **Beautiful illustrated eyes** — custom irises, expressive upper lashes, layered highlights and subtle eyelid shadows.
3. **Controlled facial shading** — edited normals, warm skin shadows and an independently authored face-shadow threshold map.
4. **Expressive animation** — natural blinking, affectionate smiles, eye contact and subtle head movements.
5. **Sculpted hair** — deliberate clump silhouettes, painted gradients and controlled highlights.
6. **Flattering cameras** — especially a dedicated close-up camera for moments when the couple stands together.
7. **Additional rendering effects** — selective outlines, restrained rim lighting, bloom and environmental reflections.

Do not spend weeks implementing sophisticated screen-space shading before the first four items look right. The documented community implementations demonstrate that these rendering techniques can be developed independently and combined incrementally. ([github.com](https://github.com/xht8723/Anime-SDF-Gen))

### The final acceptance test

Before declaring either character finished, put both characters beneath the glowing Christmas tree on the actual target phones, in landscape fullscreen, and check the following:

- [ ] Both characters are immediately distinguishable without relying on clothing or hair colour.
- [ ] Their eyes remain readable at the normal gameplay camera distance.
- [ ] Their faces remain attractive from the front, three-quarter view and profile.
- [ ] Turning through 360° does not produce disturbing nose, cheek or forehead shadows.
- [ ] The tree's warm illumination complements their skin without turning it orange or washing out their eyes.
- [ ] Their smiles look convincing even with voice chat disabled.
- [ ] When standing opposite each other, their gaze actually meets.
- [ ] The close-up camera produces a screenshot that the couple would genuinely want to save.
- [ ] Both characters remain visually appealing with bloom and expensive optional effects disabled.
- [ ] The complete two-player scene maintains an acceptable sustained frame rate on the weaker phone.

**The most important artistic target is not fidelity to another game's rendering pipeline. It is making the two people playing this gift feel that the characters are beautiful, expressive versions of themselves.**

If the implementation can deliver a moment where the two characters stand together in falling snow, exchange a glance, smile naturally and are softly illuminated by the Christmas tree, that will contribute more to the experience than another layer of technically sophisticated shading.

## Cited URLs

