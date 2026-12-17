# Lane 22: Beautiful stylized-realistic real-time faces and silky hair physics on the web

> model gpt-6.3-astra xhigh · 90 web searches · 1523s · attempt 1

# Giáng sinh của hai ta — Beautiful real-time faces & silky hair

**Research lane 22/10 · December 17, 2026**  
**Target:** Three.js r187 · WebGL2 · TypeScript · Vite · two simultaneous playable characters · landscape mobile browsers

## Executive recommendation

Build the characters as **stylized-realistic 3D people with deliberately illustrated lighting**, rather than realistic humans with a cartoon shader applied afterward.

The visual target should combine the facial sophistication of contemporary romance games, the controlled shadows of high-quality anime games, and the softness of a professionally lit beauty portrait. Both characters should be original adults, designed independently of any recognizable person or existing game character.

For this particular Christmas village, I recommend:

| Component | Recommended solution |
|---|---|
| Face geometry | Carefully sculpted semi-realistic heads, real eyelids, modeled nose and lips |
| Facial shading | Artist-authored SDF-derived shadow map blended with soft normal lighting |
| Skin | Painted albedo, wrapped diffuse, localized gloss, inexpensive scattering approximation |
| Eyes | Modeled eyeballs, painted iris gradients, controlled catchlights, animated lids |
| Hair | Opaque sculpted hair masses underneath layered, textured hair cards |
| Hair shading | Two-lobe shifted Kajiya–Kay anisotropic highlights |
| Hair movement | VRM-compatible spring bones, fixed 60 Hz simulation |
| Clothing movement | Short spring-bone chains with body colliders and rotation limits |
| Environment interaction | Cool moonlight, warm Christmas-tree bounce, restrained rim lighting |
| Performance | Target 60 FPS, gracefully degrade to a stable 30 FPS |

**The highest-return investments are the facial sculpt, eyes, hair silhouette, and lighting.** Do not spend the mobile rendering budget on realistic pores, individual simulated hair strands, or full screen-space skin diffusion before those four elements look excellent.

The numerical design targets below are proposed production settings for this project, not universal beauty standards, measurements of celebrities, or claimed benchmarks from commercial games. They require validation on the couple's actual phones.

---

# Part I — Research findings

## 1. What modern character rendering actually does

Several primary production references are particularly relevant.

| Production or technology | Date | Relevant finding |
|---|---|---|
| *Love and Deepspace*, Infold Games, Unite Shanghai | October 24–27, 2025 | Context-dependent facial flushing, custom character rendering, skeletal cloth and lightweight rod constraints for mobile romance-game characters. ([lulop.com](https://lulop.com/en_EN/post/show/336088/inside-love-and-deepspace-info.html?utm_source=openai)) |
| *Love and Deepspace*, GDC | March 2026 | Mobile real-time global illumination developed around cinematic character presentation. ([developer.arm.com](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/finding-and-fixing-hidden-performance-problems-in-mobile-games-with-arm-performance-studio)) |
| WFS, GREE Tech Conference | October 17, 2025 | Authored anime hair highlights, controlled bangs visibility, character-specific shadows and perspective compensation. ([speakerdeck.com](https://speakerdeck.com/gree_tech/mo-fa-shao-nu-madokamagika-magia-exedra-noipnokiyarakutawomiao-kutameno3drutukukai-fa?utm_source=openai)) |
| *Hi-Fi RUSH*, Tango Gameworks, GDC | 2024 | Detailed, reproducible face-shadow threshold-map authoring using directional bakes, artist retouching and distance-field interpolation. ([media.gdcvault.com](https://media.gdcvault.com/gdc2024/Slides/GDC%2Bslide%2Bpresentations/Tanaka_Kosuke_3D_Toon_Rendering.pdf#page=128)) |
| *Genshin Impact*, miHoYo, GDC | July 2021 | Separate character and environment rendering strategies, dynamic facial lightmaps and artist-controlled shadows. ([tajourney.games](https://tajourney.games/wp-content/uploads/2023/02/2023021315023060.pdf#page=16)) |
| Epic MetaHuman | Current documentation, accessed December 2026 | Separate controls for skin, foundation, blush, eyeshadow, lipstick color, opacity and roughness. ([dev.epicgames.com](https://dev.epicgames.com/documentation/metahuman/makeup-material-tools?lang=en-US&utm_source=openai)) |
| Unity HDRP Hair | Current implementation, accessed December 2026 | Distinguishes approximate Kajiya–Kay shading from more expensive physical Marschner shading. ([github.com](https://github.com/Unity-Technologies/Graphics/blob/master/Packages/com.unity.render-pipelines.high-definition/Documentation~/HDRP-Features.md?plain=1&utm_source=openai)) |

The consistent production lesson is that **attractive character rendering is heavily art-directed**. Physically plausible lighting is useful, but uncontrolled physically based lighting can produce unpleasant eye sockets, oversized nose shadows, muddy skin and distracting specular highlights.

For this project, use physically based rendering for the village and selected clothing materials, but give faces, eyes and hair their own specialized lighting models.

## 2. Verified software and mobile-browser targets

| Technology | Verified version/date | Project implication |
|---|---|---|
| Three.js | r187 / `0.187.0`, October 30, 2026 | Pin this version, including matching addons. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187)) |
| Blender | 5.2 LTS, July 14, 2026 | Recommended production DCC version; supported through July 2028. ([blender.org](https://www.blender.org/press/blender-5-2-lts-release/?utm_source=openai)) |
| `@pixiv/three-vrm` | 3.6.1, December 1, 2026 | Includes support for spring-bone angular limits introduced in 3.6.0. Development dependencies target Three.js r186; smoke-test r187 integration. ([github.com](https://github.com/pixiv/three-vrm/releases)) |
| Safari on iPhone | Safari 27.3, December 14, 2026 | Current primary iOS test target. Also test an older iPhone running Safari 26.x. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/)) |
| Chrome for Android | 159.0.8154.107, December 15, 2026 | Current broad stable test target. Chrome 160.0.8195.60 entered early stable rollout on December 16. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/12/chrome-for-android-update_01932218289.html?amp=1&utm_source=openai)) |

Three.js `WebGLRenderer` requires WebGL2; WebGL1 support ended with r163. Safari has supported WebGL2 since Safari 15. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html))

**Important fullscreen qualification:** Do not depend on arbitrary-element fullscreen being available on iPhone. The WebKit issue remains documented, including an iOS 27 report. Provide an Add to Home Screen/Open as Web App path, alongside responsive landscape rendering. On Android, request fullscreen from an explicit user gesture. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?format=multiple&id=328773&utm_source=openai))

---

# Part II — Designing beautiful original faces

## 3. Establish a shared visual language

The two characters must appear to belong to the same world without looking like male and female variations of one identical head.

### Character A — Soft, luminous Douyin-inspired styling

- Soft oval or gently heart-shaped face.
- Refined but visible cheekbone structure.
- Smooth transition from forehead to a high, narrow nasal bridge.
- Rounded, subtly lifted nose tip.
- Large expressive almond eyes with a restrained upward outer corner.
- Soft lower-lid volume and illuminated aegyo-sal.
- Fine separated upper lashes.
- Peach-rose blush and gradient berry-pink glossy lips.
- Dark chocolate or chestnut hair with flowing face-framing locks.

### Character B — Refined K-idol-inspired styling

- Slightly longer mid-to-lower face.
- Defined mandibular edge without an excessively square jaw.
- Straight, prominent nasal dorsum.
- More defined nose root and slightly broader tip planes.
- Hooded almond-shaped eyes with elongated outer corners.
- Straighter brows and restrained warm-brown eye definition.
- Naturally tinted, satin-finish lips.
- Dark espresso hair, lifted roots and loose parted fringe.

Contemporary Douyin makeup demonstrations emphasize glowing skin, eye definition, aegyo-sal, separated lashes and softly graduated lips. These are useful references for **material placement and finish**, not for reproducing a particular face. ([youtube.com](https://www.youtube.com/watch?v=6Q1Tf7sUNzM&utm_source=openai))

Give each character a recognizable distinguishing feature: an asymmetric hair part, a particular eyebrow silhouette, a distinct smile, a small beauty mark, or a unique hair accessory.

## 4. Head proportions and landmark ratios

### 4.1 What the anatomical research supports

A 2017 three-dimensional photogrammetry study comparing 52 Korean pageant contestants and 41 young adult women reported the following group means for the contestant sample:

| Measurement | Mean | Derived proportion |
|---|---:|---:|
| Cheekbone-to-cheekbone width | 144.3 mm | 100% |
| Eye opening width | 31.1 mm | 21.6% of face width |
| Eye opening height | 11.6 mm | 37.3% of eye width |
| Inner eye-corner separation | 36.2 mm | 25.1% of face width |
| Nose width | 36.3 mm | 25.2% of face width |
| Mouth width | 45.5 mm | 31.5% of face width |
| Nasal protrusion | 14.7 mm | 40.5% of nose width |
| Upper/lower visible lip height | 7.1 / 10.3 mm | Approximately 0.69 |

Source: Jang et al., *Korean Journal of Orthodontics*, 2017, Table 4. The study itself found that the golden ratio did not describe the measured aesthetic proportions. ([synapse.koreamed.org](https://synapse.koreamed.org/upload/synapsedata/pdfdata/1123kjod/kjod-47-87.pdf#page=10))

A separate 3D scanning study of 30 Korean men and 30 Korean women reported mean nasofrontal angles of 142° and 147°, respectively. These are useful anatomical references rather than mandatory sculpting targets. ([pubmed.ncbi.nlm.nih.gov](https://pubmed.ncbi.nlm.nih.gov/17561054/?utm_source=openai))

**Do not build either head using a rigid golden-ratio mask.** Measurements vary between individuals, populations and artistic styles. More recent work also questions attempts to reduce facial attractiveness to one mathematical framework. ([pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC12007659/?utm_source=openai))

### 4.2 Proposed production ratios for these two characters

Use the following variables in Blender:

- `W` = greatest cheekbone width, excluding ears.
- `H` = crown-to-chin height, excluding hair.
- `F` = central hairline-to-chin height.
- `E` = horizontal eye opening, inner to outer corner.
- `L` = nose base to bottom of chin.

Measure the neutral expression in orthographic front and side views.

| Landmark | Character A | Character B |
|---|---:|---:|
| Head width `W/H` | 0.64–0.68 | 0.63–0.67 |
| Eye center from crown | 50–53% H | 49–52% H |
| Eye width `E/W` | 0.230–0.245 | 0.215–0.230 |
| Eye height / eye width | 0.40–0.46 | 0.31–0.37 |
| Inner eye-corner spacing | 0.96–1.08 E | 1.00–1.12 E |
| Visible iris diameter / eye width | 0.44–0.50 | 0.40–0.46 |
| Outer eye-corner elevation | 3–6° | 2–5° |
| Nose-base width | 0.225–0.245 W | 0.240–0.265 W |
| Nose projection / nose width | 0.40–0.48 | 0.43–0.51 |
| Mouth width | 0.31–0.34 W | 0.33–0.37 W |
| Upper / lower visible lip height | 0.68–0.82 | 0.65–0.78 |
| Nose base to closed-mouth seam | 32–36% L | 32–36% L |
| Mouth seam to chin bottom | 64–68% L | 64–68% L |
| Jaw-angle width / W | 0.76–0.82 | 0.81–0.88 |
| Nasofrontal angle | 143–150° | 137–145° |

These are **art-direction starting ranges**, deliberately giving the eyes slightly more prominence than realistic anatomical measurements while retaining adult facial structure.

For a practical initial blockout, try a 220 mm-high head with a 145 mm cheekbone width. Character A can begin with approximately 34 mm-wide eye openings, a 34 mm-wide nose and a 47 mm-wide mouth.

Keep body height roughly 7.2–7.8 head heights for a fashionable, semi-realistic adult silhouette. Avoid dramatically enlarging the cranium or shrinking the jaw if the intended style is elegant rather than chibi.

### 4.3 Profile and the E-line

The Ricketts E-line joins the most forward point of the nose tip to the most forward point of the soft-tissue chin. It is useful for checking the relationship between the nose, lips and chin.

A study published April 22, 2025, involving 2,961 participants demonstrated that lip position relative to this line varies with age and facial structure. It should not be treated as a universal attractiveness rule. ([pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC12015247/pdf/#page=1))

For these fictional designs, try the following neutral-profile starting positions, measured horizontally relative to that line:

| Profile measurement | Character A | Character B |
|---|---:|---:|
| Upper lip | −2 to +1 mm | −3 to 0 mm |
| Lower lip | −1 to +2 mm | −2 to +1 mm |

Negative means behind the line; positive means in front. These are artistic choices for a roughly life-sized head, not medical prescriptions.

Avoid three common failures:

1. Raising the bridge by pushing the entire nose forward, creating an oversized profile.
2. Making the chin so recessed that the mouth protrudes disproportionately.
3. Retracting the lips until the face looks sunken or expressionless.

### Blender landmark-checking script

Create empties named `NoseTip`, `ChinFront`, `UpperLip`, `LowerLip`, `Cheek.L` and `Cheek.R`. This assumes a neutral head facing Blender's negative Y direction, with Z upward and one Blender unit equal to one meter.

```python
import bpy

def p(name):
    return bpy.data.objects[name].matrix_world.translation.copy()

nose = p('NoseTip')
chin = p('ChinFront')

assert abs(chin.z - nose.z) > 1e-6

def e_line_mm(lip):
    t = (lip.z - nose.z) / (chin.z - nose.z)
    line_y = nose.y + t * (chin.y - nose.y)
    return (line_y - lip.y) * 1000

width = abs(p('Cheek.L').x - p('Cheek.R').x) * 1000

print(f'Face width: {width:.1f} mm')
for name in ['UpperLip', 'LowerLip']:
    print(f'{name} E-line: {e_line_mm(p(name)):+.1f} mm')
```

Use these measurements as consistency checks between sculpt iterations, not as a score for beauty. Blender's Python API exposes world transforms for this kind of measurement. ([docs.blender.org](https://docs.blender.org/api/current/bpy.types.Object.html?highlight=matrix_world&utm_source=openai))

---

## 5. Sculpting the face so it survives real-time lighting

### 5.1 Nose: build planes, not a triangular spike

The nose is one of the most important differences between an inexpensive-looking anime model and a convincing stylized-realistic character.

Build these forms explicitly:

1. **Nose root:** transition from the brow region into a shallow saddle between the eyes.
2. **Dorsum:** a narrow, softly flattened front plane.
3. **Sidewalls:** two transitional planes connecting the dorsum to the cheeks.
4. **Supratip:** a subtle change of curvature before the tip.
5. **Tip:** rounded central mass with two lightly defined lateral forms.
6. **Alae:** properly modeled nostril wings.
7. **Columella:** small central structure separating the nostrils.

The importance of the transition between a saddle-like nasal root and a rounded tip is also apparent in recent 3D nasal geometry research. ([pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC12490647/?utm_source=openai))

#### Recommended starting dimensions

For a 145 mm-wide face:

| Feature | Character A | Character B |
|---|---:|---:|
| Visible bridge front plane | 5–8 mm | 7–10 mm |
| Nose base width | 33–35 mm | 35–38 mm |
| Tip forward projection from nose base | 14–16 mm | 16–19 mm |
| Tip shape | Rounded, slightly lifted | Defined, straighter |

**The bridge must exist in the geometry.** A painted white line alone will not produce a convincing three-quarter view.

At the same time, avoid sharp creases along both sides of the bridge. A gentle plane change allows a narrow moving highlight while keeping the sides soft.

Use shallow nostril openings with subtle warm-brown ambient occlusion. Do not paint two permanently black circles on the underside of the nose.

### 5.2 Lips: model the volume around the mouth

The mouth should sit on a gently protruding muzzle volume, not directly on a flat front-facing surface.

Sculpt:

- A subtle central upper-lip tubercle.
- Two lateral upper-lip forms and a shallow Cupid's bow.
- A fuller lower lip with two soft masses.
- A recessed seam between the lips.
- Slightly recessed mouth corners.
- A shallow fold beneath the lower lip transitioning into the chin.

Use approximately 4–6 continuous deformation loops around the mouth and model the inner mouth sufficiently for speaking and smiling.

For the glossy gradient effect:

- Keep the outer lip boundary relatively close to the surrounding skin color.
- Increase saturation toward the central mouth seam.
- Make the lower lip slightly brighter than the upper lip.
- Place the strongest gloss mask on the central lower-lip surface.
- Let the actual highlight move with the viewer and light.

Never bake the only white lip reflection into the color texture. It will appear glued to the face.

### 5.3 Eyes: the most important close-up feature

Use actual curved eyeballs and eyelids, with enough geometry to close properly.

| Element | Recommended treatment |
|---|---|
| Sclera | Warm off-white, subtly darker near upper eyelid |
| Iris | Dark upper gradient, illuminated lower crescent |
| Limbal ring | Soft dark perimeter, not a perfectly black outline |
| Pupil | Deep brown-black with subtle variation |
| Catchlights | One main soft highlight, one smaller secondary reflection |
| Upper eyelid | Modeled thickness and curved lash line |
| Lower eyelid | Fine wet line and restrained pink coloration |
| Eyelashes | Small grouped tapered meshes or tightly cropped cards |
| Eyebrows | Textured geometry following eyebrow movement |

Epic's digital-human material workflow similarly treats eye reflections, iris appearance and eyelid contact shading as distinct controls. ([dev.epicgames.com](https://dev.epicgames.com/documentation/en-us/unreal-engine/photorealistic-character?application_version=4.27))

For Character A's aegyo-sal, create a narrow raised band immediately under the lower eyelid, approximately 2–4 mm high at life scale. Use a soft highlight on its upper-facing surface and a faint warm shadow underneath. It should become slightly more pronounced during smiling, rather than resembling a permanent dark eye bag.

For Character B's hooded eyes, overlap the upper-lid crease slightly with the overlying skin. Keep enough visible iris to communicate gaze direction. Do not simply squash an already modeled female eye vertically.

### 5.4 Expressions and animation

Blender Studio's character workflow recommends testing expressions early, before committing to final topology. Relative shape keys are designed for this kind of facial blending. ([studio.blender.org](https://studio.blender.org/training/stylized-character-workflow/5da05942e2e7bac4cc81bd5a/?utm_source=openai))

Minimum useful expression set:

```text
Blink_L       Blink_R
Smile_L       Smile_R
CheekRaise    BrowUp
BrowConcern   Squint
JawOpen       Mouth_A
Mouth_E       Mouth_O
```

Suggested animation timing:

- Blink interval: random 2.5–6 seconds.
- Blink close: 65–90 ms.
- Blink reopen: 100–150 ms.
- Eye movement: 80–150 ms.
- Following head turn: 250–450 ms.
- Smile transition: 300–600 ms.
- Voice-chat jaw movement: approximately 0–35% of the maximum opening, driven by a smoothed audio envelope.

A smile should move the cheeks and lower eyelids as well as the mouth corners.

**A particularly valuable romantic detail:** when both characters stop near each other, let their eyes briefly meet, followed by a small delayed smile and a subtle increase in cheek warmth.

---

# Part III — Face shading between cel and PBR

## 6. Recommended hybrid skin shader

Pure cel shading often loses nose and lip volume. Untuned PBR often introduces excessively realistic facial shadows and shiny, plastic-looking skin.

Use this combination instead:

```text
Painted skin and makeup
        ×
Soft normal-based diffuse lighting
        blended with
Artist-authored face shadow threshold
        +
Localized nose and lip specular
        +
Warm scattering approximation
        +
Restrained environmental rim light
```

VRM's MToon model demonstrates how controllable shadow transitions can interpolate between smooth lighting and sharp toon shading. NVIDIA's real-time skin work describes wrap lighting and separate diffuse/specular treatment as inexpensive scattering approximations. Three.js r187 also includes a fast subsurface-scattering example using a thickness map and modified Blinn–Phong lighting. ([vrm.dev](https://vrm.dev/en/api/material/make_custom_material/custom_mtoon/?utm_source=openai))

### 6.1 Texture layout

For the two characters, keep the source textures independently editable but bake the final runtime layers together.

| Texture | Recommended size | Channels |
|---|---:|---|
| `Face_BaseColor` | 1024² | RGB skin and static makeup, A optional flush mask |
| `Face_Control` | 512² | R right-light threshold, G left-light threshold, B nose gloss, A lip gloss |
| `Face_Normal` | 512², optional | Subtle tangent-space surface detail |
| `Eye_Atlas` | 256²–512² | Iris, sclera, pupil and limbal gradient |
| `Hair_Atlas` | 1024² | RGB strand coloration, A coverage |
| `Hair_Control` | 512² | R root-to-tip, G strand variation, B gloss, A edge/transmission mask |

Use `SRGBColorSpace` for color textures and `NoColorSpace` for thresholds, normal maps, roughness and other numerical masks. Three.js performs lighting calculations in Linear-sRGB. ([threejs.org](https://threejs.org/manual/pages/color-management.html?utm_source=openai))

Do not allow image optimizers to erase meaningful RGB data where a packed texture's alpha channel happens to be zero.

### 6.2 Makeup authoring layers

Keep these as separate layers in the source painting project:

| Layer | Suggested starting treatment |
|---|---|
| Base complexion | Mostly even, with gentle hue variation |
| Nose contour | Desaturated warm brown, 4–10% opacity |
| Cheek blush | Peach/rose, 8–18% opacity |
| Winter flush | Separate runtime mask, strongest on upper cheeks and ears |
| Eyeshadow | Rose-brown or muted taupe, 8–20% |
| Eyeliner | Dark brown, fine taper at the outer edge |
| Aegyo-sal shadow | Warm desaturated brown, 5–9% |
| Aegyo-sal highlight | Localized soft champagne highlight |
| Lip gradient | Berry/rose concentrated toward the inner lip |
| Gloss | Separate mask, not painted white reflection |

For Character B, reduce blush and lip saturation, retain subtle brow and eye definition, and give the center of the lips a restrained satin sheen.

If using a PBR fallback material, start with:

| Region | Roughness | Metalness |
|---|---:|---:|
| Cheeks | 0.55–0.68 | 0 |
| Forehead | 0.45–0.58 | 0 |
| Nose bridge | 0.35–0.46 | 0 |
| Nose tip | 0.30–0.40 | 0 |
| Glossy lips | 0.18–0.28 | 0 |
| Satin lips | 0.32–0.44 | 0 |

Epic's skin reference uses separate roughness, specularity, scattering and normal textures. The smaller packed scheme above preserves the most visually important distinctions without reproducing that expensive asset setup. ([dev.epicgames.com](https://dev.epicgames.com/documentation/en-us/unreal-engine/photorealistic-character?application_version=4.27))

## 7. SDF-derived facial shadows

### Why ordinary shadows fail

A conventional toon shader calculates a threshold from `dot(normal, lightDirection)`. On a detailed face, this can generate:

- A disproportionately large triangular nose shadow.
- Broken cheek-shadow contours.
- Heavy eye-socket shading.
- Shadows that change unpleasantly when the character smiles.

The *Hi-Fi RUSH* team documented exactly this problem. Their solution converts the angle between the light and head into a threshold, then compares that threshold with an artist-authored texture. They created 36 directional bakes at five-degree intervals and combined the retouched results using distance-field-like interpolation. ([media.gdcvault.com](https://media.gdcvault.com/gdc2024/Slides/GDC%2Bslide%2Bpresentations/Tanaka_Kosuke_3D_Toon_Rendering.pdf#page=128))

### Recommended implementation for this project

Use a simplified nine-angle authoring process for each direction:

```text
0°, 22.5°, 45°, 67.5°, 90°,
112.5°, 135°, 157.5°, 180°
```

1. Use the final head UV layout.
2. Bake or paint black-and-white facial shadow masks for each light angle.
3. Remove unwanted eye-socket shadows and simplify the nose shadow.
4. Ensure the shadow region advances consistently as the light moves backward.
5. Interpolate the masks using signed distance fields.
6. Store the resulting switching thresholds in a 512² texture.
7. Use separate R/G thresholds for opposite lighting directions, allowing asymmetry without mirrored face UVs.

An available open-source reference for generating the threshold texture is `akasaki1211/sdf_shadow_threshold_map`. It supports Python, adjustable gradient direction and intermediate image output. A Blender-facing example also demonstrates directional mask baking. ([github.com](https://github.com/akasaki1211/sdf_shadow_threshold_map/blob/main/README.md))

The final runtime texture is more precisely an **angle-threshold field generated using SDF interpolation**, not a 3D distance field requiring ray marching.

### Recommended blend

| Setting | Character A | Character B |
|---|---:|---:|
| Authored face-shadow contribution | 65% | 55% |
| Normal-based diffuse contribution | 35% | 45% |
| Threshold softness | 0.035–0.065 | 0.025–0.055 |
| Diffuse wrap | 0.35–0.45 | 0.25–0.38 |
| Shadow-side brightness floor | 0.62–0.72 | 0.56–0.68 |

The higher normal contribution on Character B helps retain the stronger jaw and nose planes.

## 8. Three.js r187 implementation

### 8.1 Preserve skinning and facial morph targets

Do not replace a skinned character's material with a custom vertex shader containing only `projectionMatrix * modelViewMatrix * position`. That will omit the character's skeletal deformation and expression morphs.

A practical r187 solution is to reuse `THREE.ShaderLib.phong.vertexShader` with custom fragment shading. Its vertex path already handles morph targets, morph normals, skinning, normal transformations and projected position. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderLib/meshphong.glsl.js))

Vite can import the custom GLSL source using `?raw`. ([vite.dev](https://vite.dev/guide/assets.html?utm_source=openai))

```ts
import * as THREE from 'three';
import faceFragment from './face.frag.glsl?raw';

export function makeFaceMaterial(
  base: THREE.Texture,
  control: THREE.Texture
) {
  base.colorSpace = THREE.SRGBColorSpace;
  control.colorSpace = THREE.NoColorSpace;

  // When manually assigning ordinary image textures to GLB UVs.
  base.flipY = false;
  control.flipY = false;

  base.needsUpdate = true;
  control.needsUpdate = true;

  return new THREE.ShaderMaterial({
    defines: { USE_UV: 1 },
    vertexShader: THREE.ShaderLib.phong.vertexShader,
    fragmentShader: faceFragment,
    uniforms: {
      uBase: { value: base },
      uControl: { value: control },
      uKeyVS: { value: new THREE.Vector3(0, 1, 1).normalize() },
      uSweep: { value: new THREE.Vector3(0, 1, 1) },
      uSdfMix: { value: 0.65 },
      uFlush: { value: 0 },
      uGloss: { value: 1 },
      uKeyColor: { value: new THREE.Color(1.0, 0.91, 0.82) }
    },
    transparent: false,
    depthWrite: true,
    lights: false,
    toneMapped: true
  });
}
```

For automatically imported GLB textures, `GLTFLoader` already sets `flipY = false`. Preserve the original GLB texture orientation when replacing materials. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

Create a separate set of facial uniforms for each avatar. The two characters can face opposite directions at the same time.

### 8.2 Calculate the light direction in head space

Export an empty named `FaceFrame` parented to the head bone. Orient it so that its local positive Z points through the character's nose and positive Y points upward in Three.js.

This avoids assumptions about Blender armature bone rolls.

```ts
const invHead = new THREE.Quaternion();
const localLight = new THREE.Vector3();
const lightVS = new THREE.Vector3();

function updateFaceLight(
  material: THREE.ShaderMaterial,
  faceFrame: THREE.Object3D,
  camera: THREE.Camera,
  lightWorld: THREE.Vector3 // unit vector toward light
) {
  faceFrame.getWorldQuaternion(invHead).invert();
  localLight.copy(lightWorld).normalize().applyQuaternion(invHead);

  const { x, z } = localLight;
  const horizontal = Math.hypot(x, z);

  const angle = horizontal > 1e-5
    ? Math.atan2(Math.abs(x), z) / Math.PI
    : 0;

  const side = THREE.MathUtils.smoothstep(x, -0.06, 0.06);
  const validity = THREE.MathUtils.smoothstep(horizontal, 0.08, 0.30);

  material.uniforms.uSweep.value.set(angle, side, validity);
  material.uniforms.uKeyVS.value.copy(
    lightVS.copy(lightWorld).transformDirection(camera.matrixWorldInverse)
  );
}
```

Call this after animation and camera transforms have been updated. The `validity` term prevents rapid flipping when light comes almost directly from above.

For a Three.js directional light, the direction **toward** the light is its world position minus its target's world position, normalized.

### 8.3 Example face fragment shader

The following is a lightweight original starting shader, not a reproduction of a proprietary game's shader.

```glsl
// face.frag.glsl
uniform sampler2D uBase;
uniform sampler2D uControl;
uniform vec3 uKeyVS;
uniform vec3 uKeyColor;
uniform vec3 uSweep; // angle, side, horizontal validity
uniform float uSdfMix;
uniform float uFlush;
uniform float uGloss;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vec4 skin = texture2D(uBase, vUv);
    vec4 ctrl = texture2D(uControl, vUv);

    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPosition);
    vec3 L = normalize(uKeyVS);

    float nl = dot(N, L);
    float wrap = clamp((nl + 0.38) / 1.38, 0.0, 1.0);

    // Two authored shadow-threshold directions.
    float threshold = mix(ctrl.g, ctrl.r, uSweep.y);
    float w = max(0.042, fwidth(threshold));
    float sdfLit = smoothstep(-w, w, threshold - uSweep.x);

    float lit = mix(wrap, sdfLit, uSdfMix * uSweep.z);

    // Optional artist-painted winter blush in base alpha.
    vec3 base = skin.rgb * mix(
        vec3(1.0), vec3(1.11, 0.84, 0.85),
        clamp(uFlush * skin.a, 0.0, 1.0)
    );

    vec3 shadowTint = vec3(0.67, 0.58, 0.65);
    vec3 diffuse = base * mix(shadowTint, uKeyColor, lit);

    // Very inexpensive warm light-terminator approximation.
    float softScatter = 4.0 * wrap * (1.0 - wrap);
    diffuse += base * vec3(0.075, 0.020, 0.012) * softScatter;

    vec3 hv = L + V;
    vec3 H = hv * inversesqrt(max(dot(hv, hv), 1e-5));
    float nh = max(dot(N, H), 0.0);

    float spec = 0.018 * pow(nh, 22.0);
    spec += ctrl.b * 0.10 * pow(nh, 72.0);
    spec += ctrl.a * 0.23 * pow(nh, 105.0);
    spec *= smoothstep(-0.15, 0.35, nl) * uGloss;

    vec3 result = diffuse + uKeyColor * spec;
    gl_FragColor = vec4(result, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
```

**Important limitations:** This is a single-key-light artistic shader. It deliberately does not calculate the full scene light list, receive conventional shadow maps, or perform real subsurface transport. Add a controlled environmental occlusion multiplier and matching scene fog if necessary. The starting constants are for normalized artistic lighting, not physically calibrated light intensities.

### 8.4 Normal editing in Blender

For faces, use a smooth proxy to soften cheek and forehead normals while preserving real geometry normals around the lips, eyelids and nasal tip.

Workflow:

1. Duplicate the finished head.
2. Smooth the duplicate into a simplified facial envelope.
3. Name it `FaceNormalProxy`.
4. Create a vertex group named `SoftFace` on the actual head.
5. Paint high weights on cheeks, forehead and broad temple regions.
6. Keep the nose, lips and eyelids near zero weight.
7. Transfer custom corner normals using nearest-face interpolation.

Blender's Data Transfer modifier supports this type of custom-normal transfer and vertex-group control. ([docs.blender.org](https://docs.blender.org/manual/sl/5.2/modeling/modifiers/modify/data_transfer.html?utm_source=openai))

```python
import bpy

head = bpy.data.objects['Head']
proxy = bpy.data.objects['FaceNormalProxy']

m = head.modifiers.new('Soft beauty normals', 'DATA_TRANSFER')
m.object = proxy
m.use_loop_data = True
m.data_types_loops = {'CUSTOM_NORMAL'}
m.loop_mapping = 'POLYINTERP_NEAREST'
m.mix_mode = 'REPLACE'
m.mix_factor = 0.65
m.vertex_group = 'SoftFace'
```

Bake or apply the normal-editing workflow on a controlled export mesh before final shape-key creation, then verify the exported normals and expressions together.

**Do not transfer spherical normals over the entire face.** Doing so removes the moving highlights that make the nose and lips look dimensional.

---

# Part IV — Silky real-time hair

## 9. Hair architecture: opaque mass plus layered cards

Modern high-end strand renderers require substantial dedicated rendering and simulation infrastructure. MachineGames' SIGGRAPH 2025 presentation on strand hair illustrates the specialized pipeline required even for a high-performance native game. ([realtimerendering.com](https://www.realtimerendering.com/advances/s2025/index.html?utm_source=openai))

For a two-player WebGL2 Christmas gift, use a **hybrid sculpted-and-card hairstyle**.

Epic's current hair-card documentation divides hair into core, middle, upper, flyaway and short-hair groups, assigning more geometry to the visible silhouette. This is an excellent framework to adapt. ([dev.epicgames.com](https://dev.epicgames.com/documentation/metahuman/hair-card-generator-in-dataflow-in-unreal-engine))

### 9.1 Recommended layers

| Layer | Function | Character A | Character B |
|---|---|---:|---:|
| Scalp cap | Prevents visible bald gaps | 1 mesh | 1 mesh |
| Opaque main masses | Establish volume and silhouette | 12–20 locks | 10–16 locks |
| Mid-layer cards | Add directional flow and separation | 16–28 | 12–20 |
| Outer beauty cards | Visible ribbon-like highlights | 12–20 | 8–16 |
| Face-framing locks | Important for close-ups and movement | 4–8 | 4–8 |
| Flyaways | Break perfect outline | 8–16 | 5–10 |

These are suggested starting counts for the middle/high quality tiers, not mandatory mesh counts. Merge compatible cards into one skinned mesh per material.

### 9.2 Shape and root volume

For long hair:

- Raise the crown approximately 15–28 mm above the scalp.
- Use 8–18 mm of volume around the temples.
- Give the back hair a continuous underlying volume.
- Create broad S-shaped flows rather than straight vertical sheets.
- Separate a few important front locks from the back mass.
- Taper the ends gradually and vary their lengths.

For shorter parted hair:

- Raise the front roots 15–25 mm.
- Establish an obvious hair part rather than radial spikes.
- Use two or three dominant fringe directions.
- Maintain a recognizable silhouette at the forehead, temples and nape.
- Keep the sides less voluminous than the crown.

The hairstyle should still look attractive in a completely black silhouette, from the back as well as the front. The third-person camera will spend considerable time looking at the back of the characters.

### 9.3 Blender hair-card workflow

Use curves for authoring and ordinary skinned triangle meshes for runtime.

```text
Guide curves
    ↓
Resample Curve
    ↓
Spline Parameter → taper profile
    ↓
Set Curve Radius / Set Curve Tilt
    ↓
Curve to Mesh with an open ribbon profile
    ↓
Store UV and root-to-tip attributes
    ↓
Convert to mesh
    ↓
Weight paint + Armature modifier
    ↓
Export GLB
```

Blender's Curve to Mesh and Set Curve Radius nodes provide the core operations needed to build this procedural ribbon workflow. ([docs.blender.org](https://docs.blender.org/manual/en/5.2/modeling/geometry_nodes/curve/write/set_curve_radius.html?utm_source=openai))

Suggested mesh construction:

| Card type | Length segments | Vertices across width |
|---|---:|---:|
| Large sculpted lock | 8–14 | 4–6 |
| Long visible outer card | 6–10 | 3–4 |
| Short fringe card | 4–7 | 2–3 |
| Flyaway | 4–8 | 2 |

Bend the cards slightly across their widths. A completely flat sheet is easily exposed during camera rotation.

Use a consistent UV convention:

- U runs across the card.
- Positive V runs from root to tip in the exported glTF UV coordinates.
- Each atlas strip shares that orientation.
- Do not rotate random atlas islands by 90° to save space.

This UV convention supplies the strand direction needed by anisotropic shading.

### 9.4 Hair textures

Prepare an atlas containing approximately 8–12 different strand-group textures:

- Dense broad clumps.
- Medium split clumps.
- Fine separated ends.
- Graduated fringe.
- Sparse outer locks.
- A few individual flyaways.

Epic's character-rendering documentation describes the use of diffuse, alpha, root, depth and per-strand variation textures. The proposed two-atlas layout combines the important controls for mobile. ([dev.epicgames.com](https://dev.epicgames.com/documentation/en-us/unreal-engine/photorealistic-character?application_version=4.27&utm_source=openai))

For dark hair,

 avoid a completely black diffuse texture. The distinction between deep brown-black, cool blue-black and warm chocolate-black will be especially important under the Christmas lights.

Suggested starting palette, expressed in sRGB:

| Region | Female — deep espresso | Male — midnight black |
|---|---|---|
| Deep roots | `#191319` | `#10131B` |
| Main body | `#302127` | `#20232D` |
| Illuminated strands | `#50363A` | `#393C48` |
| Warm secondary reflection | `#95665B` | `#70616A` |
| Cool reflection tint | `#9894AE` | `#899BBC` |

These are art-direction starting points, not values to paint uniformly across the whole texture. In particular, the bright reflection colors should normally be produced by lighting, not permanently embedded in the diffuse map.

**Proposed texture packing:**

| Texture | Channel | Meaning |
|---|---|---|
| `hair_base.ktx2` | RGB | Strand-group color, sRGB |
| | A | Strand coverage |
| `hair_control.ktx2` | R | Normalized distance from root to tip |
| | G | Highlight position variation, neutral = 0.5 |
| | B | Local occlusion/visibility, white = unoccluded |
| | A | Specular strength |

On the standard mobile tier, use a 1024² base atlas and a 512² control atlas. Use 2048² for the base atlas only if the difference is demonstrably visible in the actual close-up camera.

Use `SRGBColorSpace` for the base atlas and `NoColorSpace` for the control atlas. Three.js performs lighting in Linear-sRGB; treating control data as sRGB will distort the hand-painted masks. ([threejs.org](https://threejs.org/manual/pages/color-management.html?utm_source=openai))

### 9.5 Preserve alpha coverage in mipmaps

This is one of the most important details for making hair look expensive on a phone.

A beautiful fringe can look perfect in Blender and disappear almost entirely when viewed from several meters away in the game. Ordinary mipmap averaging reduces the number of pixels passing the alpha cutoff.

Ignacio Castaño revisited this problem in **February 2026**, discussing how alpha-coverage scale factors can be precomputed for different mip levels. ([ludicon.com](https://www.ludicon.com/castano/blog/2026/02/runtime-mipmap-generation/?utm_source=openai))

Recommended texture-processing workflow:

1. Author strand opacity at 2048² or 4096².
2. Dilate the hair RGB color into the transparent areas by 8–16 source texels.
3. Generate mipmaps offline.
4. For each mip level, calculate the fraction of pixels that pass the intended cutoff.
5. Rescale that mip's alpha until its coverage approximately matches the original.
6. Compress the resulting mip chain into KTX2.
7. Test the compressed file, not just the uncompressed master.

For each mip, the quantity you are trying to preserve is approximately:

```text
coverage = count(alpha >= cutoff) / texelCount
```

Start at `cutoff = 0.42`. Expect to adjust between `0.32` and `0.55` depending on the atlas.

Do not regenerate ordinary mipmaps in the browser if you have already prepared coverage-preserving ones.

Use UASTC + Zstandard for the most visually sensitive alpha atlas if ordinary ETC1S compression breaks thin strand shapes. Three.js's `KTX2Loader` selects a supported target compression format after inspecting the renderer. ([github.khronos.org](https://github.khronos.org/KTX-Specification/ktxspec.v2.html?utm_source=openai))

```ts
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

const ktx2 = new KTX2Loader()
  .setTranscoderPath('/basis/')
  .detectSupport(renderer);

const gltfLoader = new GLTFLoader().setKTX2Loader(ktx2);

const [hairBase, hairControl] = await Promise.all([
  ktx2.loadAsync('/characters/shared/hair_base.ktx2'),
  ktx2.loadAsync('/characters/shared/hair_control.ktx2'),
]);

hairBase.colorSpace = THREE.SRGBColorSpace;
hairControl.colorSpace = THREE.NoColorSpace;

for (const tex of [hairBase, hairControl]) {
  tex.flipY = false;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(
    4, renderer.capabilities.getMaxAnisotropy()
  );
}
```

Copy the version-matched Basis transcoder files from Three.js into Vite's `public/basis/` directory. The `flipY` setting follows the convention used by `GLTFLoader` in r187. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

Texture filtering anisotropy here is **different from anisotropic hair lighting**. One improves texture sampling at oblique angles; the other models the directional reflection of fibers.

### 9.6 Alpha rendering: recommended mobile solution

For this game, I would use three layers:

| Hair component | Rendering approach |
|---|---|
| Scalp and large sculpted clumps | Fully opaque |
| Main hair cards | Alpha test, depth writing enabled |
| Fine silhouette strands | Alpha test; optionally alpha-to-coverage on supported configurations |

Basic material configuration:

```ts
const hairMaterial = new THREE.MeshStandardMaterial({
  map: hairBase,
  color: 0xffffff,
  metalness: 0,
  roughness: 0.52,
  side: THREE.DoubleSide,
  transparent: false,
  alphaTest: 0.42,
  depthTest: true,
  depthWrite: true,
});
```

Avoid `transparent: true` as the default for the entire hairstyle. Overlapping transparent sheets introduce sorting problems, particularly during head rotation and when the camera passes behind the couple.

Three.js also supports `alphaHash` and `alphaToCoverage`. Alpha hashing introduces noise, which is much more acceptable with temporal accumulation. Alpha-to-coverage requires multisampling. ([threejs.org](https://threejs.org/docs/pages/Material.html))

**Important for this project's bloom pipeline:** setting `antialias: true` on `WebGLRenderer` does not automatically make the offscreen scene render target used by `EffectComposer` multisampled. A `RenderTarget` defaults to zero samples, and the composer manages its own buffers. ([threejs.org](https://threejs.org/docs/pages/RenderTarget.html))

Possible high-quality configuration:

```ts
const target = new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType,
  depthBuffer: true,
  stencilBuffer: false,
  samples: 4,
});

const composer = new EffectComposer(renderer, target);

hairMaterial.alphaToCoverage = true;
```

Only use this after verifying multisampled HDR target support, framebuffer completeness, actual sample counts and performance on the target devices. The composer clones the supplied target, so this example can consume appreciable mobile bandwidth and memory.

My production preference would be:

- **Low:** alpha test + coverage-preserving mipmaps.
- **Medium:** alpha test + coverage-preserving mipmaps + inexpensive final antialiasing.
- **High:** evaluate 2× or 4× MSAA on the scene pass, with subsequent bloom passes remaining single-sampled where practical.

Arm's **August 14, 2026** mobile performance guidance specifically discusses overdraw from both blending and cutout shaders. Alpha testing is useful for correctness here, but it is not free. ([developer.arm.com](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/finding-and-fixing-hidden-performance-problems-in-mobile-games-with-arm-performance-studio))

Trim card geometry to follow the visible hair silhouette. A huge rectangular card containing 80% transparent pixels is a poor mobile asset even if its triangle count is tiny.

---

## 10. Silky hair shading: Kajiya–Kay and Marschner-lite

### 10.1 Why ordinary PBR hair looks wrong

A typical isotropic PBR material creates a reflection associated primarily with the surface normal. Applied to hair cards, that often produces shiny plastic ribbons.

Real hair has a preferred fiber direction. A visually convincing hairstyle needs a highlight that travels **across the locks**, changes with the viewing angle and breaks into slightly different bands between neighboring strands.

Three foundational techniques remain useful:

| Model | Main idea | Suitability here |
|---|---|---|
| Kajiya–Kay, 1989 | Fiber-direction-based specular reflection | Excellent low-cost starting point |
| Marschner et al., 2003 | Multiple scattering paths through individual fibers | Physically informative, too expensive in full form |
| Scheuermann, SIGGRAPH 2004 | Two shifted anisotropic highlights on polygon patches | Excellent practical inspiration |

Marschner's measured fiber model explains multiple highlights and differences caused by absorption and internal reflection. Scheuermann's real-time approach approximates that appearance using shifted strand tangents and a small number of texture controls. ([cs.cornell.edu](https://www.cs.cornell.edu/~srm/research/hair.html?utm_source=openai))

Although the underlying papers are older, the visual cues are still relevant. The modern part of our implementation is how efficiently we integrate them into a compressed, skinned, mobile WebGL2 asset.

### 10.2 What to approximate from Marschner

The three important scattering paths are:

- **R:** surface reflection. Relatively neutral, crisp, bright.
- **TT:** transmission through the fiber. Particularly visible when backlit.
- **TRT:** transmitted light reflected internally before exiting. More strongly tinted by hair color.

These are distinct physical paths in the original model. ([graphics.ucsd.edu](https://graphics.ucsd.edu/~henrik/papers/hair/hair.pdf?utm_source=openai#page=1))

For this project, approximate them as:

```text
hairColor =
    soft diffuse lighting
  + bright narrow anisotropic reflection
  + wider tinted anisotropic reflection
  + subtle backlight transmission
```

This is a **Marschner-inspired artistic approximation**, not a physically accurate implementation of Marschner scattering.

### 10.3 Starting hair shader parameters

| Control | Female long silky hair | Male short layered hair |
|---|---:|---:|
| Primary specular exponent | 80–120 | 55–90 |
| Secondary exponent | 20–36 | 16–30 |
| Primary tangent shift | +0.06 to +0.12 | +0.04 to +0.09 |
| Secondary tangent shift | −0.10 to −0.20 | −0.08 to −0.16 |
| Primary reflection weight | 0.18–0.32 | 0.14–0.25 |
| Secondary reflection weight | 0.08–0.18 | 0.06–0.14 |
| Highlight variation | ±0.025–0.055 | ±0.03–0.07 |
| Root highlight multiplier | 0.25–0.45 | 0.30–0.50 |
| Backlight contribution | 0.04–0.12 | 0.03–0.08 |

These values are proposed shader-specific presets, not published measurements from a commercial game.

The female hairstyle should have more continuous reflection bands, while the male hairstyle can have shorter, broken highlights across the textured layers.

### 10.4 Implementing the directional highlight

Let:

- `S` be the normalized strand direction from root to tip.
- `N` be the hair-card normal.
- `L` be the direction toward the light.
- `V` be the direction toward the camera.
- `H` be the normalized half vector between light and view.

The core expression is:

```glsl
float strandSpecular(vec3 S, vec3 H, float exponent) {
    float d = clamp(dot(S, H), -1.0, 1.0);
    float sinSquared = max(0.0, 1.0 - d * d);
    return pow(sinSquared, exponent * 0.5);
}
```

Unlike an ordinary Blinn–Phong highlight, this becomes strongest when the half-vector is perpendicular to the fiber direction.

Shift the direction slightly toward or away from the surface normal to produce the two reflection bands:

```glsl
vec3 shiftedStrand(vec3 S, vec3 N, float amount) {
    return normalize(S + amount * N);
}
```

Scheuermann describes this type of tangent perturbation and texture-driven variation in the original presentation. ([history.siggraph.org](https://history.siggraph.org/wp-content/uploads/2022/12/2004-Talks-Scheuermann_Practical-Real-Time-Hair-Rendering-and-Shading.pdf?utm_source=openai#page=1))

### 10.5 Three.js r187 implementation

In Three.js, the tangent attribute normally corresponds to the U direction of the UV parameterization. With the proposed root-to-tip V convention, the strand direction is the **bitangent**.

The r187 normal shader constructs that direction using the cross product and tangent handedness. Its skinning shader transforms both normals and tangents when `USE_TANGENT` is enabled. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/normal_vertex.glsl.js))

Do not simply pass the original, unskinned object-space tangent into the fragment shader. The highlights would detach from the animated hairstyle.

Below is a compact reference material for skinned hair cards using Three.js shader chunks. It assumes a perspective camera, a directional key light and exported tangents. It intentionally omits real-time shadow sampling, fog and morph-target support on the hair cards; those can be added separately if needed.

**`hair.vert.glsl`**

```glsl
#include <common>
#include <normal_pars_vertex>
#include <skinning_pars_vertex>

varying vec2 vHairUV;
varying vec3 vHairView;

void main() {
    vHairUV = uv;

    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <normal_vertex>

    #include <begin_vertex>
    #include <skinning_vertex>
    #include <project_vertex>

    vHairView = -mvPosition.xyz;
}
```

**`hair.frag.glsl`**

```glsl
#include <common>
#include <normal_pars_fragment>

uniform sampler2D uBase;
uniform sampler2D uControl;

uniform vec3 uKeyView;
uniform vec3 uKeyColor;
uniform vec3 uFillColor;
uniform vec3 uSecondaryTint;
uniform vec3 uHairTint;

uniform float uCutoff;
uniform float uPrimary;
uniform float uSecondary;

varying vec2 vHairUV;
varying vec3 vHairView;

float strandSpec(vec3 S, vec3 H, float e) {
    float d = clamp(dot(S, H), -1.0, 1.0);
    float p = max(0.0, 1.0 - d * d);
    return pow(p, e * 0.5);
}

void main() {
    vec4 base = texture2D(uBase, vHairUV);
    vec4 ctrl = texture2D(uControl, vHairUV);

    if (base.a < uCutoff) discard;

    vec3 V = normalize(vHairView);
    vec3 L = normalize(uKeyView);
    vec3 hv = L + V;
    vec3 H = hv * inversesqrt(max(dot(hv, hv), 1e-6));

    vec3 originalN = normalize(vNormal);
    vec3 N = gl_FrontFacing ? originalN : -originalN;

    // V direction in tangent space = strand axis.
    vec3 S = normalize(vBitangent);
    S = normalize(S - originalN * dot(S, originalN));

    float rootToTip = ctrl.r;
    float noiseShift = (ctrl.g - 0.5) * 0.085;
    float visibility = mix(0.42, 1.0, ctrl.b);
    float glossMask = ctrl.a;

    vec3 S1 = normalize(S + originalN * (0.085 + noiseShift));
    vec3 S2 = normalize(S + originalN * (-0.145 + noiseShift));

    float spec1 = strandSpec(S1, H, 96.0);
    float spec2 = strandSpec(S2, H, 26.0);

    float nl = dot(N, L);
    float diffuse = clamp((nl + 0.40) / 1.40, 0.0, 1.0);
    float lightGate = smoothstep(-0.15, 0.35, nl);
    float halfGate = smoothstep(0.0, 0.12, dot(hv, hv));

    float rootMask = mix(
        0.35, 1.0, smoothstep(0.0, 0.42, rootToTip)
    );

    vec3 albedo = base.rgb * uHairTint;
    vec3 color = albedo * (uFillColor + uKeyColor * diffuse);

    vec3 reflection =
          uKeyColor * spec1 * uPrimary
        + uSecondaryTint * uKeyColor * spec2 * uSecondary;

    color += reflection * rootMask * glossMask
             * lightGate * halfGate;

    float rim = 1.0 - clamp(dot(N, V), 0.0, 1.0);
    float back = max(0.0, dot(-L, V));

    color += uSecondaryTint * uKeyColor
             * rim * rim * back * 0.075;

    color *= visibility;

    gl_FragColor = vec4(color, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
```

**`createHairMaterial.ts`**

```ts
import * as THREE from 'three';
import vertexShader from './hair.vert.glsl?raw';
import fragmentShader from './hair.frag.glsl?raw';

export function createHairMaterial(
  base: THREE.Texture,
  control: THREE.Texture,
) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: { USE_TANGENT: 1 },
    side: THREE.DoubleSide,
    transparent: false,
    depthWrite: true,
    depthTest: true,
    uniforms: {
      uBase: { value: base },
      uControl: { value: control },
      uKeyView: { value: new THREE.Vector3(0.4, 0.8, 0.6) },
      uKeyColor: { value: new THREE.Color(1.0, 0.86, 0.72) },
      uFillColor: { value: new THREE.Color(0.4, 0.45, 0.6) },
      uSecondaryTint: { value: new THREE.Color('#bb8271') },
      uHairTint: { value: new THREE.Color(0xffffff) },
      uCutoff: { value: 0.42 },
      uPrimary: { value: 0.24 },
      uSecondary: { value: 0.12 },
    },
  });
}
```

Vite supports importing shader source as strings with `?raw`; no special GLSL loader is required for this approach. ([vite.dev](https://vite.dev/guide/assets.html))

Update the key direction after updating the camera's world matrix:

```ts
const sunWorld = new THREE.Vector3();
const targetWorld = new THREE.Vector3();

function updateHairLight(
  material: THREE.ShaderMaterial,
  light: THREE.DirectionalLight,
  camera: THREE.Camera,
) {
  light.getWorldPosition(sunWorld);
  light.target.getWorldPosition(targetWorld);

  material.uniforms.uKeyView.value
    .subVectors(sunWorld, targetWorld)
    .normalize()
    .transformDirection(camera.matrixWorldInverse);
}
```

The material uses a manually supplied, artist-controlled light color and intensity. Synchronize those uniforms with the village's character-lighting system rather than expecting `ShaderMaterial` to automatically evaluate scene lights.

**r187-specific cautions:**

- Verify that `geometry.getAttribute('tangent')` exists on every card mesh.
- The renderer ordinarily enables vertex tangents for normal-mapped or anisotropic materials. This custom shader requests the tangent define explicitly.
- The `SkinnedMesh` object determines skinning support; do not rely on obsolete `material.skinning = true` examples.
- The code uses r187 shader chunks. Pin Three.js and regression-test shader compilation before upgrading.
- This example is the hard-cutout variant. An alpha-to-coverage variant must output fractional coverage instead of always writing alpha 1.
- Disable card shadow casting initially. If enabled, implement a matching alpha-tested depth/shadow material so invisible rectangular cards do not cast shadows.

These details follow the actual r187 renderer and shader sources rather than generic examples from older Three.js revisions. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/webgl/WebGLPrograms.js))

### 10.6 Cheaper and easier alternative: built-in anisotropy

If the custom shader is too much implementation risk for the Christmas deadline, use `MeshPhysicalMaterial.anisotropy` for the hero hair and compare it visually against the custom implementation.

```ts
const hair = new THREE.MeshPhysicalMaterial({
  map: hairBase,
  metalness: 0,
  roughness: 0.43,
  anisotropy: 0.75,
  anisotropyRotation: 0,
  side: THREE.DoubleSide,
  alphaTest: 0.42,
  transparent: false,
  depthWrite: true,
});
```

The r187 anisotropy shader increases roughness along the selected tangent axis. For the proposed card layout, begin with the broader roughness across the hair, along U, and compare against a `Math.PI / 2` rotation using a rotating light. The visual result depends on how the cards and tangents were authored. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/lights_physical_fragment.glsl.js))

Three.js's physical material supports a directional anisotropy map, using RG for tangent-space direction and B for strength. It is more expensive per pixel than simpler materials and benefits from environment lighting. ([threejs.org](https://threejs.org/docs/pages/MeshPhysicalMaterial.html))

This is a good implementation fallback, not necessarily the cheapest GPU option. It will not automatically give you the separately shifted, artist-controlled secondary reflection of the custom shader.

### 10.7 The most important visual trick: continuous highlights

Even a mathematically correct shader can produce a cheap hairstyle if every neighboring card reflects light independently.

In Blender:

1. Create a smooth low-resolution proxy volume encompassing the hairstyle.
2. Shape it to follow the intended crown and major locks.
3. Add **Data Transfer** to selected outer cards.
4. Transfer custom corner normals from the proxy.
5. Use nearest-face interpolation.
6. Blend the transferred normals at approximately 40–75%, depending on the section.
7. Keep the tips and some flyaways closer to their original normals.
8. Apply the transfer before final tangent generation and export.

Blender's Data Transfer modifier supports transferring custom normals and interpolating data from nearby source faces. ([docs.blender.org](https://docs.blender.org/manual/en/5.0/modeling/modifiers/modify/data_transfer.html?utm_source=openai))

The result should be an organized highlight band flowing across several locks, with enough variation to retain individual strand groups.

This is especially valuable in the back view, which will occupy much of the player's time in a third-person village.

---

## 11. Hair physics: the mobile approach I recommend

### 11.1 Simulate locks, not individual hairs

Use ordinary skeletal skinning controlled by small chains of secondary-motion bones.

```text
Head
├── Crown volume             [rigid]
├── Fringe_L_01
│   └── Fringe_L_02
│       └── Fringe_L_End
├── Fringe_R_01
│   └── Fringe_R_02
│       └── Fringe_R_End
├── Side_L_01
│   └── Side_L_02
│       └── Side_L_03
│           └── Side_L_End
├── Side_R_01 ...
├── Back_L_01 ...
├── Back_C_01 ...
└── Back_R_01 ...
```

Many cards should share a single chain. For example, an entire group of 5–12 neighboring cards can be weighted to the same three or four moving bones.

The important distinction is:

- **Visual strand count:** high.
- **Simulated strand count:** low.
- **Geometry deformation:** performed on the GPU through skinning.
- **Physics integration:** performed on the CPU for a few dozen joints.

This is much more appropriate for two characters, bloom, networking and voice chat than a strand-level simulation.

### 11.2 Use VRM 1.0 spring bones as the reference behavior

The `VRMC_springBone` specification describes a simple Verlet-style simulation with:

- Previous and current tail positions.
- Inertial movement.
- A tendency to return to the rest orientation.
- External gravity.
- Fixed segment length.
- Sphere and capsule collisions.
- Optional simulation relative to a center node.

Its intended uses explicitly include hair and costumes. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md?plain=1&utm_source=openai))

An especially relevant recent development: **three-vrm 3.6.0, released November 24, 2026**, added support for the `VRMC_springBone_limit` extension. The subsequent **3.6.1 release, December 1, 2026**, is the version I would evaluate for this project. ([github.com](https://github.com/pixiv/three-vrm/releases))

The completed limit specification provides three useful constraint types:

| Limit | Useful for |
|---|---|
| Cone | Hair locks, ribbons, tassels |
| Hinge | A coat flap that should primarily move forward/backward |
| Spherical with different pitch/yaw | Bangs, side locks and garment panels needing direction-specific limits |

Angles in the extension are expressed in radians. The specification also discusses applying angular constraints after inertia and collision resolution. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_springBone_limit-1.0/README.md))

**Recommendation:** the characters do not have to be distributed as complete VRM avatars. A custom GLB armature with manually configured spring joints is a reasonable choice if you already have a working GLB animation pipeline and custom face materials.

```bash
npm install --save-exact three@0.187.0 \
  @pixiv/three-vrm-springbone@3.6.1
```

The standalone spring-bone package declares compatibility with Three.js versions from r137 onward, although the 3.6.1 package was developed against r186. Test the precise r187 combination rather than treating the peer dependency range as certification. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/dev/packages/three-vrm-springbone/package.json))

### 11.3 What the parameters actually mean

| Parameter | Meaning | Increasing it does what? |
|---|---|---|
| `stiffness` | Return toward the initial bone direction | Faster recovery, less floppy movement |
| `dragForce` | Fraction of prior motion removed per step | Less oscillation and less inertial lag |
| `gravityPower` | Magnitude of external directional influence | Stronger downward or wind-driven bias |
| `gravityDir` | Direction of that influence | Changes the preferred force direction |
| `hitRadius` | Collision sphere radius at the segment tail, in meters | Keeps hair farther from colliders |
| `center` | Reference space for inertial evaluation | Reduces unwanted effects from movement of that reference |

The actual three-vrm 3.6.1 joint implementation defaults to stiffness `1.0`, drag `0.4`, gravity power `0.0`, a downward gravity direction and zero hit radius. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts))

The reference update is approximately:

```text
tailCandidate = currentTail
    + (currentTail - previousTail) × (1 - drag)
    + restDirection × stiffness × dt
    + gravityDirection × gravityPower × dt

newTail = root + normalize(tailCandidate - root) × length
```

Then enforce limits, resolve collisions and update the parent bone's local rotation.

**Do not enter `9.81` as gravity simply because real-world gravitational acceleration is 9.81 m/s².** The VRM reference algorithm scales the external term by `dt`, not by `dt²` as a conventional acceleration-based Verlet integrator would. The numerical settings are solver-specific. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md?plain=1&utm_source=openai))

### 11.4 Concrete mobile spring presets

The following are my initial tuning recommendations for this project, assuming:

- One Three.js unit = one meter.
- Adult-sized characters, approximately 1.6–1.9 m tall.
- Fixed 60 Hz spring updates.
- Correctly authored rest poses.
- No non-uniform armature scaling.

They need to be validated against the final art and animation clips; they are not commercial-game settings obtained from proprietary assets.

| Region | Moving joints per chain | Stiffness root → tip | Drag | Gravity power | Hit radius | Cone limit per joint |
|---|---:|---:|---:|---:|---:|---:|
| Female inner bangs | 1–2 | 2.8 → 1.7 | 0.58–0.68 | 0.015–0.035 | 5–7 mm | 5–10° |
| Female outer bangs | 2 | 2.2 → 1.2 | 0.48–0.60 | 0.025–0.05 | 6–9 mm | 8–14° |
| Female cheek locks | 3 | 1.7 → 0.7 | 0.36–0.48 | 0.04–0.10 | 8–13 mm | 12–22° |
| Female long back locks | 4–5 | 1.3 → 0.42 | 0.28–0.42 | 0.08–0.18 | 12–20 mm | 14–26° |
| Female loose outer tips | 2–3 | 0.9 → 0.32 | 0.25–0.38 | 0.05–0.12 | 5–10 mm | 18–30° |
| Male central fringe | 1–2 | 3.2 → 1.8 | 0.58–0.72 | 0.01–0.03 | 4–7 mm | 5–10° |
| Male side pieces | 1–2 | 2.5 → 1.4 | 0.50–0.62 | 0.02–0.05 | 5–8 mm | 7–14° |
| Male crown tufts | 1 | 2.0–3.0 | 0.55–0.70 | 0.0–0.025 | 4–6 mm | 4–9° |
| Male nape | 1–2 | 1.6 → 0.9 | 0.42–0.55 | 0.035–0.075 | 6–9 mm | 10–16° |

The goal should be **visible softness without obvious springiness**.

For a long-haired character, the darker central mass should move more slowly and cohesively than the silhouette pieces. The smallest wisps can move slightly more freely, but their motion should never become frantic.

For the short-haired male character, the most attractive result may be only a few millimeters of movement in the bangs. Hair that behaves like a jellyfish would undermine the intended idol styling.

### 11.5 Joint budgets per phone tier

Count **moving joint pairs**, not the number of Blender bone objects. A VRM-style chain with four moving segments requires five nodes because the final node supplies the last tail position. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md?plain=1&utm_source=openai))

| Tier | Female hair | Male hair | Female clothing | Male clothing | Two-character total |
|---|---:|---:|---:|---:|---:|
| Low | 12 | 4 | 6 | 4 | **26** |
| Standard | 24 | 8 | 12 | 8 | **52** |
| High | 36 | 12 | 18 | 14 | **80** |
| Close-up / photo mode | 44 | 16 | 20 | 16 | **96** |

These are proposed engineering budgets, not measured maximums for particular chips.

A good standard-tier distribution would be:

**Female hair — 24 moving joints**

- Two fringe chains × 2 = 4.
- Two cheek chains × 3 = 6.
- Three rear chains × 4 = 12.
- Two small accent chains × 1 = 2.

**Male hair — 8 moving joints**

- Two fringe chains × 2 = 4.
- Two temple chains × 1 = 2.
- Two crown/nape accents × 1 = 2.

This is considerably more practical than simulating dozens of independent groups merely because the source hair has many cards.

### 11.6 Collider setup

A good collider arrangement is more important than adding additional spring bones.

Use primitive colliders attached to ordinary animated bones.

| Collider | Parent | Approximate starting size |
|---|---|---|
| Upper skull sphere | Head | 85–105 mm radius |
| Forehead sphere | Head | 60–78 mm radius |
| Left/right cheek spheres | Head | 32–48 mm radius |
| Neck capsule | Neck/chest | 42–55 mm radius |
| Left/right shoulder capsules | Upper chest | 48–70 mm radius |
| Upper torso capsule | Chest | 105–145 mm radius |
| Back capsule | Chest/spine | 90–130 mm radius |
| Scarf volume, if needed | Upper chest | 65–90 mm radius |

These must be fitted to the actual stylized anatomy, including hair and clothing clearance.

**Do not use every collider against every chain.**

| Spring group | Recommended collision group |
|---|---|
| Fringe | Forehead, upper skull |
| Side locks | Same-side cheek, neck, same-side shoulder |
| Long rear locks | Skull, neck, shoulders, back |
| Scarf | Chest, neck, relevant shoulder |
| Coat hem | Hips, left/right upper legs |
| Cape | Back, shoulders, upper arms |

The sphere and capsule collision code in three-vrm tests the tail sphere against the primitive collider and resolves penetration along the resulting direction. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneColliderShapeSphere.ts))

Important limitations:

- It does not provide arbitrary hair-card mesh collision.
- It does not guarantee self-collision between neighboring locks.
- A long segment can intersect the body even when its endpoint is outside the collider.
- Very large colliders can force the hairstyle into an unnatural floating shape.
- Avoid placing a tail exactly at a sphere center or exactly on a capsule centerline in the rest pose.

A practical fix for persistent clipping is often to add **one carefully positioned intermediate joint**, rather than several more colliders.

### 11.7 Implementing spring bones on an ordinary GLB

The following example creates a four-segment chain with a head collider and progressively weaker stiffness.

```ts
import * as THREE from 'three';
import {
  VRMSpringBoneManager,
  VRMSpringBoneJoint,
  VRMSpringBoneCollider,
  VRMSpringBoneColliderShapeSphere,
  VRMSpringBoneLimitCone,
} from '@pixiv/three-vrm-springbone';

const springs = new VRMSpringBoneManager();

function requireNode(root: THREE.Object3D, name: string) {
  const node = root.getObjectByName(name);
  if (!node) throw new Error(`Missing node: ${name}`);
  return node;
}

const head = requireNode(character, 'Head');
const chest = requireNode(character, 'Chest');

// Example only: offsets must match the exported bone axes.
const skull = new VRMSpringBoneCollider(
  new VRMSpringBoneColliderShapeSphere({
    offset: new THREE.Vector3(0, 0.085, 0),
    radius: 0.092,
  }),
);

head.add(skull);

const chain = [
  'Hair_Back_L_01',
  'Hair_Back_L_02',
  'Hair_Back_L_03',
  'Hair_Back_L_04',
  'Hair_Back_L_End',
].map(name => requireNode(character, name));

const stiffness = [1.30, 0.95, 0.68, 0.42];
const drag = [0.42, 0.38, 0.34, 0.31];
const angle = [12, 16, 21, 25];

for (let i = 0; i < chain.length - 1; i++) {
  const joint = new VRMSpringBoneJoint(
    chain[i],
    chain[i + 1],
    {
      stiffness: stiffness[i],
      dragForce: drag[i],
      gravityPower: 0.09,
      gravityDir: new THREE.Vector3(0, -1, 0),
      hitRadius: 0.014,
    },
    [{ name: 'Head', colliders: [skull] }],
  );

  joint.center = chest;
  joint.limit = new VRMSpringBoneLimitCone({
    angle: THREE.MathUtils.degToRad(angle[i]),
  });

  springs.addJoint(joint);
}

character.updateWorldMatrix(true, true);
springs.setInitState();
```

The constructors, joint settings, collider objects, manager and cone limit correspond to the published 3.6.1 package API. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts))

For production, instantiate all chains and collider groups before calling `setInitState()`.

The example uses the chest as its center so locomotion is filtered while motion of the head relative to the torso still contributes to the simulation. Long rear locks also need the neck, shoulders and back colliders from the previous section.

### 11.8 Choosing the correct simulation center

This setting can make the difference between beautiful hair and uncontrollable hair.

The VRM specification permits evaluating inertia relative to an appropriate ancestor node, while external forces remain in world space. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md?plain=1&utm_source=openai))

| Center | Expected behavior |
|---|---|
| World / `null` | Strong response to walking, acceleration, jumping and network corrections |
| Character root | Suppresses world locomotion while retaining motion inside the rig |
| Chest | Responds mainly to motion of the head relative to the torso |
| Head | Suppresses most ordinary head-driven inertia for hair attached directly to it |

My initial assignments:

- Female bangs: chest or upper chest, with tight angle limits.
- Female long hair: character root or hips, depending on locomotion intensity.
- Male short hair: chest.
- Scarf: hips or character root.
- Coat hem: character root.
- Remote player: prefer root-relative simulation to reduce sensitivity to corrections.

Use the same valid center across all joints of a chain. Do not use another moving spring chain as the center.

### 11.9 Fixed-timestep simulation

A spring configured for 60 Hz can feel substantially different at 30 Hz, particularly because drag is applied every simulation step.

Use a fixed-step accumulator rather than feeding unbounded frame deltas directly into the spring solver. This follows the established fixed-timestep approach described by Glenn Fiedler. ([gafferongames.com](https://gafferongames.com/post/fix_your_timestep/))

```ts
const STEP = 1 / 60;
const MAX_STEPS = 4;
let accumulator = 0;
let simulationTime = 0;

function updateCharacters(frameDt: number) {
  if (!Number.isFinite(frameDt) || frameDt < 0) return;

  if (frameDt > 0.15) {
    accumulator = 0;
    resetSecondaryMotion();
    return;
  }

  accumulator = Math.min(
    accumulator + frameDt,
    STEP * MAX_STEPS,
  );

  while (accumulator >= STEP) {
    simulationTime += STEP;

    for (const avatar of avatars) {
      // Update locomotion / sample remote pose at this tick.
      avatar.updateRootPose(simulationTime, STEP);
      avatar.mixer.update(STEP);
      avatar.updateLookAt(STEP);
      avatar.updateWind(simulationTime);
      avatar.springs.update(STEP);
    }

    accumulator -= STEP;
  }
}

function resetSecondaryMotion() {
  for (const avatar of avatars) {
    avatar.root.updateWorldMatrix(true, true);
    avatar.springs.reset();
  }
}
```

`updateRootPose`, `updateLookAt` and `updateWind` are application-specific functions.

At 30 rendered frames per second, this normally takes two physics steps per rendered frame. At 60 FPS it takes one. At higher refresh rates, use pose interpolation where visible rather than increasing the simulation rate automatically.

The important order is:

```text
Network pose interpolation / locomotion
              ↓
AnimationMixer
              ↓
Look-at, IK and other procedural body controls
              ↓
Spring simulation
              ↓
Camera and character-light uniforms
              ↓
Render and post-processing
```

Do not evaluate the animation pose only once and then run several spring substeps against the same abruptly changed transform if you can avoid it. That can inject visible impulses into the roots.

**If using the full `@pixiv/three-vrm` runtime:** `vrm.update(delta)` already updates its spring manager after the node constraints. Do not also call `vrm.springBoneManager.update(delta)` in the same tick. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/dev/packages/three-vrm/src/VRM.ts))

Reset secondary motion after:

- Teleportation.
- Respawn.
- Rejoining a room.
- Large network correction.
- Switching an inactive physics rig back on.
- Returning from a long background interruption.
- Replacing the character model or outfit.

Otherwise the distance between old and new tail positions can create an enormous false velocity.

### 11.10 Wind that looks romantic instead of mechanical

VRM's core spring settings expose an external direction and magnitude rather than a separate wind field. Use them to combine gravity, village wind and optional motion-relative airflow. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneJointSettings.ts))

For an intimate Christmas village, the wind should be low-frequency and restrained.

| Condition | Suggested lateral influence in VRM solver units |
|---|---:|
| Quiet indoor area | 0–0.004 |
| Standing outdoors | 0.008–0.022 |
| Light snowfall | 0.015–0.035 |
| Running | Additional 0.02–0.06 |
| Brief winter gust | 0.05–0.10 |

Avoid new

 random wind directions every frame. That produces nervous twitching rather than flowing hair.

Instead, combine two or three slowly varying frequencies, share the main wind direction between the characters, and introduce a small phase difference between neighboring locks.

```ts
import * as THREE from 'three';
import type {
  VRMSpringBoneJoint,
} from '@pixiv/three-vrm-springbone';

interface WindBinding {
  joint: VRMSpringBoneJoint;
  gravity: number;     // Original downward gravityPower
  exposure: number;    // 0 = sheltered, 1 = exposed
  phase: number;       // Stable per-lock phase, radians
}

const external = new THREE.Vector3();

export function updateWind(
  bindings: WindBinding[],
  time: number,
  velocity: THREE.Vector3, // world-space m/s
  outdoor = 1,
  gust = 0,              // smoothly animated 0..1
) {
  const speed = Math.hypot(velocity.x, velocity.z);
  const runWind = Math.min(speed * 0.012, 0.055);
  const invSpeed = speed > 0.001 ? 1 / speed : 0;

  const windX = outdoor * (
    0.014 +
    0.006 * Math.sin(time * 0.83) +
    0.004 * Math.sin(time * 1.47) +
    0.055 * gust
  );

  const windZ = outdoor * (
    0.006 * Math.sin(time * 0.61 + 1.2)
  );

  for (const b of bindings) {
    const flutter = 1 + 0.12 * Math.sin(
      time * 2.1 + b.phase,
    );

    const influence = b.exposure * flutter;

    external.set(
      (windX - velocity.x * invSpeed * runWind) * influence,
      -b.gravity,
      (windZ - velocity.z * invSpeed * runWind) * influence,
    );

    const power = external.length();
    const settings = b.joint.settings;

    settings.gravityPower = power;

    if (power > 1e-6) {
      settings.gravityDir.copy(external).multiplyScalar(1 / power);
    } else {
      settings.gravityDir.set(0, -1, 0);
    }
  }
}
```

Call this before the spring update. Cache the bindings when loading the avatar, not every frame.

The implementation above follows an important detail of `three-vrm` 3.6.1: stiffness and external influence are applied in world space after the inertia calculation. The solver uses `gravityPower × delta`, not conventional acceleration multiplied by `delta²`. Therefore these are **VRM tuning values, not physical wind speeds or gravitational acceleration in m/s²**. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts))

Suggested exposure distribution:

| Part | Exposure |
|---|---:|
| Crown / fixed hair mass | 0 |
| Short male fringe | 0.12–0.25 |
| Female bangs near eyes | 0.15–0.30 |
| Side locks | 0.35–0.60 |
| Long back-hair roots | 0.20–0.35 |
| Long back-hair ends | 0.70–1.00 |
| Scarf ends | 1.00–1.30 |
| Heavy coat hem | 0.15–0.30 |

For both players, derive the broad wind oscillation from the same approximate room clock. There is no need to send hair positions over WebSocket.

A particularly nice interaction for this project would be a gentle gust when the Christmas tree first illuminates. Animate `gust` from 0 to 1 over **0.45 seconds**, then gradually back to zero over **1.4–2.0 seconds**. Synchronize that event with a slightly increased rate of drifting snow and a subtle rise in the tree illumination.

### 11.11 Limit the movement, not merely the velocity

An important capability that makes a considerable difference to polished character motion is an angular limit.

The completed `VRMC_springBone_limit` 1.0 extension defines three limit types:

- **Cone:** rotation can swing within a defined angular region.
- **Hinge:** rotation is restricted to one axis.
- **Spherical:** independently controls angular ranges in two directions.

These are implemented in the December 1, 2026 release of `three-vrm` 3.6.1, including the cone and hinge classes. Angles are expressed in radians. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_springBone_limit-1.0/README.md))

For this game, I would use the following **art-directed initial limits**, measured relative to the joint's rest direction:

| Region | Root | Middle | Tip |
|---|---:|---:|---:|
| Male fringe | 5° | 9° | 13° |
| Female bangs | 6° | 10° | 15° |
| Face-framing locks | 8° | 15° | 22° |
| Loose long hair | 10° | 19° | 28° |
| Long ponytail | 14° | 24° | 34° |
| Scarf | 12° | 23° | 35° |
| Winter coat hem | 6° | 12° | 18° |
| Cape | 10° | 18° | 26° |

These are **per-joint** limits. A four-segment chain can bend much farther in total than any individual segment.

```ts
import { MathUtils } from 'three';
import {
  VRMSpringBoneLimitCone,
  VRMSpringBoneLimitHinge,
} from '@pixiv/three-vrm-springbone';

// Face-framing lock
joint.limit = new VRMSpringBoneLimitCone({
  angle: MathUtils.degToRad(14),
});

// Coat panel with its local hinge axis correctly authored
hemJoint.limit = new VRMSpringBoneLimitHinge({
  angle: MathUtils.degToRad(15),
});
```

The hinge's local X axis is the rotation axis in the specification. Inspect bone roll and the limit orientation before deciding that the constraint is broken. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneLimitHinge.ts))

**Do not make the hair depend solely on collisions to stay beautiful.** A tight, well-authored angular envelope around the bangs is often more effective than several additional forehead colliders.

### 11.12 How to make the two characters' hair feel different

For her, I would emphasize a smooth, delayed wave traveling from the shoulders toward the ends.

For him, I would emphasize recovery of the sculpted hairstyle after a turn, with the front locks moving independently by a few millimeters.

| Motion characteristic | Female long hair | Male idol-style hair |
|---|---|---|
| Main visible movement | Shoulder-length and lower lengths | Fringe and temple locks |
| Root displacement | Almost none | Almost none |
| Idle tip displacement target | 4–15 mm | 1–4 mm |
| Walking tip displacement target | 15–40 mm | 3–8 mm |
| Running tip displacement target | 35–90 mm | 6–15 mm |
| Stop-and-settle target | 0.45–0.85 s | 0.18–0.40 s |
| Important visual property | Continuous graceful curvature | Preserved parting and volume |

These are suggested **visual acceptance targets**, not results measured from commercial games. Measure displacement relative to the animated, unsimulated rest chain so that ordinary head movement is not counted as hair movement.

If both hairstyles bounce equally, the characters will look like two variants of the same physics preset rather than two individually designed people.

---

## 12. Cloth: scarf, coat hem and cape using the same technology

### 12.1 Do not start with full cloth simulation

A warm winter outfit can look excellent without runtime triangle-by-triangle cloth simulation.

Use three layers of motion:

1. **Skeletal animation** supplies the large, intentional movement.
2. **Spring bones** supply inertia and delayed follow-through.
3. **Authored folds and normal maps** supply apparent fabric detail.

The VRM spring specification explicitly includes costumes among its intended uses. For a genuine deformable cloth surface, Müller et al.'s *Position Based Dynamics* (2006–2007) and the later 2017 survey provide the underlying constraint-projection techniques. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_springBone-1.0/README.md))

My recommendation for the village is:

| Garment | Recommended method |
|---|---|
| Fitted sweater | Ordinary skinning |
| Coat torso | Ordinary skinning |
| Coat sleeves | Ordinary skinning with corrective shaping |
| Hood | Mostly rigid, optional two small chains |
| Scarf around neck | Fixed to upper chest/neck |
| Free scarf tails | Spring chains |
| Short coat hem | 3–5 short spring chains |
| Long coat | 5–7 spring chains or constrained strip |
| Decorative ribbon | 1–2 spring chains |
| Cape | 3–5 chains with neighboring constraints if necessary |
| Fur edging | Sculpted volume plus a few short masked cards |

### 12.2 Scarf rig

A scarf is one of the best returns on the animation budget because its movement is visible even from the standard rear third-person camera.

Example:

```text
UpperChest
└── ScarfAnchor                     fixed
    ├── Scarf_L_01                  simulated
    │   └── Scarf_L_02
    │       └── Scarf_L_03
    │           └── Scarf_L_04
    │               └── Scarf_L_End
    └── Scarf_R_01                  simulated
        └── Scarf_R_02
            └── Scarf_R_03
                └── Scarf_R_End
```

Use a slightly asymmetric length and pose. One end can fall forward along the coat; the other can travel back over a shoulder.

Suggested geometry and rigging:

- Width: **90–145 mm**.
- Free length: **280–500 mm**.
- Rest thickness: **5–12 mm**, depending on fabric.
- 3–5 longitudinal simulated segments per long tail.
- 2–4 subdivisions across the width.
- 10–18 subdivisions along the length.
- A slightly curved cross-section rather than a perfectly flat ribbon.
- One or two sculpted diagonal folds across the attachment.
- Taper movement toward the attachment seam.

A VRM 1.0 chain with four simulated segments requires five listed nodes, because the terminal node supplies the final tail rather than another independently rotating segment. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_springBone-1.0/README.md))

#### Scarf spring settings

Starting values for a model scaled in meters, with a fixed 60 Hz spring update:

| Segment | Stiffness | Drag | Gravity power | Hit radius |
|---|---:|---:|---:|---:|
| 01: attachment | 2.10 | 0.58 | 0.10 | 0.027 m |
| 02 | 1.55 | 0.52 | 0.18 | 0.025 m |
| 03 | 1.05 | 0.45 | 0.23 | 0.022 m |
| 04: end | 0.70 | 0.39 | 0.28 | 0.018 m |

These are original tuning proposals, not library defaults.

For a heavier wool scarf, increase drag by approximately 0.06–0.12 and reduce wind exposure before increasing gravity dramatically.

A light silk ribbon can have less drag, a wider cone and greater exposure to the wind. It should not use the same preset as a thick knitted Christmas scarf.

### 12.3 Coat hem rig

The important difference between hair and a coat is that neighboring parts of the coat must remain visually connected.

Start with five chains around the pelvis:

```text
Pelvis
├── Hem_Back_L_01 → 02 → End
├── Hem_Back_C_01 → 02 → End
├── Hem_Back_R_01 → 02 → End
├── Hem_Side_L_01 → 02 → End
└── Hem_Side_R_01 → 02 → End
```

For an open-front coat, optionally add a short front panel on each side.

| Parameter | Upper section | Lower section |
|---|---:|---:|
| Stiffness | 2.8–4.0 | 1.6–2.6 |
| Drag | 0.62–0.74 | 0.50–0.64 |
| Gravity power | 0.08–0.14 | 0.14–0.24 |
| Hit radius | 0.025–0.035 m | 0.020–0.030 m |
| Swing limit | 5–9° | 12–18° |

For a knee-length coat, start with three segments instead of two, adding an intermediate preset.

The top 20–30% of the hem should remain strongly attached to the pelvis and lower torso. Blend smoothly into the simulated lower section.

**Do not divide the mesh into five independently moving rectangular strips.** Keep a continuous garment and blend the skinning weights between neighboring columns.

For example, for a vertex between the middle and right back panels:

```text
Hem_Back_C_01 : 0.35
Hem_Back_C_02 : 0.25
Hem_Back_R_01 : 0.25
Hem_Back_R_02 : 0.15
                 ----
                 1.00
```

That vertex follows two neighboring chains and two longitudinal levels, remaining within the four-influence skinning budget used by Three.js r187's standard WebGL skinning shader. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/skinning_vertex.glsl.js))

For animated walking and running, put the major opening of the lower coat around the legs into the original animation or corrective shape keys. Secondary motion should complement that movement, not be solely responsible for avoiding the legs.

### 12.4 Cape rig

If one character has a decorative Christmas cape, use the same principle but permit more sideways movement.

```text
       Fixed shoulder anchors

       A-------B-------C
       |       |       |
       o-------o-------o
       |       |       |
       o-------o-------o
       |       |       |
       o-------o-------o
       |       |       |
       x-------x-------x
```

Vertical lines represent primary chain constraints. Horizontal lines indicate desirable width preservation between neighboring columns.

A simple version can use only the three vertical spring chains and blended skinning. A higher-quality version needs additional width constraints so the cape does not collapse inward or split visually during rapid rotation.

| Cape quality | Columns | Simulated segments / column | Total simulated joints |
|---|---:|---:|---:|
| Low | 3 | 2 | 6 |
| Standard | 3 | 3 | 9 |
| High | 5 | 3 | 15 |
| Photo-mode experiment | 5 | 4 | 20 |

Suggested tuning:

- Stiffness: **1.8 → 0.85**, top to bottom.
- Drag: **0.56 → 0.40**.
- Gravity power: **0.12 → 0.25**.
- Wind exposure: **0.25 → 0.85**.
- Angular limits: **10° → 26°**.

For the standard phone version, I would prefer **a well-animated scarf and a short coat instead of a large cape**. Long hair, a scarf and a wide cape all competing for the same silhouette can actually make the result less elegant.

### 12.5 Optional: coupled Verlet strips for better cloth

Ordinary VRM chains do not provide arbitrary cloth-grid distance constraints between unrelated neighboring chains. If the cape noticeably stretches or folds inward, use a small custom particle grid for that garment only.

Keep the same conceptual structure:

- Pin the top row to animated shoulder bones.
- Integrate the free particles.
- Solve vertical length constraints.
- Solve horizontal width constraints.
- Solve diagonal shear constraints.
- Push particles outside torso and arm capsules.
- Convert resulting directions into bone rotations.

The following is a compact distance-constraint projection suitable for that custom solver. It is based on the positional-constraint approach described in the original PBD paper and survey, rather than a complete cloth implementation. ([matthias-research.github.io](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf?utm_source=openai#page=6))

```ts
import * as THREE from 'three';

interface Particle {
  p: THREE.Vector3;
  prev: THREE.Vector3;
  invMass: number; // 0 = pinned
}

const difference = new THREE.Vector3();

function solveDistance(
  a: Particle,
  b: Particle,
  restLength: number,
  strength: number,
) {
  difference.subVectors(b.p, a.p);

  const length = difference.length();
  const weight = a.invMass + b.invMass;

  if (length < 1e-7 || weight === 0) return;

  const correction =
    strength * (length - restLength) / (length * weight);

  a.p.addScaledVector(difference, correction * a.invMass);
  b.p.addScaledVector(difference, -correction * b.invMass);
}

const inertia = new THREE.Vector3();
const oldPosition = new THREE.Vector3();

function integrate(
  particle: Particle,
  acceleration: THREE.Vector3,
  dt: number,
  damping: number,
) {
  if (particle.invMass === 0) return;

  oldPosition.copy(particle.p);

  inertia
    .subVectors(particle.p, particle.prev)
    .multiplyScalar(1 - damping);

  particle.p
    .add(inertia)
    .addScaledVector(acceleration, dt * dt);

  particle.prev.copy(oldPosition);
}
```

Suggested starting configuration for a **custom**, meter-based Verlet cloth solver:

| Parameter | Value |
|---|---:|
| Fixed timestep | 1/60 s |
| Constraint iterations | 2–4 |
| Vertical distance strength | 0.95–1.00 |
| Horizontal distance strength | 0.70–0.92 |
| Diagonal strength | 0.20–0.45 |
| Two-row bending constraint strength | 0.08–0.22 |
| Damping per 60 Hz step | 0.025–0.080 |
| Effective downward acceleration | 3–7 m/s² |
| Wind acceleration | 0.15–1.2 m/s² |

These custom-solver numbers are **not interchangeable with VRM settings**. This implementation uses `dt²`, while the VRM implementation uses its own displacement formulation.

If the number of constraint iterations changes, the apparent stiffness will also change. Keep the iteration count stable within a quality tier, or use an appropriate compliant constraint method such as XPBD if physical consistency becomes important.

For a 5-column, 4-row-of-motion cape, only 25 particles are necessary including the five pinned particles. Keep the actual render mesh separate and deform it through a skinned rig driven by these guides.

Do not run both VRM spring motion and a custom Verlet solver on the same animated joints.

### 12.6 Cloth collision layout

Use fewer, better-placed collision shapes instead of trying to reconstruct the entire body.

Initial approximation for adult-proportioned characters of roughly 1.6–1.8 m total height:

| Collider | Shape | Approximate radius | Main users |
|---|---|---:|---|
| Neck | Capsule | 0.045–0.060 m | Scarf, hair |
| Shoulder L/R | Sphere | 0.070–0.095 m | Scarf, long hair |
| Upper chest | Capsule | 0.115–0.150 m | Scarf, cape |
| Upper back | Capsule | 0.110–0.145 m | Cape, long hair |
| Pelvis | Capsule | 0.115–0.155 m | Coat, cape |
| Thigh L/R | Capsule | 0.065–0.090 m | Coat hem |
| Upper arm L/R | Capsule | 0.045–0.065 m | Side panels, cape |

Fit all dimensions to the actual clothed mesh. The radii above are starting points, not standardized human measurements.

In `three-vrm` 3.6.1, capsule collision is determined from the closest point on its axis and the sum of the collider and spring-joint radii. Its `offset` and `tail` are specified in local coordinates. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneColliderShapeCapsule.ts))

```ts
import { Vector3 } from 'three';
import {
  VRMSpringBoneCollider,
  VRMSpringBoneColliderShapeCapsule,
} from '@pixiv/three-vrm-springbone';

const torsoCollider = new VRMSpringBoneCollider(
  new VRMSpringBoneColliderShapeCapsule({
    offset: new Vector3(0, -0.06, 0),
    tail: new Vector3(0, 0.14, 0),
    radius: 0.125,
  }),
);

chestBone.add(torsoCollider);

const torsoGroup = {
  colliders: [torsoCollider],
};

// Assign during rig construction, before initializing the manager.
scarfJoint.colliderGroups.push(torsoGroup);
```

This example assumes that local positive Y runs upward along the chest bone. Replace the vectors according to the exported skeleton's local axes.

A capsule does not automatically protect every point on the rendered garment. VRM collision treats the moving endpoint as a sphere, so long segments can still cross the body between their endpoints. Shorten the segment near problem areas or improve the rest pose instead of increasing every radius.

---

## 13. Blender implementation workflow for secondary motion

### 13.1 Production order

I would use **Blender 4.5 LTS or a production-tested newer Blender release**, with a project-specific glTF export preset.

Work in this order:

1. Establish one Blender unit as one meter.
2. Finalize the neutral body and head proportions.
3. Apply object scale before final rigging.
4. Establish the main humanoid skeleton.
5. Finish the basic walk, run, jump and idle clips.
6. Sculpt the hairstyle and outfit in their intended rest poses.
7. Author the secondary-motion chains.
8. Skin the cards and garments to those chains.
9. Test extreme poses in Blender.
10. Export a test GLB.
11. Tune simulation in Three.js rather than trying to match viewport physics exactly.
12. Return to Blender to correct deformation, rest placement and weight distribution.

The Blender Armature modifier supports deformation through matching bone and vertex-group names. Its Preserve Volume option uses quaternion-based deformation; the r187 WebGL skinning chunk instead uses a weighted sum of bone transforms. Therefore, inspect the asset with Preserve Volume disabled before approving the exported deformation. ([docs.blender.org](https://docs.blender.org/UATEST/manual/en/4.5/modeling/modifiers/deform/armature.html?utm_source=openai))

### 13.2 Recommended modifier stack

| Asset | Authoring stack | Export treatment |
|---|---|---|
| Face | Mirror → Subdivision → small sculpt corrections | Freeze topology before final shape keys |
| Hair mass | Mirror → Subdivision → normal editing | Apply geometry modifiers to export copy |
| Hair cards | Curve deformation → Simple Deform if needed → Armature | Convert to mesh; retain skinning |
| Scarf | Curve → Subdivision → Solidify → Armature | Apply geometry modifiers before final skinning |
| Coat | Mirror → Subdivision → Solidify → Armature | Maintain continuous hem topology |
| Cape | Subdivision → Solidify if necessary → Armature | Keep the grid clean and deformation-friendly |

Use a non-destructive authoring file and a separate game-export collection. Do not irreversibly apply the character's Armature modifier.

For a character with facial shape keys, be particularly careful with topology-changing modifiers. Finalize the exported facial topology before making the production expression library. The glTF exporter exposes separate options for evaluated modifiers, shape keys, skinning and armatures. ([docs.blender.org](https://docs.blender.org/manual/it/4.5/addons/import_export/scene_gltf2.html?utm_source=openai))

### 13.3 Example Blender script: generate a scarf or hair chain from a guide

This script creates a connected bone chain from an ordered list of points expressed in the armature's local coordinate system. It intentionally does not simulate anything in Blender.

Run it on a duplicate production asset first.

```python
import bpy
from mathutils import Vector


def create_secondary_chain(arm, parent_name, prefix, points):
    assert arm.type == 'ARMATURE'
    assert len(points) >= 3

    if bpy.context.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')

    bpy.ops.object.select_all(action='DESELECT')
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')

    bones = arm.data.edit_bones
    parent = bones.get(parent_name)

    if parent is None:
        bpy.ops.object.mode_set(mode='OBJECT')
        raise ValueError('Missing parent: ' + parent_name)

    names = []
    previous = parent

    try:
        for i in range(len(points) - 1):
            head = Vector(points[i])
            tail = Vector(points[i + 1])

            if (tail - head).length < 0.0001:
                raise ValueError('Zero-length segment')

            name = f'{prefix}_{i + 1:02d}'

            if bones.get(name):
                raise ValueError('Bone already exists: ' + name)

            bone = bones.new(name)
            bone.head = head
            bone.tail = tail
            bone.parent = previous
            bone.use_connect = i > 0
            bone.use_deform = True

            previous = bone
            names.append(bone.name)

        # Explicit terminal node for a VRM 1.0-style chain.
        terminal = bones.new(prefix + '_End')
        terminal.head = Vector(points[-1])
        direction = (
            Vector(points[-1]) - Vector(points[-2])
        ).normalized()
        terminal.tail = terminal.head + direction * 0.01
        terminal.parent = previous
        terminal.use_connect = True
        terminal.use_deform = False
        names.append(terminal.name)

    finally:
        bpy.ops.object.mode_set(mode='OBJECT')

    return names


arm = bpy.data.objects['Armature']

# Example guide only: adapt coordinates to the actual model.
created = create_secondary_chain(
    arm,
    'UpperChest',
    'Scarf_L',
    [
        (0.10, 0.035, 1.405),
        (0.11, 0.085, 1.330),
        (0.12, 0.110, 1.245),
        (0.13, 0.125, 1.155),
        (0.14, 0.135, 1.070),
    ],
)

print(created)
```

In production, derive the points from artist-placed guides rather than applying identical coordinates to both avatars.

**Export warning:** if the terminal node is marked non-deforming, a deformation-bones-only export may omit it. Keep the full required hierarchy or explicitly retain those nodes through the chosen export pipeline. Verify the final GLB, not only the `.blend` file. ([docs.blender.org](https://docs.blender.org/manual/sl/4.5/addons/import_export/scene_gltf2.html?utm_source=openai))

### 13.4 Example Blender script: smooth automatic strip weights

For a separate unweighted mesh representing a scarf tail, ribbon or hair lock, paint a vertex group named `Along` from 0 at the attachment to 1 at the free tip. This provides a normalized longitudinal coordinate even when the strip is curved.

Then use that coordinate to assign adjacent bone weights.

```python
import bpy
import math


def weight_strip(obj, along_group, bone_names):
    assert obj.type == 'MESH'
    assert obj.mode == 'OBJECT'
    assert len(bone_names) >= 2

    source = obj.vertex_groups[along_group]

    groups = [
        obj.vertex_groups.get(name)
        or obj.vertex_groups.new(name=name)
        for name in bone_names
    ]

    n = len(groups)

    for vertex in obj.data.vertices:
        try:
            t = source.weight(vertex.index)
        except RuntimeError:
            t = 0.0

        t = max(0.0, min(1.0, t))

        # Keep the first 12 percent locked to the anchor.
        t = max(0.0, (t - 0.12) / 0.88)

        x = t * (n - 1)
        i = min(math.floor(x), n - 2)
        f = x - i

        # Smoothstep blending.
        f = f * f * (3.0 - 2.0 * f)

        for group in groups:
            group.remove([vertex.index])

        if 1.0 - f > 0.0001:
            groups[i].add(
                [vertex.index], 1.0 - f, 'REPLACE'
            )

        if f > 0.0001:
            groups[i + 1].add(
                [vertex.index], f, 'REPLACE'
            )


weight_strip(
    bpy.data.objects['ScarfTail_L'],
    'Along',
    [
        'ScarfAnchor',
        'Scarf_L_01',
        'Scarf_L_02',
        'Scarf_L_03',
        'Scarf_L_04',
    ],
)
```

Blender's Python `VertexGroup` interface supports the required weight assignment, removal and replacement operations. ([docs.blender.org](https://docs.blender.org/api/5.0/bpy.types.VertexGroup.html?utm_source=openai))

The script assumes there are no other deforming bone groups on the strip. On an existing weighted mesh, explicitly remove conflicting weights first or restrict the script to a separate working copy. Afterward:

- Normalize deform weights.
- Clean negligible influences.
- Limit to four influences.
- Ensure `Along` is not interpreted as a deforming bone.
- Inspect the attachment while bending the first two joints.
- Adjust weights for actual segment lengths and the visual folds.

For hair cards, consistent longitudinal weighting is particularly valuable: it prevents neighboring vertices on opposite edges of the same lock from reacting as if they were unrelated strands.

### 13.5 Export settings and validation

Recommended GLB export:

| Setting | Recommendation |
|---|---|
| Format | glTF Binary `.glb` |
| Animation | Only required actions/tracks |
| Skinning | Enabled |
| Bone influences | 4 |
| Include all influences | Off |
| Shape keys | Enabled |
| Shape-key normals | Enabled where needed |
| Tangents | Enabled for tangent-dependent materials |
| Morph tangents | Only when supported and justified |
| Custom properties | Enabled if rig metadata uses them |
| Rest-position armature | Enabled |
| Flatten bone hierarchy | Off unless specifically required |
| Deformation bones only | Off when it would remove helpers/endpoints |
| Export cameras/lights | Off for avatar assets |

Blender's exporter documents these options and warns that excessive joint influences can lead to incorrect results in viewers. Three.js r187 also explicitly skins the normal and the tangent when the corresponding shader attributes are used. ([docs.blender.org](https://docs.blender.org/manual/sl/4.5/addons/import_export/scene_gltf2.html?utm_source=openai))

After export, validate:

```text
[ ] Correct avatar height in meters
[ ] No unexplained 100× scale conversion
[ ] No negatively scaled armature parents
[ ] All chain nodes and terminal nodes present
[ ] Every required morph target present
[ ] All expression names remain stable
[ ] No animation tracks overwrite simulated joints
[ ] All hair flow UVs retain the intended direction
[ ] No broken tangents or missing normals
[ ] No unexpected material splits
[ ] No missing texture channels
[ ] Mesh bounds include motion envelopes
```

For `SkinnedMesh`, do not assume that rest-pose bounds cover an animated hairstyle or a moving scarf. Three.js documents that accurate animated bounds require recomputation. On a phone, a practical alternative for rendering is to precompute a conservative bound from representative poses, including spring movement, and validate it for frustum culling. ([threejs.org](https://threejs.org/docs/pages/SkinnedMesh.html))

---

## 14. Integration architecture for Three.js r187 + TypeScript + Vite

### 14.1 Versions and dependency choice

The relevant release status verified for **December 17, 2026** is:

| Component | Version / date | Implication |
|---|---|---|
| Three.js | r187 / `0.187.0`, October 30, 2026 | Project renderer version |
| `@pixiv/three-vrm` | 3.6.1, December 1, 2026 | Current verified spring implementation used in this report |
| `@pixiv/three-vrm-springbone` | 3.6.1 | Standalone option for custom GLB characters |
| VRMC Spring Bone | 1.0, complete specification | Standard chain definitions |
| VRMC Spring Bone Limit | 1.0, complete specification | Angular constraints |
| Renderer | WebGL2 | Three.js no longer supports WebGL1 through `WebGLRenderer` |

Three.js r187 is an actual released revision. The spring-bone package declares a sufficiently broad Three.js peer dependency, but its 3.6.1 development dependency is r186. Therefore the combination with r187 should be pinned and tested rather than assumed identical to the development configuration. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))

For this project, I would choose **one of two pipelines**:

| Pipeline | When to use it |
|---|---|
| Custom GLB + `@pixiv/three-vrm-springbone` | Recommended when the characters have bespoke face and hair shaders, custom animations and original rigs |
| VRM 1.0 + full `@pixiv/three-vrm` | Recommended when the asset authoring pipeline already exports VRM expressions, humanoid metadata and spring definitions |

The standalone module provides the joints, colliders, manager, loaders and angular-limit classes without requiring the entire VRM avatar system. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/index.ts))

For the custom GLB approach:

```bash
npm install --save-exact three@0.187.0 \
  @pixiv/three-vrm-springbone@3.6.1
```

Ensure that the existing TypeScript declarations match the selected Three.js version, and check that the dependency tree resolves to one copy of Three.js.

### 14.2 Suggested source organization

```text
src/
  characters/
    Avatar.ts
    AvatarLoader.ts
    AvatarAnimation.ts
    AvatarExpressions.ts
    AvatarLookAt.ts
    AvatarLOD.ts

    materials/
      FaceMaterial.ts
      HairMaterial.ts
      EyeMaterial.ts
      OutfitMaterial.ts

    shaders/
      face.vert.glsl
      face.frag.glsl
      hair.vert.glsl
      hair.frag.glsl
      skinLighting.glsl
      hairLighting.glsl

    physics/
      SecondaryMotion.ts
      SpringRigBuilder.ts
      SpringPresets.ts
      ColliderBuilder.ts
      WindField.ts
      ClothStrip.ts

    config/
      female.ts
      male.ts
      quality.ts

  rendering/
    CharacterLighting.ts
    PostProcessing.ts
    PerformanceMonitor.ts

public/
  characters/
    female/
      avatar.glb
      face_base.ktx2
      face_masks.ktx2
      face_sdf.ktx2
      hair_base.ktx2
      hair_masks.ktx2
      springs.json
    male/
      ...
```

Keep material configuration independent from the multiplayer synchronization code. Rendering the remote character should use the same asset and material path as rendering the local character; only its animation inputs, simulation budget and viewpoint-dependent LOD should differ.

### 14.3 Runtime spring-chain builder for ordinary GLB assets

The following example constructs a chain from names in an ordinary Three.js scene, assuming the bones were authored and exported correctly.

```ts
import * as THREE from 'three';
import {
  VRMSpringBoneJoint,
  VRMSpringBoneManager,
  VRMSpringBoneLimitCone,
} from '@pixiv/three-vrm-springbone';

import type {
  VRMSpringBoneColliderGroup,
} from '@pixiv/three-vrm-springbone';

interface SegmentPreset {
  stiffness: number;
  drag: number;
  gravity: number;
  radius: number;
  coneDegrees: number;
  windExposure: number;
}

export function addChain(
  root: THREE.Object3D,
  manager: VRMSpringBoneManager,
  names: string[],
  presets: SegmentPreset[],
  groups: VRMSpringBoneColliderGroup[],
  center: THREE.Object3D | null,
  phase: number,
) {
  if (names.length !== presets.length + 1) {
    throw new Error('Expected one terminal node');
  }

  const nodes = names.map((name) => {
    const node = root.getObjectByName(name);
    if (!node) throw new Error(`Missing spring node: ${name}`);
    return node;
  });

  const bindings: WindBinding[] = [];

  for (let i = 0; i < presets.length; i++) {
    const bone = nodes[i];
    const child = nodes[i + 1];
    const p = presets[i];

    if (child.parent !== bone) {
      throw new Error(`Expected direct child of ${bone.name}`);
    }

    const joint = new VRMSpringBoneJoint(
      bone,
      child,
      {
        stiffness: p.stiffness,
        dragForce: p.drag,
        gravityPower: p.gravity,
        gravityDir: new THREE.Vector3(0, -1, 0),
        hitRadius: p.radius,
      },
      groups,
    );

    joint.center = center;

    joint.limit = new VRMSpringBoneLimitCone({
      angle: THREE.MathUtils.degToRad(p.coneDegrees),
    });

    manager.addJoint(joint);

    bindings.push({
      joint,
      gravity: p.gravity,
      exposure: p.windExposure,
      phase: phase + i * 0.16,
    });
  }

  return bindings;
}
```

Example configuration for one long back-hair lock:

```ts
const longHair = [
  {
    stiffness: 2.00, drag: 0.54, gravity: 0.055,
    radius: 0.018, coneDegrees: 9, windExposure: 0.22,
  },
  {
    stiffness: 1.40, drag: 0.47, gravity: 0.080,
    radius: 0.016, coneDegrees: 15, windExposure: 0.42,
  },
  {
    stiffness: 0.95, drag: 0.40, gravity: 0.105,
    radius: 0.014, coneDegrees: 21, windExposure: 0.68,
  },
  {
    stiffness: 0.65, drag: 0.34, gravity: 0.130,
    radius: 0.011, coneDegrees: 27, windExposure: 0.90,
  },
];

const manager = new VRMSpringBoneManager();

const windBindings = addChain(
  avatar,
  manager,
  [
    'Hair_Back_L_01',
    'Hair_Back_L_02',
    'Hair_Back_L_03',
    'Hair_Back_L_04',
    'Hair_Back_L_End',
  ],
  longHair,
  hairColliderGroups,
  avatar,
  0.7,
);

// Add remaining chains first, then initialize once.
avatar.updateMatrixWorld(true);
manager.setInitState();
```

The `center` above is the avatar root, which reduces the effect of translating the entire avatar. That is appropriate when a separately controlled velocity-relative wind term is used. A different choice of center, such as the upper chest, will produce a different amount of motion from body rotation.

The API and initialization order correspond to the 3.6.1 joint and manager implementations. The manager sorts dependencies before evaluating joints and provides distinct initialization, reset and update operations. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts))

**Avoid manipulating the internal previous-tail and current-tail fields.** They are solver state, not an animation interface.

### 14.4 Protect hair highlights during skeletal deformation

A subtle but significant implementation failure occurs when a custom hair shader skins vertex positions but uses the original unskinned tangent or flow direction.

The hair moves, but the specular streak appears to slide over its surface or remain attached to the original pose.

Three.js r187 provides skinning shader chunks for positions, normals and tangents. Use them consistently when implementing custom materials. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/skinning_vertex.glsl.js))

If the authoring convention is that the card's **U axis runs from root to tip**, the skinned tangent can be the primary flow direction. If V runs from root to tip, construct the corresponding bitangent including handedness.

```glsl
// Conceptual fragment-stage reconstruction.
// All input vectors must be in the same coordinate space.

vec3 N = normalize(vNormal);
vec3 T = normalize(vTangent.xyz);

// Re-orthogonalize after interpolation.
T = normalize(T - N * dot(N, T));

vec3 B = normalize(cross(N, T)) * vTangent.w;

// Example: V is the longitudinal direction.
vec3 hairDirection = B;
```

Only use this when tangents exist, the UV direction is known and the vertex stage has correctly transformed them. For double-sided cards, test the handedness on both faces carefully.

I would add three shader debug modes:

```text
1. Display N as RGB
2. Display root-to-tip hair direction as RGB
3. Display specular intensity only
```

Rotate the character's head through ±70° and drag the camera around it. Highlight direction should remain coherent with the moving locks.

Epic's current Unreal Engine 5.9 documentation similarly treats coverage, tangent, depth, root coordinates and per-group attributes as distinct hair-card data. It is good evidence for separating hair data channels, even though Three.js does not directly implement Unreal's groom renderer. ([dev.epicgames.com](https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-cards-and-meshes-for-grooms-in-unreal-engine?utm_source=openai))

### 14.5 Texture loading and color-space safety

One of the easiest ways to damage a carefully painted face shader is to load a mask as a color texture.

| Texture | Color-space treatment |
|---|---|
| Face albedo | `SRGBColorSpace` |
| Colored makeup | `

SRGBColorSpace` |
| Lip pigment texture | `SRGBColorSpace` |
| Iris color | `SRGBColorSpace` |
| Hair pigment/albedo | `SRGBColorSpace` |
| Face shadow SDF | `NoColorSpace` |
| Makeup intensity masks | `NoColorSpace` |
| Roughness, AO, thickness | `NoColorSpace` |
| Tangent-space normal | `NoColorSpace` |
| Hair flow/direction | `NoColorSpace` |
| Hair strand ID/randomness | `NoColorSpace` |
| Separate hair coverage mask | `NoColorSpace` |
| HDR environment containing linear color | `LinearSRGBColorSpace` |

Three.js performs its lighting calculations in Linear-sRGB. Color textures and numerical data textures must therefore be distinguished explicitly. This is also consistent with the Khronos glTF material specification. ([threejs.org](https://threejs.org/manual/pages/color-management.html))

For textures loaded externally alongside a GLB:

```ts
import * as THREE from 'three';

const textureLoader = new THREE.TextureLoader();

async function loadCharacterTexture(
  url: string,
  kind: 'color' | 'data',
): Promise<THREE.Texture> {
  const texture = await textureLoader.loadAsync(url);

  texture.colorSpace = kind === 'color'
    ? THREE.SRGBColorSpace
    : THREE.NoColorSpace;

  // Match the UV convention of GLTFLoader.
  texture.flipY = false;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;

  return texture;
}

const [faceColor, faceSDF, faceMasks, hairColor, hairFlow] =
  await Promise.all([
    loadCharacterTexture('/characters/her/face.png', 'color'),
    loadCharacterTexture('/characters/her/face-sdf.png', 'data'),
    loadCharacterTexture('/characters/her/face-masks.png', 'data'),
    loadCharacterTexture('/characters/her/hair.png', 'color'),
    loadCharacterTexture('/characters/her/hair-flow.png', 'data'),
  ]);
```

The tagged r187 `GLTFLoader` source sets `flipY = false` on imported textures. Do not flip an already correctly imported GLB texture a second time. The example above assumes ordinary image textures loaded using `TextureLoader`, not pre-oriented `ImageBitmap` or compressed textures. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

**Two particularly important traps:**

1. An SDF value of `0.5` accidentally decoded as sRGB becomes approximately `0.214` in linear space. The entire timing of the facial shadow transition changes.
2. Three.js's built-in `alphaMap` samples the **green channel**, not the alpha channel of a separate RGBA image. If coverage is packed into the alpha of the hair base-color texture, use the base-color map's alpha or explicitly sample `.a` in the custom shader. ([threejs.org](https://threejs.org/manual/pages/color-management.html))

### 14.6 Texture compression without destroying the face

Use KTX2/Basis Universal for production where it gives a meaningful memory reduction.

```ts
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

const ktx2 = new KTX2Loader()
  .setTranscoderPath('/basis/')
  .detectSupport(renderer);

const gltfLoader = new GLTFLoader();
gltfLoader.setKTX2Loader(ktx2);

const gltf = await gltfLoader.loadAsync(
  '/characters/her/character.glb',
);
```

Copy the matching Basis transcoder assets from the installed Three.js package into the Vite project's `public/basis/` directory. Three.js requires hardware-format detection before loading these textures. ([threejs.org](https://threejs.org/docs/pages/KTX2Loader.html))

My proposed production policy:

| Texture | Starting resolution | Compression policy |
|---|---:|---|
| Face base color | 1024² | High-quality UASTC; compare against PNG |
| Face SDF | 512² | Lossless reference first; compress only after testing |
| Face feature masks | 512² | High-quality data compression or lossless |
| Iris and eye detail | 512² shared atlas | High quality |
| Hair color + coverage | 1024² | UASTC; preserve alpha edges |
| Hair flow/ID | 512² | Test vector accuracy after transcoding |
| Clothing | 1024² | More aggressive compression acceptable |
| Small accessories | 512² shared atlas | More aggressive compression acceptable |

These are **project budgets**, not requirements of the texture format.

For the face SDF, compare the compressed result to the original while rotating the light slowly. A still image may look completely acceptable even when compression introduces visible stepping in motion.

For hair, compare the silhouette against white snow, dark building walls and the bright Christmas tree. Compression artifacts are especially noticeable along eyelashes and fine hair tips.

Do not evaluate texture memory from download size alone:

| Uncompressed RGBA8 texture | Approximate memory including mipmaps |
|---|---:|
| 256² | 0.33 MiB |
| 512² | 1.33 MiB |
| 1024² | 5.33 MiB |
| 2048² | 21.33 MiB |
| 4096² | 85.33 MiB |

These are calculated storage estimates before driver overhead. A single unnecessary 4096² texture can consume more GPU memory than the intended texture allocation for both characters.

### 14.7 Bloom must not destroy facial contrast

This project has a special lighting problem: the most important environmental object is a large, glowing Christmas tree.

The tree should glow beautifully. The characters should look as if they are standing near it, not as if their skin is emitting light.

For r187, start with this pipeline:

```text
Linear scene rendering
    ↓
HDR scene render target
    ↓
Bloom extraction and blur
    ↓
Bloom composite
    ↓
Tone mapping and output conversion
    ↓
Display
```

```ts
import { EffectComposer } from
  'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from
  'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from
  'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from
  'three/addons/postprocessing/OutputPass.js';

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloom = new UnrealBloomPass(
  new THREE.Vector2(width, height),
  0.32, // strength
  0.30, // radius
  1.15, // threshold
);

composer.addPass(bloom);
composer.addPass(new OutputPass());
```

Those bloom values are starting values for this scene, not universal calibrated settings.

Three.js documents the output conversion performed by `OutputPass`. The r187 renderer also distinguishes rendering into ordinary offscreen targets from rendering directly to the display when selecting tone mapping and output color space. Do not manually add another unconditional gamma correction inside the facial fragment shader. ([threejs.org](https://threejs.org/manual/pages/post-processing.html?utm_source=openai))

For a `ShaderMaterial` that may also be rendered directly to the screen, use the appropriate Three.js output chunks at the end of the shader:

```glsl
gl_FragColor = vec4(finalLinearColor, alpha);

#include <tonemapping_fragment>
#include <colorspace_fragment>
```

Avoid applying a manual `pow(color, vec3(1.0 / 2.2))` before these chunks.

#### Suggested visual hierarchy

| Surface | Desired bloom behavior |
|---|---|
| Christmas light bulbs | Clearly visible halo |
| Star on tree | Strongest localized glow |
| Snow | Bright but generally not glowing |
| Face | No broad halo |
| Nose bridge | Narrow, controlled reflection |
| Lip gloss | Small highlight, no luminous mouth |
| Eye catchlights | Bright points; minimal surrounding glow |
| Hair | Readable highlight bands, not neon outlines |
| Scarf/coat | No glow unless deliberately magical |

Use a bloom-extraction debug view. If the face appears as one large bright region in that view, correct the exposure, lighting or material response before increasing the bloom threshold globally.

### 14.8 Multisampling and alpha-to-coverage

There is an important interaction between hair-card antialiasing and post-processing.

`renderer` antialiasing does not automatically mean the intermediate render targets used by the composer are multisampled. The r187 default composer creates half-float render targets, while render-target multisampling must be configured separately. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/EffectComposer.js))

If the phone supports the selected render-target format and sample count, an optional quality configuration is:

```ts
const target = new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType,
  depthBuffer: true,
  stencilBuffer: false,
  samples: 2,
});

const composer = new EffectComposer(renderer, target);

hairMaterial.transparent = false;
hairMaterial.alphaTest = 0.42;
hairMaterial.depthWrite = true;
hairMaterial.alphaToCoverage = true;
```

Only enable this after validating that the actual scene framebuffer is multisampled and compatible. Otherwise use ordinary alpha testing with carefully authored coverage and mipmaps.

Three.js documents that alpha-to-coverage requires MSAA. It also documents that alpha hashing can introduce noise, which is undesirable for dark moving hair against bright snow without effective temporal stabilization. ([threejs.org](https://threejs.org/docs/pages/Material.html))

For weaker phones, I would ship:

- Alpha-tested opaque hair cards.
- No multisampled HDR composer.
- Slightly thicker important strands.
- Coverage-preserving mipmaps prepared offline.
- Fewer isolated flyaways.
- A solid inner hair mass underneath the cards.

That is preferable to a technically elaborate hair shader which flickers continuously during normal gameplay.

---

## 15. Two-player character runtime architecture

### 15.1 Keep cosmetic physics local

The server should not synchronize individual hair bones, cloth vertices, SDF lighting values or hair highlights.

Each client can reconstruct those from the received character state.

```text
Authoritative or interpolated character transform
    ↓
Locomotion animation
    ↓
Head look and facial expressions
    ↓
Skeleton world matrices
    ↓
Secondary hair and clothing motion
    ↓
Head-relative face lighting uniforms
    ↓
Rendering
```

Recommended network split:

| Information | Synchronize? |
|---|---|
| Character position and orientation | Yes |
| Walking/running state | Yes |
| Jump and landing events | Yes |
| Selected expression/emote | Yes |
| Character customization selection | Yes |
| Shared special wind event | Optional |
| Hair joint rotations | No |
| Individual scarf joint positions | No |
| Material specular highlight values | No |
| Per-frame facial lighting | No |

A very small difference in hair movement between the two phones is harmless. A network-jitter-induced snap transmitted into every hair chain is not.

### 15.2 Each character needs independent mutable state

Do not accidentally make the two characters share mutable facial uniforms, expression weights or spring simulation history.

```ts
interface CharacterRuntime {
  root: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  head: THREE.Bone;

  faceMaterial: THREE.ShaderMaterial;
  hairMaterial: THREE.ShaderMaterial;

  updateExpressions(dt: number): void;
  updateSecondaryMotion(dt: number): void;
  resetSecondaryMotion(): void;
  updateFaceLighting(): void;
  dispose(): void;
}
```

When reusing a rigged GLB template:

```ts
import { clone as cloneSkeleton } from
  'three/addons/utils/SkeletonUtils.js';

const characterRoot = cloneSkeleton(template.scene);
const mixer = new THREE.AnimationMixer(characterRoot);
```

The r187 `SkeletonUtils.clone()` implementation correctly associates cloned skinned meshes with cloned bones, but geometry and materials remain shared by reference. Create separate material instances wherever character-specific uniforms are required. Immutable textures and geometry can remain shared. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/utils/SkeletonUtils.js))

For a VRM asset, instantiate the complete VRM runtime for each character rather than assuming a cloned scene graph also clones all VRM managers and their internal state.

### 15.3 Avoid updating spring bones twice

This is an easy integration mistake with `@pixiv/three-vrm`.

The current `VRM.update(delta)` implementation already invokes the spring-bone manager after updating the core VRM and node constraints. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/dev/packages/three-vrm/src/VRM.ts))

Do not do this:

```ts
vrm.update(dt);
vrm.springBoneManager?.update(dt); // Incorrect: second update.
```

Instead:

```ts
mixer.update(dt);
vrm.update(dt);
```

If a custom fixed-step system is necessary, explicitly design which component owns the spring update. Do not mix two independent owners.

The same principle applies to Blender animation clips: spring-controlled joints should not also contain ordinary baked locomotion rotations unless the runtime deliberately supports that layered animation model.

### 15.4 Reset secondary motion after discontinuities

Reset the simulation when:

- The player respawns.
- The remote player reconnects at a different position.
- A character teleports.
- The application resumes after being backgrounded.
- The active character model is replaced.
- A severe network correction moves the character unexpectedly.

For a VRM runtime:

```ts
function resetCosmeticMotion(vrm: VRM) {
  vrm.scene.updateMatrixWorld(true);
  vrm.springBoneManager?.reset();
}
```

The referenced spring manager exposes `reset()`, and its joint reset procedure restores the initial rotation and synchronizes the current and previous tail positions. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/dev/packages/three-vrm-springbone/src/VRMSpringBoneManager.ts))

For a custom Verlet solver, the equivalent is to recalculate the rest-position tails in the newly evaluated pose, then assign both the previous and current positions to that result.

```ts
previousTail.copy(restTailWorld);
currentTail.copy(restTailWorld);
```

Do not attempt to simulate several seconds of missed secondary motion when returning from another application.

---

## 16. Mobile quality management and browser targets

### 16.1 Verified browser versions — December 17, 2026

| Platform | Version to include in current testing | Release information |
|---|---|---|
| iPhone Safari | **27.3** | December 14, 2026 |
| iPhone Safari | 27.2 | October 26, 2026 |
| Older supported iPhone Safari | 26.6 | July 27, 2026 |
| Android Chrome | **159.0.8154.107** | Android release announced December 15, 2026 |
| Android Chrome | An older supported build on a mid-range device | Regression and performance coverage |
| Three.js | **r187** | October 30, 2026 |

Apple lists Safari 27.4 as a beta released December 15, not the stable version to use as the primary acceptance target. Google notes that its December 15 Android release rolls out over several days. ([developer.apple.com](https://developer.apple.com/documentation/safari-release-notes/?utm_source=openai))

These are proposed test targets, not a claim that the complete game has been benchmarked on those browsers.

The project should pin the rendering dependency:

```json
{
  "dependencies": {
    "three": "0.187.0"
  }
}
```

Use matching addon imports from that installation. Avoid mixing addon files from the development branch with r187 core.

The r186 → r187 migration guide documents changes to environment-map preprocessing, among other renderer changes. Recheck facial specular and hair reflections when upgrading rather than assuming existing lighting will match exactly. ([github.com](https://github.com/mrdoob/three.js/wiki/Migration-Guide?utm_source=openai))

### 16.2 Fullscreen on iPhone: design around the real limitation

**Do not make successful `requestFullscreen()` a prerequisite for playing the game.**

The current compatibility data continues to identify arbitrary-element fullscreen support on iOS Safari as available on iPad rather than iPhone. An October 24, 2026 WebKit issue also specifically reports the missing capability on iPhone under iOS 27. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Element.json))

Recommended behavior:

- Android: request fullscreen following a deliberate user interaction when supported.
- iPhone browser tab: fill the available viewport and respect safe areas.
- iPhone Home Screen: provide an optional standalone web-app experience.
- Both platforms: keep the game functional if fullscreen or orientation locking fails.

Since iOS 26, WebKit has supported opening any website added to the Home Screen as a web app by default, subject to the user's selection. ([webkit.org](https://webkit.org/blog/17333/?utm_source=openai))

There is an especially relevant newly filed issue: **WebKit bug 336512, December 16, 2026**, reports a 59-point missing landscape region on an iPhone 15 Pro Max running iOS 27.3 when launching or resuming a standalone web app in landscape. This is an individual open bug report, not proof that every iPhone is affected. It is nevertheless directly relevant to this project. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=336512&utm_source=openai))

Test landscape launch, landscape resume and rotation in both directions. Do not hardcode a 59-pixel workaround.

### 16.3 Select quality from capability and measured performance

Three.js's `WebGLRenderer` requires WebGL2. WebGL1 support was removed in r163. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html))

At startup, inspect the actual context:

```ts
const gl = renderer.getContext() as WebGL2RenderingContext;

const capabilities = {
  maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
  maxSamples: gl.getParameter(gl.MAX_SAMPLES),
  maxTextureUnits: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),
  floatColorBuffer: !!gl.getExtension('EXT_color_buffer_float'),
  halfFloatColorBuffer:
    !!gl.getExtension('EXT_color_buffer_half_float'),
};

console.table(capabilities);
```

The color-buffer extensions are relevant to rendering into floating-point formats. The r187 `UnrealBloomPass` internally creates half-float targets. Verify framebuffer completeness for the actual target configuration and retain a fallback without HDR bloom. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/EXT_color_buffer_float))

A capability check establishes whether a feature is possible. It does not establish whether that feature is fast enough.

### 16.4 Recommended shipping quality matrix

These are my proposed **combined rendering and animation targets for this particular project**, to validate on real devices.

| Feature | Economy | Balanced — default | Portrait/high |
|---|---:|---:|---:|
| Target frame rate | 30 fps | 60 fps where sustainable | 60 fps |
| Initial DPR ceiling | 1.0 | 1.25 | 1.5 |
| Approx. triangles per character | 18–25k | 28–40k | 45–65k |
| Face base color | 512–1024² | 1024² | 1024–2048² |
| Hair atlas | 512² | 1024² | 1024–2048² |
| Hair specular lobes | 1 | 2 | 2 |
| Active hair segments per character | 8–12 | 16–24 | 28–40 |
| Active cloth segments per character | 4–6 | 8–12 | 12–20 |
| Facial SDF | Yes | Yes | Yes |
| Secondary facial normal detail | Minimal | Subtle | Subtle |
| Hair flyaways | Essential only | Moderate | Additional silhouette detail |
| Bloom | Faked glow or reduced | Controlled HDR bloom | Controlled HDR bloom |
| HDR target MSAA | Off | Off initially | 2× if measured viable |
| Character draw calls, per character | 5–7 | 7–10 | 9–13 |

The high tier should not automatically be enabled simply because the physical screen has high pixel density.

At 60 fps the entire game has approximately **16.67 ms** per frame; at 30 fps it has **33.33 ms**. That includes the village, Christmas tree, shadows, snow, camera, both characters, animation processing and post-processing.

For balanced mode, I would initially allocate:

| Work | Proposed budget |
|---|---:|
| Secondary motion for both characters | ≤ 1.0 ms CPU |
| Animation, facial state and skeleton processing | ≤ 2.0 ms CPU |
| Both visible characters | ≤ 4.0 ms GPU |
| Bloom and output processing | ≤ 3.0 ms GPU |

CPU and GPU execution can overlap; these values are diagnostic budgets, not quantities that should simply be summed into a total frame time.

### 16.5 Adaptive quality degradation order

When performance becomes insufficient, remove details in this order:

1. Reduce internal rendering resolution slightly.
2. Reduce bloom processing cost or use authored glow sprites.
3. Reduce isolated hair flyaways.
4. Remove the secondary hair specular lobe at distance.
5. Reduce distant clothing-chain counts.
6. Reduce distant hair-chain counts.
7. Switch distant character geometry to the next LOD.
8. Switch to a stable 30 fps mode if necessary.

**Do not remove the facial SDF, eye catchlights, lip gradient or distinctive hairstyle first.** These features carry much of the perceived character identity at relatively modest cost compared with high-resolution post-processing and extensive transparent overdraw.

Use hysteresis. Avoid changing quality every few frames when the measured frame time is close to a threshold. A reasonable starting policy is to require 2–3 seconds of sustained overload before decreasing quality and 10–15 seconds of headroom before restoring it.

### 16.6 Measure the entire render pipeline

Three.js resets renderer statistics automatically by default. With multiple passes, control that reset explicitly to obtain whole-frame draw-call statistics. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer?utm_source=openai))

```ts
renderer.info.autoReset = false;

function renderFrame(dt: number) {
  renderer.info.reset();

  composer.render(dt);

  const info = renderer.info;

  debugStats.drawCalls = info.render.calls;
  debugStats.triangles = info.render.triangles;
  debugStats.textures = info.memory.textures;
  debugStats.geometries = info.memory.geometries;
}
```

Texture count is not the same as GPU memory usage. Keep a separate asset-memory estimate and inspect real-device resource usage.

Safari 27.3's Web Inspector update is useful here: WebKit reports that canvas memory estimates now include GPU resources such as textures and buffers for WebGL and WebGPU canvases. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/?utm_source=openai))

---

## 17. Production handoff: what the character artist should deliver

I would require the following directory structure, or an equivalent documented asset manifest:

```text
characters/
├── her/
│   ├── source/
│   │   ├── character.blend
│   │   ├── hair-guides.blend
│   │   ├── face-landmarks.json
│   │   └── makeup-layers.kra
│   ├── reference/
│   │   ├── front.png
│   │   ├── three-quarter.png
│   │   ├── profile.png
│   │   ├── expression-sheet.png
│   │   └── hair-turntable.mp4
│   ├── runtime/
│   │   ├── character.glb
│   │   ├── character-lod1.glb
│   │   ├── face-sdf.png
│   │   ├── face-masks.ktx2
│   │   ├── hair-flow.ktx2
│   │   ├── springs.json
│   │   └── materials.json
│   └── validation/
│       ├── export-report.json
│       └── approved-lighting.png
└── him/
    └── ...
```

Use a `.vrm` instead of a `.glb` plus external spring configuration if the project has selected the VRM pipeline. Do not maintain two conflicting authoritative spring configurations.

### 17.1 Blender export validation

Before handing over an asset:

- Apply intended object transforms before final rigging and binding.
- Verify consistent real-world scale.
- Preserve the chosen custom normals.
- Export tangents where required by the hair shader.
- Preserve supplemental UV sets used by the face SDF.
- Preserve intended shape keys and shape-key normals.
- Verify that any non-deforming terminal spring nodes survive export.
- Avoid exporting unused control bones, but do not remove nodes required by the secondary-motion hierarchy.
- Inspect the exported asset in Three.js, not only in Blender's viewport.

The Blender 4.5 LTS glTF exporter exposes specific settings for shape keys, shape-key normals and tangents, skinning and deformation-bone filtering. These settings need deliberate verification for this character pipeline. ([docs.blender.org](https://docs.blender.org/manual/ko/4.5/addons/import_export/scene_gltf2.html?utm_source=openai))

A useful Blender-side reporting script:

```python
import bpy
import json
from pathlib import Path

report = {"meshes": [], "armatures": []}

for obj in bpy.context.scene.objects:
    if obj.type == 'MESH':
        mesh = obj.data
        mesh.calc_loop_triangles()

        keys = []
        if mesh.shape_keys:
            keys = [k.name for k in mesh.shape_keys.key_blocks]

        report["meshes"].append({
            "name": obj.name,
            "vertices": len(mesh.vertices),
            "triangles": len(mesh.loop_triangles),
            "uv_sets": [uv.name for uv in mesh.uv_layers],
            "materials": [
                s.material.name if s.material else None
                for s in obj.material_slots
            ],
            "shape_keys": keys,
            "scale": list(obj.scale),
        })

    elif obj.type == 'ARMATURE':
        report["armatures"].append({
            "name": obj.name,
            "bones": len(obj.data.bones),
            "deform_bones": sum(
                1 for b in obj.data.bones if b.use_deform
            ),
            "bone_names": [b.name for b in obj.data.bones],
        })

path = Path(bpy.path.abspath('//export-report.json'))
path.write_text(json.dumps(report, indent=2), encoding='utf-8')
print('Character report:', path)
```

This reports source mesh data, not the final evaluated glTF triangle count after modifiers, primitive splitting and vertex duplication. Compare it against an additional runtime GLB inspection.

### 17.2 Preserve an editable facial landmark sheet

The artist should store measurements for each original character rather than attempting to remember how the approved face was constructed.

The sheet should include:

- Face width and height.
- Eye aperture width and height.
- Inner and outer canthus positions.
- Iris diameter and placement.
- Nasal root, bridge, tip and alar width.
- Upper and lower lip contour and projection.
- Mouth corners.
- Chin projection and lower-face height.
- Profile silhouette and E-line overlay.
- Upper-lid fold and lower-lid volume.

These are **art-direction and consistency controls**, not a universal mathematical definition of attractiveness. A 2025 study of facial-profile perception reported differences in preferred lip projection between participant populations, reinforcing why E-line measurements should not be treated as a single fixed aesthetic law. ([pubmed.ncbi.nlm.nih.gov](https://pubmed.ncbi.nlm.nih.gov/41015420/?utm_source=openai))

The final judgment should come from the approved original character design viewed in motion, under the game's actual camera and lighting.

---

## 18. Acceptance checklist

The following is the checklist I would attach directly to the implementation task.

### A. Original character design

- [ ] Both characters are original fictional designs rather than reconstructions of identifiable people.
- [ ] Both read as adults with distinct facial structures.
- [ ] The female character has a clearly designed bridge, soft tip, delicate lower-lid volume, gradient lips and controlled glossy highlights.
- [ ] The male character has distinct almond-shaped eyes, a defined bridge, convincing jaw and clean chin transition.
- [ ] Both remain individually recognizable without hair, makeup or accessories.
- [ ] Neither face depends on a mathematically exact golden-ratio template.
- [ ] Front, three-quarter and profile views have been approved independently.
- [ ] Both faces retain their intended character when smiling, blinking and speaking.

### B. Facial geometry and shading

- [ ] Nose bridge reads under soft frontal illumination.
- [ ] Nose tip remains visible at 30°, 45°, 60° and 90° head rotations.
- [ ] The nose does not become a dark triangular patch under side lighting.
- [ ] Lips have actual volume, a controlled seam and convincing corners.
- [ ] Lower-lip gloss stays attached to the surface as the camera moves.
- [ ] The eye area remains readable without exaggerated black outlines.
- [ ] Aegyo-sal reads as subtle lower-lid volume, not a permanent dark eye bag.
- [ ] Face SDF transitions smoothly through left/right lighting changes.
- [ ] SDF transitions do not visibly pop when the light passes directly above or behind the character.
- [ ] Neck and face colors remain consistent.
- [ ] Makeup does not become fluorescent under the tree lighting.
- [ ] Eye whites maintain contrast without turning into glowing white discs.
- [ ] The face still looks intentional with bloom disabled.

**Reference for the desired production approach:** Shihao Gu's 2026 account of work on Tencent's *Light & Night* describes combining facial SDF, camera-relative lighting, morph targets and perspective correction rather than treating shading fixes independently. Raming's July 27, 2026 MingToon development article describes separate facial-shadow controls, four-direction SDF packing and front-projected facial UVs. These are particularly relevant implementation precedents, not instructions to reproduce either project's characters. ([cgbull.net](https://www.cgbull.net/en/projects/light-night/))

### C. Hair authoring and rendering

- [ ] The scalp is covered at all gameplay camera angles.
- [ ] The hairstyle has a coherent solid silhouette before adding flyaways.
- [ ] Root volume is present; hair does not appear painted onto the skull.
- [ ] Major locks overlap naturally and show intentional clumping.
- [ ] Hair cards have consistent root-to-tip directions.
- [ ] No obvious rectangular planes appear against snow or the bright tree.
- [ ] The primary anisotropic highlight follows the hair flow.
- [ ] The secondary highlight is softer and visually distinct.
- [ ] Mirrored UVs do not reverse highlights incorrectly.
- [ ] Backfaces do not produce black or inverted specular patches.
- [ ] Hair looks dark and rich without losing its internal color variation.
- [ ] Hair tips do not visibly disappear or sparkle when the camera moves away.
- [ ] The low-quality LOD retains the same recognizable hairstyle.

### D. Hair and clothing physics

- [ ] All active chains have the intended terminal nodes.
- [ ] VRM 1.0 chains contain no duplicated spring joints.
- [ ] Hair does not penetrate the skull during rapid head rotation.
- [ ] Long side locks do not consistently cross the eyes or mouth.
- [ ] Back hair interacts convincingly with shoulders and the coat.
- [ ] Scarf tails avoid the neck and upper torso.
- [ ] Coat hems avoid the thighs during walking and running.
- [ ] Hair and scarf have different inertia and damping.
- [ ] Adjacent cape chains do not visibly separate into unrelated strips.
- [ ] Idle wind is continuous, subtle and shared across neighboring locks.
- [ ] Running produces a believable trailing response.
- [ ] Jumping produces a visible but restrained delayed response.
- [ ] Landing settles without a violent bounce.
- [ ] Motion remains visually comparable at 30 and 60 fps.
- [ ] No chain explodes after a teleport, reconnection or background resume.
- [ ] Spring motion stops when the character runtime is disposed.

For VRM-specific validation, the official `VRMC_springBone` 1.0 specification defines the consecutive joint-pair interpretation, terminal-node behavior, center-space option, collider geometry and reference integration procedure. In particular, four listed joints normally mean **three simulated joint pairs**, not four, in VRM 1.0. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_springBone-1.0/README.md))

### E. Browser and mobile performance

- [ ] Both characters render concurrently in the same room.
- [ ] Both characters animate independently.
- [ ] Moving one player's head does not change the other player's facial shadow uniforms.
- [ ] Frame time is measured with WebRTC voice connected.
- [ ] Frame time is measured while snow and bloom are enabled.
- [ ] Target performance is sustained for a continuous 15-minute session.
- [ ] The quality fallback preserves facial identity and hair silhouette.
- [ ] No noticeable shader compilation freeze occurs when approaching the other player.
- [ ] Both portrait-quality and distant-quality shader variants are warmed before use where practical.
- [ ] No sustained growth in textures, geometries or retained character runtimes after repeated room joins.
- [ ] Landscape launch and landscape resume are tested on iPhone.
- [ ] Safari browser and Home Screen modes are both tested.
- [ ] Android fullscreen and non-fullscreen modes are both playable.
- [ ] Opening and closing text chat does not permanently disturb the camera framing.
- [ ] Foreground/background transitions do not leave the canvas black or the simulation unstable.

Use `renderer.compileAsync(scene, camera)` after setting up the intended scene lighting and materials to help reduce first-use compilation stalls. Three.js documents its use of `KHR_parallel_shader_compile` where supported. Warm the actual post-processing pipeline separately as well. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html))

---

## 19. Mandatory visual test sequence

I strongly recommend building a small internal **character inspection mode** rather than repeatedly walking through the village to diagnose art defects.

It should provide:

- Camera orbit and fixed-angle presets.
- Light azimuth and elevation controls.
- Warm/cool light presets.
- Bloom on/off.
- Makeup on/off.
- Facial SDF debug display.
- Hair coverage, flow and specular debug displays.
- Spring collider visualization.
- Wind strength slider.
- Walk, run, jump and landing animation buttons.
- Expression buttons.
- Forced quality-tier selection.
- Frame-time and draw-call display.

### Required screenshot matrix

Capture both characters under each combination:

| Camera | Lighting |
|---|---|
| Front | Neutral studio |
| Front | Warm Christmas tree |
| Front | Cold moonlight |
| Three-quarter left | Warm side light |
| Three-quarter right | Cool side light |
| Profile | Soft frontal fill |
| Slightly above | Tree backlight |
| Slightly below | Mixed village lighting |
| Gameplay distance | Normal night scene |
| Couple portrait | Actual final tree and bloom |

Then record the following approximately 30-second animation sequence:

```text
00–04 s   Idle, blink, subtle breathing
04–08 s   Slowly turn head left and right
08–12 s   Walk forward, stop
12–16 s   Accelerate into run
16–19 s   Jump and land
19–23 s   Rapid 180° turn
23–26 s   Walk into a gentle wind gust
26–30 s   Stop beside partner, smile, hold portrait pose
```

Record it on both target phones at the intended landscape display size.

The most revealing test is not the maximum-resolution screenshot. It is whether the characters still look beautiful when the camera is moving, the tree is glowing, the hair is responding to movement and the other player is speaking.

---

## 20. Final recommendation for *Giáng sinh của hai ta*

If I were responsible for shipping this particular gift, I would prioritize the following implementation:

| Component | Shipping choice |
|---|---|
| Character aesthetic | Original stylized-realistic East-Asian-inspired adult characters |
| Facial construction | Carefully sculpted geometry with individually approved landmark sheets |
| Face shading | Head-relative SDF shadow + soft normal-based lighting |
| Skin | Painted color variation, wrapped diffuse approximation, controlled specular |
| Makeup | Authorable texture layers baked into efficient runtime textures |
| Eyes | Separate iris/cornea treatment with deliberate catchlights |
| Hair geometry | Sculpted inner mass + layered directional cards |
| Hair lighting | Two shifted anisotropic lobes with root/tip variation |
| Hair movement | Grouped spring chains with sphere/capsule collisions |
| Clothing movement | Shared secondary-motion system with separate cloth presets |
| Network | Local cosmetic simulation, synchronized player actions |
| Rendering | Three.js r187 WebGL2 with controlled HDR bloom and fallback |
| Default quality | Balanced mobile configuration |
| Hero presentation | Dedicated two-person portrait camera beside the Christmas tree |

The most valuable additional feature would be a **beautiful, deliberately composed couple portrait moment**.

When the two players stand together near the tree, allow them to activate a gentle, smoothly interpolated portrait camera. Use a narrower field of view, enough physical camera distance to avoid facial perspective distortion, softly illuminated faces, a restrained breeze and a tree positioned behind and slightly to the side of the couple.

Keep the characters' eye lines and defining facial features visible. Let the hair settle naturally after they stop walking. Give the scarf a small delayed movement. Let the Christmas lights produce warm highlights in their eyes without washing out their expressions.

That moment will benefit more from excellent facial proportions, thoughtful light placement, coherent hair silhouettes and stable animation than from another hundred thousand polygons or a physically exhaustive skin-and-hair simulation.

**Build the characters for the moment the couple will remember, then optimize the renderer so that moment works reliably on both phones.**

## Cited URLs

