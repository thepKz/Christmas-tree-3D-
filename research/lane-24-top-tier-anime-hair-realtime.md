# Lane 24: Top-tier real-time anime hair

> model gpt-6.3-astra xhigh · 186 web searches · 3337s · attempt 1

# Giáng sinh của hai ta — Premium real-time anime hair

**Research lane 24/10 · December 18, 2026**  
**Target:** Blender 5.1 → meshopt-compressed GLB → Three.js r187, WebGL2, TypeScript, mobile landscape gameplay.

## Executive recommendation

Build both hairstyles as **art-directed, solid, tapered locks of polygonal hair**, not individual strands, particle hair, or stacks of transparent cards. Combine a carefully shaped underlying hair volume with separately modeled bangs, face-framing locks, silhouette accents and a deliberately broken, animated anime highlight.

The intended visual result is **a beautiful anime illustration that happens to move in three dimensions**, rather than a realistic hairstyle rendered with a cartoon filter.

For these two characters, I would start with the following specification:

| Feature | Her — long straight hair + beret | Him — soft layered K-idol hair |
|---|---:|---:|
| Height | 1.70 m | 1.80 m |
| Individually designed locks | 40 | 34 |
| Front/bang locks | 8 | 7 |
| Hair triangles, highest LOD | 7,500–9,000 | 4,800–6,000 |
| Hair triangles, gameplay LOD | 3,800–4,800 | 2,500–3,200 |
| Simulated chains, highest LOD | 9 | 4 |
| Simulated bone segments | 35 | 6 |
| Main hair draw calls | 1 | 1 |
| Outline draw calls | 1 | 1 |
| Highlight style | Broad, silky, broken blue-violet arc | Shorter, softer, fragmented charcoal-blue arc |
| Primary visual signature | Airy bangs, cheek locks and long flowing silhouette | Asymmetric part, lifted roots and layered temples |

**Evidence convention:** Published measurements and production examples are identified and cited below. The character-specific dimensions, shader constants, budgets and acceptance thresholds are my proposed engineering and art-direction targets, not purported measurements extracted from commercial games. No existing character meshes or proprietary assets are needed.

---

# Part I — Research findings

## 1. What premium anime productions actually do

### 1.1 The strongest mobile reference: Gakuen Idolmaster

QualiArts presented its production techniques at CEDEC on **August 21, 2024**. The official session specifically concerned obtaining high-end character graphics on mobile hardware. The production received further recognition at CEDEC Awards 2025. ([cedil.cesa.or.jp](https://cedil.cesa.or.jp/cedil_sessions/view/3000?utm_source=openai))

The published October 4, 2024 production breakdown reports:

| Component | Published polygon count |
|---|---:|
| Hair | **23,000–26,000** |
| Face | 8,200 |
| Body | 25,000–26,000 |
| Entire character | Approximately 60,000 |
| Entire character skeleton | 321 bones |

Hair represents approximately **38–43% of the reported character polygon budget**. The production concentrated geometry and bones around the head, even giving individual loose hairs their own animated controls. ([cgworld.jp](https://cgworld.jp/article/202410-cedec-imas.html))

Just as importantly, the team used:

- Carefully unwrapped hair UVs.
- A texture-controlled shading offset to describe hair flow.
- Separate characterization of lit and shaded colors.
- Rim and specular controls.
- Special handling for eyebrows behind bangs.
- Dynamic bones, collision bones and additional constraints.
- Meticulously positioned loose hairs rather than indiscriminately increasing hair density.

The production also extended and narrowed hair tips beyond their initially satisfactory shape to improve their finish. ([cgworld.jp](https://cgworld.jp/article/202410-cedec-imas.html))

**Implication for this project:** hair is worth spending geometry on. However, this game was designed around a single performer in its concert scenes, unlike your two characters exploring an environment through a browser. Do not transfer its entire native-game budget directly to WebGL.

### 1.2 Actual measurements from 37,000 anime hairstyles

The September 25, 2025 research paper **CHARM**, from researchers affiliated with Tsinghua University and Tencent, analyzed approximately 37,000 VRoid-derived hairstyles.

This is particularly useful because it provides statistical evidence instead of a single artist's preferred settings.

| Property | Published observations |
|---|---:|
| Hairstyles in dataset | Approximately 37,000 |
| Typical independent hair pieces | **25–130** |
| Typical control points per piece | 20–60 |
| Typical total control points | 1,000–6,000 |
| Typical hairstyle mesh | 7,000–50,000 faces |
| Common cross-sections | Diamond and triangular |
| Fundamental parameters | XYZ position, width, thickness |

The paper also explicitly distinguishes these volumetric anime hair pieces from realistic individual fibers. ([arxiv.org](https://arxiv.org/html/2509.21114v1))

Its Figure 11 contains measured width and thickness distributions. The distributions concentrate heavily at smaller values, with the width histogram falling sharply after approximately 0.02 normalized units. Since characters were normalized into a unit-sized range, 0.02 would correspond to roughly **3.4–3.6 cm** if height controls normalization for your characters. This is an approximate interpretation of the histogram, not a published sex-specific average or recommended width. ([arxiv.org](https://arxiv.org/html/2509.21114v1/images/hair_statistics.png))

### 1.3 More recent measurements: HairDeck, October 29, 2026

The **HairDeck** research preprint supplies especially relevant evidence for your procedural Blender generator and hair physics.

Its authors report:

- **67.4 hair pieces on average** in their ground-truth test examples.
- 438,672 spring-bone chains across 32,599 filtered hairstyles with chains — approximately **13.46 chains per hairstyle**.
- A measured median maximum segment turn of **14.1°** for artist-authored hair pieces in one geometry benchmark.
- Reference simulation at **60 Hz**, using drag 0.4 and zero gravity for generated chains.
- UV coordinates across the width and along normalized root-to-tip arc length.

These are dataset and experiment results, not universal production requirements. ([arxiv.org](https://arxiv.org/html/2610.40599v1))

One particularly valuable result: propagating an artist-specified root orientation along each lock using a rotation-minimizing **Bishop frame** reduced the measured mean width-orientation error to **7.5°**, compared with **24.7°** for an alternative that inferred the initial direction from three points and used least squares. ([arxiv.org](https://arxiv.org/html/2610.40599v1))

**Implication:** your script should store not only where a hair curve goes, but also which way its cross-section faces. Otherwise, even a beautiful centerline can produce strangely twisted or flattened locks.

### 1.4 VRoid demonstrates how much geometry can be saved

Pixiv's official VRoid optimization documentation provides a concrete comparison:

| Geometry configuration | Reported polygons |
|---|---:|
| Smoothness 15, diamond cross-section | 5,496 |
| Smoothness 7, open triangular cross-section | 1,304 |
| Restored front detail, simplified rear | **1,400** |

That is approximately a **74.5% reduction** between the first and final configurations. The documentation reports that the final front view retains essentially the original appearance. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/360013210674-How-to-decrease-the-number-of-hair-polygons?utm_source=openai))

Your game needs one modification to that principle: the third-person camera makes the **back of the hairstyle unusually important**. Preserve the visible outer rear silhouette; simplify concealed inner layers first.

### 1.5 What the artist community contributes

Several independent sources converge on similar construction principles:

- **Rikushoku, April 19, 2025:** establish the bangs from the front, correct their depth from the side, then subdivide, relax and split selected tips. Small accompanying locks should share compatible edge spacing with the larger lock they follow. ([note.com](https://note.com/rikuhayasaka/n/n0ca6ed441394))
- **UmityStudio, September 3, 2026:** demonstrates constructing six bang tips from one broad section, flattening the ends to 0.9, bending them to −0.2 in the tool's parameter space, and layering three rear sections rotated approximately ±45°. ([note.com](https://note.com/umitystudio/n/n342fe68ce348?hl=en))
- **Kaya, December 9, 2026:** documents inner and outer rear layers to prevent bald spots, manual volume creation, and substantially improved bangs after splitting their ends. ([note.com](https://note.com/kaya_vsinger/n/n13776b574c3c))
- **HaNo_PeNta, August 9, 2025**, collecting their earlier X demonstrations: reuse guides, vary lower portions, use shorter layered sections for short hairstyles, and attach accessories to the appropriate bone group. ([note.com](https://note.com/hanopenta/n/nf161d44f9723))
- **Pixiv's interview with award-winning VRoid creator Kobayashi, June 20, 2019:** emphasizes attractiveness from different angles and limiting bang movement because excessive displacement changes the perceived face. ([pixivision.net](https://www.pixivision.net/ja/a/4721?utm_source=openai))
- **Reddit VRoid discussions, December 2025 and November 2026:** artists recommend an additional differently shaped underlayer to break helmet-like silhouettes, and recessed center sections to conceal gaps between moving hair groups. These are useful anecdotal observations, not controlled benchmarks. ([reddit.com](https://www.reddit.com/r/VRoid/comments/1psduap/first_vroid_character_help/?utm_source=openai))

A July 8, 2025 original Bilibili Blender demonstration also combines moving highlights, adjustable tip transparency and visible eyes behind bangs. A Chinese-language Zhihu shading analysis illustrates how anisotropic reflection produces the characteristic ring rather than a conventional circular specular highlight. ([bilibili.com](https://www.bilibili.com/list/ml920451592?bvid=BV1SNGnzXEBp&oid=114816572202971&utm_source=openai))

I found useful Japanese, Chinese and English primary material, including X posts preserved by their creator, but no sufficiently verifiable NGA technical breakdown to use for numerical claims.

---

## 2. Comparing hair construction approaches

| Approach | Advantages | Disadvantages | Suitability |
|---|---|---|---|
| **A. Solid curve-generated locks** | Excellent silhouette control, predictable shading, scriptable, opaque depth testing | Can look like tubes if cross-sections and normals are wrong | **Best foundation** |
| **B. Hand-modeled polygon panels** | Excellent control over bangs, negative space, custom tips and painted linework | More labor-intensive; awkward to generate entirely automatically | **Best for hero bangs and framing locks** |
| **C. VRoid-style triangular/diamond pieces** | Very efficient, simple UVs, natural procedural generation | Repetition and faceting can become visible | **Best for secondary layers and LODs** |
| **D. Alpha-textured cards** | Fine strand detail with comparatively little geometry | Sorting, overdraw, disappearing edges, difficult inverted-hull outlines | Only very sparse accents if necessary |
| **E. Strand-based groom simulation** | Excellent realistic fiber behavior | Specialized rendering, simulation and antialiasing requirements | Not appropriate for this project |

The opaque-piece approach is supported by the actual anime geometry datasets and VRoid's construction techniques. By contrast, realistic hair research historically needed specialized approaches to depth sorting, and Unity's 2025 *Time Ghost* technical article describes a sophisticated strand-level LOD and simulation system. ([arxiv.org](https://arxiv.org/html/2610.40599v1))

Google's mobile graphics guidance, updated **February 26, 2026**, recommends minimizing transparency. Arm's August 14, 2026 mobile performance guidance identifies both transparent overdraw and excessively small triangles as sources of unnecessary fragment processing. ([developer.android.com](https://developer.android.com/games/optimize/materials?hl=en&utm_source=openai))

**Choose A + B + C.** Generate the base using curves, hand-direct the important front and silhouette pieces through editable control data, then use simplified profiles for concealed geometry and lower LODs.

---

## 3. Shape language: the difference between premium hair and a helmet

### 3.1 Design masses before strands

Professional grooming research describes a coarse-to-fine workflow: establish a few large clumps that define the silhouette, then subdivide them for detail. Anime drawing instruction similarly emphasizes flow from the parting, variation in thickness and curvature, and differentiation between front and rear layers. ([media.disneyanimation.com](https://media.disneyanimation.com/uploads/production/publication_asset/175/asset/a13-kaur.pdf?utm_source=openai#page=1))

Use three levels of visual hierarchy:

| Level | Proposed visual contribution | Purpose |
|---|---:|---|
| Primary masses | 65–70% | Recognizable silhouette and overall hairstyle |
| Secondary locks | 25–30% | Layering, direction, overlap and depth |
| Fine accents | 5–10% | Individuality, softness and motion |

These percentages describe visual emphasis, not triangle allocation.

A common procedural mistake is creating 60 interchangeable strands with similar width, curvature, length and spacing. That produces something resembling spaghetti, a mop or a plastic wig.

Instead, each important lock should have:

1. A believable origin near the part or crown.
2. A defined outward-facing surface.
3. A broad, readable middle.
4. A directional curve.
5. A deliberately placed end.
6. A relationship with neighboring locks.

### 3.2 Separate the hairstyle into functional layers

```text
                Crown / parting
                  ________
               /            \
              /  Base volume \
             /________________\
            /  Front   Side    \
           |   bangs    locks   |
           |    FACE            |
           |   framing     Rear |
           |    locks     layers|
            \             /     |
                         /      |
                    Outer tips  |
```

Recommended Blender organization:

```text
Hair_Her/
    ScalpCap
    CrownUnderBeret
    Bangs_Main
    Bangs_Fine
    Temple_Left
    Temple_Right
    FaceFrames
    Back_Inner
    Back_Outer
    SilhouetteAccents
    OutlineProxy
```

Keep these separate while authoring. Merge compatible geometry into one skinned hair mesh at export.

### 3.3 Bangs must frame the expression

This is particularly important because the owner is dissatisfied with the faces.

Bad hair can make a reasonable anime face appear wrong by:

- Hiding the eyebrows and therefore the expression.
- Making the forehead unnaturally short.
- Creating a straight horizontal edge across both eyes.
- Cutting through the pupils.
- Making the head appear too narrow or excessively tall.
- Casting dirty, highly fragmented shadows across the eyes.

Vook's Blender hair tutorial, published April 12, 2023 and updated September 25, recommends approximately **7–9 front locks** as a useful starting point for an illustrated anime hairstyle. ([vook.vc](https://vook.vc/n/5887?utm_source=openai))

For your female character, implement see-through bangs principally through **real gaps between solid pieces**, not through making the entire fringe partially transparent.

Recommended frontal composition:

- Three or four principal bang groups.
- Seven to nine visible ends.
- An asymmetric narrow opening near the middle.
- More forehead exposure toward one side.
- Longer locks near the temples.
- No identical comb-like spacing.
- No dominant lock covering the center of either pupil.

For the male character, use a single clearly readable diagonal part with a broad, soft swept group opposed by a smaller, shorter group.

### 3.4 Use attractive tip shapes

Avoid ending every lock with a symmetrical cone.

Use a mixture of:

- **Leaf tips:** wide body narrowing into a smooth point.
- **Chisel tips:** slightly diagonal ends, particularly useful for straight hair.
- **Split tips:** a primary point accompanied by a shorter secondary point.
- **Hooked tips:** subtle inward or outward curvature.
- **Tucked tips:** endings disappearing behind neighboring pieces.

My initial distribution would be:

| Tip type | Her | Him |
|---|---:|---:|
| Smooth leaf | 40% | 45% |
| Chisel | 25% | 10% |
| Split | 20% | 20% |
| Soft hook | 10% | 20% |
| Tucked | 5% | 5% |

Use physical splits selectively. If every end splits, the hairstyle becomes noisy and loses its controlled silhouette.

---

# Part II — Concrete implementation recipe

## 4. Blender 5.1 procedural modeling

### 4.1 Use a custom cross-section, not a circular tube

Blender 5.1 supports separate bevel objects, taper objects, per-point radius and tilt for curves. The bevel object's profile should be created in its local XY plane. ([docs.blender.org](https://docs.blender.org/api/5.1/bpy.types.Curve.html?utm_source=openai))

Suggested profiles:

```text
Circular tube — avoid for main locks

          ____
        /      \
       |        |
        \______/

Flattened lens — primary anime lock

          ______
       __/      \__
       \__________/

Asymmetric wedge — bangs / selected tips

             /\
          __/  \____
          \________/

Diamond — efficient secondary hair

            /\
       ____/  \____
       \          /
        \________/

Open triangular ribbon — concealed LOD hair

             /\
            /  \
```

Use a flattened cross-section with a gently convex outer surface and a less pronounced inner surface.

| Lock type | Width-to-thickness ratio | Cross-section vertices |
|---|---:|---:|
| Main straight rear hair | 5:1–8:1 | 6–8 |
| Female bangs | 4:1–7:1 | 6–8 |
| Face-framing locks | 4:1–6:1 | 6 |
| Male layered locks | 3:1–5:1 | 6 |
| Fine accents | 3:1–5:1 | 3–4 |
| Hidden underlayer | 6:1–10:1 | 3–4 |

These are proposed artistic ratios. The measured research establishes the use of variable width and thickness, not these exact ratios.

### 4.2 Generate editable Bézier guides

Use meters in the exported scene. For authoring convenience, store hairstyle dimensions in centimeters and convert them when creating Blender objects.

Example Blender Python helper:

```python
import bpy
import math

CM = 0.01

# Each coordinate is normalized relative to the total
# width and thickness of a hair lock.
PROFILE_LENS = [
    (-0.50,  0.00),
    (-0.30,  0.36),
    ( 0.00,  0.50),
    ( 0.32,  0.30),
    ( 0.50,  0.00),
    ( 0.26, -0.32),
    ( 0.00, -0.50),
    (-0.28, -0.30),
]


def make_profile(name, width_cm, thickness_cm):
    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions = '2D'
    data.resolution_u = 1

    spline = data.splines.new('POLY')
    spline.points.add(len(PROFILE_LENS) - 1)

    for p, (x, y) in zip(spline.points, PROFILE_LENS):
        p.co = (x * width_cm * CM,
                y * thickness_cm * CM, 0, 1)

    spline.use_cyclic_u = True
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.hide_render = True
    return obj


def make_lock(name, points_cm, radii, tilts_deg,
              profile, resolution=4):
    assert len(points_cm) == len(radii) == len(tilts_deg)

    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions = '3D'
    data.twist_mode = 'MINIMUM'
    data.resolution_u = resolution
    data.bevel_mode = 'OBJECT'
    data.bevel_object = profile
    data.use_fill_caps = True

    spline = data.splines.new('BEZIER')
    spline.bezier_points.add(len(points_cm) - 1)

    for p, xyz, radius, tilt in zip(
            spline.bezier_points, points_cm,
            radii, tilts_deg):
        p.co = tuple(v * CM for v in xyz)
        p.handle_left_type = 'AUTO'
        p.handle_right_type = 'AUTO'
        p.radius = radius
        p.tilt = math.radians(tilt)

    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return obj
```

This creates editable authoring curves. After conversion, inspect mesh winding, triangulation, UVs, normals and actual tip topology before export.

For a mature generator, I would implement a custom mesh sweep rather than permanently relying on evaluated bevel geometry. That gives explicit control over ring spacing, cross-section orientation, independent width/thickness, bone weights and UV coordinates.

### 4.3 Give each lock a tapered width profile

Use normalized arc length `t`, where 0 is the root and 1 is the tip.

| t | Female straight lock | Female bang | Male layered lock |
|---:|---:|---:|---:|
| 0.00 | 0.60 | 0.45 | 0.45 |
| 0.15 | 0.95 | 0.90 | 0.95 |
| 0.35 | 1.00 | 1.00 | 1.00 |
| 0.60 | 0.98 | 0.85 | 0.80 |
| 0.80 | 0.85 | 0.55 | 0.48 |
| 0.92 | 0.55 | 0.25 | 0.19 |
| 1.00 | 0.04 | 0.03 | 0.04 |

These are width multipliers, not absolute measurements.

For straight long hair, retain width substantially farther down the lock than for short male hair. Fully tapered long cones immediately produce a tentacle-like appearance.

At the very end, collapse to a clean tip vertex or a small chiseled edge during mesh cleanup. Do not leave a ring of almost coincident vertices that generates unstable normals.

### 4.4 Prevent procedural twisting

For a custom mesh sweep, propagate the cross-section orientation with minimal rotation:

```python
from mathutils import Vector


def transport_width(previous_tangent, tangent, previous_width):
    t0 = previous_tangent.normalized()
    t1 = tangent.normalized()
    rot = t0.rotation_difference(t1)
    width = rot @ previous_width
    width -= t1 * width.dot(t1)

    if width.length_squared < 1e-12:
        raise ValueError('Degenerate hair frame')

    return width.normalized()
```

Then construct each ring:

```python
W = transport_width(T_previous, T, W_previous)
D = W.cross(T.normalized()).normalized()

vertex = center + W * (u * width) + D * (v * thickness)
```

Seed the first `W` explicitly from the scalp and intended outward direction. Apply artistic roll after transporting the frame. Reject centerlines with discontinuous or nearly reversed tangents.

This is consistent with the rotation-minimizing frame approach evaluated in HairDeck. ([arxiv.org](https://arxiv.org/html/2610.40599v1))

---

## 5. Exact hairstyle recipe — Her

### Design goal

Elegant, gentle and adult. Her long, almost straight black hair should look silky without becoming a single shiny curtain. The beret and face-framing pieces should create a recognizable silhouette even in a small screenshot.

### 5.1 Dimensions

Assuming a stylized head around 22–23 cm tall and approximately 15–16 cm wide, use the following initial measurements. Scale transverse values proportionally if your actual head differs.

| Parameter | Proposed value |
|---|---:|
| Crown-to-longest-tip length | 64–70 cm |
| Width across rear hair near shoulders | 30–34 cm |
| Width near lower ends | 24–29 cm |
| Free crown volume above scalp | 1.8–2.5 cm |
| Compressed depth under beret | 0.6–1.0 cm |
| Side volume beyond skull | 1.5–2.2 cm |
| Rear volume beyond skull | 2.0–3.0 cm |
| Forehead-to-fringe clearance | 0.5–1.0 cm |
| Cheek-to-framing-lock clearance | 0.5–1.2 cm |
| Hair-to-scarf rest clearance | 0.8–1.5 cm |

### 5.2 Lock inventory

Widths are measured at the widest portion of each piece, not the tip.

| Region | Count | Width | Construction |
|---|---:|---:|---|
| Principal bangs | 5 | 1.2–2.2 cm | Flattened asymmetric lens |
| Fine bangs | 3 | 0.35–0.75 cm | Thin wedge |
| Face-framing locks | 4 | 1.0–2.1 cm | Curved lens |
| Temple/side layers | 6 | 1.8–3.0 cm | Flattened lens |
| Long rear primary panels | 9 | 3.0–5.0 cm | Broad shallow lens |
| Rear secondary locks | 9 | 1.3–2.8 cm | Diamond/lens |
| Silhouette accents | 4 | 0.25–0.65 cm | Thin solid ribbon |
| **Total** | **40** | | Plus the scalp cap |

Only a subset should be distinctly visible from any one angle.

### 5.3 Bangs: the most important modeling pass

Start with five substantial pieces and three narrow accompanying pieces.

Proposed layout, from the viewer's left toward the right:

```text
 Temple                                  Temple
    \                                       /
     \   \    \    |    /    /   /        /
      \   \    \   |   /    /   /        /
       \   \      gap     /             /
           ─── brow ──  ── brow ───
             ◉               ◉
```

- Place the principal part approximately **0.7–1.3 cm off center**.
- Leave one central opening of **0.5–0.9 cm**.
- Create three or four secondary openings of **0.2–0.55 cm**.
- Aim for **25–35% visible forehead area** within the fringe region in the neutral frontal pose.
- Offset neighboring tips vertically by **0.4–1.2 cm**.
- Let the longest central pieces end near the eyebrow line, not across the pupil centers.
- Leave the outermost pieces longer, approaching the eye corners.
- Add one narrow strand that shares a root with a main bang, separates near its lower third, and curves back toward it.

Do not perfectly mirror the fringe. Use symmetry to establish the underlying head, then give the visible locks an intentional asymmetry.

### 5.4 Face-framing locks

Create two on each side:

- Inner: approximately **20–26 cm**, ending around the jaw or upper neck.
- Outer: approximately **32–42 cm**, extending toward the collarbone.
- Lower-third inward sweep: **0.8–1.5 cm**.
- Offset corresponding left/right ends by **1–2.5 cm**.

These should guide the viewer's attention back toward her face instead of forming two straight vertical boundaries.

### 5.5 Rear silhouette

Because the player will see her from behind frequently, make this a hero feature.

Build:

1. A continuous recessed inner curtain.
2. A central outer group of broad flowing panels.
3. Outward-facing lateral panels wrapping toward the shoulders.
4. Several narrower secondary locks overlapping the transition between panels.
5. Four selectively placed fine accents.

Create a shallow U-shaped lower silhouette. The central hair should reach roughly **3–6 cm farther down** than the outer rear sections. Stagger neighboring ends rather than cutting a perfectly straight bottom edge.

Straight hair does not mean straight mathematical lines. Introduce large, subtle S-curves of approximately **1–2.5 cm lateral displacement** over the long span.

### 5.6 Beret integration

Do not put a finished hat onto a finished hairstyle and hope collision physics fixes it.

- Model a dedicated hat-on hairstyle.
- Tilt the beret approximately **8–14°**.
- Flatten the underlying crown in the contact region.
- Keep hair roots underneath the brim by approximately **2–4 mm**.
- Suppress hair highlights directly underneath the brim.
- Attach the beret to the head bone, not to simulated hair.
- Keep all locks rigid through the contact zone, starting their simulated sections below the brim.
- If a decorative clip is attached to a moving side lock, give it matching skeletal weights.

This retains believable compression without requiring a complex hat collider.

---

## 6. Exact hairstyle recipe — Him

### Design goal

Soft, attractive, youthful-adult K-idol styling: lifted roots, an asymmetric part and feathered layered sections. Avoid a spiky battle-anime hairstyle, a symmetrical mushroom cut or an inflated bowl.

### 6.1 Dimensions

| Parameter | Proposed value |
|---|---:|
| Crown volume above scalp | 2.5–3.5 cm |
| Front root lift | 2.0–3.0 cm |
| Side volume beyond skull | 1.0–1.8 cm |
| Rear volume beyond skull | 1.8–2.6 cm |
| Front lock length | 9–14 cm |
| Crown lock length | 8–13 cm |
| Temple lock length | 5–9 cm |
| Nape lock length | 3–6 cm |
| Main forehead opening | 2.0–3.5 cm |
| Parting split | 65:35 |

### 6.2 Lock inventory

| Region | Count | Width | Construction |
|---|---:|---:|---|
| Main swept bangs | 5 | 1.6–2.8 cm | Rounded wedge |
| Opposing bangs | 2 | 1.1–1.8 cm | Flattened lens |
| Temple/sideburn pieces | 2 | 0.7–1.3 cm | Narrow wedge |
| Side layers | 6 | 1.5–2.5 cm | Curved lens |
| Crown layers | 7 | 2.0–3.5 cm | Broad lens |
| Rear/nape layers | 8 | 1.2–2.5 cm | Lens/diamond |
| Silhouette accents | 4 | 0.3–0.75 cm | Narrow solid ribbon |
| **Total** | **34** | | Plus the scalp cap |

### 6.3 The characteristic K-idol fringe

Create a diagonal part about **2–2.8 cm off the centerline** of the head.

The larger group should rise slightly from the forehead before sweeping sideways and down. The smaller group should turn in the opposite direction, leaving a relaxed opening between them.

```text
        Lifted, asymmetric crown
            ___________
        ___/            \_
       /     ______       \
      /    /       \__     \
     |   /   \        \     |
     |  /     \        \    |
       eyebrow    eyebrow
          ◉          ◉
```

Specific directions:

- Establish one primary sweeping arc before creating its secondary pieces.
- Add a subtle comma-shaped ending to the most visible lock.
- Separate its neighbor by approximately **3–6 mm** near the tip.
- Expose most of one eyebrow.
- Let the opposite fringe overlap the eyebrow slightly without obscuring the gaze.
- Keep the crown rounded and asymmetric.
- Use progressively shorter pieces toward the ears and nape.
- Show part of each ear rather than surrounding both ears with identical black slabs.

A professional illustration tutorial on male short hair similarly recommends establishing the hairline, adding volume outside the skull, overlapping short clumps and keeping fine detail restrained. ([clipstudio.net](https://www.clipstudio.net/oekaki/archives/152318?utm_source=openai))

### 6.4 Prevent the spiky appearance

For him, the silhouette should be about **80% soft continuous arcs and 20% interrupted accents**.

Avoid:

- Long triangular spikes pointing in every direction.
- A perfectly circular outer contour.
- An obvious center seam.
- Identical curling tips.
- Excessive movement on the crown.
- Sharp undercut boundaries unless intentionally designed.

The premium appearance should come from the sweep of the hair, not from the number of spikes.

---

## 7. UV layout and custom normals

### 7.1 Use two UV sets

This is one of the most important pipeline decisions.

Unity's official Toon Shader documentation for its Angel Ring feature requires a second UV set. Artist MishojiYuki's May 29, 2025 breakdown also uses a separate vertically scrollable rectangular UV layout to combine artistic highlights with camera-responsive movement. ([docs.unity3d.com](https://docs.unity3d.com/Packages/com.unity.toonshader@0.10/manual/AngelRing.html))

Use the following contract:

| glTF attribute | Three.js r187 attribute | Purpose |
|---|---|---|
| `TEXCOORD_0` | `uv` | Strand texture, gradients, directional flow |
| `TEXCOORD_1` | `uv1` | Aligned angel-ring highlight |
| `NORMAL` | `normal` | Edited toon-shading normal |
| `TANGENT` | `tangent` | Anisotropic shading basis |
| `COLOR_0` | `color` | Artistic control masks |
| `JOINTS_0` | `skinIndex` | Hair skeleton indices |
| `WEIGHTS_0` | `skinWeight` | Hair skinning weights |

These names are confirmed in the actual Three.js r187 GLTFLoader implementation. In particular, the second UV set is **`uv1`, not `uv2`**. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

#### UV0 — strand space

```text
       U: across each lock
       0              1
Root   +--------------+  V = 0
       |              |
       |              |
       |              |
       |              |
Tip    +--------------+  V = 1
```

- U is the transverse location across the piece.
- V is normalized centerline arc length, not vertex index.
- Place the seam on the hidden inside of the lock.
- Keep the main outward-facing islands rectangular.
- Do not randomly rotate UV islands during packing.
- Assign multiple similar locks to deliberately varied atlas lanes.

#### UV1 — shared highlight space

Do **not** simply duplicate UV0.

If the long rear hair is 68 cm long and the bangs are 11 cm long, placing both highlights at `V = 0.4` puts them at completely different physical heights.

Instead, align the second UV's vertical coordinate to the same physical region of the head, based on the rest-pose crown and a designed curved highlight surface.

An initial mapping in centimeters:

```python
ring_v = 0.5 + (distance_from_crown_cm - ring_center_cm) / 14.0
ring_v = max(0.0, min(1.0, ring_v))
```

Use a center approximately **6–9 cm below the free crown**, adjusted at the sides and under the beret. Fade the highlight permission mask to zero outside the intended zone.

The objective is a visually continuous arc across neighboring locks, even though their actual lengths differ.

### 7.2 Texture allocation

A useful artist reference is HaNo_PeNta's documented **512 × 1024** VRoid hair material divided into four **128 × 1024** vertical lanes. Juan Salice's ArtStation NPR breakdown separately packs hair reflections, internal linework and shading properties into texture channels. ([note.com](https://note.com/hanopenta/n/nf161d44f9723))

For your custom shader, I recommend:

| Texture | Resolution | Contents |
|---|---:|---|
| `hairFlow.png` | 512 × 512 | Packed directional shading and material masks |
| `hairRing.png` | 512 × 128 | Hand-painted broken highlight shapes |
| `hairRamp.png` | 128 × 4 | Optional alternative lighting palettes |
| `bangShadow.png` | 256 × 256 | Forehead shadow mask or SDF |

Share the main flow texture between both characters if possible.

Suggested `hairFlow` packing:

| Channel | Meaning |
|---|---|
| R | Shading-boundary offset, neutral at 0.5 |
| G | Cavity/exposure mask, white = exposed |
| B | Anisotropic shift variation, neutral at 0.5 |
| A | Specular permission |

Suggested vertex color packing:

| Channel | Meaning |
|---|---|
| R | Outline width multiplier |
| G | Rim-light permission |
| B | Stable per-lock variation |
| A | Angel-ring visibility |

Avoid storing important shader data in arbitrary custom GLB attributes unless the compression pipeline explicitly preserves them.

### 7.3 Edit normals to produce clean shadows

**This is probably the most important technical improvement after modeling.**

At GDC 2015, Arc System Works explained that unintended vertex normals are a major source of undesirable cel shading and that the team manually controlled normals on major model features. ([media.gdcvault.com](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf#page=6))

The March 28, 2022 *Shin Megami Tensei V* production breakdown describes a directly relevant hair problem: conventional normal mapping made large hair locks resemble tentacles. The team instead generated and blended spherical normal information in the shader, adding directional hair texture separately. ([cgworld.jp](https://cgworld.jp/article/2203-283megaten5.html?utm_source=openai))

#### Recommended Blender workflow

1. Duplicate the hairstyle's broad silhouette into a simplified smooth proxy.
2. Remove individual grooves and fine tips from that proxy.
3. Smooth the crown into an ellipsoidal volume.
4. Build a second smooth proxy for the long rear curtain.
5. Transfer custom face-corner normals from the corresponding proxy.
6. Blend transferred normals with the original geometric normals.
7. Preserve more geometric influence at important ridges and tips.

Blender 5.1 supports nearest-face-interpolated Data Transfer operations and scripted custom split normals. ([docs.blender.org](https://docs.blender.org/manual/en/5.1/modeling/modifiers/modify/data_transfer.html?utm_source=openai))

Initial normal blending ratios:

| Region | Proxy normal | Original normal |
|---|---:|---:|
| Crown | 85% | 15% |
| Broad rear hair | 80% | 20% |
| Main bangs | 65% | 35% |
| Face-framing locks | 60% | 40% |
| Outer tips | 40% | 60% |

```python
from mathutils import Vector


def blend_normal(geometric, proxy, amount):
    g = Vector(geometric).normalized()
    p = Vector(proxy).normalized()
    if g.dot(p) < 0.0:
        p.negate()
    return g.lerp(p, amount).normalized()

# normals_per_loop must match mesh.loops order.
mesh.normals_split_custom_set(normals_per_loop)
mesh.update()
```

Use the ellipsoidal proxy only around the head. Extending sphere-derived normals all the way down her back will produce unnatural lighting.

**Do not call `geometry.computeVertexNormals()` after loading.** That would replace the artistic normals you just created.

---

# Part III — Hair shader

## 8. Compare the principal angel-ring techniques

The anime angel ring, or *天使の輪*, is the bright, usually broken reflection band across the hair.

### Technique A — Painted highlight texture

Paint the band directly onto the hair texture or into a separate mask.

**Advantages:**

- Perfect control over silhouette and color.
- Stable on phones.
- Very inexpensive.
- Beautiful in static portraits.

**Disadvantages:**

- Can appear painted onto the model when the camera rotates.
- Does not naturally respond to lights.

VRoid's official documentation demonstrates independent hair base, shading and highlight controls, including completely suppressing highlights for a flatter anime treatment. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/360000424241-How-to-create-anime-characters-how-to-create-anime-style-textures?utm_source=openai))

### Technique B — Camera-projected or scrolling highlight

Use a dedicated UV channel and shift the sampled highlight depending on camera orientation.

The official Unity Toon Shader supports a camera-oriented angel ring with horizontal offset range **0–0.5** and vertical offset range **0–1**, defaulting to **0.3 vertically**. These are Unity-specific settings, not direct Three.js equivalents. ([docs.unity3d.com](https://docs.unity3d.com/Packages/com.unity.toonshader@0.10/manual/AngelRing.html))

The *Sakura Wars* CEDEC 2020 character presentation also describes a dedicated additive hair highlight texture with controllable movement based on the camera angle. ([cedil.cesa.or.jp](https://cedil.cesa.or.jp/cedil_sessions/view/2328.html?utm_source=openai)



**Advantages:**

- Maintains the recognizable anime highlight even under unfavorable lighting.
- Easy to art-direct independently of the environment.
- Can be tuned specifically for the third-person camera.
- Does not require realistic hair physics or strand shading.

**Disadvantages:**

- Excessive movement makes the highlight look like a reflection sliding over a plastic helmet.
- A naive implementation produces a continuous stripe across every lock.
- Incorrect UV placement causes the highlights on short bangs and long back hair to appear at completely different heights.

### A particularly relevant 2026 production example

Ryan Juckett's presentation on *Never's End*, **GDC, March 9–13, 2026**, contains an unusually useful breakdown of controllable toon hair specular, especially slides 48–53.

The implementation:

1. Aligns hair flow vertically in UV space.
2. Places roots at the top and tips at the bottom.
3. Controls the specular line's position along the strand.
4. Offsets that position according to camera pitch.
5. Adjusts the line according to surface curvature relative to the camera.
6. Uses gloss masks to separate individual clumps.
7. Suppresses unwanted highlights based on the direction of hair flow.

The presentation explicitly demonstrates baseline positions of **0.3, 0.5 and 0.7**. It also provides separate artistic response curves for side and overhead viewing angles. ([media.gdcvault.com](https://media.gdcvault.com/gdc2026/Slides/Juckett_Ryan_HowWeDrawA3DSpriteWorldTheStylizedArtOfNeversEnd.pdf))

This is particularly applicable to our project because the camera can orbit, look down and look up at the characters.

Another very recent reference is **HexaDrive's Unreal Fest Tokyo 2026 presentation, published December 1, 2026**. Its research section explicitly compares three angel-ring behaviors:

- Changing which part of the ring is visible with camera direction.
- Moving the ring's shape with the camera.
- Keeping the shape fixed while changing the highlight inside it.

Importantly, these are presented as look-development experiments, not necessarily three systems used simultaneously in the finished application. ([docswell.com](https://www.docswell.com/s/EpicGamesJapan/KY83D3-TOONLOOKDEV_UFTOKYO26))

**The third behavior is exceptionally suitable for these two characters.** Keep the designed highlight silhouette substantially fixed, and introduce motion within it.

---

### Technique C — Shifted anisotropic specular, Kajiya–Kay

This is the more physically inspired solution.

Instead of calculating specular reflection primarily from the surface normal, calculate it from the direction in which the hair grows.

The foundational implementation is Thorsten Scheuermann's *Practical Real-Time Hair Rendering and Shading*, SIGGRAPH 2004. It uses two differently shifted specular lobes, separate colors and exponents, a texture to vary the shift and a noise mask for the secondary highlight. ([history.siggraph.org](https://history.siggraph.org/wp-content/uploads/2022/12/2004-Talks-Scheuermann_Practical-Real-Time-Hair-Rendering-and-Shading.pdf?utm_source=openai#page=1))

A modern anime production example is NetEase's *Finding Harmony in Anime Style and Physically Based Rendering*, GDC 2022. Chen Zhou describes using Kajiya–Kay with an explicitly controlled single hair highlight band, rather than allowing every local light to produce another competing highlight. ([media.gdcvault.com](https://media.gdcvault.com/GDC%2B2022/Speaker%2BSlides/Finding%2BHarmony%2Bin_Chen_Zhou.pdf#page=30))

#### Mathematics

Let:

- `T` = normalized root-to-tip direction.
- `N` = normalized surface normal.
- `L` = direction from surface to light.
- `V` = direction from surface to camera.
- `H` = half-vector between light and camera.

The basic anisotropic highlight is:

```glsl
float d = dot(T, H);
float sinTH = sqrt(max(0.0, 1.0 - d * d));
float specular = pow(sinTH, exponent);
```

Shift the highlight along the strand by perturbing the tangent:

```glsl
vec3 shiftedT = normalize(T + shift * N);
```

For the simplified mobile implementation:

```glsl
float hairSpecular(
    vec3 T, vec3 N, vec3 H,
    float shift, float exponent
) {
    vec3 Ts = normalize(T + shift * N);
    float d = dot(Ts, H);
    return pow(max(0.0, 1.0 - d * d), exponent * 0.5);
}
```

The second version avoids an explicit square root by halving the exponent.

#### Recommended starting values

These are proposed look-development settings, not published game constants.

| Parameter | Her | Him |
|---|---:|---:|
| Primary exponent | 64 | 48 |
| Secondary exponent | 20 | 16 |
| Primary shift | +0.10 | +0.08 |
| Secondary shift | −0.12 | −0.09 |
| Per-lock shift variation | ±0.035 | ±0.045 |
| Secondary intensity relative to primary | 15–25% | 10–18% |
| Primary highlight edge softness | 0.04–0.08 | 0.06–0.10 |

A Chinese Zhihu implementation analysis from 2021 also illustrates the characteristic anisotropic result with an exponent of **100**, giving a useful reference for the sharper end of the range. ([zhihu.com](https://www.zhihu.com/tardis/zm/art/341317623?utm_source=openai))

For our characters I would deliberately start softer than that.

**Advantages:**

- Responds naturally to turning the head.
- Produces convincing directional shine.
- Can distinguish silky straight hair from softer layered hair.
- Particularly attractive in close-ups.

**Disadvantages:**

- Requires trustworthy hair-flow vectors.
- Can generate scattered, irregular highlights across stylized geometry.
- Multiple real-time lights can create visual noise.
- Strongly dependent on normal and tangent quality.

---

### Technique D — Hybrid painted band + anisotropic reflection

**This is my recommendation for Giáng sinh của hai ta.**

Use an authored highlight shape to determine *where highlights are permitted*, and a limited anisotropic calculation to determine *how brightly those permitted areas respond*.

There is good production precedent for separating these concerns. Florian Neumann's ArtStation breakdown of anime character busts demonstrates two independently painted hair-highlight masks, whose visibility is then controlled by lighting. The *Idolmaster Starlit Season* Unreal Fest 2022 presentation also explicitly identifies hair-highlight shape as part of the character material's authored control data. ([florianneumann.artstation.com](https://florianneumann.artstation.com/projects/wrxO6w?utm_source=openai))

More recently, Ahn WonChul of Netmarble described the *MONGIL: STAR DIVE* hair material at Unreal Fest Tokyo 2026. The team retained an already effective anisotropic response, improved the overall illumination, consolidated masks to reduce redundant texture samples, and added subtle volume cues. The slides were published **December 1, 2026**. ([docswell.com](https://www.docswell.com/s/EpicGamesJapan/K3JXGY-MONGIL_UFTOKYO26))

#### Comparison of the four methods

| Method | Art direction | Motion quality | Mobile cost | Recommendation |
|---|---|---|---|---|
| Painted only | Excellent | Limited | Very low | Distant LOD |
| Camera-controlled angel ring | Excellent | Good | Low | Regular gameplay |
| Pure shifted anisotropy | Moderate | Excellent when tuned | Moderate | Not alone |
| Painted mask + controlled anisotropy | Excellent | Excellent | Low–moderate | **Close-up and primary quality mode** |

The critical implementation rule is:

> The anisotropic calculation must not be allowed to destroy the artist-designed shape of the highlight.

For example:

```glsl
float response = mix(0.65, 1.0, anisotropicSpecular);
float finalHighlight = paintedBand * glossMask * response;
```

Avoid:

```glsl
float finalHighlight = paintedBand + anisotropicSpecular;
```

The latter produces unrelated shiny patches outside the designed band.

---

## Making the angel ring look hand-drawn

A perfectly smooth horizontal band is one of the easiest ways to make anime hair look cheap.

The highlight should have a deliberately designed rhythm.

```text
BAD

══════════════════════════════
══════════════════════════════

Uniform, mechanically continuous.

BETTER

  ▰▰▰▰   ▰▰▰▰▰▰    ▰▰   ▰▰▰
    ▰       ▰▰      ▰

Several major shapes, small secondary accents,
unequal widths, interrupted edges.
```

### Shape specifications for the primary highlight

| Feature | Her | Him |
|---|---:|---:|
| Major visible highlight islands, front ¾ view | 4–7 | 3–5 |
| Small secondary islands | 3–6 | 2–4 |
| Main physical band thickness | 1.2–2.0 cm | 0.8–1.5 cm |
| Small accent thickness | 0.20–0.50 cm | 0.20–0.40 cm |
| Neighboring lock height differences | 0.2–0.5 cm | 0.3–0.7 cm |
| Camera-induced vertical travel | ±0.6–0.9 cm | ±0.5–0.7 cm |
| Approximate interrupted portion of band | 30–45% | 40–55% |

These are design targets for this specific pair.

Use long, slightly curved highlights for her. On him, shorten and angle the highlight shapes so they follow the side-part sweep.

Do not generate the interruptions using animated random noise. Paint the interruption pattern or generate it once from deterministic lock IDs.

A particularly useful practical technique is to give a large lock **one large highlight and one small satellite highlight**, while an adjacent smaller lock receives none.

The density of detail then has a visual hierarchy instead of becoming uniform glitter.

---

## Three.js implementation: hair UV and shader contract

For the scripted pipeline I would standardize the exported attributes before writing the final shader.

### Recommended GLB layout

| glTF semantic | Three.js attribute | Purpose |
|---|---|---|
| `POSITION` | `position` | Final lock geometry |
| `NORMAL` | `normal` | Edited toon-lighting normal |
| `TANGENT` | `tangent` | UV tangent, including handedness |
| `TEXCOORD_0` | `uv` | Lock texture coordinates |
| `TEXCOORD_1` | `uv1` | Ring coordinate and per-lock variation |
| `COLOR_0.rgb` | `color.rgb` | Encoded independent outline normal |
| `COLOR_0.a` | `color.a` | Outline width control |
| `JOINTS_0` | `skinIndex` | Hair bone indices |
| `WEIGHTS_0` | `skinWeight` | Hair bone weights |

This is consistent with the actual attribute mapping in Three.js **r187**, released October 30, 2026. ([github.com](https://github.com/mrdoob/three.js/releases?after=r66&utm_source=openai))

### UV0 — Vertical lock coordinates

```text
            U → across lock

          0             1
          ┌─────────────┐
 Root  0  │             │
          │  │ │   │    │
          │  │ │   │    │
          │  │ │   │    │
          │  │ │   │    │
 Tip   1  └─────────────┘

          V → along lock
```

Here, root = 0 and tip = 1 refer to the final shader's UV convention. Verify this after Blender-to-glTF conversion rather than assuming the editor's vertical orientation is identical.

Use **arc length**, not point index, to calculate the longitudinal coordinate.

### UV1 — Shared highlight coordinates

This is the important improvement for the long female hairstyle.

Do not place her bangs' highlight at 35% of their length and her 60 cm back hair's highlight at the same percentage. They would not line up anatomically.

Instead, construct the second coordinate around a designed ring crossing on every guide:

```python
# All distances in metres.
# s: arc length to current ring of vertices
# s_ring: desired highlight crossing on this guide

ring_v = max(0.0, min(1.0,
    0.5 + (s - s_ring) / 0.20
))

uv1 = (lock_variation_01, ring_v)
```

A `0.20 m` mapping range means:

- `0.05 UV` = 1 cm.
- `0.025 UV` = 5 mm.
- `0.01 UV` = 2 mm.

Generate the desired crossing from a common head-relative guide surface, then apply artist-selected corrections at the temples, part and bangs.

Ensure the mesh has sufficient longitudinal sampling around that crossing. A clamped UV coordinate must not interpolate from a distant tip directly into the highlight region.

### Packed hair control texture

One **512 × 1024 RGBA** control texture per hairstyle is a sensible starting point. Use 1024 × 1024 if the hair receives a large amount of unique painted detail.

| Channel | Content | Meaning |
|---|---|---|
| R | Gloss mask | Where highlights can occur |
| G | Ambient visibility | Root and overlap shading |
| B | Tip transmission mask | Fine, exposed ends |
| A | Rim eligibility | Where edge light is allowed |

An uncompressed, mipmapped 512 × 1024 RGBA8 image occupies approximately **2.67 MiB** of GPU memory. Two such maps require about **5.33 MiB**, before texture compression.

A June 28, 2025 VRoid artist breakdown independently demonstrates using a 512 × 1024 texture, directional blur and UV adjustments to introduce longitudinal hair detail without modeling every strand. ([note.com](https://note.com/mojibakegimmick/n/nc8383e971745))

Set masks to `THREE.NoColorSpace`. Color textures should use `THREE.SRGBColorSpace`. Perform shading in linear space and let the post-processing output stage handle display conversion. ([threejs.org](https://threejs.org/manual/pages/color-management.html?utm_source=openai))

### Important: the glTF tangent is not automatically the hair direction

If UV0 is laid out with U across the lock and V along it, the strand direction is the **bitangent**, not the tangent.

The glTF specification defines the bitangent using the cross product of the normal and tangent, multiplied by the handedness component. ([registry.khronos.org](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html))

```glsl
vec3 N = normalize(vNormal);
vec3 U = normalize(vTangent.xyz);

// Re-orthogonalize after interpolation and skinning.
U = normalize(U - N * dot(N, U));

vec3 T = normalize(cross(N, U)) * vTangent.w;
```

Check the result with a debug visualization:

```glsl
outColor = vec4(T * 0.5 + 0.5, 1.0);
```

Adjacent locks flowing in the same direction should not alternate between opposite colors.

If heavily modified diffuse normals make the reconstructed direction inaccurate, bake the actual guide direction separately or reconstruct the geometric tangent frame independently. The artistic diffuse normal and the physical strand-flow direction have different responsibilities.

Three.js r187's skinning shader chunk transforms tangents only when `USE_TANGENT` is active. Its standard program selection does not automatically request tangents for every custom shader. Explicitly wire the tangent attribute and its skinning path in the hair shader. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/skinnormal_vertex.glsl.js))

---

## Proposed production hair shader

This is an original, simplified WebGL2 implementation of the hybrid method. It assumes normalized vectors in the same coordinate space and linear-space colors.

```glsl
float shiftedHairLobe(
    vec3 T, vec3 N, vec3 H,
    float shift, float exponent
) {
    vec3 Ts = normalize(T + N * shift);
    float d = dot(Ts, H);
    return pow(max(0.0, 1.0 - d*d), exponent * 0.5);
}

float softBand(float coord, float center, float halfWidth) {
    float x = coord - center;
    float aa = max(fwidth(x), 0.004);
    return 1.0 - smoothstep(
        halfWidth - aa,
        halfWidth + aa,
        abs(x)
    );
}

vec3 shadeAnimeHair(
    vec3 N,
    vec3 T,
    vec3 V,
    vec3 L,
    vec4 mask,
    vec2 ringUV,
    float cameraPitch,
    vec3 shadowColor,
    vec3 baseColor,
    vec3 lightColor,
    vec3 highlightColor,
    vec3 rimColor
) {
    float NoL = dot(N, L);
    float NoV = clamp(dot(N, V), 0.0, 1.0);

    vec3 h = L + V;
    vec3 H = h * inversesqrt(max(dot(h,h), 1e-5));

    // Stable per-lock variation, not time-varying noise.
    float j = ringUV.x * 2.0 - 1.0;

    // Three-tone diffuse ramp.
    float aa = max(fwidth(NoL), 0.025);
    float mid = smoothstep(-0.12-aa, -0.12+aa, NoL);
    float lit = smoothstep( 0.48-aa,  0.48+aa, NoL);

    vec3 col = mix(shadowColor, baseColor, mid);
    col = mix(col, lightColor, lit);
    col *= mix(0.68, 1.0, mask.g);

    // Authored band, modest view-dependent motion.
    float center = 0.5
        + 0.040 * clamp(cameraPitch, -1.0, 1.0)
        + 0.018 * j
        + 0.012 * (1.0 - NoV);

    float band = softBand(ringUV.y, center, 0.038);
    float gloss = mask.r;

    // Controlled anisotropic response.
    float primary = shiftedHairLobe(
        T, N, H, 0.10 + 0.035*j, 64.0
    );

    float secondary = shiftedHairLobe(
        T, N, H, -0.12 + 0.025*j, 20.0
    );

    float spec = band * gloss
        * (0.62 + 0.30*primary + 0.08*secondary);

    // Reduce, but do not completely lose, shine in shade.
    spec *= mix(0.45, 1.0, mid);
    col += highlightColor * spec;

    // Directional, masked rim.
    float rim = smoothstep(0.56, 0.90, 1.0-NoV);
    rim *= smoothstep(-0.35, 0.55, NoL);
    col += rimColor * (0.16 * rim * mask.a);

    // Stylized transmission through thin tips.
    float back = max(dot(-L, V), 0.0);
    col += vec3(0.050, 0.022, 0.018)
         * mask.b * back * back;

    return col;
}
```

This is a shader core, not a complete `ShaderMaterial`. Supply the skinned vertex varyings, uniforms, fog, appropriate light directions and the project's output pipeline separately.

For his material, change the primary exponent to 48, reduce the band's half-width to approximately `0.028`, and lower its overall brightness.

For regular gameplay on weak phones, compile a variant without the second lobe. For the lowest quality tier, remove both lobes but retain the controlled band.

---

## Black hair: color direction for the Christmas village

The couple should both read as black-haired, without becoming an undifferentiated black shape against the night sky.

I would distinguish their hair subtly through undertone and reflectivity rather than visibly different hair dyes.

### Suggested palette

These are **sRGB artistic swatches**, not measured values from another game.

| Region | Her: silky cool black | Him: soft charcoal black |
|---|---|---|
| Deep overlap | `#10111D` | `#11121B` |
| Shadow mass | `#191B2B` | `#191C27` |
| Base | `#25293D` | `#252B36` |
| Lit clump | `#343A52` | `#343B47` |
| Main highlight target | `#626C91` | `#565F73` |
| Small highlight target | `#828DB0` | `#707D91` |
| Cool outline | `#0C0D18` | `#0E1019` |
| Warm reflected edge | `#896558` | `#776052` |

For the additive shader above, derive the additive highlight contribution from the difference between the desired highlight and the lit base, in linear space.

```ts
const lit = new THREE.Color('#343A52');
const target = new THREE.Color('#626C91');
const highlightContribution = target.clone().sub(lit);
```

Do not directly add the entire target color to the base.

### Environmental response

Use three lighting components:

1. **Cool overhead fill:** maintains dark blue-violet volume.
2. **Warm directional tree contribution:** creates golden edges on the tree-facing side.
3. **Subtle moonlight rim:** separates the character from dark buildings and trees.

The Christmas tree may contain hundreds of visible bulbs, but the hair should not calculate hundreds of individual reflections.

Represent the tree as one broad lighting influence for character shading, with strength attenuated by distance. Near the tree, allow the primary ring to become slightly warmer without turning orange.

The hair should be reflective, **not emissive**. Keep it below the bloom threshold in ordinary lighting. Reserve conspicuous bloom for the tree, decorative lights and magical particles.

Three.js's `UnrealBloomPass` applies a luminance threshold and a chain of blurred mip levels. The final output should use the project's tone mapping and `OutputPass`, not a second manual gamma correction. ([threejs.org](https://threejs.org/docs/pages/UnrealBloomPass.html))

---

## Hair shadows on the forehead and face

This is one of the highest-priority improvements for the owner's complaint about the faces.

Even a well-modeled anime face can appear disconnected from its hairstyle if the bangs produce no contact shadow.

Conversely, a detailed realistic shadow map can make an anime character look dirty, exhausted or angry.

### Published production approaches

CyberAgent's **April 5, 2024** graphics engineering presentation discusses the exact problem of jagged fringe shadows produced by ordinary scene shadow maps. Its custom solution uses a restricted shadowing region and can decouple the artistic self-shadow direction from the primary shading light. ([developers.cyberagent.co.jp](https://developers.cyberagent.co.jp/blog/archives/46998/))

NetEase's GDC 2022 presentation describes a hair-shadow proxy with the same skinning data as the source geometry and a small position offset, used to modify the character's indirect illumination. ([media.gdcvault.com](https://media.gdcvault.com/GDC%2B2022/Speaker%2BSlides/Finding%2BHarmony%2Bin_Chen_Zhou.pdf#page=30))

A practical Chinese open-source Unity URP example by FlowingCrescent demonstrates a separate hair-rendering layer for fringe shadowing. Anime Shading Plus documents a related implementation involving offset sampling of a dedicated hair-depth texture. ([github.com](https://github.com/FlowingCrescent/CelShadingWithFringeShadow_URP?utm_source=openai))

### Comparison for our implementation

| Approach | Quality | Cost | Weakness |
|---|---|---|---|
| Painted forehead shadow | Good | Very low | Does not follow major hair movement |
| Head-relative projected shadow mask | Very good | Low | Requires correctly authored projection |
| Hair-only depth and offset sampling | Excellent when tuned | Moderate | Extra pass; screen-edge and overlap issues |
| Dedicated character shadow map | Excellent | Moderate–high | Additional resolution, bias and rendering costs |
| Ordinary village shadow map | Inconsistent | Already present | Often inadequate for fine facial details |

### Recommendation: head-relative fringe shadow mask

For this project, her central bangs and most of his fringe should have very limited physical motion. That makes a controlled mask especially viable.

Create a mask in the face UV space, derived from the actual final fringe.

1. Put the character in the neutral expression.
2. Project the bangs onto the forehead using a controlled front-above light direction.
3. Bake a high-contrast mask.
4. Simplify small shadow teeth that harm the expression.
5. Keep the most important gaps between bangs.
6. Soften the edge slightly.
7. Store the result in an available face control texture channel.
8. Apply small directional shifts in the face shader.

#### Starting settings

| Parameter | Her | Him |
|---|---:|---:|
| Downward shadow offset | 0.35–0.65 cm | 0.4–0.8 cm |
| Lateral travel | ±0.25 cm | ±0.35 cm |
| Edge softness | 0.08–0.16 cm | 0.10–0.18 cm |
| Lit-skin darkening | 12–20% | 14–22% |
| Additional darkening in existing shadow | 3–7% | 4–8% |

Avoid simply multiplying the facial SDF shadow and hair shadow together at full intensity.

```glsl
// faceShade: 0 = lit, 1 = fully shaded
// fringeMask: 0 = no fringe shadow, 1 = fringe shadow

float additionalShadow = fringeMask
    * mix(0.18, 0.05, faceShade);

vec3 fringeTint = vec3(0.92, 0.76, 0.78);

faceColor = mix(
    faceColor,
    faceColor * fringeTint,
    additionalShadow / 0.24
);
```

This produces a warmer, relatively delicate contact shade instead of a black stripe across the face.

Use an independently authored upper-face eligibility mask so that the effect cannot unexpectedly travel across the nose, lips or chin.

For a higher-quality portrait mode, the mask can later be replaced with dynamic hair-only depth sampling.

---

## Eye-through-bangs rendering

There are three different effects that artists often describe as transparent anime bangs:

1. The physical gaps between locks reveal the face.
2. Thin hair near the forehead partially reveals skin color.
3. Eyebrows and selected eyelash lines remain readable even when covered by opaque hair.

They should not all be implemented with ordinary alpha blending.

### What production teams do

Cygames published a detailed engineering demonstration on **January 15, 2016**, comparing depth offset, explicit draw ordering, stencil masking and destination-alpha blending for drawing eyebrows through hair. The article explains why excessive depth offsets can cause eyebrows to appear in front of unrelated geometry, including a hand. ([tech.cygames.co.jp](https://tech.cygames.co.jp/archives/2588/))

NetEase's GDC 2022 approach used programmable blending in its G-buffer for see-through hair. ([media.gdcvault.com](https://media.gdcvault.com/GDC%2B2022/Speaker%2BSlides/Finding%2BHarmony%2Bin_Chen_Zhou.pdf#page=30))

The much more recent *MONGIL: STAR DIVE* presentation, December 2026, is particularly instructive. With G-buffer modifications unavailable and concerns about making all the bangs translucent, the team used a second eyebrow structure with camera offset to preserve eyebrow visibility without changing the fringe material. ([docswell.com](https://www.docswell.com/s/EpicGamesJapan/K3JXGY-MONGIL_UFTOKYO26))

### Recommended approach for our WebGL2 renderer

**Keep the hair opaque. Make the see-through effect primarily geometric.**

For her:

- Preserve real forehead gaps.
- Keep both irises unobstructed in the ordinary frontal pose.
- Allow a few narrow locks to cross the outer eyebrow region.
- Optionally reveal the covered eyebrow at 25–40% strength.

For him:

- Permit more overlap on the longer side of the part.
- Reveal the eyebrow at 20–35% strength where needed.
- Do not draw a second iris or bright eye highlight across opaque hair.

### Optional stencil implementation

For portrait mode:

1. Draw all normal opaque scene geometry, including hair and faces.
2. Redraw the eligible fringe subset without color writes, using equal-depth testing, and write a unique character stencil ID.
3. Draw a simplified duplicate eyebrow/upper-lash mesh, testing against that character's stencil ID.
4. Use muted color and partial opacity.
5. Disable the overlay progressively at side angles.

Example material settings:

```ts
const fringeStencil = {
  colorWrite: false,
  depthTest: true,
  depthWrite: false,
  depthFunc: THREE.EqualDepth,
  stencilWrite: true,
  stencilRef: characterId, // 1 or 2
  stencilFunc: THREE.AlwaysStencilFunc,
  stencilZPass: THREE.ReplaceStencilOp,
};

const browOverlay = {
  transparent: true,
  opacity: 0.32,
  depthTest: false,
  depthWrite: false,
  stencilWrite: true,
  stencilWriteMask: 0,
  stencilRef: characterId,
  stencilFunc: THREE.EqualStencilFunc,
};
```

These are state settings for explicitly ordered passes. The fringe stencil draw must use the same skinning and position calculation as the visible fringe.

Enable the stencil buffer on the actual render target used by the character passes:

```ts
const target = new THREE.WebGLRenderTarget(width, height, {
  depthBuffer: true,
  stencilBuffer: true,
  type: THREE.HalfFloatType,
});
```

Three.js stencil testing is disabled by default, and render targets also default to having no stencil attachment. Setting `stencil: true` on the renderer alone does not configure an independently created composer target. ([threejs.org](https://threejs.org/docs/pages/Material.html))

For camera-angle fading:

```glsl
float frontal = dot(headForward, headToCamera);
float browThroughHair = smoothstep(0.45, 0.85, frontal);
```

This fades the effect from approximately 63° off-axis to full strength near 32°.

The stencil IDs must be distinct for the two players. Test them standing face-to-face and overlapping on screen.

**Do not implement globally transparent bangs as the first solution.** Android's mobile rendering guidance, updated February 26, 2026, and Arm's August 14, 2026 performance analysis both emphasize avoiding excessive transparency, overdraw and very small triangles. ([developer.android.com](https://developer.android.com/games/optimize/materials?hl=en&utm_source=openai))

---

## Hair outlines: use a second normal field

This is one of the most valuable documented findings in the research.

Arc System Works published its CEDEC 2024 *Guilty Gear Toon Line Control Techniques* materials on **July 2, 2025**.

The presentation explains that edited hair normals, especially spherical ones, can make inverted-hull outlines extrude in inappropriate directions.

The solution is to have independent normals for lighting and outline expansion.

Arc System Works also describes:

- Vertex-color alpha `0.0`: no outline.
- Vertex-color alpha `0.5`: normal width.
- Vertex-color alpha `1.0`: double width.
- Thinner outlines on fine hair and feathers.
- Moving the hull backward in depth to suppress internal outlines.
- Accounting for both camera distance and field of view.

These are actual documented production controls, not speculative reconstruction. ([docswell.com](https://www.docswell.com/s/ASW_Academy/KVP3QE-GG-Toonline))

### Why this matters particularly for our characters

We want the hair's diffuse lighting to behave like a smooth unified mass, while the silhouette should still follow the shape of the individual locks.

Using the same spherical normal for both produces one or more of these defects:

- Missing outlines inside bangs.
- Broken contours at sharp hair edges.
- Outlines expanding sideways from tips.
- Thick black shapes between overlapping locks.
- Hair that looks separated into dozens of black sausages.

### Recommended normal pipeline

Before transferring the lighting normals:

1. Generate smooth geometric outline normals.
2. Average across UV seams belonging to the same continuous surface.
3. Preserve independent values for separate locks that happen to touch.
4. Encode the result in `COLOR_0.rgb`.
5. Store width in `COLOR_0.a`.
6. Transfer the separate lighting normals using the head/hair proxy.

```python
# Given an outline normal in exported mesh-local coordinates.
encoded = (
    n.x * 0.5 + 0.5,
    n.y * 0.5 + 0.5,
    n.z * 0.5 + 0.5,
    outline_weight,
)
```

Remember that generic color values are not automatically transformed like spatial vectors during Blender's coordinate conversion. Encode the vector in the final mesh-local basis, or explicitly convert it in the shader.

The outline vertex shader must also skin this vector with the bone matrices using a direction vector (`w = 0`). Otherwise the outline will remain in the rest-pose orientation when the hair swings.

Arc System Works repurposed tangents for its second normal field. We should not do that here because the hair anisotropy calculation needs the original tangent. The color attribute is suitable if we explicitly skin the decoded normal ourselves. ([docswell.com](https://www.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng))

### Outline width allocation

Recommended implementation targets, in actual internal render-target pixels:

| Region | Close-up | Gameplay |
|---|---:|---:|
| Main exterior hair contour | 1.4–1.9 px | 0.8–1.2 px |
| Bangs against skin | 0.75–1.15 px | 0.45–0.75 px |
| Large face-framing locks | 1.0–1.4 px | 0.6–0.9 px |
| Interior overlapping locks | 0–0.45 px | 0–0.25 px |
| Fine wisps | 0–0.40 px | Usually disabled |
| Last 5–10% of pointed tips | Taper toward zero | Taper toward zero |

A width of zero means locally avoiding extrusion; it is not a promise that all backfaces will be invisible on open or badly intersecting geometry. Test those regions explicitly.

### Screen-space expansion

After computing the skinned view-space outline normal and the ordinary clip-space position:

```glsl
vec4 clip = projectionMatrix * viewPosition;
vec4 d = projectionMatrix * vec4(viewOutlineNormal, 0.0);

vec2 dirPx = (d.xy * clip.w - clip.xy * d.w)
           * uViewportPx;

dirPx /= max(length(dirPx), 1e-5);

float widthPx = uOutlineWidthPx * (2.0 * color.a);
clip.xy += dirPx * (2.0 * widthPx / uViewportPx) * clip.w;

gl_Position = clip;
```

Use `THREE.BackSide`, normal depth testing and disable depth writes for the outline pass. Use a dark chromatic outline rather than absolute black.

`uViewportPx` must reflect the current render target dimensions, not the CSS dimensions of the phone screen.

This is especially important because Three.js r187 changed how viewport and scissor dimensions interact with pixel ratio when a render target is bound. ([github.com](https://github.com/mrdoob/three.js/wiki/Migration-Guide?utm_source=openai))

---

## Hair physics: what is actually worth simulating?

Premium anime hair is usually better when its **designed shape survives motion**.

A physically plausible collection of independently simulated locks is not necessarily attractive. Anime hairstyles depend on carefully arranged gaps, overlaps and negative spaces. Unrestricted simulation can destroy those design decisions.

### Three principal approaches

| System | Advantages | Disadvantages | Suitability |
|---|---|---|---|
| Hand-animated hair bones | Exact artistic control, predictable silhouettes | Additional animation work for every movement | His short hair; special poses |
| Spring-bone chains | Inexpensive, responsive to arbitrary player movement | Requires tuning and colliders | **Her long hair and limited bangs** |
| Cloth / dense rigid-body simulation | More complex folding and interaction | CPU cost, greater clipping risk, harder determinism | Unnecessary for this project |

Capcom's November 27, 2023 RE ENGINE presentation explicitly distinguishes chain simulation for hair and small accessories from more expensive cloth simulation, and describes selecting collision shapes according to the equipped character parts. ([docswell.com](https://www.docswell.com/s/CAPCOM_RandD/KJL1PE-RE2023?utm_source=openai))

A June 2024 virtual-live production breakdown by Indie-us Games describes using Kawaii Physics for hair specifically because it can retain the modeled shape while adding secondary movement. ([docswell.com](https://www.docswell.com/s/indieusgames/K4Q2XJ-2024-06-14-175045?utm_source=openai))

### Published numerical reference points

| Source | Documented values |
|---|---|
| VRoid Studio official hair bounce controls | 1–16 bones per group |
| VRoid fixed point | 0.01–0.99 |
| VRoid stiffness | 0–1 |
| VRoid gravity | 0–1 |
| VRoid hit radius | 0–0.1 |
| VRoid/MMD artist 室星よると, October 2, 2023 | Usually 2 locks grouped together, 6–8 bones; experimented with 10 bones per lock |
| UniVRM 1.0 component defaults | Stiffness 1.0, drag 0.4, gravity 0, radius 0.02 m |
| Three-vrm spring bone 3.6.1 runtime defaults | Stiffness 1.0, drag 0.4, gravity 0, radius **0.0 m** |

Sources: VRoid documentation, original MMD artist breakdown, UniVRM implementation and pixiv's versioned TypeScript source. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/900006910023-I-want-to-edit-hair-bounce?utm_source=openai))

Notice the difference between UniVRM and three-vrm's default collision radius. Set it explicitly.

Another important production data point: QualiArts' *IDOLY PRIDE* presentation, published May 18, 2022, reports increasing the entire character model from approximately 18,000 to 28,000 polygons compared with its preceding game, adding roughly 20 secondary-motion bones and using up to approximately 70 auxiliary bones on some models. Those are whole-character figures, not hair-only budgets. ([developers.cyberagent.co.jp](https://developers.cyberagent.co.jp/blog/archives/35674/))

### Recommended library

Use:

```bash
npm install @pixiv/three-vrm-springbone@3.6.1
```

The character need not use the full VRM material pipeline. The spring joints can be constructed around ordinary Three.js bones loaded from the existing GLB.

This is particularly attractive because version **3.6.0, November 24, 2026**, added spring-bone angular limits, and **3.6.1, December 1, 2026**, is the subsequent published maintenance release visible in the research. ([github.com](https://github.com/pixiv/three-vrm/releases?utm_source=openai))

The library supports sphere, capsule and plane colliders, as well as cone, hinge and spherical limit types. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/index.ts))

---

## Her hair physics configuration

### Bone grouping

Do not give all 30–40 visible locks their own independent chains.

Group them into larger motion regions:

```text
               HEAD
          ┌─────┴─────┐
     Front locks    Rear curtain
       L   R        L  CL  CR  R
       │   │        │   │   │   │
       ○   ○        ○   ○   ○   ○
       ○   ○        ○   ○   ○   ○
       ○   ○        ○   ○   ○   ○
                    ○   ○   ○   ○

       Optional two small fringe-tip joints
```

| Region | Chains | Simulated segments per chain | Total |
|---|---:|---:|---:|
| Back curtain | 4 | 4 | 16 |
| Face-framing locks | 2 | 3 | 6 |
| Selected fringe tips | 2 | 1 | 2 |
| Crown and beret | 0 | 0 | 0 |
| **Total** | **8** | | **24** |

Add terminal child nodes where required. With one terminal per chain, this means 32 chain nodes for 24 simulated segments.

Most secondary locks should share neighboring major-chain skin weights.

### Proposed spring parameters

The following are starting values for **three-vrm's solver at a fixed 60 Hz**, not transferable Unity, MMD or Blender damping constants.

| Region | Stiffness | Drag force | Gravity power | Hit radius | Cone limit per joint |
|---|---:|---:|---:|---:|---:|
| Upper back | 1.20–1.50 | 0.48–0.58 | 0.02–0.06 | 0.018–0.025 m | 7–10° |
| Middle back | 0.80–1.10 | 0.38–0.48 | 0.04–0.08 | 0.016–0.022 m | 10–14° |
| Lower back | 0.55–0.85 | 0.32–0.42 | 0.06–0.12 | 0.012–0.018 m | 12–18° |
| Front locks | 1.15–1.55 | 0.48–0.60 | 0.02–0.06 | 0.008–0.014 m | 6–10° |
| Tiny fringe tips | 1.8–2.5 | 0.60–0.75 | 0 | 0.004–0.007 m | 3–5° |

The VRM spring-bone specification defines drag as a 0–1 deceleration parameter, with retained inertia proportional to `1 - dragForce`. The hit radius is expressed in meters. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md?plain=1&utm_source=openai))

A higher drag value means less retained motion in this particular solver.

### Motion targets



The important distinction is between **the amount of motion and the quality of its timing**. Long, straight hair should feel like a soft, continuous mass with a little independent movement at the ends, not eight independent rubber tentacles.

The following are proposed animation acceptance targets for this character, not published measurements from a particular commercial game.

| Movement | Back-hair tip displacement | Face-framing displacement | Bang displacement |
|---|---:|---:|---:|
| Idle breathing | 0.2–0.6 cm | 0.1–0.3 cm | Almost zero |
| Walking | 1.5–3.5 cm | 0.5–1.2 cm | 0.1–0.3 cm |
| Running | 5–10 cm | 1.0–2.5 cm | 0.3–0.6 cm |
| Sudden 90° turn | 6–12 cm | 1.5–3 cm | 0.3–0.7 cm |
| Jump/landing | 4–9 cm | 1–2.5 cm | 0.2–0.6 cm |
| Abrupt stop | 3–6 cm overshoot | 0.5–1.5 cm | Under 0.4 cm |

Measure these relative to the corresponding rigidly head-attached rest pose, not in world space.

Target settling times:

- Bangs: **0.10–0.20 seconds**.
- Face-framing hair: **0.20–0.35 seconds**.
- Main back hair: **0.35–0.60 seconds**.
- At most one clearly visible secondary overshoot after stopping.

The very ends should move last. The upper section should lead the motion and remain relatively composed.

### What actual game developers do differently

There is particularly relevant recent evidence from UNICO's October 9, 2026 development diary for *Little Recollector*. The programmer describes several important decisions:

1. Connected physical sections simulate movement from the roots toward the tips.
2. Inertia from the beginning of a run is insufficient to maintain an attractive swept-back hairstyle throughout constant-speed running.
3. The desired hair angle is therefore adjusted according to character velocity, including during falling.
4. Large deflections receive additional damping so that the hair does not suddenly hit a hard angular stop.

This is a remarkably applicable solution for our walk/run/jump character controller. ([unico-inc.jp](https://unico-inc.jp/game/to-return/blog/index.php?p=66))

Cygames also described revising its secondary-motion system during development of *Umamusume*. Early hair motion had an undesirable rigid and floating appearance when the character tilted her head. The team adjusted gravity, resistance and material stiffness for individual characters and costumes. The presentation took place November 13–14, 2021, with its archived transcript published February 16, 2022. ([revent.8card.net](https://revent.8card.net/columns/7oq3cf82kt))

**Implementation implication:** do not try to obtain every desirable hairstyle pose by tweaking a passive spring. Combine an authored target pose with restrained secondary simulation.

### Add velocity-dependent posing

Create an additional non-simulated parent bone above each main back-hair spring chain:

```text
Head
 ├── Hair_Back_L_Anchor
 │    └── Hair_Back_L_01
 │         └── Hair_Back_L_02
 │              └── Hair_Back_L_03
 │                   └── Hair_Back_L_04
 │                        └── Hair_Back_L_End
 ├── Hair_Back_CL_Anchor
 ├── Hair_Back_CR_Anchor
 └── Hair_Back_R_Anchor
```

The anchor provides deliberate running and falling poses. The chain underneath adds delayed physical movement.

Starting targets:

| State | Backward pose bias | Additional upward lift |
|---|---:|---:|
| Standing | 0° | 0° |
| Walking | 2–4° | 0° |
| Running | 7–12° | 2–4° |
| Fast falling | 3–6° | 6–10° |
| Sudden stop | Return toward 0° | Spring-driven |

For a freely hanging 45 cm section, 10° of rotation moves the tip approximately 7.8 cm horizontally. That is already significant motion at this scale.

Example TypeScript control logic:

```ts
import * as THREE from 'three';

const deg = THREE.MathUtils.degToRad;

class HairPoseDriver {
  private pitch = 0;
  private readonly rest: THREE.Quaternion;
  private readonly delta = new THREE.Quaternion();

  constructor(
    private readonly anchor: THREE.Object3D,
    private readonly bendAxis: THREE.Vector3,
    private readonly strength = 1,
  ) {
    this.rest = anchor.quaternion.clone();
    this.bendAxis.normalize();
  }

  update(dt: number, forwardSpeed: number, verticalSpeed: number) {
    const run = THREE.MathUtils.smoothstep(forwardSpeed, 0, 4.5);
    const fall = THREE.MathUtils.smoothstep(-verticalSpeed, 0, 6);

    const target = deg(9 * run + 6 * fall) * this.strength;
    const response = target > this.pitch ? 9 : 6;

    this.pitch = THREE.MathUtils.damp(
      this.pitch, target, response, dt,
    );

    this.delta.setFromAxisAngle(this.bendAxis, this.pitch);
    this.anchor.quaternion.copy(this.rest).multiply(this.delta);
  }
}
```

Choose the local bend axis and its sign from the exported skeleton. Do not assume that Blender's local X axis will bend the hair backward after export.

Use slightly different strengths across the four back anchors, e.g. `0.92, 1.00, 1.04, 0.96`.

These differences should be stable constants, not randomized every frame.

For backward running or strafing, derive the bend direction from the character's local horizontal velocity instead of blindly applying the forward-running pose. Keep lateral deflection noticeably smaller than backward deflection.

### Prevent the hair from cutting through the beret, scarf and shoulders

This is one of the places where a beautiful Blender render most frequently fails once the character becomes playable.

**Solve the resting geometry first.** No reasonable mobile spring-bone solver should be expected to repair a hairstyle which already intersects the costume in its bind pose.

#### Beret

- Bind the beret entirely to the head.
- Bind all hair beneath the beret rim entirely to the head.
- Create a dedicated compressed crown shape for the hat-on version.
- Remove permanently invisible interior polygons if the beret cannot be removed.
- Start dynamic hair below the exit point from the beret.
- Maintain approximately **2–4 mm** of modeled clearance at the visible rim.
- Add a narrow, painted contact shadow immediately below the rim.
- Let one or two larger locks emerge past the rim near the temples.

Do not put springs on the hair directly trapped under the hat.

If the beret will become removable, author a `HatCompression` shape key or a separate crown mesh. The rest of the hairstyle can remain identical.

#### Scarf

For the scarf, I would explicitly model the hair as passing **outside and behind** the scarf, with the two long face-framing locks passing in front.

Do not arbitrarily allow a chain to switch sides during movement.

- Maintain 5–10 mm between the inner surface of the resting hair and the scarf.
- Place the first movable back-hair section sufficiently high to follow the head, but tune the second section to clear the scarf.
- Give the rear curtain a subtle outward bend at collar height.
- Give the two front locks a slightly forward resting curve.
- Place collision proxies on the scarf, not just the neck underneath it.

If the scarf itself moves, use a collider parented to its principal animated bone. Do not initially implement full hair-versus-cloth collision.

#### Collision rig

VRM 1.0's standard spring-bone model supports spherical and capsule colliders. It tests the tail of each simulated joint against collision geometry, using the joint's hit radius. This is not a continuous full-mesh collision system. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md))

Proposed collision setup, assuming approximately adult human proportions:

| Collider | Shape | Radius | Attachment |
|---|---|---:|---|
| Upper cranium | Sphere | 8.0–9.0 cm | Head |
| Lower rear head | Sphere | 6.0–7.0 cm | Head |
| Left cheek | Sphere | 2.5–3.5 cm | Head |
| Right cheek | Sphere | 2.5–3.5 cm | Head |
| Neck | Capsule | 4.5–5.5 cm | Neck |
| Scarf front | Horizontal capsule | 3.0–4.0 cm | Upper chest |
| Scarf rear | Horizontal capsule | 3.0–4.0 cm | Upper chest |
| Left shoulder | Capsule | 4.5–5.5 cm | Left clavicle |
| Right shoulder | Capsule | 4.5–5.5 cm | Right clavicle |
| Upper back | Horizontal capsule | 5.0–7.0 cm | Chest |
| Mid back | Horizontal capsule | 5.0–6.5 cm | Spine |

These are **starting proxy dimensions**, not anthropometric measurements or known game settings. Position the proxies against the actual finished clothed mesh.

A horizontal capsule here means that its centerline runs approximately across the body. Set its endpoints to follow the local torso or scarf width.

Do not test every chain against all eleven colliders.

| Chain region | Relevant colliders |
|---|---|
| Bangs | Head, appropriate cheek |
| Left face lock | Left cheek, front scarf, left shoulder |
| Right face lock | Right cheek, front scarf, right shoulder |
| Upper back hair | Rear head, neck, rear scarf |
| Lower central back | Upper back, mid back |
| Lower outer back | Upper back, mid back, corresponding shoulder |

Aim for roughly **50–75 joint-versus-collider tests per simulation tick** on her highest gameplay physics setting.

For perspective, VRChat's official mobile avatar rules specify hard limits of 8 PhysBone components, 64 affected transforms, 16 colliders and 64 collider checks. Those are platform-specific limits, not WebGL limits, but they provide a useful real production reference for restrained mobile secondary motion. ([creators.vrchat.com](https://creators.vrchat.com/avatars/avatar-performance-ranking-system/?utm_source=openai))

### Avoid hair-to-hair collision initially

Many closely spaced clumps with independent collision bodies can produce constant jitter and unnecessary computation.

A May 26, 2026 Blender-to-MMD artist breakdown by うんたま documents a practical workflow of initially weighting the hair fully to the head, adding graded weights toward the tips, and disabling interfering hair rigid-body collisions after encountering instability. This is an individual artist's experience, not a universal MMD rule, but the workflow translates well here. ([note.com](https://note.com/unun_______unun/n/n7ecf1c8e5fda))

For this project, use the following cheaper method:

1. Share spring bones across neighboring locks.
2. Give overlapping neighboring locks suitably similar skin weights.
3. Add very small differences in response and stiffness.
4. Limit the angular range of the chains.
5. Author enough overlap in the hair mesh that ordinary movement cannot open a visible hole through the rear curtain.

Only consider additional constraints between chains if the silhouette still breaks during extreme turns.

---

## Runtime spring-bone implementation for Three.js r187

### Use the physics package without converting the entire project to VRM

There is an especially useful update for this project.

**`three-vrm` 3.6.0, released November 24, 2026, introduced support for `VRMC_springBone_limit`.** Version 3.6.1 followed on December 1, 2026. The spring-bone package exposes cone, hinge and spherical limit implementations. Its published peer-dependency declaration permits Three.js versions from r137 onward, although the 3.6.1 development dependency was r186. Test the actual r187 combination in this project. ([github.com](https://github.com/pixiv/three-vrm/releases?utm_source=openai))

This matters because restrained angular motion is particularly valuable for the face-framing locks, beret, bangs and scarf.

Use:

```bash
npm install three@0.187.0 @pixiv/three-vrm-springbone@3.6.1
```

The existing meshopt GLB pipeline can remain in place. A plain GLB containing named bones can be connected programmatically to the spring-bone manager.

You do not have to adopt VRM's full humanoid, expression or MToon material system.

### Programmatic setup

The following uses the public joint, collider and manager interfaces in the 3.6.1 implementation. The cone angle is expressed in **radians**, not degrees. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneLimitCone.ts))

```ts
import * as THREE from 'three';
import {
  VRMSpringBoneManager,
  VRMSpringBoneJoint,
  VRMSpringBoneLimitCone,
  VRMSpringBoneCollider,
  VRMSpringBoneColliderShapeSphere,
  VRMSpringBoneColliderShapeCapsule,
  type VRMSpringBoneColliderGroup,
} from '@pixiv/three-vrm-springbone';

const springs = new VRMSpringBoneManager();

function sphere(
  parent: THREE.Object3D,
  offset: THREE.Vector3,
  radius: number,
) {
  const shape = new VRMSpringBoneColliderShapeSphere({
    offset, radius,
  });
  const collider = new VRMSpringBoneCollider(shape);
  parent.add(collider);
  return collider;
}

function capsule(
  parent: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
) {
  const shape = new VRMSpringBoneColliderShapeCapsule({
    offset: start,
    tail: end,
    radius,
  });
  const collider = new VRMSpringBoneCollider(shape);
  parent.add(collider);
  return collider;
}

interface HairSegment {
  stiffness: number;
  drag: number;
  gravity: number;
  radius: number;
  limitDeg: number;
  groups: VRMSpringBoneColliderGroup[];
}

function registerChain(
  nodes: THREE.Object3D[],
  params: HairSegment[],
  center: THREE.Object3D,
) {
  if (nodes.length !== params.length + 1) {
    throw new Error('Missing hair terminal node');
  }

  for (let i = 0; i < params.length; ++i) {
    const p = params[i];
    const bone = nodes[i];
    const child = nodes[i + 1];

    if (child.parent !== bone || child.position.lengthSq() < 1e-10) {
      throw new Error(`Invalid hair chain: ${bone.name}`);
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
      p.groups,
    );

    joint.center = center;
    joint.limit = new VRMSpringBoneLimitCone({
      angle: THREE.MathUtils.degToRad(p.limitDeg),
    });

    springs.addJoint(joint);
  }
}
```

Example configuration for one rear chain:

```ts
const upperGroup = { colliders: [rearHead, neck, scarfRear] };
const lowerGroup = { colliders: [upperBack, midBack] };

registerChain(
  [back01, back02, back03, back04, backEnd],
  [
    {
      stiffness: 1.40, drag: 0.54, gravity: 0.04,
      radius: 0.020, limitDeg: 8, groups: [upperGroup],
    },
    {
      stiffness: 1.05, drag: 0.46, gravity: 0.05,
      radius: 0.019, limitDeg: 11, groups: [upperGroup],
    },
    {
      stiffness: 0.82, drag: 0.40, gravity: 0.07,
      radius: 0.016, limitDeg: 14, groups: [lowerGroup],
    },
    {
      stiffness: 0.68, drag: 0.36, gravity: 0.08,
      radius: 0.013, limitDeg: 16, groups: [lowerGroup],
    },
  ],
  characterRoot,
);

characterRoot.updateMatrixWorld(true);
springs.setInitState();
```

The named bones and colliders in the example must be resolved from the actual character rig. All collider coordinates are in the corresponding parent's local space.

Register the chains while the skeleton is in its intended neutral rest pose. Initialize only after the character's final world scale and parent hierarchy are established.

**Important scaling issue:** three-vrm's own guide explains that scaling a model can change spring behavior and collision dimensions. Export in meters and use an unscaled rig wherever possible rather than scaling a 170-unit character down to 1.7 units at runtime. ([github.com](https://github.com/pixiv/three-vrm/blob/dev/guides/spring-bones-on-scaled-models.md?utm_source=openai))

### Simulation space

The `center` parameter determines the space in which the spring retains its previous position. The VRM documentation describes using a center to suppress unwanted reactions to overall model movement. ([vrm.dev](https://vrm.dev/en/univrm/springbone/univrm_secondary/?utm_source=openai))

For the village:

- Use an avatar-root center to avoid excessive lag when the character runs through the world.
- Use the authored velocity pose to restore desirable swept-back motion.
- Preserve head and torso movement relative to that root.
- If turning feels too rigid, experiment with a translation-following ancestor that does not inherit avatar yaw.
- Do not use the camera as the physics center.
- Do not use the head itself as the center for all rear hair unless deliberately suppressing nearly all head-induced motion.

### Fixed-step simulation

The actual three-vrm solver applies drag per update, while its stiffness and gravity terms are multiplied by elapsed time. Its defaults in version 3.6.1 are stiffness `1.0`, drag `0.4`, gravity power `0.0`, and hit radius `0.0`. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts))

This makes fixed simulation steps particularly useful across 30, 60, 90 and 120 Hz displays.

```ts
const STEP = 1 / 60;
const MAX_STEPS = 4;
let accumulator = 0;

function updateAvatar(frameDt: number) {
  if (frameDt > 0.15) {
    accumulator = 0;
    avatar.updateMatrixWorld(true);
    springs.reset();
    return;
  }

  accumulator = Math.min(
    accumulator + Math.max(0, frameDt),
    STEP * MAX_STEPS,
  );

  while (accumulator >= STEP) {
    // Advance/predict the same avatar pose for this physics tick.
    updateCharacterMovement(STEP);
    mixer.update(STEP);
    updateLookAtAndIK(STEP);

    for (const driver of hairPoseDrivers) {
      driver.update(STEP, forwardSpeed, verticalSpeed);
    }

    avatar.updateMatrixWorld(true);
    springs.update(STEP);
    accumulator -= STEP;
  }
}
```

This is a skeleton for a shared fixed-step avatar loop. If the existing game loop already advances character movement and animation elsewhere, integrate the spring update into that loop rather than advancing the animation twice.

Also reset spring state after:

- Teleportation or respawn.
- A major remote-player network correction.
- Resuming from a backgrounded browser tab.
- A suspended phone returning to the game.
- Switching from an unsimulated LOD to a simulated LOD.
- Replacing the character model or skeleton.

The manager provides both `setInitState()` and `reset()`. The former establishes the rest state; use the latter for normal discontinuities. ([raw.githubusercontent.com](https://raw.githubusercontent.com/pixiv/three-vrm/v3.6.1/packages/three-vrm-springbone/src/VRMSpringBoneManager.ts))

### Multiplayer

Do **not** synchronize the individual hair bones over WebSocket.

Send the already required avatar information:

```ts
type AvatarSnapshot = {
  position: [number, number, number];
  yaw: number;
  velocity: [number, number, number];
  animation: 'idle' | 'walk' | 'run' | 'jump';
  animationTime: number;
};
```

Interpolate the remote avatar locally, derive the authored hair movement from its smoothed velocity and run its visual spring simulation locally.

Identical centimeter-level hair motion on both phones is unnecessary. Avoiding visible vibration from packet arrival times is much more important.

---

## Character recipe B — him: 1.80 m, soft layered black K-idol hair

The male hairstyle deserves as much artistic attention as the female hairstyle. Short hair is not automatically easier. It is often harder to make convincing because every error in the skull shape, crown volume, hairline or fringe is immediately visible.

The intended impression is:

- Adult, attractive and gentle.
- Soft, freshly styled black hair.
- Airy volume above the forehead.
- A visibly asymmetric side part.
- Refined rather than spiky.
- Slightly tousled, not messy.
- Romantic and appropriate for a winter date.

Avoid a uniformly pointed anime hairstyle or a geometric black bowl with a few triangles attached.

### 1. Establish the outer envelope

Proposed dimensions, measured outward from the completed bald head:

| Region | Added hair volume |
|---|---:|
| Crown | 2.5–3.8 cm |
| Upper front lift | 2.5–4.0 cm |
| Lower front projection | 1.5–2.8 cm |
| Upper temple | 1.3–2.2 cm |
| Above ears | 0.8–1.5 cm |
| Rear occipital region | 1.8–2.8 cm |
| Lower nape | 0.5–1.2 cm |

Adjust these values to his actual head width. The 1.80 m body height alone is insufficient to determine the exact hairstyle dimensions.

Construct the overall envelope before creating individual locks.

The crown should sit slightly behind the vertical center of the head. The forehead should have lifted roots rather than a fringe glued directly onto the skin.

In profile, aim for this progression:

```text
                crown
              ________
           .-'        `-.
         .'              \  upper rear volume
        /                 |
       /  lifted fringe   |
      /                   /
     /                   /
    /                   /  tapered nape
   forehead            neck
```

The top outline should be a gently irregular convex arc. Avoid forming a flat horizontal top or a perfect semicircle.

### 2. Choose and commit to a parting direction

Start with a **65:35 side part**.

This is a design ratio, not an industry measurement.

For an approximately 15 cm-wide visible upper forehead region, the part would begin around 2.2 cm to one side of the forehead centerline.

Use the character's anatomical left or right consistently in the generator. For example:

- Part on his anatomical left.
- Larger fringe sweeps toward his anatomical right.
- Smaller side opens upward and outward.
- The exposed forehead opening is a narrow, softly triangular negative space.

The two sides must have related flow but different shapes.

Do not generate one side and mirror the final result.

Suggested opening:

- Width near hairline: 1.5–2.5 cm.
- Width near lower fringe: 2.5–4.0 cm.
- Visible scalp at the upper parting: approximately 1–3 mm at most, with the majority represented by a dark rooted crease rather than bright skin.

The opening provides a visual direction for the entire face.

### 3. Build approximately 45–55 designed locks

A practical starting topology:

| Group | Count | Typical maximum width | Length along curve |
|---|---:|---:|---:|
| Main swept fringe | 5 | 1.8–3.3 cm | 10–15 cm |
| Smaller parted fringe | 3 | 1.2–2.4 cm | 7–11 cm |
| Inner forehead accents | 4 | 0.35–0.9 cm | 5–9 cm |
| Crown/top locks | 9 | 2.0–3.5 cm | 8–14 cm |
| Temple and side locks | 8 | 1.1–2.2 cm | 5–10 cm |
| Rear upper layers | 8 | 1.8–3.0 cm | 7–12 cm |
| Lower rear/nape | 6 | 1.0–2.0 cm | 4–8 cm |
| Small silhouette accents | 6 | 0.25–0.7 cm | 3–7 cm |
| **Total** | **49** | | |

Additionally, create one underlying scalp-cover mesh and, if necessary, one connected lower-hair mass around the sides and nape.

These counts refer to visible designed clumps, not independent materials, draw calls, bones or hair particle strands.

The purpose of the 49 locks is to create approximately **12–16 visually important masses**, with smaller shapes supporting them.

### 4. Sculpt the large fringe first

The longer side should be built from a few nested flowing shapes:

```text
        Root lift
           /\
          /  \________
         /            `-.
        /                \__
       /                    \ tip
```

Each primary lock needs:

- A root that initially lifts away from the scalp.
- A broad upper section.
- A gentle directional bend.
- A narrowing terminal section.
- A slight outward or inward curl at the very end.

For the largest hero fringe lock, start with:

| Parameter | Value |
|---|---:|
| Curve length | 12–14 cm |
| Maximum width | 2.7–3.3 cm |
| Maximum thickness | 0.55–0.85 cm |
| Root lift | 1.5–2.2 cm |
| Terminal curl | 0.5–1.0 cm |
| Total cross-section roll | 12–25° |
| Bézier control points | 5–7 |
| Final longitudinal mesh segments | 10–16 |
| Cross-section vertices | 6–8 |

The smaller accompanying locks should not be scaled-down duplicates of this one. Change their curvature, endpoint, width maximum and twist.

A useful reference for the artistic workflow is 六色's April 19, 2025 Blender breakdown of anime bangs. It recommends establishing the front shape first, fitting the profile second, postponing the tiny locks and retaining relatively simple topology while defining the main shape. Blender 5.1's curve properties support a separate bevel profile, taper object and per-point tilt/radius. ([note.com](https://note.com/rikuhayasaka/n/n0ca6ed441394?utm_source=openai))

### 5. Use a flatter cross-section than the female rear hair

For his fringe I would use a flattened asymmetric lens profile.

Normalized example:

```python
# x: width direction, y: thickness direction
# Multiply x by half-width and y by half-thickness.
MALE_FRINGE_PROFILE = [
    (-1.00,  0.00),
    (-0.68,  0.68),
    (-0.14,  1.00),
    ( 0.53,  0.78),
    ( 1.00,  0.00),
    ( 0.45, -0.58),
    (-0.22, -0.67),
    (-0.73, -0.38),
]
```

The highest point deliberately does not lie in the exact middle.

Proposed taper multipliers:

```python
# (normalized distance from root, width multiplier)
MALE_FRINGE_TAPER = [
    (0.00, 0.62),
    (0.12, 0.87),
    (0.30, 1.00),
    (0.52, 0.93),
    (0.70, 0.73),
    (0.84, 0.45),
    (0.94, 0.19),
    (1.00, 0.025),
]
```

Use more rapid tapering for the smallest accents and less rapid tapering for the heavier locks.

For silhouette hero pieces, manually weld or close the terminal vertices after converting the hair to a mesh. Avoid an unnecessarily dense stack of microscopic rings at the tip.

### 6. Design the relationship between hair and eyes

This is the most important visual consideration for the owner's complaint about the faces looking strange.

At a neutral frontal view:

- Both pupils must be clearly visible.
- Both irises should retain their important upper highlights.
- One eyebrow can be partially concealed by the longer sweep.
- The other eyebrow should remain substantially more visible.
- The largest fringe tip should terminate around eyebrow or outer-eye-corner height.
- A narrow secondary lock may extend slightly lower at the outside of the eye.
- Do not put a heavy, pointed lock directly over the center of each pupil.
- Do not line up all lower fringe tips along the same horizontal line.

Suggested inspection targets:

| Feature | Desired visible portion, neutral front view |
|---|---:|
| Pupils | 100% |
| Irises | 85–100% |
| Eyebrow on open side | 70–100% |
| Eyebrow under sweep | 35–70% |
| Forehead between main locks | Clearly readable negative space |

These are project-specific composition targets. They are not universal anime character rules.

The hairstyle should frame his expression, not become an additional layer that needs an aggressive eye-through-hair shader to rescue it.

### 7. Temple, ears and sideburns

The side view is particularly important for this hairstyle.

Use:

- Two or three overlapping large shapes above each ear.
- One main tapered sideburn per side.
- One small accompanying strand near each sideburn.
- A subtle S-curve to connect the temple to the sideburn.
- Approximately 50–75% visible ear height, depending on the final head design.
- A gradual transition from the covered upper ear to the exposed lower ear.

Do not cut a perfectly circular hole around the ear. Let hair overlap the upper portion and let the ear protrude naturally from beneath it.

### 8. Rear haircut

**The rear haircut must not be treated as an afterthought.** The third-person camera will show it during most of the actual game.

Construct three visual layers:

1. Crown flow pointing outward and backward.
2. Broad, gently overlapping occipital locks.
3. Shorter nape locks that taper toward the neck.

Avoid a continuous horizontal line across the nape. Offset neighboring tips by approximately 0.4–1.3 cm.

Keep the nape close to the skull rather than allowing a shelf of hair to stick out above the scarf.

Use only two or three clearly visible little breaks in the outer rear silhouette. Too many isolated spikes will undermine the soft appearance.

### 9. Male shading differences

Use the same shader family and overall black-hair palette as her hair, but give his hairstyle a slightly different specular treatment.

| Parameter | Her long straight hair | His short layered hair |
|---|---|---|
| Primary highlight | Broad, elegant broken band | Shorter, more segmented arcs |
| Highlight flow | Primarily coordinated across locks | Follows asymmetric crown and fringe flows |
| Highlight intensity | 100% reference | 75–90% of hers |
| Secondary highlight | Long restrained accents | Small selective accents |
| Root darkness | Strong under beret | Strong at part and under layers |
| Rim | Long restrained edge | Short broken edge |
| Tip brightening | Slightly more pronounced | Very restrained |
| Highlight color | Cool midnight blue | Slightly more neutral blue-black |

Do not paint one uninterrupted horizontal band across the entire top of his hairstyle. Break it at the parting and stagger the highlight through the overlapping layers.

Particularly on the elevated fringe, make the brightest region occur where the lock turns toward the light, then allow it to disappear before the tip.

### 10. Male physics

Most of his hairstyle should be rigidly head-attached.

The goal is a suggestion of softness, not continuously moving hair.

| Dynamic region | Chains | Segments each | Total |
|---|---:|---:|---:|
| Main fringe sweep | 2 | 2 | 4 |
| Small parted fringe | 1 | 1 | 1 |
| Optional crown accent | 1 | 1 | 1 |
| **Total** | **4** | | **6** |

Proposed values for the same fixed 60 Hz solver:

| Region | Stiffness | Drag | Gravity | Radius | Limit |
|---|---:|---:|---:|---:|---:|
| Main fringe upper | 2.0–2.5 | 0.60–0.70 | 0 | 0.007 m | 3–5° |
| Main fringe lower | 1.4–1.9 | 0.50–0.65 | 0.01–0.03 | 0.005 m | 5–8° |
| Parted fringe | 1.8–2.3 | 0.58–0.70 | 0 | 0.005 m | 4–6° |
| Crown accent | 1.2–1.7 | 0.48–0.60 | 0 | 0.003 m | 5–9° |

Start simulated motion only in the distal 30–45% of the fringe's total length.

Maximum visible motion targets:

- Walking: 1–3 mm.
- Running: 3–7 mm.
- Abrupt landing: 5–10 mm.
- Settling: approximately 0.15–0.30 seconds.

If the hairstyle looks better without physics at the normal gameplay distance, disable his physical motion at that LOD. Preserve it for close conversation and photo mode.

---

## Phone-specific LOD architecture

### Published reference numbers versus our proposed budget

VRoid's official polygon-reduction demonstration is unusually useful because it includes actual before-and-after numbers:

| VRoid demonstration | Reported polygons |
|---|---:|
| Diamond profile, smoothness 15 | 5,496 |
| Open triangular profile, smoothness 7 | 1,304 |
| Reintroducing greater detail in bangs, optimizing rear | 1,400 |

The final configuration represents approximately **74.5% fewer reported polygons** than the original. VRoid's advice explicitly prioritizes the face-adjacent hair over less visible sections. The documentation uses the term polygons; do not assume that those numbers equal the final exported glTF triangle count without checking. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/360013210674-How-to-decrease-the-number-of-hair-polygons?utm_source=openai))

Google's Android game geometry guide, updated February 26, 2026, similarly emphasizes concentrating geometry on silhouette-defining areas, avoiding tiny and excessively long thin triangles, simplifying shaders alongside meshes, and starting with approximately 50% triangle reduction between LODs. It also explicitly says that there is no universal triangle count suitable for every game. ([developer.android.com](https://developer.android.com/games/optimize/geometry?hl=en&utm_source=openai))

For our project the ordinary VRoid strategy needs one modification: the back of the head is extremely important because of the third-person camera.

Preserve rear silhouette quality even when simplifying invisible interior layers.

### Recommended shipping budgets

All numbers in the following table are **proposed exported triangles before an additional outline pass**, not claims about the budgets of a particular commercial game.

| Hair asset | LOD0 — portrait | LOD1 — gameplay | LOD2 — distant |
|---|---:|---:|---:|
| Her hair | 8,000–12,000 | 4,000–6,000 | 1,600–2,500 |
| His hair | 5,000–8,000 | 2,500–4,000 | 1,000–1,800 |
| Her beret | 600–1,200 | 300–600 | 120–250 |
| **Combined hair + beret** | **13,600–21,200** | **6,800–10,600** | **2,720–4,550** |

If every hair triangle is also rendered using an inverted-hull outline, account separately for that additional vertex processing and rasterization.

These budgets should deliver very good quality for two visible playable characters without forcing film-style hair rendering into the mobile game.

Do not inflate the budget just to reach the top end of each range. If the intended silhouette and shading work at 4,000 triangles, the extra triangles are not automatically desirable.

### LOD construction

#### LOD0 — close conversation, screenshot, gift reveal

- All important locks.
- Full face-framing geometry.
- Carefully authored pointed tips.
- Highest-quality edited normals.
- Primary and secondary highlight.
- Anisotropic detail if enabled.
- Full contact-shadow treatment.
- Fine outline-width masks.
- Complete spring rig.
- Selected small silhouette accents.

#### LOD1 — ordinary gameplay

- Preserve the frontal, lateral and rear visual envelopes.
- Preserve the designed forehead gaps.
- Preserve both of her face-framing locks.
- Preserve his asymmetric parting.
- Remove tiny interior locks.
- Simplify the rear cross-sections.
- Reduce longitudinal samples on almost straight sections.
- Merge neighboring locks with very similar normals and skin weights.
- Preserve the main highlight strip.
- Simplify the secondary highlight and rim.
- Use approximately 12–16 active spring segments for her and 2–4 for him.

#### LOD2 — remote player at a distance

- One sculpted hairstyle envelope with selected major clumps.
- Preserve characteristic tip groups around the silhouette.
- Preserve her beret and long hair length.
- Preserve his crown profile and side-part silhouette.
- Bake most small internal divisions into the texture.
- Use one simple ramp plus painted highlight.
- Disable the secondary anisotropic lobe and fine strand glints.
- Use a simplified outline or remove the separate hair outline when it becomes subpixel.
- Use 0–4 spring segments on her rear hair and none on his.

### Use projected head size rather than arbitrary world distance

The apparent size of the character's hair changes with screen resolution, device orientation, camera FOV, zoom and portrait framing.

Use projected head height in actual rendered pixels:

```ts
function projectedHeadHeightPx(
  camera: THREE.PerspectiveCamera,
  depth: number,
  headHeightMeters: number,
  renderHeightPx: number,
): number {
  const fov = THREE.MathUtils.degToRad(camera.getEffectiveFOV());

  return (
    headHeightMeters * renderHeightPx /
    (2 * Math.max(depth, 0.01) * Math.tan(fov * 0.5))
  );
}
```

Use positive camera-space depth, i.e. `-viewPosition.z`, rather than the distance from the camera to the avatar's feet. Three.js defines the perspective camera's field of view vertically and exposes an effective FOV accounting for zoom. ([threejs.org](https://threejs.org/docs/pages/PerspectiveCamera.html))

Starting thresholds:

| Projected head height | Hair LOD |
|---:|---|
| ≥145 rendered pixels | LOD0 |
| 55–144 rendered pixels | LOD1 |
| <55 rendered pixels | LOD2 |

Add hysteresis of approximately 15%:

```ts
type HairLOD = 0 | 1 | 2;

function chooseHairLOD(px: number, previous: HairLOD): HairLOD {
  if (previous === 0) {
    if (px < 47) return 2;
    return px < 123 ? 1 : 0;
  }

  if (previous === 1) {
    if (px > 167) return 0;
    if (px < 47) return 2;
    return 1;
  }

  if (px > 167) return 0;
  return px > 63 ? 1 : 2;
}
```

Example for a head envelope 0.25 m high, vertical FOV 45°, and 720-pixel render height:

| Camera-space depth | Projected head height | Initial LOD |
|---:|---:|---|
| 1 m | 217 px | LOD0 |
| 1.5 m | 145 px | Approximately LOD0 threshold |
| 2 m | 109 px | LOD1 |
| 3 m | 72 px | LOD1 |
| 4 m | 54 px | LOD2 |
| 6 m | 36 px | LOD2 |

For the local playable avatar, I would consider enforcing LOD1 as the minimum while the player is visible at the usual third-person camera distance. The lower-detail LOD is more valuable for the remote player.

### Keep the skeleton shared across LODs

Build the three hair meshes against one compatible skeleton.

- Use the same joint names and rest transforms.
- Reweight LOD1's deleted micro-locks toward the surviving major chains.
- Reweight LOD2 to the head and remaining main back chains.
- Disable unnecessary simulation explicitly.
- Do not simply hide LOD0 while continuing to update every hidden spring chain.
- Do not load three independent character skeletons just for three hairstyles.

Prefer switching meshes at a moment when the camera is already moving. Do not introduce transparent crossfades across hundreds of overlapping hair triangles merely to hide an LOD transition.

---

## Blender 5.1 → meshopt GLB → Three.js r187: critical production details

### 1. Retain the procedural source

Maintain two directories or Blender collections:

```text
HAIR_SOURCE/
  ScalpGuide
  HairEnvelopeNormalSource
  BevelProfiles
  TaperProfiles
  BangCurves
  SideCurves
  RearCurves
  SilhouetteCurves
  SpringGuides

HAIR_EXPORT/
  Hair_F_LOD0
  Hair_F_LOD1
  Hair_F_LOD2
  Hair_M_LOD0
  Hair_M_LOD1
  Hair_M_LOD2
  Beret_LOD0
  Beret_LOD1
  Beret_LOD2
```

The source collection remains editable. The export collection is generated and can be discarded/rebuilt.

Store explicit stable identifiers for locks and profiles:

```python
from dataclasses import dataclass

@dataclass
class LockSpec:
    name: str
    region: str
    width_cm: float
    thickness_cm: float
    length_cm: float
    tilt_start_deg: float
    tilt_end_deg: float
    highlight_offset: float
    highlight_strength: float
    outline_strength: float
    spring_group: str | None
    lod_priority: int
```

The generator should accept independently authored control points per important lock. Do not rely solely on procedurally distributing curves over a sphere.

### 2. Apply the correct operations in the correct order

Recommended build order:

```text
Create guide envelope
    ↓
Author primary curves
    ↓
Author secondary curves and accents
    ↓
Apply cross-sections, radius and tilt
    ↓
Generate each LOD's mesh
    ↓
Clean overlaps, caps and degenerates


    ↓
Finalize triangulation and UV seams
    ↓
Generate UV0, UV1 and per-lock control attributes
    ↓
Transfer / edit custom split normals
    ↓
Calculate tangents using the intended flow UV set
    ↓
Assign skin weights and spring-bone groups
    ↓
Export uncompressed reference GLB
    ↓
Validate attributes and visual appearance in Three.js
    ↓
Compress using meshopt
    ↓
Repeat visual and numerical validation
    ↓
Profile both characters together on physical phones
```

The order matters. A topology-changing modifier applied after custom normal editing, for example, can invalidate the normals you painstakingly designed.

Blender's glTF 2.0 exporter converts mesh geometry into the representation expected by GPU renderers. Discontinuous UV coordinates and discontinuous normals can create additional exported vertices, while procedural curves themselves are not preserved as curves. The Blender 5.1 exporter also explicitly attempts to calculate tangents when requested and warns that triangulation may be necessary if this fails. ([docs.blender.org](https://docs.blender.org/manual/sl/5.1/addons/import_export/scene_gltf2.html?utm_source=openai))

### 3. Establish a formal hair attribute contract

I recommend treating the hair asset and the hair shader as two halves of one system, with a documented interface.

A concrete export contract for this project:

| glTF attribute | Three.js r187 attribute | Contents | Required |
|---|---|---|---|
| `POSITION` | `position` | Final authored mesh | Yes |
| `NORMAL` | `normal` | Edited toon-shading normals | Yes |
| `TANGENT` | `tangent` | UV-derived tangent and handedness | LOD0/1 anisotropic variant |
| `TEXCOORD_0` | `uv` | Lock-local flow mapping | Yes |
| `TEXCOORD_1` | `uv1` | Coordinated angel-ring projection | Yes for hybrid variant |
| `COLOR_0` | `color` | Per-vertex artistic controls | Yes for proposed shader |
| `JOINTS_0` | `skinIndex` | Skinning indices | Moving hair |
| `WEIGHTS_0` | `skinWeight` | Normalized skinning weights | Moving hair |
| `_OUTLINENORMAL` | `_outlinenormal` | Optional independent extrusion normals | Optional |

These names are confirmed directly in the r187 `GLTFLoader` source. Unrecognized glTF attributes are converted to lowercase. In particular, **the second UV set is `uv1`, not `uv2`**, in this version. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

Unity's official Toon Shader documentation also explicitly specifies a second UV set for its angel-ring implementation. That provides a useful precedent for separating the effect from the ordinary material UV layout. ([docs.unity3d.com](https://docs.unity3d.com/ja/Packages/com.unity.toonshader%400.8/manual/AngelRing.html?utm_source=openai))

#### Suggested vertex-color packing

| Channel | Meaning | Suggested encoding |
|---|---|---|
| R | Highlight intensity | 0–1 |
| G | Highlight displacement | 0.5 neutral; 0–1 remapped to signed offset |
| B | Outline thickness multiplier | 0–1 |
| A | Tip transmission / softness | 0 at roots, increasing toward selected tips |

Example shader decoding:

```glsl
float highlightStrength = hairControl.r;
float highlightShift = (hairControl.g - 0.5) * 0.08;
float outlineWeight = hairControl.b;
float tipTransmission = hairControl.a;
```

Here the displacement is expressed in normalized highlight UV space, not meters.

If the exporter does not preserve vertex alpha, move the transmission mask to the packed texture instead. The glTF specification permits both three-component and four-component color attributes; a missing alpha component is interpreted as 1.0. Do not silently assume the fourth component survived export. ([raw.githubusercontent.com](https://raw.githubusercontent.com/KhronosGroup/glTF/main/specification/2.0/Specification.adoc))

**Important:** these vertex colors represent numerical controls, not pigments. The custom shader must not multiply its final base color by the vertex color as a conventional glTF PBR material would.

### 4. Handle Blender's UV conversion explicitly

Blender 5.1's exporter converts UV coordinates using:

```text
U_glTF = U_Blender
V_glTF = 1 - V_Blender
```

This is visible directly in the official Blender 5.1 exporter implementation. ([raw.githubusercontent.com](https://raw.githubusercontent.com/blender/blender/blender-v5.1-release/scripts/addons_core/io_scene_gltf2/blender/exp/primitive_extract.py))

Therefore, if the runtime shader requires the following convention:

```text
V = 0 → hair root
V = 1 → hair tip
```

Author Blender UVs accordingly:

```python
# t is normalized distance along the original guide curve.
# t = 0 at root, t = 1 at tip.

u_blender = cross_section_coordinate
v_blender = 1.0 - t
```

For the angel-ring projection, do not assume that a normalized distance along each individual lock is equivalent to a common height across the head.

A 13 cm bang and a 62 cm rear lock will encounter the same normalized `t` value at radically different physical heights.

Instead, calculate the second UV set from a shared head-local projection or shared envelope surface, and allow small artistic deviations per lock.

A practical test texture should contain:

- A red root line.
- A blue tip line.
- A green horizontal band at the intended angel-ring height.
- Numbered stripes along the growth direction.
- An asymmetric arrow indicating UV orientation.

Test that texture before implementing any complex shading.

### 5. Export settings for Blender 5.1

The following is a starting point for an automated character export after generating the final mesh, armature and weights.

The exporter options below are documented in the Blender 5.1 Python API. In particular, the default tangent export is disabled, and the default vertex color selection is material-dependent. Both deserve explicit configuration for this pipeline. ([docs.blender.org](https://docs.blender.org/api/5.1/bpy.ops.export_scene.html?utm_source=openai))

```python
import bpy
from pathlib import Path


def export_character(path: str):
    output = Path(path).resolve()
    output.parent.mkdir(parents=True, exist_ok=True)

    # Select the final character meshes and their armature first.
    # Procedural source objects must remain unselected.

    result = bpy.ops.export_scene.gltf(
        filepath=str(output),
        export_format='GLB',
        use_selection=True,

        export_yup=True,
        export_apply=False,

        export_normals=True,
        export_tangents=True,
        export_texcoords=True,

        export_vertex_color='ACTIVE',
        export_all_vertex_colors=False,
        export_attributes=True,
        export_extras=True,

        export_materials='EXPORT',

        export_skins=True,
        export_influence_nb=4,
        export_all_influences=False,

        export_animations=True,
        export_morph=True,
        export_morph_normal=True,

        export_draco_mesh_compression_enable=False,
        export_use_gltfpack=False,

        export_cameras=False,
        export_lights=False,
    )

    if 'FINISHED' not in result:
        raise RuntimeError(f'Export failed: {result}')
```

Before calling it:

- Make the intended hair control color attribute active on each hair mesh.
- Make the flow UV map the active map used for tangent generation.
- Keep the armature modifier intact.
- Apply the necessary geometry-generating modifiers explicitly to the export copy, rather than indiscriminately applying every modifier.
- Make sure any required non-deforming helper bones are retained by the export pipeline.
- Preserve character-specific spring definitions in a versioned companion JSON file or validated glTF extras.

The full Blender hair shader node graph is not the delivery format. Blender's standard glTF exporter supports recognized material arrangements, not arbitrary custom toon shading networks. Reconstruct the final shader in Three.js. ([docs.blender.org](https://docs.blender.org/manual/en/5.1/addons/import_export/scene_gltf2.html?utm_source=openai))

### 6. Compress without destroying the authored data

Meshopt compression and mesh simplification are separate decisions.

The former reduces the transmission size of data. The latter can change the shape and shading of the model. The Khronos specification for meshopt compression operates at buffer-view level and supports geometry, animation and other buffer data. ([github.com](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Vendor/EXT_meshopt_compression/README.md))

I would initially maintain three builds:

| Build | Purpose |
|---|---|
| `character.reference.glb` | Untouched Blender export |
| `character.meshopt.reference.glb` | Compression without additional geometric quantization |
| `character.mobile.glb` | Final optimized delivery asset |

For example, with a pinned gltfpack 1.1 build:

```bash
# Reference compressed build: preserve shader data.
gltfpack \
  -i character.reference.glb \
  -o character.meshopt.reference.glb \
  -c -ce ext -noq \
  -kn -km -ke -kv

# Candidate mobile build.
gltfpack \
  -i character.reference.glb \
  -o character.mobile.glb \
  -cc -ce ext \
  -vp 16 -vt 14 -vn 12 -vc 8 \
  -vpf \
  -kn -km -ke -kv
```

Relevant options:

| Option | Reason |
|---|---|
| `-kn` | Retain named nodes for runtime switching and rig references |
| `-km` | Retain named materials |
| `-ke` | Retain extras |
| `-kv` | Retain vertex attributes that appear unused by the ordinary material |
| `-vp 16` | Higher position precision |
| `-vt 14` | Higher UV precision |
| `-vn 12` | Higher normal precision |
| `-vc 8` | Eight-bit vertex control channels |
| `-vpf` | Floating-point position representation, avoiding additional position-dequantization nodes |

The gltfpack 1.1 source documents defaults of **14-bit positions, 12-bit UVs, 8-bit normals and 8-bit colors**, and a maximum of eight bits for tangent quantization in its ordinary quantized tangent path. The higher position, UV and normal settings above are deliberate candidate settings for this project's close-up toon assets, not the tool's defaults. ([raw.githubusercontent.com](https://raw.githubusercontent.com/zeux/meshoptimizer/v1.1/gltf/gltfpack.cpp))

Two particularly important precautions:

1. **Do not use automatic `-si` simplification as the primary hair LOD generator.** Generate deliberate lower-detail hairstyles in Blender.
2. **Do not assume `-kv` solves every custom-attribute problem.** Inspect the decoded result, especially independent outline normals, second UVs and vertex alpha. Retain a fallback encoding or exclude an incompatible processing step if necessary.

If the optimized character develops tiny, unstable bright lines along its locks, compare against the reference build before changing the shader. Quantized normals or tangents may be responsible.

### 7. Load and validate the actual delivered asset

Three.js r187 includes meshopt support in `GLTFLoader`, with a decoder module bundled in its addons. The pinned r187 decoder source identifies itself as built from meshoptimizer 1.1. ([threejs.org](https://threejs.org/docs/pages/GLTFLoader.html))

```ts
import * as THREE from 'three';
import { GLTFLoader } from
  'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from
  'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const gltf = await loader.loadAsync(
  '/models/characters/her.mobile.glb'
);

const character = gltf.scene;
```

Add a development-only asset audit:

```ts
function auditHair(mesh: THREE.Mesh) {
  const g = mesh.geometry;
  const a = g.attributes;

  const required = ['position', 'normal', 'uv'];

  for (const key of required) {
    if (!a[key]) {
      throw new Error(`${mesh.name}: missing ${key}`);
    }
  }

  const count = a.position.count;

  for (const [name, attr] of Object.entries(a)) {
    if (attr.count !== count) {
      throw new Error(
        `${mesh.name}: inconsistent ${name} count`
      );
    }
  }

  if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
    if (!a.skinIndex || !a.skinWeight) {
      throw new Error(`${mesh.name}: missing skin data`);
    }
  }

  console.table({
    name: mesh.name,
    triangles: (g.index?.count ?? count) / 3,
    vertices: count,
    hasTangents: !!a.tangent,
    hasHighlightUV: !!a.uv1,
    colorChannels: a.color?.itemSize ?? 0,
    hasOutlineNormal: !!a._outlinenormal,
    geometryGroups: g.groups.length,
  });
}

character.traverse((obj) => {
  if (!(obj instanceof THREE.Mesh)) return;
  if (!/^Hair_/i.test(obj.name)) return;

  auditHair(obj);
});
```

For production CI, replace the naming heuristic with a verified asset manifest, and reject an asset when the selected shader variant requires an attribute that is missing.

Additional checks worth implementing offline:

- No `NaN` or infinite positions, normals, tangents or UVs.
- No zero-area visible triangles.
- No unintended negative object scale.
- Normal lengths approximately 1.
- Skinning weights sum to approximately 1.
- No vertices accidentally assigned to unrelated bones.
- No duplicated visible surfaces at virtually identical depths.
- All referenced spring bones and attachment bones exist after compression.
- All LODs share compatible skeleton references.

**Do not call `geometry.computeVertexNormals()` after loading these meshes.** That would replace the deliberately authored normals.

---

## Three.js r187 shader integration details that are easy to get wrong

### 1. Skin the hair directions as well as the positions

If a moving hair lock changes position while its shading normal or growth direction remains in the bind pose, its highlights will appear to slide independently of the geometry.

The official r187 shader chunks distinguish position skinning from normal and tangent skinning. The latter is performed in `skinnormal_vertex`, with tangent processing conditional on `USE_TANGENT`. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/skinnormal_vertex.glsl.js))

A minimal vertex-stage integration for a skinned hair material without hair morph targets is:

```glsl
#include <common>
#include <skinning_pars_vertex>

varying vec2 vLockUV;
varying vec2 vRingUV;
varying vec3 vNormalVS;
varying vec3 vFlowVS;
varying vec3 vViewPosition;
varying vec4 vHairControl;

void main() {
    vLockUV = uv;
    vRingUV = uv1;

    #ifdef USE_COLOR_ALPHA
        vHairControl = color;
    #else
        vHairControl = vec4(color.rgb, 0.0);
    #endif

    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>

    vec3 N = normalize(transformedNormal);
    vec3 T = normalize(transformedTangent);

    // Re-orthogonalize after deformation.
    T = normalize(T - N * dot(N, T));

    // This project maps hair growth along V, not U.
    vec3 B = normalize(cross(N, T)) * tangent.w;

    vNormalVS = N;
    vFlowVS = B;

    #include <begin_vertex>
    #include <skinning_vertex>
    #include <project_vertex>

    vViewPosition = -mvPosition.xyz;
}
```

And matching material setup:

```ts
const hairMaterial = new THREE.ShaderMaterial({
  vertexShader: hairVertexShader,
  fragmentShader: hairFragmentShader,

  defines: {
    USE_TANGENT: 1,
    USE_UV1: 1,
  },

  vertexColors: true,
  transparent: false,
  depthWrite: true,
  depthTest: true,
  side: THREE.FrontSide,
});
```

This example assumes the corresponding attributes have already passed validation. Build a separate lightweight shader variant for LODs that do not have tangents or a second UV set.

Three.js does not necessarily enable built-in tangent declarations for a custom shader simply because a tangent attribute exists. The r187 program-generation code normally enables vertex tangents in association with normal mapping or anisotropy; its shader prefix conditionally declares `tangent` and `uv1`. Explicit defines are appropriate for this custom material. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/webgl/WebGLPrograms.js))

If other shader features or morph targets are required, integrate the corresponding r187 chunks in the same order as the built-in shader implementation. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderLib/meshphong.glsl.js))

#### The tangent-versus-bitangent trap

The glTF specification defines the bitangent as:

```glsl
B = cross(N, T) * tangent.w;
```

If U runs across a lock and V runs along it, the desired strand axis is normally the **bitangent**, not the tangent. ([raw.githubusercontent.com](https://raw.githubusercontent.com/KhronosGroup/glTF/main/specification/2.0/Specification.adoc))

Validate using a directional debugging material. Also verify the sign convention after export when using a shifted anisotropic lobe; while reversing a perfectly symmetric lobe may appear harmless, reversing the direction used by a shifted construction can move its highlight.

For any geometry with excessively manipulated toon normals, a separately authored growth direction may be more reliable than reconstructing it from those normals.

### 2. Use the correct texture color spaces

Three.js performs lighting in Linear-sRGB. RGB color textures should normally be identified as sRGB, whereas masks, normal data and numerical lookup data should not undergo sRGB decoding. The official color-management documentation also explains that post-processing requires a final output conversion. ([threejs.org](https://threejs.org/manual/pages/color-management.html?utm_source=openai))

Recommended configuration:

```ts
hairBaseTexture.colorSpace = THREE.SRGBColorSpace;

hairControlTexture.colorSpace = THREE.NoColorSpace;
hairFlowTexture.colorSpace = THREE.NoColorSpace;
hairShadowTexture.colorSpace = THREE.NoColorSpace;
faceSDFTexture.colorSpace = THREE.NoColorSpace;
```

For a ramp texture:

- If it contains artist-selected display colors, tag it as sRGB.
- If it contains numerical coefficients for blending two shader colors, use `NoColorSpace`.

Do not perform manual gamma correction in the hair shader and then apply an additional gamma conversion in the post-processing pipeline.

Recommended rendering sequence:

```text
Linear scene rendering
    ↓
Toon characters and opaque hair
    ↓
Hair outlines and other character passes
    ↓
Bloom extraction / compositing
    ↓
OutputPass: tone mapping and display color conversion
    ↓
Optional display-space AA requiring sRGB input
```

Three.js documents `OutputPass` as responsible for tone mapping and color-space conversion, generally near the end of the pass chain. ([threejs.org](https://threejs.org/docs/pages/OutputPass.html?utm_source=openai))

### 3. Avoid accidental black-hair bloom

This matters particularly in **Giáng sinh của hai ta** because the Christmas tree is intended to glow.

The hair should look polished and reflective, but it should not become another Christmas light.

Recommended separation:

| Effect | Bloom eligibility |
|---|---|
| Tree bulbs | High |
| Decorative light strings | High |
| Bright magical particles | Selective |
| Snow illuminated by bulbs | Limited |
| Hair angel ring | Normally none |
| Hair rim | Normally none |
| Eyelash highlights | None |
| Face highlights | Normally none |
| Eyes | Extremely limited, if any |

For a single HDR scene with threshold-based bloom, tune the authored hair highlight below the extraction threshold under normal lighting. Check the actual extracted bloom buffer, not only the final composited frame.

A passing result is:

> When displaying the bloom-only intermediate, the tree lights are clearly visible, while the two hairstyles are almost completely absent.

If that is impossible with the chosen exposure system, introduce explicit bloom selection rather than sacrificing the hair's contrast.

### 4. Do not extrude the outline using the wrong normal

For this particular art style, there are potentially three different directions at a vertex:

1. The normal used to produce aesthetically controlled diffuse lighting.
2. The direction along which the hair grows.
3. The direction in which an inverted hull should expand.

They need not be identical.

Artist Juan Salice's original-character NPR breakdown describes custom vertex normals, a separately masked hair highlight and restriction of rim and outline effects where modified normals would produce unwanted behavior. This is a useful practical precedent for decoupling these effects. ([juansalice.artstation.com](https://juansalice.artstation.com/projects/LR5y6R?utm_source=openai))

For the separate extrusion-normal approach:

```text
Duplicated adjacent vertices:
    shading normals → allowed to differ
    tangent frames  → allowed to differ
    outline normals → averaged where continuity is desired
```

When averaging outline normals, group corresponding vertices by original lock and physical surface. Do not average two overlapping but independent locks merely because their positions happen to be close.

Also account for r187's built-in `FLIP_SIDED` handling. Its default normal shader chunk reverses the transformed normal for a back-sided material. If that transformed normal is subsequently used as an outward extrusion direction without correction, the outline may shrink rather than expand. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/defaultnormal_vertex.glsl.js))

A test with a sphere and a single tapered lock should be part of the shader unit-test scene.

---

## Authoring-to-runtime debugging modes

Implement these before the final polish pass. They will save substantially more time than adding another speculative hair effect.

| Debug view | Display | What it reveals |
|---|---|---|
| 0 | Final result | Actual appearance |
| 1 | Flat black silhouette | Shape, negative space, tip density |
| 2 | Flat white hair, black face | Coverage and visible forehead gaps |
| 3 | Per-lock ID colors | Unintended intersections and grouping |
| 4 | Layer ID colors | Front/side/back layering |
| 5 | Normal RGB | Discontinuous shading normals |
| 6 | Growth-direction RGB | Incorrect tangent/bitangent mapping |
| 7 | UV0 checker | Lock-local stretching or reversal |
| 8 | UV1 horizontal bands | Angel-ring discontinuities |
| 9 | Diffuse ramp only | Shadow shape and noise |
| 10 | Specular only | Broken or excessive highlights |
| 11 | Rim only | Excessive contour glow |
| 12 | Outline only | Internal line clutter and cracks |
| 13 | Spring groups | Incorrect dynamic assignments |
| 14 | Collision volumes | Neck, shoulder and scarf clipping |
| 15 | Bloom contribution | Unwanted emissive hair |
| 16 | LOD identifier | Unexpected switching or double rendering |

Useful GLSL fragments:

```glsl
vec3 visualizeDirection(vec3 d) {
    return normalize(d) * 0.5 + 0.5;
}

vec3 visualizeUV(vec2 uv) {
    vec2 grid = fract(uv * 10.0);
    float checker = mod(
        floor(uv.x * 10.0) + floor(uv.y * 10.0),
        2.0
    );

    return mix(
        vec3(0.12 + checker * 0.5),
        vec3(1.0, 0.2, 0.1),
        step(min(grid.x, grid.y), 0.035)
    );
}

vec3 visualizeRingUV(vec2 uv) {
    float d = abs(uv.y - 0.45);
    float band = 1.0 - smoothstep(0.018, 0.023, d);
    return mix(vec3(0.05), vec3(0.1, 1.0, 0.3), band);
}
```

For the ring projection test, temporarily remove all per-lock displacement and noise.

If the green band does not make a plausible continuous arc around the head, the underlying mapping needs correction. Adding distortion to an incorrect projection only conceals the fault temporarily.

---

# Mobile performance verification — December 18, 2026

## Browser versions to include in acceptance testing

The current browser landscape matters because the primary experience is intended to be played on phones, in landscape, with two animated characters, WebRTC voice and bloom operating simultaneously.

| Platform | Version to test | Release evidence | Priority |
|---|---|---|---|
| iPhone Safari | **27.3** | Released December 14, 2026 | P0 |
| iPhone Safari | 27.2 | Released October 26, 2026 | P1 |
| iPhone Safari | 26.x | Previous major generation | P1 |
| Chrome for Android | **159.0.8154.107** | Released December 15, 2026 | P0 |
| Chrome for Android | 160.0.8195.60 | Early stable rollout December 16, 2026 | P1 |
| Chrome for Android | 156–158 | Previous recent generations | P1 |

Apple published Safari 27.3 on December 14, with Safari 27.4 still in beta as of December 15. Google announced the Android Chrome 159 update on December 15 and an explicitly limited rollout of Chrome 160 the following day. It would therefore be inappropriate to assume that every Android user already has Chrome 160. ([developer.apple.com](https://developer.apple.com/documentation/safari-release-notes/?utm_source=openai))

Three.js r187 is the project's pinned release, published October 30, 2026. Its WebGL renderer uses WebGL2; WebGL1 is not a fallback supported by this renderer. ([github.com](https://github.com/mrdoob/three.js/releases))

These are **test targets**, not a claim that the proposed hair system has already been physically benchmarked on those browser versions.

## Important iPhone landscape/fullscreen issue

There is an unusually relevant, recent WebKit report for this project.

**WebKit bug 336512, reported December 16, 2026**, describes an iPhone 15 Pro Max running iOS 27.3 with a standalone Home Screen web application launched in landscape:

- Expected landscape height: **430 points**.
- Reported viewport height: **371 points**.
- Missing region: **59 points**.
- Rotating to portrait and then back restored the full height in the reported reproduction.

The issue was still listed as new in the retrieved tracker record. This is a specific reported device/configuration result, not evidence that every iPhone exhibits the bug. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=336512))

That difference amounts to a loss of approximately **13.7% of the expected vertical viewport**.

It has a direct effect on the character art:

- The projected head size changes.
- Screen-space outline widths change relative to the head.
- LOD transitions may occur at unexpected distances.
- The beret or hair crown may be cropped in close-up camera modes.
- Mobile controls can cover a larger proportion of the visible scene.

An October 24, 2026 WebKit report also documents the absence of general element fullscreen support in its iPhone 17/iOS 27.0 reproduction. Do not build the whole experience around an unconditional `requestFullscreen()` call. Test the capability and provide a standalone Home Screen experience where appropriate. Safari 26 introduced the default Open as Web App behavior for Home Screen additions. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?format=multiple&id=328773&utm_source=openai))

### Runtime consequence

Calculate outline thickness and projected-size LODs from the actual currently rendered viewport, not `screen.width`, a hard-coded phone model or a cached startup resolution.

```ts
const drawingBuffer = new THREE.Vector2();

function syncHairViewport() {
  renderer.getDrawingBufferSize(drawingBuffer);

  hairOutlineMaterial.uniforms.uResolution.value
    .copy(drawingBuffer);
}
```

If the hair is drawn into an intermediate render target with a different resolution, use that target's dimensions instead.

Refresh the viewport after:

- Canvas or container resizing.
- Orientation changes.
- Fullscreen changes.
- Returning from the background.
- Changing dynamic resolution.
- Opening and closing text chat and its software keyboard.

Do not automatically add 59 pixels or points to every iPhone viewport. The correct solution is to respond to the actual available rendering space.

## Performance targets for this specific game

These are proposed engineering budgets to validate on hardware, not measured industry averages.

| Metric | Preferred | Acceptable fallback |
|---|---:|---:|
| Complete scene frame rate | 60 FPS | Sustained 30 FPS |
| Complete frame budget | 16.67 ms | 33.33 ms |
| Both hairstyles, additional GPU cost | ≤1.5 ms | ≤2.5 ms |
| Hair physics, both characters, CPU | ≤0.4 ms | ≤0.8 ms |
| Both hairstyles, main color draws | 2–4 | 2–4 |
| Both hairstyles, outline draws | 2 | 0–2 |
| Hair-specific translucent draws | 0 preferred | 1–2 only if necessary |
| Additional hair shadow-render passes | 0 preferred | 1 restricted pass if justified |
| Sustained thermal test | 15 minutes | 10 minutes minimum |

These budgets deliberately leave most of the frame for the village, tree, snow, characters, movement, user interface and post-processing.

### Measure the whole frame correctly

With post-processing enabled, Three.js resets rendering statistics by default between render calls. Therefore, reading `renderer.info.render.calls` after the final fullscreen pass without configuring the reset behavior can give a misleading result. The official documentation describes the manual-reset workflow. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer?utm_source=openai))

```ts
renderer.info.autoReset = false;

function renderFrame(dt: number) {
  renderer.info.reset();

  updateCharacters(dt);
  updateHairSprings(dt);

  composer.render(dt);

  const info = renderer.info.render;

  performanceHUD.calls = info.calls;
  performanceHUD.triangles = info.triangles;
}
```

Draw calls and triangle counts do not measure GPU milliseconds. Measure actual GPU duration separately where timer-query support is available, discard disjoint samples, and use controlled frame-time comparisons on devices where reliable GPU timers are unavailable.

### Required A/B profiling sequence

Use the same recorded camera path and the same recorded animation inputs for every test.

| Test | Enabled features |
|---|---|
| A | Entire village; both characters; hair removed |
| B | A + basic opaque hair geometry |
| C | B + edited normals and ramp |
| D | C + painted highlight strip |
| E | D + anisotropic enhancement |
| F | E + outline hull |
| G | F + spring-bone simulation |
| H | G + face-shadow refinement |
| I | H + bloom and final display pipeline |
| J | I + active two-player connection, microphone and live voice |

Where possible, keep bloom and all unrelated effects identical when isolating an individual hair feature. Record the median, 95th-percentile and 99th-percentile frame duration of each run.

Do not evaluate only the first 20 seconds. The gift must continue looking attractive after the couple has been walking around the Christmas tree and talking for several minutes.

### Recommended fallback order

When the phone is struggling, reduce features in this order:

1. Remove fine secondary highlight noise.
2. Disable the second anisotropic lobe.
3. Replace dynamic specular movement with the authored strip.
4. Reduce distant hair simulation chains.
5. Disable interior hair outline contributions.
6. Simplify the distant character's hair geometry.
7. Reduce bloom resolution or other expensive scene effects as appropriate.
8. Switch to the simpler hair shader variant.
9. Only then consider removing the major silhouette outline.

Preserve the following as long as possible:

- Her forehead openings.
- Her two principal face-framing locks.
- The shape beneath her beret.
- The separation between her long hair and her winter coat.
- His side part.
- His lifted dominant fringe.
- His temple and nape silhouette.
- The large coordinated highlight that makes black hair readable.

Those elements deliver more perceived character quality than a costly second specular lobe.

---

# Final implementer checklist — character-specific production sequence

The following is a build-and-approval workflow, rather than a recommendation to implement all the features simultaneously.

All centimeter values and hairstyle budgets in this checklist are proposed starting specifications for these two original characters. They are not presented as extracted measurements from proprietary game models.

## Phase 1 — Establish the reference head and identity

**Do not start by generating thousands of hairs.**

- [ ] Confirm the male character's standing height is 1.80 m and the female character's is 1.70 m in the shared scene.
- [ ] Establish the actual head dimensions, eye positions, eyebrows, ears, neck and shoulder width before positioning locks.
- [ ] Save front, three-quarter, profile, rear and slightly elevated reference renders of both bald heads.
- [ ] Design an original hairline and part line for each character.
- [ ] Draw the intended hairstyle over the front, three-quarter and profile renders.
- [ ] Draw separate silhouette designs for the rear gameplay camera.
- [ ] Approve both hairstyles with no textures, no specular, no bloom and no physics.

Use the head, not the character's entire body height, as the final scaling reference for the hair measurements.

## Phase 2 — Her hair: long, straight, black, see-through bangs and beret

### 2A. Primary masses

- [ ] Build a closed underlying hair cap following the cranium.
- [ ] Establish approximately 1.5–2.5 cm of uncompressed crown lift where visible.
- [ ] Design a rear hair curtain approximately 52–65 cm along the principal guides, adjusted to the intended position on her back.
- [ ] Establish 6–8 broad rear primary groups, approximately 2.5–5 cm wide at their main visible sections.
- [ ] Add a separate inner rear layer to prevent exposure of the back of the neck during movement.
- [ ] Offset the lower contour so it resolves into several large unequal endings rather than one rectangular cut.
- [ ] Fit the actual beret before adding fine crown detail.

### 2B. Face-framing geometry

- [ ] Author the two important lateral locks manually, rather than generating them by mirroring the entire hairstyle.
- [ ] Start with widths of roughly 1.2–2.2 cm where these locks pass the cheeks.
- [ ] Keep the inner edges deliberately shaped around her cheekbones and jaw.
- [ ] Add several narrower supporting locks behind them.
- [ ] Ensure that at least one visible separation survives between the lateral locks and the rear mass in a three-quarter view.
- [ ] Keep the eyes and the attractive part of the cheek silhouette readable.

### 2C. Bang construction

- [ ] Block in 5–7 principal bang shapes, varying widths between approximately 0.6 and 1.6 cm over the exposed forehead.
- [ ] Add approximately 5–9 subordinate locks, usually 0.2–0.6 cm wide.
- [ ] Maintain intentional negative spaces, including two or three clearly designed larger openings.
- [ ] Place selected tips at different heights around the brows.
- [ ] Avoid a uniform horizontal row of triangles.
- [ ] Keep the center of each pupil unobstructed in the neutral front view unless a specific expression demands otherwise.
- [ ] Check the bangs with the inverted-hull outline enabled; compensate for the projected width that the outline consumes.

### 2D. Secondary breakup

- [ ] Add separated lower rear locks where they affect the contour.
- [ ] Add occasional fine silhouette accents around the ears, sides and lower lengths.
- [ ] Keep the dominant direction straight and gravity-driven.
- [ ] Supply soft deviations instead of repeated sinusoidal curls.
- [ ] Remove any accent that produces persistent pixel flicker at the normal game camera distance.

### 2E. Beret fit

- [ ] Attach the beret rigidly to the head bone.
- [ ] Create a dedicated compressed-hair envelope under its contact region.
- [ ] Bury or remove permanently occluded geometry in the hat-specific version.
- [ ] Start with approximately 2–4 mm of hidden overlap at the intended contact edge, not two coincident surfaces.
- [ ] Keep the bang roots visibly emerging from under the hat.
- [ ] Pin the hair sections passing directly through the contact region.
- [ ] Do not allow a spring chain to flex through the beret brim.
- [ ] Test a low camera angle for unexpected bald patches.

### 2F. Motion commissioning

A practical first commissioning configuration:

| Motion group | Chains | Movable segments per chain | Initial drag at 60 Hz |
|---|---:|---:|---:|
| Main rear mass | 5 | 4 | 0.35–0.45 |
| Outer rear accents | 2 | 4 | 0.28–0.38 |
| Face-framing locks | 2 | 3 | 0.38–0.48 |
| Selected bangs | 2 | 1 | 0.50–0.65 |
| **Total** | **11** | **36 movable segments** | — |

The total excludes fixed roots and implementation-dependent end nodes.

The 1.0 VRM Spring Bone reference algorithm defines drag as a 0–1 parameter, with the retained inertial displacement multiplied by `1 - dragForce`. VRoid's official tools permit 1–30 automatically generated bone groups and 1–16 bones per group. Those are documented system capabilities; the table above is an original starting configuration, not a prescribed VRoid preset. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md))

Use a fixed simulation step if these values are interpreted as per-step drag. Do not simply copy the same per-step drag into physics systems updating at 30, 60 and 120 Hz.

For a custom Verlet solver serving different fixed step frequencies, a useful equivalent damping conversion is:

```ts
function dragAtStep(drag60: number, dt: number) {
  const d = Math.min(1, Math.max(0, drag60));
  return 1 - Math.pow(1 - d, dt * 60);
}
```

That conversion preserves the rate of decay of the inertial coefficient. It does not independently correct stiffness, gravity or constraint iteration behavior.

### 2G. Lighting commissioning

- [ ] Approve the broad rear highlight before adding any thin streaks.
- [ ] Establish a weaker coordinated highlight across the bangs.
- [ ] Darken selected roots and the region immediately beneath the beret.
- [ ] Add restrained warm transmission to selected thin tips when strongly backlit.
- [ ] Keep the center of the long rear mass predominantly black.
- [ ] Check the entire hairstyle from behind, because this will occupy a large fraction of her actual gameplay time.

## Phase 3 — His hair: K-idol soft layered black hair with a side part

### 3A. Primary masses

- [ ] Build an asymmetric upper envelope rather than a sphere with spikes attached.
- [ ] Start with a 60:40 or 65:35 part.
- [ ] Establish approximately 2–3.5 cm of lift on the dominant upper side, adjusted to the actual head proportions.
- [ ] Keep the opposite side visibly quieter and slightly closer to the skull.
- [ ] Allow the upper mass to extend naturally into the back of the head.
- [ ] Keep the sideburn and ear regions controlled.

### 3B. Dominant fringe

- [ ] Design 3–5 dominant sweeping shapes.
- [ ] Use approximately 1.4–2.8 cm as a starting range for their widest

 point, measured perpendicular to the flow of each lock rather than along the horizontal axis of the face.
- [ ] Start the dominant sweep at the part, lift it away from the forehead, then curve it down toward the outer eyebrow.
- [ ] Introduce a slight reverse curve near the ends of one or two locks.
- [ ] Stagger neighboring endpoints by approximately 0.5–1.4 cm.
- [ ] Preserve a deliberate opening over the forehead on the part side.
- [ ] Add 2–4 smaller secondary locks that follow the dominant direction without tracing it exactly.
- [ ] Keep at least one eyebrow substantially visible from the front.
- [ ] Avoid arranging every fringe tip along an imaginary horizontal line.

**The intended visual impression is a soft, swept curtain of hair, not a collection of equally important spikes.**

A particularly useful modelling reference is 六色's Blender breakdown dated April 19, 2025. The artist establishes the large frontal shapes first, adjusts their depth in profile, adds smaller locks following the larger ones, coordinates topology where they share deformation, and introduces split ends relatively late in the process. That is an excellent order of operations for the scripted generator as well. ([note.com](https://note.com/rikuhayasaka/n/n0ca6ed441394))

### 3C. Side, crown and rear layers

Use the following as a first production configuration. These are **proposed dimensions for this character**, not measurements extracted from a commercial game.

| Region | Initial lock count | Widest section | Approximate length | Design purpose |
|---|---:|---:|---:|---|
| Dominant fringe | 4 | 1.4–2.8 cm | 9–14 cm | Main sweeping gesture |
| Opposite fringe | 3 | 1.0–2.0 cm | 6–10 cm | Open the forehead and balance the part |
| Crown | 6 | 2.0–3.8 cm | 8–14 cm | Establish volume and direction |
| Temples and sides | 6 | 0.8–1.8 cm | 5–9 cm | Frame the face and ears |
| Upper rear | 7 | 1.5–3.0 cm | 7–12 cm | Continue the crown into the back |
| Nape | 4 | 0.8–1.8 cm | 4–7 cm | Finish the haircut above the collar |
| Accent locks | 2 | 0.3–0.7 cm | 3–7 cm | Break excessive smoothness |
| **Total** | **32** | — | — | Excluding underlying cap |

Adjust the entire dimensional recipe proportionally if the stylized head is substantially larger or smaller than the assumed approximately 18 cm overall head width.

#### Side profile

- [ ] Draw the side silhouette independently of the frontal design.
- [ ] Give the fringe a shallow forward arc rather than attaching it directly to the forehead.
- [ ] Initially leave approximately 0.6–1.5 cm of clearance between the forehead surface and the elevated portions of the fringe.
- [ ] Narrow the temple volume relative to the upper crown.
- [ ] Allow the upper portion of the ear to disappear behind selected locks.
- [ ] Keep the lower part of the ear and the jaw transition readable.
- [ ] Do not accidentally give him long, symmetrical face-framing pieces resembling hers.

#### Crown

- [ ] Create a single point or short region from which the crown flow appears to originate.
- [ ] Offset this region slightly toward the rear and away from the exact centerline.
- [ ] Organize the surrounding guides into 2–3 larger directional groups.
- [ ] Avoid a radial starburst in the top view.
- [ ] Keep most crown tips buried in other masses rather than exposing every endpoint.
- [ ] Add no more than one conspicuous lifted accent near the crown in the initial design.

#### Rear

- [ ] Establish a rounded upper rear mass with sufficient projection to avoid a flat back of the head.
- [ ] Transition into a narrower lower rear silhouette.
- [ ] Use overlapping layers whose ends turn slightly inward toward the neck.
- [ ] Place 3–5 visible nape terminations at different heights.
- [ ] Preserve a dark, continuous interior behind those terminations.
- [ ] Maintain a small intentional gap or overlap relative to the scarf, depending on which element is supposed to be in front.

The underlying cap should remain a reasonably convincing haircut when viewed on its own. The additional locks are responsible for articulation, softness and recognizability, not for rescuing an otherwise inadequate head shape.

### 3D. Cross-sections and taper

For this hairstyle, avoid using the exact same profile as the long locks on the female character.

His haircut benefits from slightly fuller, more rounded upper surfaces and more compact sections near the scalp.

| Parameter | Dominant fringe | Crown | Side/nape | Accent |
|---|---:|---:|---:|---:|
| Width-to-thickness ratio | 3.5–5:1 | 3–4.5:1 | 4–6:1 | 4–7:1 |
| Cross-section vertices, LOD0 | 6–8 | 6–8 | 5–6 | 4–5 |
| Longitudinal segments, LOD0 | 9–14 | 7–11 | 6–9 | 5–8 |
| Total twist | 5–18° | 4–15° | 5–20° | 8–25° |
| Start of obvious taper | 55–70% | 60–75% | 55–70% | 45–65% |

Here is a useful initial normalized profile for the dominant fringe:

```python
# (normalized distance along guide, relative width, relative depth)
MALE_FRINGE_PROFILE = [
    (0.00, 0.62, 0.65),
    (0.12, 0.85, 0.88),
    (0.30, 1.00, 1.00),
    (0.48, 0.96, 0.93),
    (0.65, 0.80, 0.76),
    (0.79, 0.57, 0.52),
    (0.90, 0.31, 0.26),
    (0.97, 0.12, 0.10),
    (1.00, 0.025, 0.025),
]
```

Interpolate the width and depth separately, preferably with a smooth interpolation that does not overshoot the specified radii. Close the last section cleanly or replace it with a single terminal vertex when generating the final mesh.

Do not uniformly scale every cross-section into a tiny circular cone. Flatten and slightly rotate the terminal region, so that the tip resembles the end of a drawn brushstroke.

Blender 5.1's Set Hair Curve Profile node provides the corresponding radius-over-length control for a Geometry Nodes workflow. For the scripted version, retaining separate width and depth functions provides more control over the flattened profile. ([docs.blender.org](https://docs.blender.org/manual/en/5.1/modeling/geometry_nodes/hair/write/set_hair_curve_profile.html?utm_source=openai))

#### Procedural variation limits

Use a fixed seed and keep most variation correlated within a region.

```python
from random import Random

rng = Random(20261218)

def lock_variation():
    return {
        "width_scale": rng.uniform(0.89, 1.12),
        "depth_scale": rng.uniform(0.91, 1.10),
        "tip_offset_cm": rng.uniform(-0.45, 0.45),
        "twist_delta_deg": rng.uniform(-5.0, 5.0),
        "spec_offset": rng.uniform(-0.018, 0.018),
        "spec_strength": rng.uniform(0.88, 1.08),
    }
```

These should be offsets from deliberately designed guides, not a substitute for designing them.

Add an override table for the four dominant fringe pieces. They are important enough that their silhouette, endpoint and highlight placement should be explicitly adjustable instead of depending on the random seed.

This fits the workflow described by Ethan Snell on ArtStation, using editable curves and a separate bevel profile, and Argentum Studio's breakdown of guide-driven stylized hair with globally and locally adjustable geometry. ([pancake_manicure.artstation.com](https://pancake_manicure.artstation.com/projects/PmmLgL?utm_source=openai))

### 3E. Normals and shading groups

- [ ] Create a low-frequency proxy surface representing the finished hairstyle's large masses.
- [ ] Use a distinct proxy for the lifted front sweep if the single overall proxy flattens it excessively.
- [ ] Smooth the proxy independently of the detailed hair.
- [ ] Transfer face-corner custom normals using **Nearest Face Interpolated**.
- [ ] Restrict the transfer using vertex groups or perform a controlled blend in the generator.
- [ ] Preserve more of the original normal at tips, pronounced folds and major silhouette changes.
- [ ] Check for flipped normals, discontinuities and highlights crossing the part incorrectly.

Blender 5.1 officially supports the interpolated face-corner transfer operation. The reason for employing it is particularly relevant to anime rendering: Arc System Works explained at GDC 2015 that even small inconsistencies in automatically generated normals become conspicuous under a threshold-based cel shader. Hypersect's GDC 2026 presentation also demonstrates deliberate normal flattening to control the shadow line. ([docs.blender.org](https://docs.blender.org/manual/en/5.1/modeling/modifiers/modify/data_transfer.html?utm_source=openai))

Suggested starting weights for the custom normal blend:

| Region | Proxy contribution | Original lock contribution |
|---|---:|---:|
| Crown interior | 80–90% | 10–20% |
| Main rear mass | 75–90% | 10–25% |
| Dominant fringe | 55–75% | 25–45% |
| Temple pieces | 55–75% | 25–45% |
| Last 15% of prominent tips | 25–50% | 50–75% |
| Deep underside | 20–45% | 55–80% |

For example:

```python
from mathutils import Vector

def blend_hair_normal(original, proxy, weight):
    a = Vector(original).normalized()
    b = Vector(proxy).normalized()

    # Prevent folding an underside through the opposite hemisphere.
    if a.dot(b) < 0.0:
        return a

    return a.lerp(b, weight).normalized()
```

A completely smooth lighting normal is not necessarily a successful result. His hair must retain enough controlled variation that the parted fringe reads as two overlapping masses rather than one rounded helmet.

### 3F. Highlight commissioning

His highlights should distinguish him from her even when their base hair colors are nearly identical.

| Property | Her hair | His hair |
|---|---|---|
| Dominant highlight | Broad, coordinated, graceful | Shorter, interrupted, directional |
| Highlight path | Across the long flowing mass | Follows the lifted sweep and crown |
| Secondary accents | Selective vertical streaks | Small tapered strokes on selected locks |
| Highlight color | Slightly violet-blue black | Slightly cooler steel-blue black |
| Ring continuity | Relatively continuous | Broken into approximately 3–6 groups |
| Root contrast | Under beret and behind framing locks | At the part and beneath the lifted fringe |
| Tip transmission | Visible on selected thin ends | Very restrained |
| Overall reflectivity | Silky | Soft satin |

These are art-direction choices, not gender-dependent physical properties.

#### Recommended first shader settings for him

Assuming a root-to-tip scalar where zero is the root and one is the endpoint:

| Parameter | Starting value | Adjustment range |
|---|---:|---:|
| Primary ring center, fringe | 0.43 | 0.32–0.55 |
| Primary ring center, crown | 0.52 | 0.38–0.65 |
| Ring half-width | 0.055 | 0.035–0.085 |
| Edge feather | 0.015 | 0.008–0.030 |
| Per-lock center offset | ±0.018 | ±0.01–0.035 |
| View movement amplitude | 0.025 | 0.01–0.05 |
| Shifted anisotropic exponent | 48 | 32–80 |
| Shifted tangent offset | 0.10 | 0.04–0.18 |
| Secondary specular relative strength | 0.20 | 0.10–0.35 |
| Rim exponent | 3.5 | 2.5–5.0 |

The particularly relevant contemporary reference is Ryan Juckett's **GDC 2026 presentation, _How We Draw a 3D Sprite World: The Stylized Art of Never's End_**. Slides 48–53 demonstrate vertical strand UVs, camera-pitch-driven highlight displacement, curvature offsets, gloss masks and a directional flow mask. The presentation explicitly illustrates baseline positions of **0.3, 0.5 and 0.7**. Those are published demonstration values; the narrower ranges above are proposed for this haircut. ([hypersect.com](https://www.hypersect.com/gdc2026/GDC_2026_NeversEnd.pdf))

For perspective, here is the final technology choice for the three principal highlight alternatives:

| Implementation | Strength | Main failure mode | Decision for this project |
|---|---|---|---|
| Painted highlight texture | Very predictable shape and inexpensive shading | Static sticker appearance when rotating | Keep as an art-directed mask and fallback |
| Procedural UV band with camera and curvature offsets | Controlled movement with an illustrated appearance | Requires coordinated UV flow and careful tuning | **Primary solution for both characters** |
| Shifted Kajiya–Kay anisotropy | Convincing directional response to light | Fragmented highlights and excessive realism on individual locks | Weak secondary contribution on high quality |
| Autonomous dynamic projection/MatCap | Attractive, quickly adjustable camera-facing gloss | Can slide over the hairstyle independently of its design | Optional diagnostic or alternative quality mode |

The published Unity Toon Shader Angel Ring implementation requires a second UV set and documents a default vertical offset of 0.3. Scheuermann's SIGGRAPH 2004 technique provides the established basis for shifted tangent highlights. These are separate techniques and do not have to be implemented identically. ([docs.unity3d.com](https://docs.unity3d.com/ja/Packages/com.unity.toonshader%400.8/manual/AngelRing.html?utm_source=openai))

#### Important implementation detail: tangent direction

With U across a lock and V along it, the ordinary glTF tangent is generally **not** the strand direction. It corresponds to the U direction. The reconstructed bitangent supplies the V direction when the UVs are correctly aligned.

The glTF specification defines that reconstruction using the normal, tangent and tangent handedness. ([registry.khronos.org](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html))

```glsl
// All inputs must be in the same coordinate space.
vec3 N = normalize(vNormal);
vec3 U = normalize(vTangent.xyz);

// Re-orthogonalize when shading normals have been edited.
U = normalize(U - N * dot(N, U));

// Assumes final exported V increases from root to tip.
vec3 strand = normalize(cross(N, U)) * vTangent.w;

vec3 shiftedStrand = normalize(strand + 0.10 * N);
vec3 H = normalize(L + V);

float tH = clamp(dot(shiftedStrand, H), -1.0, 1.0);
float sinTH = sqrt(max(0.0, 1.0 - tH * tH));
float strandSpec = pow(sinTH, 48.0);

// Suppress reflections on unlit or deliberately masked regions.
strandSpec *= smoothstep(-0.12, 0.20, dot(N, L));
strandSpec *= specMask;
```

Verify the orientation after export, because the source curve UV convention, Blender UV layout and glTF texture coordinate convention may not match the mental model used during authoring.

If the specular highlight travels in the wrong direction or appears vertically along the fringe, inspect the exported tangent frame before redesigning the shader.

### 3G. Face integration

This is particularly important for him because the visual relationship between the side part, forehead, eyes and eyebrows contributes heavily to the perceived attractiveness of the character.

- [ ] Ensure the visible forehead opening is not centered by accident.
- [ ] Keep the thickest part of the dominant fringe above or toward the outside of the eye rather than directly across the pupil.
- [ ] Let the fringe partially frame one eyebrow while exposing more of the other.
- [ ] Create an intentional soft shadow below the fringe.
- [ ] Keep this secondary shadow separate from the principal SDF face shadow.
- [ ] Prevent the intersection of the two shadows from becoming almost black.
- [ ] Test at least neutral, smile, surprised, shy and blinking expressions.
- [ ] Check whether the fringe is accidentally making a neutral expression appear angry, sleepy or cross-eyed.

**Do not solve an unfortunate fringe composition by rendering both eyes through solid black hair.**

For him, my preferred solution is actual geometric visibility, supplemented by a restrained eyebrow-through-hair effect only if required. For her, the geometric gaps should remain the primary reason the bangs look translucent.

There are useful published examples of more elaborate approaches:

- On April 19, 2026, gorouya_cg described a lilToon avatar workflow separating the face, eye/brow region, opaque fringe, selective transparent fringe and false fringe shadow. The documented rendering queues were 2450, 2451, 2452, 2460 and 2505, respectively. Those are Unity queue values, not Three.js settings to copy verbatim. ([note.com](https://note.com/famous_oxalis656/n/n6e4f2b906980))
- On September 10, 2026, MMD creator ゆう木 documented using separate effects for hair shadows on skin and eye visibility through hair, emphasizing their position relative to blur and color-correction effects. ([note.com](https://note.com/0427_0505_/n/n4278e450e714))

If a stencil-based solution is implemented in Three.js, use a dedicated mask for the individual character and make sure the actual scene render target used by the post-processing chain has a stencil attachment. Three.js render targets default to `stencilBuffer: false`. ([threejs.org](https://threejs.org/docs/pages/RenderTarget.html))

Do not allow the second player's face to become visible through the first player's hair when the two characters overlap in screen space.

### 3H. Outline commissioning

Initial projected stroke targets at the actual gameplay rendering resolution:

| Region | Suggested width |
|---|---:|
| Outer crown | 1.0–1.5 px |
| Major fringe silhouette | 0.8–1.3 px |
| Sideburn silhouette | 0.7–1.1 px |
| Interior fringe divisions | 0.3–0.7 px equivalent, preferably painted |
| Small accent tips | 0–0.6 px |
| Buried roots | 0 px |

- [ ] Use a controllable outline-width mask rather than applying the same expansion everywhere.
- [ ] Suppress outline expansion at the scalp cap underneath the visible locks.
- [ ] Fade the outline down near thin triangular tips.
- [ ] Prefer a very dark chromatic outline to an entirely black line wherever the outer hair contour meets dark scenery.
- [ ] Eliminate interior lines that resemble cracks in a hard shell.
- [ ] Verify that normal transfer has not damaged the hull extrusion directions.

Arc System Works specifically documented variable-width inverted-hull outlines, including completely suppressing the line in selected areas, together with a distinct technique for internal drawn details. ([media.gdcvault.com](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf))

If the toon lighting normals are substantially different from the geometric extrusion normals, preserve a separate outline normal representation. Trying to use one heavily edited normal field for both jobs frequently creates an unnecessary compromise.

### 3I. Short-hair motion

His upper hair volume should look stable. The visible secondary motion should be concentrated around the free ends of the longer fringe pieces.

| Group | Chains | Simulated segments per chain | Fixed fraction from root | Initial drag at 60 Hz | Maximum angular excursion |
|---|---:|---:|---:|---:|---:|
| Dominant fringe | 2 | 2 | 50–65% | 0.45–0.60 | 6–11° |
| Short opposite fringe | 1 | 1 | 60–75% | 0.55–0.70 | 4–8° |
| Temple accents | 0–2 | 1 | 65–80% | 0.55–0.70 | 3–6° |
| Crown accent | 0–1 | 1 | 65–80% | 0.50–0.65 | 4–8° |
| Main crown and rear | 0 | 0 | 100% | — | — |

A sensible first build is **three chains with five simulated segments total**. Add the optional chains only if they provide a visible improvement.

These drag settings are proposed for a VRM-style Verlet update at a fixed simulation timestep. They are not universal stiffness parameters for arbitrary spring implementations. The VRM 1.0 specification documents drag in the range 0–1, sphere/capsule colliders, hit radii in meters and root-to-descendant evaluation. VRoid's official interface separately allows 1–16 bones per group and a fixed-point range of 0.01–0.99. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md))

#### Short-hair collision setup

- [ ] Fit one forehead collider and, if necessary, one temple collider on either side.
- [ ] Start with approximately 0.3–0.6 cm joint hit radii for the simulated fringe ends.
- [ ] Fit the collider geometry to the actual stylized face rather than a generic sphere covering the nose and eyes indiscriminately.
- [ ] Ensure that the resting pose does not begin inside a collider.
- [ ] Keep adjacent accent pieces on the same deformation group as their parent lock wherever possible.
- [ ] Disable physics on the main nape geometry if the scarf makes it difficult to maintain reliable clearance.

For this haircut, a deliberately designed static nape usually looks better than a physically simulated nape repeatedly penetrating the scarf.

### 3J. His motion acceptance targets

| Action | Desired visible response |
|---|---|
| Idle breathing | Almost none; slight motion only if the head actually moves |
| Walking | Fringe displacement around 0.2–0.5 cm |
| Running | Fringe displacement around 0.4–1.0 cm |
| Jump takeoff | A short downward lag relative to the accelerating head |
| Landing | A small rebound, without crossing the eyes |
| Fast 90° head turn | Visible soft lag followed by a quick return |
| Sudden stop | No more than one perceptually obvious rebound |
| Teleport or room reconnect | Reset directly to the current valid pose |

The numerical ranges above are commissioning targets. Measure the displacement at a selected tip relative to its animated, non-simulated reference position, not relative to world space.

---

## Phase 4 — Shared asset export and Three.js integration

### 4A. Freeze the asset contract

Before producing final texture atlases and LODs, agree on the exact attributes that the shader consumes.

| Data | Recommended storage | Purpose |
|---|---|---|
| Position | `POSITION` | Final mesh geometry |
| Edited lighting normal | `NORMAL` | Stable toon shading |
| Tangent and orientation | `TANGENT` | Strand-direction reconstruction |
| Main texture UV | `TEXCOORD_0` | Color and fine detail |
| Hair-flow UV | `TEXCOORD_1` | Root-to-tip coordinates and highlight control |
| Packed controls | `COLOR_0` | Outline, gloss, ambient shading, variation |
| Joint indices | `JOINTS_0` | Animation and secondary motion |
| Joint weights | `WEIGHTS_0` | Deformation |
| Extra extrusion information | Explicitly preserved attribute or dedicated outline mesh | Stable outer contour |

For Three.js r187, the loader maps `TEXCOORD_0` to `uv`, `TEXCOORD_1` to `uv1`, and `TEXCOORD_2` to `uv2`. Do not accidentally read `uv2` when intending to use the second UV set. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

A practical vertex-color convention could be:

```text
R = outline width multiplier
G = gloss / highlight permission
B = ambient occlusion or shade bias
A = normalized per-lock variation value
```

Keep the shader's material opaque even if the alpha component of the vertex color contains non-opacity data. Verify that the exporter actually generated an RGBA accessor rather than RGB.

If the tangent frame is derived from the main texture UV, ensure that its direction agrees with the flow UV. Otherwise, generate an explicitly correct strand direction during asset processing. Merely having two UV sets does not cause the standard glTF tangent to correspond to the second set.

### 4B. Blender 5.1 export checklist

- [ ] Preserve the original procedural curves in the source `.blend` file.
- [ ] Generate the shipping meshes from evaluated copies.
- [ ] Apply the intended bevel, taper, twist and subdivision resolutions.
- [ ] Remove genuinely hidden faces without making the cap unreliable at unusual camera angles.
- [ ] Freeze the topology before final normal editing and skin-weight cleanup.
- [ ] Explicitly triangulate the shipping copy where diagonal choice affects the outline or deformation.
- [ ] Export custom normals.
- [ ] Export tangents if required by the material.
- [ ] Export both UV sets and the intended vertex-color channels.
- [ ] Normalize and limit skin influences to the agreed runtime contract.
- [ ] Keep the character and bone scales consistent with meters.
- [ ] Export selected runtime objects, not proxy-normal donors, collision preview objects and construction guides.
- [ ] Save an uncompressed GLB as the visual reference.
- [ ] Compare that reference against the final compressed asset rendered by the actual web application.

Blender's 5.1 glTF documentation notes that curves must be converted to mesh geometry and that discontinuous UVs and flat-shaded edges can increase exported vertex counts. Consequently, record both triangles and post-export vertices rather than relying entirely on Blender's viewport statistics. ([docs.blender.org](https://docs.blender.org/manual/en/5.1/addons/import_export/scene_gltf2.html?utm_source=openai))

### 4C. Meshopt compression precautions

The hair shader is using data that a conventional material optimizer might reasonably conclude is unnecessary.

This is a relatively serious production risk for this particular project.

The official `gltfpack` documentation explains that unknown vertex attributes are generally discarded and that application-specific extras require explicit preservation. The current command-line implementation also documents `-kv` for keeping otherwise unused source vertex attributes. ([github.com](https://github.com/zeux/meshoptimizer/blob/master/gltf/README.md))

For a compatible version of `gltfpack`, begin with a conservative test:

```bash
gltfpack \
  -i her.source.glb \
  -o her.mobile.glb \
  -cc -kn -km -ke -kv -vtf -vn 12

gltfpack \
  -i him.source.glb \
  -o him.mobile.glb \
  -cc -kn -km -ke -kv -vtf -vn 12
```

Confirm the installed binary supports these switches with `gltfpack -h` and pin that version in the asset pipeline.

| Switch | Reason for considering it |
|---|---|
| `-cc` | Compressed geometry output |
| `-kn` | Preserve named nodes needed by the runtime |
| `-km` | Preserve named material boundaries |
| `-ke` | Keep relevant extras metadata |
| `-kv` | Retain otherwise unused standard vertex attributes |
| `-vtf` | Avoid unintended changes to custom UV interpretation through texture-coordinate quantization and transforms |
| `-vn 12` | Test higher normal precision than the documented default of 8 bits |

The defaults documented in the current source are 14-bit position, 12-bit texture coordinates, 8-bit normals and 8-bit colors. Tangents have their own precision limitations. These are optimizer defaults, not recommendations specifically validated for toon hair. ([raw.githubusercontent.com](https://raw.githubusercontent.com/zeux/meshoptimizer/master/gltf/gltfpack.cpp))

**Do not assume `-kv` makes arbitrary custom semantics safe.** Preserve critical custom information through supported attributes, a verified alternative processing pipeline, or a separate runtime data file.

Also avoid running unconstrained automatic simplification over both hairstyles as the final LOD generation method. It may preserve the average geometric surface while destroying exactly the negative spaces, split tips and embedded lines that make the design work.

### 4D. Runtime asset validation

Three.js r187 is an appropriate explicit project pin; its release milestone was closed on October 30, 2026. `GLTFLoader` provides `setMeshoptDecoder()` for compressed geometry. ([github.com](https://github.com/mrdoob/three.js/milestone/100?closed=1&utm_source=openai))

```ts
import {
  BufferGeometry,
  Mesh,
  SkinnedMesh,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

function checkHairGeometry(
  geometry: BufferGeometry,
  skinned: boolean,
  usesAnisotropy: boolean,
) {
  const required = ['position', 'normal', 'uv', 'uv1', 'color'];

  if (skinned) required.push('skinIndex', 'skinWeight');
  if (usesAnisotropy) required.push('tangent');

  for (const key of required) {
    if (!geometry.getAttribute(key)) {
      throw new Error(`Missing required hair attribute: ${key}`);
    }
  }

  const color = geometry.getAttribute('color');
  if (color.itemSize !== 4) {
    throw new Error('Hair control colors must be RGBA');
  }

  return {
    vertices: geometry.getAttribute('position').count,
    triangles: geometry.index
      ? geometry.index.count / 3
      : geometry.getAttribute('position').count / 3,
  };
}

const avatar = await loader.loadAsync('/models/her.mobile.glb');

avatar.scene.traverse((node) => {
  if (!(node instanceof Mesh)) return;
  if (!node.name.startsWith('Hair_')) return;

  const stats = checkHairGeometry(
    node.geometry,
    node instanceof SkinnedMesh,
    true,
  );

  console.log(node.name, stats);
});
```

Adapt the feature flags to the selected LOD and naming contract. The validator is deliberately strict for the high-quality asset.

Notably, it should fail loudly during development if a required channel disappears. Silent fallback to default values can otherwise produce a hairstyle which is technically loading successfully but visually much worse than the intended asset.

### 4E. Shader debug modes

Add these before doing the final look-development pass. They will save considerable time when the compressed GLB looks different from Blender.

| Mode | Output | Problem exposed |
|---|---|---|
| 0 | Finished material | Final appearance |
| 1 | Flat white silhouette | Proportions and gaps |
| 2 | Geometric normals | Flipped or irregular surfaces |
| 3 | Edited shading normals | Normal transfer artifacts |
| 4 | Strand direction | Reversed flow and tangent errors |
| 5 | Root-to-tip coordinate | UV discontinuities |
| 6 | Outline mask | Unwanted internal strokes |
| 7 | Gloss mask | Excessive, misplaced highlights |
| 8 | Ambient/shadow bias | Helmet-like uniformity or excessive darkness |
| 9 | Angel ring only | Highlight continuity |
| 10 | Anisotropic term only | Broken or incorrectly directed reflections |
| 11 | Hair shadow on face only | Forehead shadow defects |
| 12 | Skin weights by group | Locks attached to the wrong bones |
| 13 | Collision shapes | Penetration and floating hair |
| 14 | Active LOD colors | Unexpected switching |

One very useful rendering test is to output only the final lighting classification with no original hair color:

```glsl
vec3 debugToonLighting(float lightAmount) {
    float shadow = smoothstep(0.42, 0.46, lightAmount);
    float light  = smoothstep(0.72, 0.76, lightAmount);

    return mix(
        mix(vec3(0.12), vec3(0.52), shadow),
        vec3(0.92),
        light
    );
}
```

The thresholds here are diagnostic settings, not physically meaningful constants. Under this debug view, the dominant shapes should remain attractive even before applying the black hair palette and specular highlights.

---

## Phase 5 — Mobile LODs and performance commissioning

### 5A. Initial shipping budgets

The following are **engineering budgets to test on the couple's actual phones**, not measured performance guarantees.

| Metric | Her LOD0 | Her LOD1 | Her LOD2 | His LOD0 | His LOD1 | His LOD2 |
|---|---:|---:|---:|---:|---:|---:|
| Hair triangles, excluding outline | 7,000–11,000 | 3,500–5,500 | 1,200–2,300 | 4,500–7,000 | 2,200–3,800 | 800–1,600 |
| Primary hair draws | 1–2 | 1 | 1 | 1–2 | 1 | 1 |
| Outline draws | 1–2 | 1 | 0–1 | 1–2 | 1 | 0–1 |
| Simulated segments | 20–32 | 12–20 | 0–8 | 5–8 | 2–4 | 0 |
| Hair control atlas | 1024² | 512²–1024² | 256²–512² | 512²–1024² | 512² | 256² |
| Secondary anisotropy | Yes | Optional | No | Yes | Optional | No |
| Tip transmission | Selective | Simplified | No | Minimal | No | No |
| Extra eye-through effect | If needed | Prefer off | Off | Prefer off | Off | Off |

At the upper ends of the LOD0 budgets, both hairstyles together contribute approximately **18,000 base triangles**, or up to approximately **36,000 triangle submissions** if all geometry is rendered again for inverted-hull outlines. Separate shadow passes would increase the total further.

The underlying geometry budget is quite feasible to generate procedurally. For example, 32 closed six-sided locks containing eight longitudinal segments each have:

```text
32 × 6 × 8 × 2 = 3,072 side-surface triangles
```

That leaves space within his proposed LOD0 budget for a cap, higher-resolution fringe, terminal geometry, internal details and additional sections.

#### Published comparison points

These figures help establish the scale, but should not be conflated:

| Source | Reported geometry count | Interpretation |
|---|---:|---|
| VRoid official optimization example | 5,496 → 1,304 polygons | Substantially reduced resolution and changed cross-section |
| VRoid selectively optimized example | 1,400 polygons | Restored more detail in the frontal hair |
| Aurthur Cayley, anime male hairstyle pack | 10,000–12,000 vertices per style | Blender curve-based artist assets; vertices, not triangles |
| Jansen Turk, real-time hair breakdown | 9,018 single-sided triangles; 18,036 double-sided | Realistic hair-card asset, not directly equivalent to toon geometry |
| Arc System Works, GDC 2015 | Approximately 40,000 triangles | Average complete character, not hair alone |

Sources: ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/360013210674-How-to-decrease-the-number-of-hair-polygons?utm_source=openai))

The most useful result for this project is VRoid's selective optimization example: preserve more detail where viewers perceive it and reduce it elsewhere, rather than lowering all resolutions uniformly.

### 5B. What each LOD should preserve

#### Her LOD0 → LOD1

- [ ] Preserve the entire beret contour.
- [ ] Preserve the principal forehead openings.
- [ ] Preserve both major face-framing locks.
- [ ] Preserve the longest rear silhouette and its most important lower separations.
- [ ] Merge small buried locks into the underlying mass.
- [ ] Reduce cross-section vertices on the rear locks.
- [ ] Reduce longitudinal sections first along almost straight lengths.
- [ ] Bake or approximate small interior details in the texture.
- [ ] Preserve the main rear highlight position.

#### Her LOD1 → LOD2

- [ ] Replace most rear locks with 3–5 joined or overlapping larger masses.
- [ ] Retain at least one principal division on each side of the rear silhouette.
- [ ] Retain the two face-framing pieces as simplified geometry.
- [ ] Keep the shape of the beret unchanged as much as possible.
- [ ] Replace the sophisticated gloss model with one masked highlight.
- [ ] Disable small independently simulated groups.

#### His LOD0 → LOD1

- [ ] Preserve the part position.
- [ ] Preserve the dominant frontal sweep.
- [ ] Preserve crown height and side profile.
- [ ] Preserve the visible ear and sideburn negative spaces.
- [ ] Merge the interior crown and rear layers.
- [ ] Remove small accents that contribute no distinct silhouette.
- [ ] Retain one coherent highlight across the main sweep.

#### His LOD1 → LOD2

- [ ] Reduce the hairstyle to a cap plus approximately 5–9 silhouette-defining sections.
- [ ] Retain the opening in the fringe and the asymmetric crown.
- [ ] Retain the stepped nape contour.
- [ ] Disable spring physics.
- [ ] Use the fallback highlight material.

### 5C. Switch according to projected head size

Distance alone is not ideal because a landscape phone's vertical rendering resolution and the game's camera field of view determine how much hair detail is actually visible.

Use the projected height of the head, excluding the length of her rear hair, calculated at the current scene rendering resolution.

| Projected head height | Preferred LOD |
|---|---|
| Above 160 px | LOD0 |
| 70–160 px | LOD1 |
| Below 70 px | LOD2 |

Use approximately 10–15% hysteresis to prevent rapid switching at the boundaries.

Three.js's perspective camera provides `getViewSize()` to calculate the view dimensions at a specified distance, including in the r187 implementation. ([threejs.org](https://threejs.org/docs/pages/PerspectiveCamera.html?utm_source=openai))

```ts
import {
  PerspectiveCamera,
  Vector2,
  Vector3,
} from 'three';

const viewSize = new Vector2();
const viewPoint = new Vector3();

function projectedHeadPixels(
  camera: PerspectiveCamera,
  headWorld: Vector3,
  headHeightMeters: number,
  sceneRenderHeight: number,
): number {
  viewPoint.copy(headWorld).applyMatrix4(camera.matrixWorldInverse);
  const depth = -viewPoint.z;

  if (depth <= camera.near) return 0;

  camera.getViewSize(depth, viewSize);
  return headHeightMeters / viewSize.y * sceneRenderHeight;
}

type HairLOD = 0 | 1 | 2;

function chooseHairLOD(px: number, previous: HairLOD): HairLOD {
  if (previous === 0 && px >= 140) return 0;
  if (previous === 2 && px <= 80) return 2;

  if (px >= 175) return 0;
  if (px < 60) return 2;
  return 1;
}
```

Update the camera matrices before calling this function. Supply the actual scene render-target height, especially if dynamic resolution or a post-processing composer makes it different from the canvas's CSS height.

A project-specific improvement is to bias the locally controlled player toward LOD1 or better when the device permits it. The remote player can use more aggressive reduction until the two characters approach one another.

When the players stand together to look at the tree or enter a romantic close-up, both should recover the same high-quality presentation.

### 5D. Screen-space measurements matter more than absolute detail

Suppose a head is 18 cm wide and projects to 72 pixels.

```text
72 px / 18 cm = 4 px per centimeter
```

Consequently:

| Physical feature | Approximate projected width |
|---|---:|
| 0.1 cm fine strand | 0.4 px |
| 0.25 cm accent | 1.0 px |
| 0.5 cm gap | 2.0 px |
| 1.0 cm lock | 4.0 px |
| 2.0 cm lock | 8.0 px |
| 3.0 cm mass | 12.0 px |

This is a simple projection estimate, ignoring foreshortening and the varying depths of the surfaces.

Consider a 0.5 cm opening between two bangs at this camera size. It starts at approximately two pixels. With two adjacent projected outline strokes of 0.8 pixels each, the remaining visible opening could be approximately 0.4 pixels.

That beautifully modelled opening may effectively disappear on the phone.

This is why the correct response to disappearing see-through bangs is often to adjust the underlying gaps and suppress interior outlines, rather than add more fine strands or increase transparency.

### 5E. Material and draw-call budget

The preferred arrangement for each hairstyle is:

```text
Hair base and detailed locks:  1 draw
Hair silhouette outline:       1 draw
Optional special fringe:       0–1 draw
Optional special eye mask:     0–1 draw
```

The special passes should require a visible benefit to remain enabled.

Avoid:

- One Three.js material per lock.
- One scene object per generated curve in the shipping GLB.
- Full transparent rendering over the entire hairstyle.
- A separate animated point-light evaluation for every Christmas bulb.
- A full inverted hull over invisible internal scalp surfaces.
- Additional shader variants for every decorative lock.
- Enabling bloom simply

 to make black hair look shiny. The hair should look expensive with bloom turned **off**. Bloom should primarily belong to the Christmas tree, decorative bulbs, lanterns and other genuinely luminous objects in the village.

There is an important distinction between material count, mesh count and draw-call count. Combining every lock into one Blender object is not sufficient if that object retains many material slots that become separate glTF primitives. The glTF specification organizes mesh geometry into primitives, each of which can have its own material. ([github.khronos.org](https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_009_Meshes.html))

For this project, combine the locks geometrically while retaining their artistic independence through UV coordinates, vertex attributes and bone weights.

### 5F. Additional measured references for validating the mobile budget

There is enough published information to establish that beautiful anime hair does not require one particular polygon count.

The following are particularly useful additional reference points because their creators actually disclose geometry or physics counts:

| Published hairstyle/reference | Published geometry | Other disclosed information | Date |
|---|---:|---|---|
| VRoid polygon-reduction demonstration, original | 5,496 polygons | Smoothness 15, diamond section | Official FAQ, undated |
| Same VRoid demonstration, uniformly reduced | 1,304 polygons | Smoothness 7, open triangular section | Official FAQ, undated |
| Same VRoid demonstration, selectively refined | 1,400 polygons | Higher-quality bangs retained | Official FAQ, undated |
| Alpaca-Alphaca, See-through Bangs Hair | 5,134 triangles | lilToon, PhysBone | January 26, 2023 |
| Sangamaru, 9XlongHair | 5,632 triangles | 40 bones, 4 colliders, 1 material | March 4, 2026 |
| Nekopenshop, lightweight short hairstyle | 8,990 triangles | Adjustable hairstyle variants | August 21, 2026 |
| Garage AKKM, Heisei Wolf | 9,762 triangles | Optional base adds 672 triangles; head and chest colliders | October 21, 2025 |
| Tsuna Shop, Center Part Wave | 21,859 triangles | PhysBone and colliders | July 11, 2026 |
| Am0202, straight long hairstyle | 25,222 polygons | PhysBone, shape keys | November 30, 2025 |
| C2H2, WolfLongHair | 29,577 triangles | 53 bones, 77 affected transforms, 3 colliders, 4.6 MB texture memory | November 22, 2026 |

Sources: VRoid's official optimization experiment and the respective creators' published specifications. These are **reference measurements, not recommendations to acquire or reuse the assets**. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/360013210674-How-to-decrease-the-number-of-hair-polygons))

The VRoid experiment is especially instructive. Selective refinement reduced its original reported polygon count by approximately **74.5%** while retaining the intended frontal appearance.

For the village, I would modify that optimization strategy slightly. VRoid's demonstration emphasizes the front view. Our game has a third-person camera, meaning **the back of the hair is probably on screen for longer than the front**.

Do not sacrifice the rear silhouette, the relationship between hair and scarf, or the attractive separation between the lower back locks just because those surfaces are invisible in a character-selection portrait.

The optimization priority should be:

1. Preserve the outer silhouette from the back.
2. Preserve the face-framing silhouette from the front.
3. Preserve the profile, crown and bangs curvature.
4. Reduce hidden geometry.
5. Reduce interior subdivision.
6. Remove secondary accents at distance.
7. Reduce the number of independently simulated groups.

### 5G. Three.js r187 implementation details that can silently ruin the hair

These deserve explicit attention because they are potential differences between a beautiful Blender render and a disappointing browser result.

#### 1. Preserve the authored normals and strand directions

Do not do this indiscriminately after loading the model:

```ts
geometry.computeVertexNormals();
```

That can replace the deliberately authored shading normals with ordinary geometry-derived normals.

Similarly, do not casually merge vertices that share a position but have different UVs, custom normals, tangent directions or outline weights.

Blender's glTF documentation explicitly notes that discontinuities in normals and UVs require separate exported vertices. This is expected, not necessarily an optimization defect. ([docs.blender.org](https://docs.blender.org/manual/en/5.1/addons/import_export/scene_gltf2.html?utm_source=openai))

#### 2. Verify the attributes after meshopt processing

For the proposed material, I would establish the following export contract:

| Blender/glTF data | Three.js r187 attribute | Purpose |
|---|---|---|
| `POSITION` | `position` | Hair geometry |
| `NORMAL` | `normal` | Artist-controlled diffuse shading |
| `TANGENT` | `tangent` | Anisotropic reference frame |
| `TEXCOORD_0` | `uv` | Strand-aligned UVs |
| `TEXCOORD_1` | `uv1` | Shared highlight placement |
| `COLOR_0` | `color` | Outline, highlight and tip controls |
| `JOINTS_0` | `skinIndex` | Hair rig |
| `WEIGHTS_0` | `skinWeight` | Hair deformation |

These are the actual attribute mappings in the r187 GLTFLoader implementation. In particular, the second UV set is **`uv1`**, not `uv2`. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

Add an automated validation step:

```ts
import * as THREE from 'three';

function inspectHair(mesh: THREE.SkinnedMesh): void {
  const g = mesh.geometry;

  const required: Record<string, number> = {
    position: 3,
    normal: 3,
    tangent: 4,
    uv: 2,
    uv1: 2,
    color: 4,
    skinIndex: 4,
    skinWeight: 4,
  };

  for (const [name, itemSize] of Object.entries(required)) {
    const a = g.getAttribute(name);

    if (!a || a.itemSize !== itemSize) {
      throw new Error(`${mesh.name}: invalid ${name}`);
    }

    if (a.count !== g.getAttribute('position').count) {
      throw new Error(`${mesh.name}: ${name} count mismatch`);
    }
  }

  const triangles = g.index
    ? g.index.count / 3
    : g.getAttribute('position').count / 3;

  console.table({
    mesh: mesh.name,
    triangles,
    vertices: g.getAttribute('position').count,
    materialGroups: Math.max(1, g.groups.length),
    skeletonBones: mesh.skeleton.bones.length,
  });
}
```

Use this strict contract for the detailed hairstyle. A deliberately simplified LOD without a tangent attribute should have its own reduced contract and matching shader.

#### 3. Be careful with gltfpack

This is a particularly important finding for the proposed pipeline.

The meshoptimizer project's `gltfpack` can remove attributes that are apparently unused by the standard glTF material. It can also encode UV transformations through `KHR_texture_transform`.

The optimizer cannot automatically know that, after loading the GLB, your custom Three.js shader will use a second UV set for an anime highlight or a tangent for stylized hair shading.

For an initial quality-preserving build, use something along the following lines with a current, pinned gltfpack build:

```bash
gltfpack -i her.raw.glb -o her.glb \
  -c -kn -ke -kv -vtf -vn 12

gltfpack -i him.raw.glb -o him.glb \
  -c -kn -ke -kv -vtf -vn 12
```

Relevant options:

- `-c`: meshopt compression.
- `-kn`: preserve named nodes for external control.
- `-ke`: preserve extras, useful for application metadata.
- `-kv`: retain otherwise unused source vertex attributes.
- `-vtf`: use floating-point UV attributes and avoid the optimizer's usual UV quantization transform.
- `-vn 12`: request higher normal precision than the default eight-bit setting. Tangent quantization has its own limitations.

The project's current source documents these options. Its maintainer has also specifically explained the combination of `-kv` and `-vtf` for retaining externally used texture coordinates. Arbitrary custom vertex semantics require additional care; the optimizer does not promise general preservation of unknown attributes. ([raw.githubusercontent.com](https://raw.githubusercontent.com/zeux/meshoptimizer/master/gltf/gltfpack.cpp))

This is a **development baseline**, not necessarily the smallest possible production build. Once it renders correctly, experiment with smaller normal and UV representations and compare screenshots.

Use a standard attribute such as `COLOR_0` for important hair control data rather than assuming that a custom `_HAIR_SETTINGS` attribute will survive every processing tool.

Register the decoder during loading:

```ts
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const gltf = await loader.loadAsync('/models/her.glb');
```

Three.js documents the decoder registration and supports meshopt-compressed glTF. ([threejs.org](https://threejs.org/docs/pages/GLTFLoader.html))

#### 4. A custom hair shader must skin its normals and tangents

Moving the positions while leaving the shading frame in the rest pose is an easy way to produce highlights that appear to slide over or detach from animated locks.

The r187 normal-skinning shader chunk explicitly transforms the tangent when `USE_TANGENT` is present. However, the built-in renderer's automatic tangent selection is conditional on material features such as normal mapping or anisotropy. A custom shader should explicitly establish the attributes and defines it requires. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/skinnormal_vertex.glsl.js))

For a `ShaderMaterial` using Three.js's standard shader chunks, the relevant structure is:

```glsl
#include <common>
#include <skinning_pars_vertex>

varying vec3 vHairNormal;
varying vec3 vHairFlow;
varying vec2 vHairUv;
varying vec2 vRingUv;

void main() {
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>

  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>

  vec3 N = normalize(transformedNormal);
  vec3 T = normalize(transformedTangent);

  // U runs across the lock; V runs along the lock.
  vec3 B = normalize(cross(N, T)) * tangent.w;

  vHairNormal = N;
  vHairFlow = B;
  vHairUv = uv;
  vRingUv = uv1;
}
```

For this particular vertex-shader variant, enable `USE_TANGENT` and `USE_UV1` in the material's defines when they are not already provided, and retain the corresponding GLB attributes. Do not declare the same attributes twice.

The fragment shader should use the same coordinate space as these view-space vectors. Re-normalize the interpolated normal and flow direction before shading.

The bitangent calculation follows the glTF tangent-frame definition. Verify the sign visually with a colored root-to-tip debugging texture; do not assume that every UV island was exported in the same direction. ([registry.khronos.org](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html))

For a shader with heavily edited diffuse normals, an independently authored flow direction can be preferable to a reconstructed bitangent. That is a useful refinement if the crown highlight still bends in incorrect directions after the UVs have been verified.

#### 5. Treat packed hair masks as data, not color

```ts
hairBase.colorSpace = THREE.SRGBColorSpace;

hairControls.colorSpace = THREE.NoColorSpace;
hairControls.flipY = false;
hairControls.needsUpdate = true;
```

The control texture in this example contains numerical masks. If the texture contains an actual painted RGB highlight color instead, classify that color texture accordingly.

The Three.js color-management documentation recommends non-color treatment for numerical texture data, linear-space lighting and appropriate final output conversion. When using post-processing, perform the final conversion through `OutputPass`. ([threejs.org](https://threejs.org/manual/pages/color-management.html?utm_source=openai))

A surprisingly common cause of an unattractive toon result is applying gamma conversion twice, or applying it to thresholds and masks that should never have been gamma-converted.

#### 6. Eye-through-bangs masks need a real stencil attachment

If you implement the optional stencil-based eyebrow or eye visibility technique, remember that the application's scene may be rendered into an `EffectComposer` target rather than directly into the default framebuffer.

Three.js render targets have `stencilBuffer` disabled by default. The standard r187 `EffectComposer` constructor creates an internal half-float render target without explicitly enabling stencil. ([threejs.org](https://threejs.org/docs/pages/RenderTarget.html))

Consequently, requesting stencil only when constructing `WebGLRenderer` is insufficient for passes rendered into those intermediate targets.

The correct arrangement, if the special effect is required, is to supply a suitable custom render target to the composer:

```ts
const target = new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType,
  depthBuffer: true,
  stencilBuffer: true,
});

const composer = new EffectComposer(renderer, target);
composer.setPixelRatio(renderScale);
composer.setSize(cssWidth, cssHeight);
```

Use the application's established HDR compatibility checks and fallback path. Clear the stencil values at the appropriate point in the frame and ensure both characters cannot accidentally share an unrestricted mask.

For an instructive official precedent, Cygames published its mobile-game eyebrow rendering experiments on **January 15, 2016**, including depth offsets, controlled draw order, stencil masking and destination-alpha blending. It also demonstrates why a large depth offset is not a universally safe solution: other geometry can become incorrectly occluded. ([tech.cygames.co.jp](https://tech.cygames.co.jp/archives/2588/?utm_source=openai))

For these two particular hairstyles, I would first try to eliminate the need for this special rendering entirely through good bang placement.

### 5H. Device and browser validation as of December 18, 2026

Three.js **r187** is a real released revision, dated October 30, 2026. Its `WebGLRenderer` requires WebGL2; WebGL1 support was removed in r163. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))

Use the following browser matrix for the hairstyle acceptance test:

| Platform | Browser/version | Why test it |
|---|---|---|
| Current iPhone | Safari 27.3, iOS 27.3 | Current December 2026 WebKit behavior |
| Older supported iPhone | Safari 26.x | Previous major generation, lower practical performance envelope |
| Current Android | Chrome 159, including 159.0.8154.107 | December 2026 stable Android release |
| Older Android | Chrome 158 or the installed supported build | Verify performance on less capable hardware |
| iPhone Home Screen web app | Same installed iOS WebKit version | Different available viewport and browser chrome |

WebKit published Safari 27.3 on **December 14, 2026**. Google published Android Chrome 159.0.8154.107 on **December 15, 2026**, with staged distribution. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/?utm_source=openai))

Do not promise that a tap will enter arbitrary-element fullscreen on every iPhone. WebKit's long-running issue for non-video element fullscreen still had reports concerning iOS 27 in October 2026. Feature-detect the actual capability, handle rejection and provide a Home Screen web-app experience or an edge-to-edge landscape layout as the fallback. WebKit documents Home Screen web-app behavior in Safari 26.0. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?format=multiple&id=206854&utm_source=openai))

This matters directly to hair quality. The scene's internal render height changes when browser controls, the keyboard, the display mode or dynamic resolution changes. All pixel-dependent hair effects must follow that actual internal resolution.

---

# 6. Concrete production recipe for the two original characters

This is the configuration I would give the Blender-script and Three.js implementers as the first production build.

**The precise centimetres, lock counts, material weights and acceptance thresholds below are proposed art-direction and engineering targets for this project.** They are not claimed to be undisclosed production measurements from commercial anime games.

## 6A. Establish the common visual language

Both characters should look like they belong to the same illustrated world, but their hairstyles should not look like two variations of the same procedural generator.

| Property | Her | Him |
|---|---|---|
| Character height | 1.70 m | 1.80 m |
| Hair impression | Silky, elegant, soft, controlled | Airy, fashionable, soft, layered |
| Primary shape | Long descending curves | Sweeping curved masses |
| Secondary shape | Fine separation at ends | Overlapping swept locks |
| Forehead | Light see-through bangs | Deliberate asymmetric opening |
| Crown | Compressed beneath beret | Lifted and softly rounded |
| Highlight | Longer, more continuous | Broken into smaller sections |
| Motion | Graceful delayed follow-through | Restrained, quick recovery |
| Black tint | Slightly blue-violet | Slightly neutral blue-black |

The difference should remain visible even without color.

A useful design rule is that her hair gets most of its character from **length, negative space and graceful grouping**. His gets most of its character from **direction, crown lift and asymmetry**.

## 6B. Her hair — long straight black hair, see-through bangs and beret

### Step 1 — Build the underlying form

Create a scalp-conforming hair cap and a continuous rear hair mass.

Suggested initial dimensions:

| Measurement | Starting value |
|---|---:|
| Hair shell above skull, exposed crown | 1.5–2.2 cm |
| Hair shell beneath fitted beret | 0.5–1.0 cm |
| Side volume beyond skull | 1.5–2.5 cm per side |
| Hair depth behind occipital region | 2.5–4.0 cm |
| Crown-to-longest-tip path | 56–65 cm |
| Overall rear width near shoulders | 25–31 cm |
| Rear mass thickness at upper back | 2.5–4.5 cm |
| Visible hair-to-forehead separation | 0.4–0.9 cm |

Measure the actual head geometry and adjust the cap. Do not assume either adult height determines an exact skull size.

The cap should provide a convincing shape by itself, even before the individual locks are added. It must not resemble a thick motorcycle helmet.

### Step 2 — Create the lock inventory

Use approximately **44 authored locks plus the cap and rear foundation** for the initial hero version.

| Group | Count | Maximum width per lock | Function |
|---|---:|---:|---|
| Primary bangs | 7 | 0.65–1.5 cm | Establish fringe rhythm |
| Fine bang accents | 5 | 0.18–0.45 cm | Break uniformity |
| Primary face-framing locks | 4 | 1.1–2.1 cm | Frame cheeks and jaw |
| Side transition locks | 6 | 1.3–2.8 cm | Connect temples to rear mass |
| Main rear locks | 10 | 2.4–4.2 cm | Establish long silhouette |
| Secondary rear locks | 8 | 0.8–1.8 cm | Add depth and tip variation |
| Fine silhouette accents | 4 | 0.2–0.5 cm | Controlled irregularity |
| **Total** | **44** | | |

These are authored design pieces, not necessarily separate meshes, separately rendered objects or independently simulated groups.

Do not distribute all 44 at equal intervals. Some of the secondary locks should emerge from behind a primary lock only in the lower third of its length.

### Step 3 — Design the bangs from the eyes outward

The order should be:

1. Finalize the eye position and eyelid silhouette.
2. Finalize the eyebrows.
3. Decide where the forehead will remain visible.
4. Place the major bangs around those openings.
5. Add the secondary fine strands only if they improve the composition.

Suggested targets:

- Seven principal bangs organized into approximately three visual groups.
- Three to five visible forehead openings.
- Major openings approximately 0.6–1.1 cm wide.
- Secondary openings approximately 0.25–0.5 cm wide.
- At least one clear opening near the center of the forehead.
- Different terminal heights rather than one horizontal cutting line.
- Most bang tips end near the eyebrow region, with a small number descending farther toward the upper eyelids.

The lower fringe should have a rhythm of wider and narrower negative spaces. The frontal camera should not reveal seven evenly spaced black teeth.

The goal is **see-through by composition**, not a gray semitransparent sheet.

### Step 4 — Build the face-framing locks

Place two principal pieces on each side:

- An inner lock descending from the temple and curving near the cheek.
- An outer lock connecting the temporal volume to the side/back mass.

Let one inner lock be slightly tucked toward the ear. Let the opposite side hang more freely.

For the inner locks:

- Width: approximately 1.1–1.6 cm.
- Thickness: approximately 0.3–0.55 cm.
- Visible free length: approximately 15–24 cm.
- Terminal position: somewhere between jaw and upper chest, depending on the scarf.

In the three-quarter view, a small gap should separate the cheek outline from at least part of the hanging lock. That gap is extremely useful for making an anime face look intentional rather than buried inside a wig.

### Step 5 — Shape the lower hair

The long hair should not terminate at a single perfectly horizontal line.

Use:

- Approximately 3–5 cm of variation among the principal rear tips.
- A few secondary tips extending another 1–2 cm.
- A shallow rounded or very soft V-shaped rear envelope.
- Slight convergence of the lower locks, rather than an exaggerated outward flare.
- Straight overall flow with very low-frequency curvature.

The lower 15–25% of the hairstyle is where most of the visible splitting should occur.

For ordinary movement, the upper section should still read as a unified, glossy black surface.

### Step 6 — Fit the beret

The beret must look as though it has changed the shape of the hairstyle.

Build a dedicated `BeretFit` version of the crown geometry rather than intersecting an unchanged full-volume hairstyle with a hat.

Suggested settings:

- Compress the covered crown by approximately 0.8–1.5 cm relative to the uncovered version.
- Maintain approximately 0.3–0.6 cm of internal clearance between the visible hair surface and the beret shell where practical.
- Terminate or hide locks that would otherwise emerge from the top of the hat.
- Anchor the first section of the temple locks to the head.
- Keep the beret itself rigidly attached to the head, unless it has a deliberately animated secondary ornament.

The visible compression at the sides of the hat, followed by a small outward expansion of hair below its edge, makes the accessory feel physically present.

### Step 7 — Create her physics rig

An initial hero rig:

| Group | Chains | Moving segments per chain | Total moving segments |
|---|---:|---:|---:|
| Main rear sections | 5 | 5 | 25 |
| Outer rear/side sections | 2 | 4 | 8 |
| Face-framing locks | 2 | 3 | 6 |
| Bang groups | 3 | 2 | 6 |
| **Total** | **12** | | **45** |

These counts exclude the shared head bone and any additional terminal helper nodes required by the solver.

Begin with the following `dragForce`-style settings, assuming a VRM-like fixed-step implementation:

| Region | Drag | Suggested maximum angular displacement from rest per joint |
|---|---:|---:|
| Main rear hair | 0.30–0.40 | 10–16° |
| Outer rear hair | 0.32–0.42 | 12–18° |
| Face-framing hair | 0.40–0.52 | 7–12° |
| Bangs | 0.50–0.65 | 3–7° |

VRM's reference algorithm uses `1 - dragForce` as its retained inertia coefficient, and UniVRM's reference joint component initializes drag to 0.4. Those facts establish the meaning of the parameter, not a universal aesthetic optimum. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md))

Use approximately eight initial collision shapes:

- One head sphere.
- One neck capsule.
- One upper-back/chest capsule.
- Two shoulder spheres or capsules.
- Two scarf collision capsules.
- One additional rear collar capsule if required.

Do not evaluate every chain against every collision shape. For example, the bangs have no reason to test against the rear shoulder colliders.

---

## 6C. His hair — soft black K-idol side-parted layers

### Step 1 — Establish the primary silhouette

The desired look is not short spiky battle hair, a bowl cut or a symmetrical middle part.

The strongest design decision should be a **soft 60:40 to 65:35 side part**, with one side making a longer sweeping arc across the forehead.

Suggested starting dimensions:

| Measurement | Starting value |
|---|---:|
| Crown lift above skull | 2.5–3.7 cm |
| Upper side volume | 1.4–2.4 cm |
| Rear volume | 2.0–3.2 cm |
| Longer fringe path | 10–14 cm |
| Shorter fringe path | 7–10 cm |
| Crown-to-rear lock paths | 9–16 cm |
| Side lock paths | 5–10 cm |
| Nape lock paths | 3–6 cm |

The top should be fuller than the sides. The greatest volume should sit slightly behind the forehead, rather than directly above the center of the eyes.

### Step 2 — Create the lock inventory

I would start with **40 authored locks plus the underlying cap**.

| Group | Count | Maximum width per lock |
|---|---:|---:|
| Main longer fringe | 5 | 1.4–2.5 cm |
| Shorter side fringe | 3 | 1.0–1.9 cm |
| Parting and fine frontal accents | 4 | 0.25–0.7 cm |
| Crown sweep | 7 | 1.8–3.3 cm |
| Temple and side pieces | 8 | 0.8–1.8 cm |
| Upper rear layers | 7 | 1.4–2.7 cm |
| Lower rear and nape | 6 | 0.7–1.5 cm |
| **Total** | **40** | |

Short hair can need nearly as many authored pieces as long hair because its directional composition is more complex. Its individual pieces are shorter, so the geometry need not be equally expensive.

### Step 3 — Design the side part

Start the part approximately 2–3 cm away from the head centerline, then adjust it against the actual frontal drawing.

Create an asymmetric root arrangement:

- The larger side lifts outward before curving down.
- The smaller side turns away from the part faster.
- Several neighboring locks share the main direction but terminate at slightly different points.
- Two or three narrow accents interrupt the clean border.
- The opening should not reveal a straight white strip of scalp extending toward the crown.

The open area near the hairline should form a softly curved triangular or teardrop-shaped patch of forehead.

At least one eyebrow should be substantially unobstructed.

### Step 4 — Shape the tips

The ends are particularly important for avoiding a generic game-avatar appearance.

For his main fringe:

- Keep enough width through the first 55–65% of the lock.
- Begin a noticeable taper in the final third.
- Curve the final 10–15% inward or sideways.
- Offset the point from the lock's geometric centerline.
- Give neighboring locks differing taper rates.

The direction of his tips should be **mostly downward and sideways**, with only a small number turning upward.

Avoid generating a continuous ring of evenly sized spikes around the head. More mass, fewer isolated points.

### Step 5 — Design the profile and rear view

For the side view, the upper contour should form a rounded arc with a subtle lift at the front.

For the back view:

- Use three main directional regions rather than a sunburst growing from a single point.
- Stagger the rear ends.
- Retain a neat, soft nape above the scarf or collar.
- Expose enough ear structure to avoid a helmet silhouette.
- Let one side sit slightly closer to the head.

It should remain attractive from the actual follow-camera position behind the character, not just from the front.

### Step 6 — Create his physics rig

| Group | Chains | Moving segments per chain | Total moving segments |
|---|---:|---:|---:|
| Long-side fringe | 2 | 2 | 4 |
| Short-side fringe | 1 | 2 | 2 |
| Temporal accents | 2 | 2 | 4 |
| Upper accent | 1 | 1 | 1 |
| **Total** | **6** | | **11** |

Start with:

- Fringe drag: 0.48–0.60.
- Temporal drag: 0.55–0.68.
- Upper accent drag: 0.55–0.65.
- Maximum displacement from rest per joint: approximately 3–8°.
- Crown, rear foundation and most side hair: rigidly head-weighted.

Use a head sphere and, if needed, two small temple collision shapes. His short hairstyle should not require an elaborate body-collision rig.

His hair should react to running, jumping and an abrupt stop, but the viewer must never get the impression that the entire hairstyle is floating above the skull.

---

## 6D. Shared procedural Blender implementation

### Recommended cross-sections

Use a small library of designed lock profiles instead of applying the same round bevel to everything.

The following normalized coordinates describe cross-sections whose approximate maximum width is one unit. Scale them by the desired lock width in metres.

```python
PROFILES = {
    'broad': [
        (-0.50,  0.00),
        (-0.32,  0.11),
        ( 0.05,  0.16),
        ( 0.35,  0.09),
        ( 0.50,  0.00),
        ( 0.10, -0.08),
        (-0.30, -0.06),
    ],
    'fringe': [
        (-0.50,  0.00),
        (-0.18,  0.10),
        ( 0.12,  0.14),
        ( 0.50,  0.00),
        ( 0.05, -0.07),
    ],
    'accent': [
        (-0.50,  0.00),
        ( 0.08,  0.12),
        ( 0.50,  0.00),
        ( 0.02, -0.04),
    ],
}
```

These are deliberately asymmetric shallow sections. They create a broad surface for the painted highlight and enough thickness to remain convincing from oblique angles.

The official Blender 5.1 documentation supports using a separate curve object for a customized cross-section, point radius for varying width, and tilt for controlling rotation around a 3D curve's tangent. ([docs.blender.org](https://docs.blender.org/manual/fi/5.1/modeling/curves/properties/geometry.html?utm_source=openai))

A small Python helper for generating a profile and a lock:

```python
import bpy
from math import radians


def create_profile(name, coords):
    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions = '2D'

    spline = data.splines.new('POLY')
    spline.points.add(len(coords) - 1)

    for p, (x, y) in zip(spline.points, coords):
        p.co = (x, y, 0.0, 1.0)

    spline.use_cyclic_u = True

    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.hide_render = True
    return obj


def create_lock(name, points_cm, width_cm,
                radii, tilts_deg, profile, resolution=4):
    assert len(points_cm) == len(radii) == len(tilts_deg)

    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions = '3D'
    data.resolution_u = resolution
    data.twist_mode = 'MINIMUM'
    data.bevel_mode = 'OBJECT'
    data.bevel_object = profile
    data.use_fill_caps = True

    spline = data.splines.new('BEZIER')
    spline.bezier_points.add(len(points_cm) - 1)

    for p, xyz, radius, tilt in zip(
        spline.bezier_points, points_cm, radii, tilts_deg
    ):
        p.co = tuple(v * 0.01 for v in xyz)
        p.handle_left_type = 'AUTO'
        p.handle_right_type = 'AUTO'
        p.radius = width_cm * 0.01 * radius
        p.tilt = radians(tilt)

    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return obj
```

Suggested initial taper presets for five control points:

```python
TAPER_LONG   = [0.58, 1.00, 0.96, 0.64, 0.035]
TAPER_BANG   = [0.48, 0.95, 1.00, 0.58, 0.025]
TAPER_SWEEP  = [0.62, 1.00, 0.88, 0.48, 0.035]
TAPER_ACCENT = [0.30, 0.90, 0.78, 0.40, 0.020]
```

These should be starting templates, not identical repeated patterns.

For the production script:

- Add separate profile objects for broad, medium and accent locks.
- Define the path coordinates relative to the fitted head and upper-body anatomy.
- Keep helper profiles outside the export selection.
- Preserve the source curves in a hidden authoring collection.
- Convert evaluated duplicates to meshes.
- Clean the pointed ends and inspect for degenerate triangles.
- Generate the final UVs and custom normals after conversion.
- Add vertex groups and skin weights.
- Combine the runtime hair meshes only after the individual pieces have passed visual inspection.

A more advanced implementation can replace Blender's bevel conversion with an explicit mesh sweep using parallel-transport frames. That gives the generator complete control over section count, triangulation, UV indexing and normal directions.

I would use the ordinary curve workflow to establish the hairstyle design first, then implement the custom sweep if the production generator needs greater determinism.

---

## 6E. Shared material recipe

### Starting color palettes

These are proposed **sRGB authoring colors**, not linear shader constants.

| Tone | Her hair | His hair |
|---|---|---|
| Outline | `#0A0B13` | `#090B11` |
| Deep overlap | `#10121D` | `#10131A` |
| Shadow | `#191C2C` | `#191E29` |
| Main black | `#272B40` | `#252C39` |
| Soft illuminated band | `#373E59` | `#374253` |
| Main highlight | `#59678D` | `#52627B` |
| Selected highlight accent | `#8495BD` | `#7B8EAA` |

Do not apply the brightest color across the whole hairstyle. It is intended for small selected portions of the highlight.

The darkest regions should remain distinguishable from the outline, especially at night. Verify the palette on an actual phone at reduced display brightness.

### Texture packing

I would begin with one shared 1024 × 1024 numerical control texture and an optional 512 × 512 secondary variation texture.

| Channel | Meaning |
|---|---|
| Control R | Painted angel-ring shape/intensity |
| Control G | Anisotropic shift variation, neutral at 0.5 |
| Control B | Local highlight breakup/attenuation |
| Control A | Secondary highlight or local occlusion control |
| Vertex R | Outline width multiplier |
| Vertex G | Per-lock highlight intensity |
| Vertex B | Tip transmission strength |
| Vertex A | Root/overlap occlusion multiplier |

Keep the alpha of the *rendered material* opaque unless a specific separate effect is required. The alpha channels above are numerical data; they do not imply transparent rendering.

### Normal-editing pass

Once the locks are converted to meshes:

1. Create a smooth proxy for the crown and another for the long rear mass.
2. Use the proxy to transfer smooth custom normals to the visible lock surfaces.
3. Blend transferred and geometric normals rather than blindly replacing everything.
4. Keep sufficient local curvature for the highlight to describe individual locks.
5. Use separately controlled outline normals if the edited shading normals produce poor hull expansion.

Suggested starting proxy-normal blend:

| Region | Proxy influence |
|---|---:|
| Crown | 75–90% |
| Main rear mass | 65–85% |
| Large bangs | 50–70% |
| Face-framing locks | 40–65% |
| Small tips | 20–45% |

In Blender, the Data Transfer modifier's face-corner custom-normal transfer with interpolated nearest-face mapping is a useful implementation route. The idea is consistent with Arc System Works' GDC presentation in March 2015, which identifies ordinary automatically generated normals as a major source of cel-shading artifacts and describes intentionally editing them. ([docs.blender.org](https://docs.blender.org/manual/en/5.0/modeling/modifiers/modify/data_transfer.html?utm_source=openai))

### Final highlight strategy

For this specific project, I would commit to the hybrid approach rather than continuing to compare alternatives indefinitely.

| Approach | Strength | Weakness | Project decision |
|---|---|---|---|
| Painted UV highlight | Very precise anime composition; cheap | Can look attached to the texture | Use as the primary shape |
| Camera-projected angel ring | Remains readable as camera moves | Can slide unnaturally over geometry | Optional subtle adjustment |
| Shifted Kajiya–Kay | Responds convincingly to light and viewing angle | Can fragment or disappear with poor flow directions | Use as secondary modulation |
| Dense alpha hair cards | Fine individual hair detail | Overdraw, sorting and reduced stylization | Avoid as the foundation |
| Hybrid opaque locks | Strong silhouette, controlled highlight and real motion | More authoring work per lock | **Recommended** |

Unity Toon Shader's documented angel-ring technique uses camera-relative projection and a second UV channel. Thorsten Scheuermann's GDC 2004 presentation describes shifting the strand tangent along the normal and combining different specular lobes. Artist Florian Neumann demonstrates separately painted highlight masks, while Juan Salice describes a custom hair highlight driven by a texture channel in an anime fighting-game character workflow. ([docs.unity3d.com](https://docs.unity3d.com/Packages/com.unity.toonshader@0.10/manual/AngelRing.html))

The resulting combination is deliberately more illustrated than physically accurate.

For the main strip, begin with a **70–80% art-directed contribution and 20–30% dynamic variation**. This refers to the relative control over the highlight, not to additive brightness on top of the base material.

A small fragment-shader implementation:

```glsl
float strandLobe(vec3 F, vec3 N, vec3 H,
                 float shift, float exponent) {
    vec3 T = normalize(F + shift * N);
    float d = clamp(dot(T, H), -1.0, 1.0);
    float sin2 = max(0.0, 1.0 - d * d);
    return pow(sin2, exponent * 0.5);
}

float animeHairHighlight(
    vec3 N, vec3 F, vec3 V, vec3 L,
    vec4 mask, float lockStrength
) {
    vec3 hv = L + V;
    float h2 = dot(hv, hv);
    vec3 H = hv * inversesqrt(max(h2, 1e-5));

    float variation = (mask.g - 0.5) * 0.14;

    float primary = strandLobe(
        F, N, H, 0.08 + variation, 48.0
    );

    float secondary = strandLobe(
        F, N, H, -0.13 + variation, 22.0
    );

    float dynamicLobe = primary * 0.80 + secondary * 0.20;
    dynamicLobe *= smoothstep(0.0, 0.02, h2);

    float lit = smoothstep(-0.20, 0.35, dot(N, L));
    float facing = smoothstep(0.04, 0.30, dot(N, V));

    float strip = mask.r * mask.b;
    float shaped = strip * (0.76 + 0.24 * dynamicLobe);

    return clamp(
        shaped * mix(0.30, 1.0, lit)
               * facing * lockStrength,
        0.0, 1.0
    );
}
```

Use its output to blend toward the selected illustrated highlight color:

```glsl
vec3 hairColor = mix(shadowColor, litColor, toonBand);

hairColor = mix(
    hairColor,
    highlightColor,
    highlightAmount * highlightStrength
);
```

For the cheaper

 phone variant, remove both anisotropic lobes and retain the painted strip, light-direction attenuation and viewing-angle attenuation:

```glsl
float animeHairHighlightMobile(
    vec3 N, vec3 V, vec3 L,
    vec4 mask, float lockStrength
) {
    float lit = smoothstep(-0.20, 0.35, dot(N, L));
    float facing = smoothstep(0.04, 0.30, dot(N, V));

    return clamp(mask.r * mask.b * 0.84
               * mix(0.30, 1.0, lit)
               * facing * lockStrength,
                 0.0, 1.0);
}
```

This is the version I would enable during ordinary third-person exploration. Reserve the more expensive version for close-up interactions, the couple standing together beside the Christmas tree, and any dedicated photo mode.

The important point is that **the cheaper shader should preserve the same artistic identity**, rather than suddenly replacing illustrated hair with a generic diffuse material.

### Getting the hair-flow vector right in Three.js r187

There is one particularly easy implementation mistake here.

If the hair UVs are arranged so that **U runs across a lock and V runs from root to tip**, the ordinary UV tangent points across the lock, not along it. The strand direction is the bitangent.

The glTF specification defines that bitangent using the normal, tangent and tangent handedness. ([raw.githubusercontent.com](https://raw.githubusercontent.com/KhronosGroup/glTF/main/specification/2.0/Specification.adoc))

```glsl
vec3 N = normalize(vNormalVS);
vec3 T = normalize(vTangentVS.xyz);
T = normalize(T - N * dot(N, T));

vec3 F = normalize(cross(N, T)) * vTangentVS.w;
```

Check the direction visually with a temporary debugging shader:

```glsl
outColor = vec4(F * 0.5 + 0.5, 1.0);
```

The flow should follow the hair around the crown and then down the locks. If the primary highlight shifts toward the wrong end of every lock, invert `F` globally. If it shifts incorrectly on only some locks, fix those UV islands or their tangent handedness.

**Three.js-specific warning:** r187's renderer automatically enables its standard tangent path when a tangent attribute exists **and** a normal map or anisotropy feature is active. A custom `ShaderMaterial` should not assume that exporting tangents alone enables `USE_TANGENT`. Inspect the actual compiled shader or explicitly provide the relevant define and skinning code. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/webgl/WebGLProgram.js))

For this project, when using the built-in shader chunks in a custom `ShaderMaterial`:

```ts
const hairMaterial = new THREE.ShaderMaterial({
  defines: { USE_TANGENT: 1 },
  vertexColors: true,
  vertexShader: hairVS,
  fragmentShader: hairFS,
  transparent: false,
  depthWrite: true,
  depthTest: true,
  side: THREE.FrontSide,
});
```

Use this only on geometries that actually contain the tangent attribute, and include the normal and tangent skinning chunks in the vertex shader. Do not declare the tangent attribute a second time if Three.js has already injected it.

The relevant vertex-processing sequence is:

```glsl
#include <common>
#include <skinning_pars_vertex>

varying vec3 vNormalVS;
varying vec4 vTangentVS;
varying vec2 vHairUV;
varying vec3 vViewPosition;

void main() {
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>

    vNormalVS = normalize(transformedNormal);
    vTangentVS = vec4(normalize(transformedTangent), tangent.w);
    vHairUV = uv;

    #include <begin_vertex>
    #include <skinning_vertex>

    vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
    vViewPosition = -mv.xyz;
    gl_Position = projectionMatrix * mv;
}
```

This assumes ordinary skeletal deformation without additional hair morphs. If hair shape keys are introduced, include the corresponding morph-target processing before skinning.

All vectors in the lighting calculation must occupy the same coordinate space. In this example, that is **view space**. Transform the artistic main-light direction into view space too.

---

## Rim lighting and tip translucency

### Rim lighting: describe the outer mass, not every strand

A frequent problem with inexpensive anime materials is an excessively bright outline around every individual clump. This makes black hair look like a collection of illuminated plastic tubes.

The official VRM MToon specification separates rim intensity, Fresnel shaping, rim masking and outline controls. These are useful independent controls even when implementing a completely custom shader. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_materials_mtoon-1.0/README.md?utm_source=openai))

The more sophisticated alternative is a depth-derived rim. In the **October 17, 2025 GREE Tech Conference** presentation on *Magia Exedra*, WFS described sampling an offset depth map, comparing depth differences and applying a threshold to derive the rim. Their implementation used a depth prepass. This approach naturally emphasizes visible depth discontinuities rather than simply illuminating every grazing-angle surface. ([speakerdeck.com](https://speakerdeck.com/gree_tech/mo-fa-shao-nu-madokamagika-magia-exedra-noipnokiyarakutawomiao-kutameno3drutukukai-fa))

For the Christmas village, I would begin with a masked Fresnel rim rather than adding a character-specific depth prepass.

```glsl
float nv = clamp(dot(N, V), 0.0, 1.0);
float rim = pow(1.0 - nv, 3.5);

float backLight = smoothstep(-0.1, 0.8, dot(-L, V));
float rimAmount = rim * rimMask
                * mix(0.18, 1.0, backLight);

hairColor = mix(hairColor, rimColor,
                clamp(rimAmount * 0.32, 0.0, 1.0));
```

Recommended starting values:

| Region | Rim-mask value |
|---|---:|
| Outer silhouette of crown | 0.65–0.90 |
| Outer hanging locks | 0.75–1.00 |
| Face-framing locks | 0.30–0.55 |
| Exposed thin tips | 0.65–0.95 |
| Inner overlaps | 0.05–0.20 |
| Buried roots | 0.00–0.10 |
| Hair underneath beret | 0.00–0.08 |
| Internal bang boundaries | 0.10–0.30 |

These are artistic starting values, not extracted game shader parameters.

### Match the rim to the Christmas environment

Use two possible rim colors, blended according to the relevant environmental lighting:

- Moon/snow rim: `#8294BD`.
- Christmas-tree rim: `#D19A69`.
- Transition region: muted lavender-gray.

Do not make the entire head orange when the character approaches the tree. The black base should remain recognizable as black, with the warmer illumination primarily affecting the exposed side and edges.

In particular, the warm rim must not become brighter than the illuminated Christmas bulbs. Those should remain the visual focus of the environment.

### Tip translucency without transparent geometry

For stylized black hair, actual alpha blending is rarely necessary to achieve the impression of delicate, light-transmitting ends.

A convincing approximation consists of:

1. Thinning the actual mesh toward the tip.
2. Reducing outline width toward the tip.
3. Slightly lifting its color.
4. Adding a restricted, backlight-dependent warm transmission term.
5. Leaving the material opaque.

```glsl
// length01 is 0 at the root, 1 at the tip.
float tip = smoothstep(0.78, 1.0, length01);
float transmission = pow(max(dot(-L, V), 0.0), 3.0);

float tipWeight = tip * thinnessMask * transmission;

hairColor = mix(hairColor,
                transmissionColor,
                tipWeight * 0.16);
```

Use an additional geometry-facing or authored exposure mask where necessary to prevent the effect from appearing through the buried side of a lock.

| Parameter | Her long hair | His short hair |
|---|---:|---:|
| Start of tip effect | 75–82% | 70–80% |
| Maximum transmission mix | 12–20% | 8–15% |
| Exposed-tip color, sRGB | `#514052` | `#454152` |
| Warm backlight color, sRGB | `#8C655B` | `#795950` |
| Alpha of main mesh | 1.0 | 1.0 |

These changes should be subtle enough that, under neutral lighting, the tips remain part of the same dark hairstyle.

---

## Forehead shadow and eye-through-bangs rendering

This is particularly important for the owner's complaint that the faces look strange.

A technically beautiful hair mesh can still make the face look unintelligent, expressionless or unsettling if it produces a thick dark band over the eyes, obscures the eyebrows or makes the eye whites unnaturally bright through the fringe.

### What professional implementations actually do

There are several useful public precedents:

- **Cygames, January 15, 2016:** documented using rendering order and stencil techniques to control whether eyebrows appear over hair. It also explained why simply pulling eyebrow geometry toward the camera can cause the eyebrows to appear in front of a character's hand. ([tech.cygames.co.jp](https://tech.cygames.co.jp/archives/2588/?utm_source=openai))
- **WFS, October 17, 2025:** described an implementation in which bangs overlapping the eyebrows, eyelashes and eyes are handled through stencil-controlled rendering, followed by a translucent redraw of the fringe. The same presentation documents a camera-dependent hair highlight following the head bone and a dedicated character shadow map. ([speakerdeck.com](https://speakerdeck.com/gree_tech/mo-fa-shao-nu-madokamagika-magia-exedra-noipnokiyarakutawomiao-kutameno3drutukukai-fa))
- **Fenglvv's public toon-shader implementation:** demonstrates an alternative screen-space fringe-shadow technique involving an offset hair projection and a face stencil, as well as spherical hair-normal redistribution, eyebrow rendering and double Kajiya–Kay highlights. This is an independent implementation, not confirmation of the internal shader of the referenced game. ([fenglvv.github.io](https://fenglvv.github.io/pages/3r2.html?utm_source=openai))

These implementations demonstrate that the hair–face relationship is commonly treated as a deliberately art-directed rendering problem, rather than exclusively as ordinary physical occlusion.

### Comparison of forehead-shadow techniques

| Technique | Appearance | Runtime cost | Main disadvantage |
|---|---|---|---|
| Painted face-space shadow | Very stable, illustrated | Very low | Does not follow individual moving bangs |
| Head-space projected fringe mask | Responsive to light, controlled | Low | Requires correct alignment and mask authoring |
| Offset hair mesh + face stencil | Follows actual fringe geometry | Extra draw and stencil operations | Requires careful render ordering |
| Dedicated character shadow map | Accurate dynamic contact | Additional rendering and texture bandwidth | More expensive; can produce noisy thin shadows |
| General scene shadow map | Physically integrated | Depends on existing shadow system | Usually insufficient resolution for delicate bangs |

**Recommendation:** use a head-space projected fringe mask as the standard solution, combined with a small amount of painted hairline occlusion.

### Proposed forehead-shadow implementation

During Blender generation, create a frontal orthographic projection of only the bangs. Store it as a grayscale mask, not as a screenshot of the final rendered hair.

Suggested asset:

- Resolution: **256 × 256** per hairstyle.
- White: potential shadow from the fringe.
- Black: clear skin.
- Edge feather: approximately **1–3 mm** in face space.
- Include the major gaps between locks.
- Exclude the long side locks unless they genuinely cross the forehead.

Project using head-local coordinates, not world coordinates. If the head turns, the mask must turn with it.

```glsl
// +X = character right, +Y = up, +Z = forward.
// Lhead points from surface toward the light.
vec2 projectedOffset = Lhead.xy
                     / max(Lhead.z, 0.30)
                     * fringeDepth;

projectedOffset = clamp(projectedOffset,
                        vec2(-0.012), vec2(0.012));

vec2 shadowUV = faceProjectionUV
              + projectedOffset / faceProjectionSize;

float fringe = texture(fringeMap, shadowUV).r;
float lightFacing = smoothstep(0.0, 0.35, Lhead.z);
float fringeShadow = fringe * foreheadMask * lightFacing;
```

Here `fringeDepth` is the approximate forward separation between the projected hair surface and the forehead, in meters. The offset sign assumes the mask has been generated looking at the face and uses the stated head-local axes; verify it with a light moving from character left to right.

Starting parameters:

| Parameter | Her | Him |
|---|---:|---:|
| Effective fringe depth | 8–14 mm | 10–18 mm |
| Maximum lateral displacement | 8–12 mm | 8–12 mm |
| Forehead shadow intensity | 0.18–0.30 | 0.22–0.34 |
| Eyelid-region intensity | 0.06–0.14 | 0.08–0.16 |
| Shadow over iris | 0–0.05 | 0–0.05 |
| Hairline contact occlusion | 0.10–0.18 | 0.12–0.20 |

For face SDF shading, avoid multiplying several dark shadows together directly.

```glsl
float combinedShadow = max(
    sdfFaceShadow,
    fringeShadow * fringeIntensity
);

vec3 skin = mix(skinLit, skinShadow,
                clamp(combinedShadow, 0.0, 1.0));
```

An alternative is to use a non-black, warm-tinted fringe-shadow color and blend it separately. Whichever approach is used, verify that the hair shadow does not double-darken the already shadowed half of the face.

### Should the eyes actually show through the hair?

For these particular characters, my answer is:

- **Her eyebrows:** partially, where thin bangs cross them.
- **Her upper eyelashes:** optionally, very subtly.
- **Her irises:** primarily through real openings in the fringe.
- **His eyebrows:** partially, particularly on the side covered by the sweeping fringe.
- **His irises:** visible through the actual side-part opening, not drawn on top of hair.
- **Neither character's eye whites:** visible as opaque white shapes through dense black hair.

The last mistake is especially damaging with black hair.

The fallback should always be a hairstyle that looks good without the transparency trick.

#### Suggested visibility controls

| Feature | Through thin hair | Through thick hair |
|---|---:|---:|
| Eyebrow line | 28–45% | 0–10% |
| Upper lash line | 10–22% | 0–5% |
| Iris detail | 0–10% | 0% |
| Sclera | 0% | 0% |
| Eye catchlight | 0% | 0% |

Fade the effect as the camera moves away from the front of the head:

```glsl
float front = dot(normalize(headForwardWS),
                  normalize(cameraPosition - headCenterWS));

float frontalVisibility = smoothstep(0.45, 0.83, front);
float browVisibility = frontalVisibility
                     * thinBangMask * 0.38;
```

This progressively reduces the effect between approximately **34° and 63°** away from a frontal view. These are proposed thresholds derived from the dot products, not production-game measurements.

At profile and rear views, there must be no eyebrows showing through the side of the head.

### Three.js stencil implementation precautions

If the extra eyebrow effect is implemented, use stencil to associate it with the appropriate visible region of **that character's fringe**, not merely with any hair in the scene.

A suitable pass structure is:

1. Render the ordinary opaque scene and characters with depth.
2. Mark visible thin-fringe pixels for the relevant character using a depth-tested mask pass.
3. Render the selected eyebrow/lash overlay constrained to that mask, with an additional visibility/depth safeguard against foreground objects.
4. Do not write overlay depth.
5. Complete the scene post-processing, including bloom.

For two characters, assign different stencil references or process the masked region independently with proper clearing. A generic shared hair stencil can cause one character's eyebrows to appear on the other's hair when they stand close together.

Also remember that when using `EffectComposer`, the real scene is rendered into an offscreen target, not necessarily the canvas. Enabling stencil only on `WebGLRenderer` is insufficient if the composer target lacks stencil storage. Three.js exposes explicit render-target and material stencil controls. ([threejs.org](https://threejs.org/docs/pages/EffectComposer?utm_source=openai))

```ts
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  stencil: true,
});

const target = new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType,
  depthBuffer: true,
  stencilBuffer: true,
});

const composer = new EffectComposer(renderer, target);
```

Use the half-float configuration only after validating framebuffer support on the target device. If the eyebrow effect is disabled, the extra stencil allocation may not be necessary.

**Priority recommendation:** implement the actual fringe gaps and face shadow first. Only add stencil-based eyebrow visibility if the expressions remain difficult to read in the final hairstyle.

---

## Hair outlines: how to avoid the black spaghetti effect

The inverted-hull approach is appropriate for this project. The problem is not the technique itself; it is applying identical line thickness to every hair surface.

Arc System Works' *Guilty Gear Xrd* GDC 2015 presentation explicitly describes choosing inverted-hull outlines in part for the control obtainable through the vertex shader. Unity Toon Shader also documents using an outline-width map to attenuate or eliminate distracting lines around delicate features. ([media.gdcvault.com](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf?utm_source=openai#page=24))

Use three separate concepts:

1. **Outer silhouette lines** — strong enough to separate the hair from snow, sky and bright decorations.
2. **Selected internal separation lines** — thinner and much less frequent.
3. **Painted strand details** — subtle color differences contained within the material, not additional extruded geometry.

### Recommended outline dimensions

The following are targets in actual render-target pixels, not CSS pixels.

| Region | Close-up | Third-person |
|---|---:|---:|
| Outer crown | 1.3–1.8 px | 0.8–1.2 px |
| Outer long-hair silhouette | 1.2–1.7 px | 0.8–1.1 px |
| Outer male silhouette | 1.2–1.6 px | 0.8–1.1 px |
| Face-framing edges | 0.6–1.0 px | 0.4–0.7 px |
| Internal major locks | 0.35–0.70 px | 0–0.45 px |
| Internal secondary locks | 0–0.35 px | 0 px |
| Fine bang tips | 0.15–0.40 px | 0–0.25 px |
| Buried roots | 0 px | 0 px |

Very thin subpixel outlines can flicker without adequate filtering. Remove them rather than insisting on retaining every line at distance.

### Outline mask

An effective starting arrangement is:

```text
0.00  Buried surfaces, contact regions, internal roots
0.15  Secondary internal clumps
0.35  Exposed internal clumps
0.55  Face-framing locks
0.75  Main fringe silhouette
1.00  Primary outer silhouette
```

Multiply that value by a tip fade:

```glsl
float tipFade = 1.0 - smoothstep(0.80, 1.0, length01);
float widthPx = baseOutlinePx * outlineMask
              * mix(0.12, 1.0, tipFade);
```

### Screen-space inverted-hull expansion

For an ordinary perspective camera, a useful starting implementation is:

```glsl
vec4 clip = projectionMatrix * mvPosition;

vec2 projectedNormal = (
    projectionMatrix * vec4(outlineNormalVS, 0.0)
).xy;

vec2 screenDirection = projectedNormal * viewportPx;
float d2 = dot(screenDirection, screenDirection);

screenDirection *= inversesqrt(max(d2, 1e-8));

float grazing = 1.0 - abs(outlineNormalVS.z);
float thickness = widthPx * smoothstep(0.0, 0.5, grazing);

clip.xy += screenDirection * (2.0 / viewportPx)
         * thickness * clip.w;

gl_Position = clip;
```

This is a starting implementation rather than a perfect general solution for all perspective projections. Use normalized, outward-facing outline normals before any back-face normal reversal, and test at wide fields of view.

Render the expanded hull with `THREE.BackSide`, depth testing enabled and an opaque dark material. Use the exact same skeletal deformation as the main hair mesh.

The VRM MToon specification independently supports screen-coordinate outlines and describes the usefulness of reducing outline thickness with distance. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_materials_mtoon-1.0/README.md?utm_source=openai))

### Do not necessarily use the toon-shading normals for the outline

This distinction is critical.

The normals used to give an entire hairstyle one beautiful, smooth shadow shape may no longer correspond to the geometry of each individual lock. Expanding an inverted hull along these modified normals can cause:

- Sideways displacement of lines.
- Missing outlines along thin tips.
- Bulges near the hairline.
- Outlines poking through adjacent locks.
- Open seams at the crown.

Maintain a separate field of smoothed geometric normals for the outline if needed.

A particularly practical low-cost alternative is a **simplified outline proxy mesh** containing only:

- The principal crown envelope.
- The main outer fringe shapes.
- The face-framing silhouette.
- The outer envelope and terminal groups of the back hair.

Exclude almost all buried clumps. This reduces both visual clutter and the number of vertices transformed by the outline pass.

For these characters I would favor a proxy if the individual-lock hull fails the silhouette tests.

---

## Hair dynamics: implementation details and numerical tuning

### Publicly documented numbers versus project targets

There are several unusually useful numerical references available for this subject.

| Source | Published numbers | What they tell us |
|---|---|---|
| VRoid Studio hair-bounce documentation | 1–30 automatically generated groups; 1–16 bones per group; fixed point 0.01–0.99; stiffness and gravity 0–1; hit radius 0–0.1 | Hair is deliberately grouped, with a controllable immobile section near the scalp. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/900006910023-I-want-to-edit-hair-bounce?utm_source=openai)) |
| VRM 1.0 spring-bone specification | Drag 0–1; collision radius expressed in meters; example drag 0.5 | Documents the underlying integration and collision conventions. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md?plain=1&utm_source=openai)) |
| Legacy UniVRM implementation | Stiffness 1.0, drag 0.4, hit radius 0.02 m, zero initial gravity power | Actual default values in a published implementation, not a perfect hairstyle preset. ([github.com](https://github.com/vrm-c/UniVRM/blob/master/Packages/VRM/Runtime/SpringBone/VRMSpringBone.cs?utm_source=openai)) |
| Fluctua Long Hair, creator specification | 14,579 triangles; 7 PhysBone components; 96 PhysBone transforms; 156 collision checks; two skinned meshes | A concrete example of a comparatively elaborate avatar hairstyle. ([booth.pm](https://booth.pm/zh-tw/items/4364187?utm_source=openai)) |
| Natural Short Hair, July 31, 2025 | 15,440 triangles; one mesh; one material; seven PhysBone components | Even a highly detailed short hairstyle can be organized into a single material and mesh. ([booth.pm](https://booth.pm/ja/items/7226966)) |

Do not directly translate PhysBone component counts into VRM joint counts, or MMD damping values into Three.js spring coefficients. The simulation models differ.

A relevant more recent professional reference is Silicon Studio's **CEDEC 2025 presentation on July 24, 2025**, which discussed bone-based secondary motion for hair, clothing and capes as an alternative to expensive cloth simulations, explicitly addressing body penetration. ([cedec.cesa.or.jp](https://cedec.cesa.or.jp/2025/timetable/detail/s681aee860c343/?utm_source=openai))

MMD practice also supplies two valuable transferable lessons: gradient skinning is important to avoid hinged deformation, and the bodies, collision groups and non-collision settings must be inspected when hair passes through the torso. ([learnmmd.com](https://learnmmd.com/http%3A/learnmmd.com/oomarys-guide-to-mastering-mmd-hair-physics/?utm_source=openai))

### Recommended physical grouping for her

The following is my proposed initial configuration for long straight hair on a 1.70 m adult character.

| Moving group | Chains | Simulated segments per chain | Total segments |
|---|---:|---:|---:|
| Main center-back curtain | 3 | 5 | 15 |
| Outer back curtain | 2 | 5 | 10 |
| Left/right face-framing locks | 2 | 3 | 6 |
| Left/right secondary side locks | 2 | 3 | 6 |
| Two selected fringe groups | 2 | 1 | 2 |
| **Total** | **11** | — | **39** |

The bang roots, crown, undercap and beret remain rigidly attached to the head.

A chain with five simulated segments needs six joint positions if using explicit terminal nodes, as in the VRM 1.0 model. Thus this configuration corresponds to **50 joint positions** distributed across the eleven chains, including the eleven terminal positions. It does not require fifty independently skinned deform bones. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md?plain=1&utm_source=openai))

### Recommended physical grouping for him

| Moving group | Chains | Simulated segments per chain | Total segments |
|---|---:|---:|---:|
| Main swept fringe | 2 | 2 | 4 |
| Opposite fringe | 1 | 2 | 2 |
| Left/right temple groups | 2 | 1 | 2 |
| Selected crown accent | 1 | 1 | 1 |
| **Total** | **6** | — | **9** |

Do not simulate the entire male hairstyle. Its appeal comes from a controlled silhouette, a soft side part and a few moving extremities. The overall shape should not wobble like jelly.

### Initial spring parameters

These recommendations assume the VRM-style reference update in which previous-frame displacement is multiplied by `1 - dragForce`, and the restoring-direction term is multiplied by `dt`. They assume a fixed **60 Hz simulation step** in meter-based coordinates. They are not the normalized VRoid Studio UI settings.

| Group | Stiffness | Drag | Gravity power | Collision radius |
|---|---:|---:|---:|---:|
| Her upper back sections | 1.5–2.1 | 0.50–0.62 | 0.00–0.08 | 12–17 mm |
| Her middle back sections | 1.0–1.5 | 0.40–0.52 | 0.04–0.12 | 13–19 mm |
| Her back tips | 0.65–1.0 | 0.30–0.43 | 0.06–0.16 | 8–14 mm |
| Her face frames | 1.4–2.0 | 0.47–0.60 | 0.02–0.10 | 5–9 mm |
| Her bangs | 2.2–3.0 | 0.60–0.76 | 0.00–0.03 | 3–5 mm |
| His main fringe | 1.8–2.6 | 0.52–0.68 | 0.00–0.05 | 4–7 mm |
| His temples | 2.4–3.0 | 0.62–0.76 | 0.00–0.03 | 3–5 mm |
| His crown accent | 1.7–2.4 | 0.50–0.65 | 0.00–0.03 | 2–4 mm |

These are **proposed tuning ranges for this gift**, anchored to the documented simulation conventions. Adjust them after observing the actual bone lengths and animation clips.

The reference VRM update and pixiv's Three.js implementation are useful because they expose the actual damping convention rather than just describing hair as soft or stiff. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md?plain=1&utm_source=openai))

### Restrict the amplitude

Maximum motion should be authored separately from stiffness. A stable spring can still move excessively during a network correction or a sudden joystick reversal.

Suggested maximum tip displacement during ordinary gameplay:

| Motion | Her back hair | Her face frames | His fringe |
|---|---:|---:|---:|
| Idle breathing | 0.3–1.0 cm | 1–3 mm | 1–2 mm |
| Walking | 1.5–3.5 cm | 3–7 mm | 2–4 mm |
| Running | 4–8 cm | 6–12 mm | 4–8 mm |
| Jump/landing | 5–10 cm | 8–15 mm | 5–10 mm |
| Fast 180° turn | 6–12 cm | 8–18 mm | 5–12 mm |

Do not add a sinusoidal animation separately to every lock. It creates an underwater appearance.

Instead:

- Let the head and body produce most of the motion.
- Add a very weak global wind component if desired.
- Give neighboring groups similar, but not identical, parameters.
- Use approximately 5–10% variation in stiffness between neighboring outer chains.
- Keep the center-back curtain more coherent than the outer locks.
- Clamp maximum angular departure from the rest direction.

### Fixed-timestep simulation

Because the reference drag coefficient is applied per update rather than per second, performing one update per rendered frame produces materially different motion at 30, 60 and 120 FPS.

Use a fixed timestep:

```ts
const HAIR_STEP = 1 / 60;
const MAX_STEPS = 4;
let accumulator = 0;

function updateHair(frameDt: number) {
  if (frameDt > 0.15) {
    resetHairToCurrentPose();
    accumulator = 0;
    return;
  }

  accumulator = Math.min(
    accumulator + frameDt,
    HAIR_STEP * MAX_STEPS
  );

  while (accumulator >= HAIR_STEP) {
    updateHairAnchorsAndColliders(HAIR_STEP);
    simulateHairChains(HAIR_STEP);
    accumulator -= HAIR_STEP;
  }
}
```

For best results, interpolate the animated anchor and collider transforms across the simulation substeps, particularly at 30 FPS. Otherwise the solver sees one abrupt head displacement followed by a stationary anchor.

The frame execution order should be:

```text
Network snapshot interpolation
        ↓
Character root motion
        ↓
Walk / run / jump animation mixer
        ↓
Head tracking, expression and pose corrections
        ↓
Update skeleton world transforms
        ↓
Hair anchors and collision volumes
        ↓
Hair spring simulation
        ↓
Update final skeletal transforms
        ↓
Hair shading + outline rendering
```

QualiArts' mobile-character joint-control presentation explicitly demonstrates why additive head motion must be applied before secondary-bone simulation if nodding is to influence the secondary motion correctly. ([speakerdeck.com](https://speakerdeck.com/qualiarts/unitynohumanoidtogong-cun-suru-kiyarakutaziyointozhi-yu-to-zhi-zuo-wakuhuro))

### Networking rule

Do **not** synchronize individual hair bones through WebSocket.

Synchronize the character motion and any deliberate gestures. Calculate the secondary motion locally on both devices.

The two clients do not need perfectly deterministic hair positions. They need natural, stable motion. A small difference in the position of a hair tip is unimportant compared with jitter from transmitting dozens of transforms.

Reset the spring state when:

- A character spawns.
- A remote character teleports or receives a major position correction.
- The page returns from the background.
- The character switches from a non-simulated LOD to a simulated one.
- The animation pose changes discontinuously.

A useful starting teleport threshold is **0.5 m of unexpected displacement in one frame**, with a corresponding abrupt-rotation check.

### Hat and scarf collision strategy

The most reliable solution is not to ask physics to repair an initially intersecting hairstyle.

#### Her beret

1. Create the full hairstyle without the beret for shape validation.
2. Generate a second, compressed crown envelope for the beret-wearing version.
3. Keep the hair immediately underneath the rim fixed to the head.
4. Remove hidden geometry that can never become visible.
5. Begin secondary motion below the hat-contact region.
6. Model a slight compression transition where the hair emerges from the beret.

Suggested dimensions:

- Beret-to-visible-hair clearance: **1.5–3 mm**.
- Hair-volume compression under the beret: **4–9 mm** relative to the free hairstyle.
- Fixed region extending below the beret rim: **10–20 mm**, depending on the lock.
- Optional hidden undercap overlap inside the hat: **3–6 mm**.

The beret itself should normally require zero dynamic bones.

#### Her scarf and shoulders

Use a small number of anatomical collision primitives:

| Collider | Suggested starting radius |
|---|---:|
| Head sphere | 75–90 mm |
| Upper-neck capsule | 35–43 mm |
| Scarf collar, approximated by 2–3 capsules | 35–55 mm |
| Left/right shoulder capsules | 45–60 mm |
| Upper-back/chest capsule | 75–105 mm |

Fit these to the actual model. In particular, the upper-back capsule's position and radius should describe the clothing surface, not simply the center of the torso.

For the main back hair:

- Model the resting curtain outside the scarf.
- Add roughly **8–15 mm** of visual clearance behind the scarf.
- Avoid spawning a dynamic chain inside a collider.
- Keep the first simulated section relatively stiff.
- Use gradient skin weights instead of assigning an entire lock segment to one bone.

The VRM 1.0 algorithm resolves sphere and capsule collisions at the simulated joint ends. It does not provide full mesh-to-mesh cloth collision. Long segments can therefore pass through a shoulder between two otherwise valid endpoint positions. ([github.com](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md?plain=1&utm_source=openai))

If clipping persists, first shorten the offending simulation segment or add a midpoint collision sample. Increasing the radius of every collider tends to make the hair float away from the body.

#### His scarf

Most of his hair should never reach the scarf. The nape should be intentionally designed above it, with around **8–18 mm** clearance in the neutral pose and a special check when looking upward.

There is little reason to simulate his nape if it only creates clipping risk.

---

## Export and mobile optimization

### Real asset counts as reference points

The following creator-published figures are useful independent examples. They are not recommendations to acquire or reuse those assets.

| Hairstyle reference | Date | Creator-reported geometry |
|---|---|---:|
| Snow Short Hair | May 2, 2023 | 6,416 polygons, two materials. ([booth.pm](https://booth.pm/ja/items/4731727?utm_source=openai)) |
| Natural Short Hair | July 31, 2025 | 15,440 triangles, one mesh, one material. ([booth.pm](https://booth.pm/ja/items/7226966)) |
| Zakuzaku Mush Short | August 31, 2025 | 7,910 triangles; four meshes combined into one through optimization. ([booth.pm](https://booth.pm/ja/items/7360879)) |
| Simple straight long hairstyle | November 30, 2025 | 25,222 reported polygons. ([booth.pm](https://booth.pm/ja/items/7715493?utm_source=openai)) |
| CLAM layered long hairstyle | July 29, 2026 | 30,182 triangles; four fringe shape keys. ([booth.pm](https://booth.pm/ja/items/8654717?utm_source=openai)) |
| VAlice straight long hairstyle | Updated March 28, 2024 | 31,638 triangles total, including 17,312 for the rear hair and 3,042 for the bangs. ([valice.booth.pm](https://valice.booth.pm/items/4545300?utm_source=openai)) |

At the other end of the spectrum, VRoid's polygon-reduction documentation gives an illustrative target of approximately **4,000 hair polygons** when fitting a whole avatar into a 20,000-polygon allowance with an approximately 16,000-polygon outfit. It recommends increasing the thickness of primary hair groups and retaining only a few thinner strands to preserve the appearance. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/360013210674-How-to-decrease-the-number-of-hair-polygons?utm_source=openai))

Those examples demonstrate the range of possible geometry densities. They do not establish an optimum for WebGL on phones.

### My recommended budgets for this project

These are **post-triangulation, hair-only budgets**, excluding the face, body, accessories and clothing. The outline proxy is shown separately.

| LOD | Her hair | His hair | Her outline proxy | His outline proxy |
|---|---:|---:|---:|---:|
| LOD0 — portrait | 12,000–17,000 | 7,000–10,000 | 2,500–4,000 | 1,500–2,500 |
| LOD1 — ordinary play | 6,000–9,000 | 3,500–5,500 | 1,200–2,200 | 800–1,400 |
| LOD2 — distant | 2,000–3,500 | 1,200–2,000 | Optional | Optional |
| LOD3 — very distant | 600–1,200 | 400–800 | None | None |

At the upper end of the proposed LOD1 budget, both characters together require about **18,100 triangles including outline proxies**. This is a calculated geometry budget, not a measured frame-time result.

Target approximately:

- One opaque hair material per character.
- One principal skinned hair draw per character.
- One outline-proxy draw per character.
- No separate material per lock.
- No transparent material for the main fringe.
- Optional additional eyebrow effect in close-up only.

If the beret has a separate cloth material, count it separately. If the full inverted hull reuses all the hair geometry, include that repeated geometry processing in the rendering budget rather than counting only the asset's stored triangles.

### Geometry-generation arithmetic

For a closed lock with `P` profile edges and `S` longitudinal segments, the side surfaces contain approximately:

```text
Triangles ≈ 2 × P × S
```

Examples:

| Lock type | Profile edges | Length segments | Side triangles |
|---|---:|---:|---:|
| Fine bang | 5 | 6 | 60 |
| Main bang | 7 | 10 | 140 |
| Face-framing lock | 7 | 14 | 196 |
| Long central lock | 8 | 26 | 416 |
| Long outer lock | 8 | 32 | 512 |
| Distant accent | 4 | 5 | 40 |

Caps and special tip topology add to these counts. Conversely, collapsing the final ring to a single vertex reduces the total.

This is why giving every tiny hair strand twelve profile edges and thirty longitudinal segments quickly becomes wasteful. Spend the longitudinal segments where curvature or deformation needs them.

A Blender build script can estimate its geometry before creating all the locks:

```python
def estimated_tris(profile_edges: int,
                   segments: int,
                   count: int) -> int:
    return 2 * profile_edges * segments * count

female_groups = [
    (8, 26, 12),  # primary long locks
    (7, 20, 10),  # secondary long locks
    (7, 14,  4),  # framing locks
    (6, 10,  8),  # bangs
    (5,  8, 10),  # accents
]

print(sum(estimated_tris(*g) for g in female_groups))
# 10,336 side triangles, before caps and base shell
```

Do not confuse this estimate with the final exported mesh count. Validate the evaluated triangulated mesh after all modifiers.

```python
import bpy


def count_evaluated_triangles(obj):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    try:
        mesh.calc_loop_triangles()
        return len(mesh.loop_triangles)
    finally:
        evaluated.to_mesh_clear()
```

### LOD should be based on head size on screen

A woman photographed from the front and a woman viewed from behind at the same distance may have different artistic requirements, but distance alone is still an unnecessarily poor measure when phones have different resolutions and fields of view.

Use projected head size as the principal measure:

```ts
function projectedHeadHeightPx(
  headHeightM: number,
  viewDepthM: number,
  camera: THREE.PerspectiveCamera,
  renderHeightPx: number,
): number {


  if (viewDepthM <= 0) return 0;

  return (
    0.5 * renderHeightPx *
    Math.abs(camera.projectionMatrix.elements[5]) *
    headHeightM / viewDepthM
  );
}
```

Use the **actual internal rendering resolution**, not the CSS dimensions of the canvas. If the game renders at a reduced resolution into an `EffectComposer` render target, use that target's height.

`projectionMatrix.elements[5]` is the vertical projection scale. This formulation also accounts for the perspective camera's zoom, provided its projection matrix is current. Three.js's built-in `LOD` component uses distance-based thresholds, so I would implement this particular selection separately. ([threejs.org](https://threejs.org/docs/pages/PerspectiveCamera.html))

For example, assuming a 24 cm head, a 50° vertical field of view, and a landscape rendering height of 720 pixels:

| Camera-space depth | Projected head height | Detail that matters |
|---:|---:|---|
| 0.65 m | 285 px | Individual bangs, small highlight interruptions, detailed tips |
| 1.00 m | 185 px | Full portrait treatment |
| 1.50 m | 124 px | Primary and secondary locks |
| 2.00 m | 93 px | Clumps, highlight shape, forehead opening |
| 3.00 m | 62 px | Silhouette, face framing, large color blocks |
| 4.00 m | 46 px | Major asymmetries and highlight arc |
| 6.00 m | 31 px | Overall haircut and color identity |
| 10.00 m | 19 px | Distinguishable head silhouette |

These are calculated projection sizes, not measurements from another game.

There is a particularly important consequence for the proposed see-through bangs. At 3 m in this example, a 3 mm-wide gap projects to approximately **0.77 pixels**. It cannot reliably carry the design. At least a few gaps must be substantially wider, or the entire fringe will collapse into a continuous dark shape during gameplay.

### Recommended LOD specification

These are proposed budgets for *Giáng sinh của hai ta*, not extracted commercial-game statistics.

| Feature | LOD0 — portrait | LOD1 — gameplay | LOD2 — distant |
|---|---:|---:|---:|
| Projected head height | ≥120 px | 40–119 px | <40 px |
| Her hair, triangles | 11,000–14,000 | 5,000–7,000 | 1,500–2,500 |
| His hair, triangles | 6,000–8,000 | 3,000–4,500 | 900–1,600 |
| Her distinct locks | 40–48 | 23–30 | 10–15 |
| His distinct locks | 30–38 | 18–24 | 9–13 |
| Her active spring chains | 9–12 | 5–7 | 0–2 |
| His active spring chains | 3–5 | 1–3 | 0 |
| Angel-ring mask | Full | Full | Simplified |
| Shifted anisotropic term | Optional | One inexpensive lobe, if needed | Off |
| Tip transmission | Yes | Simplified | Off |
| Individual lock outlines | Selected | Very selective | None |
| Exterior outline | Yes | Yes | Yes, if stable |
| Fine accent geometry | Yes | Selected | Baked or removed |

The budget excludes the beret, character body, facial geometry, and additional outline passes.

A useful published comparison is VRoid's own polygon-reduction example. Its developers report **5,496 polygons** with a diamond profile and smoothness 15, **1,304 polygons** after changing to an open triangular profile and smoothness 7, and **1,400 polygons** after selectively restoring detail to the bangs and reducing the back. That last configuration represents approximately a 74.5% reduction from the first. The example is especially useful because it demonstrates *where* to preserve geometry, rather than merely recommending fewer polygons. VRoid calls these polygons; they should not automatically be equated with the triangulated counts used in this specification. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/360013210674-How-to-decrease-the-number-of-hair-polygons?utm_source=openai))

However, for this game, do not simplify the rear hair nearly as aggressively as one might for a front-facing VTuber. The third-person camera makes the back of the player's head one of the most frequently observed parts of the character.

### Implement hysteresis

Without hysteresis, walking toward and away from the other character can make the fringe pop repeatedly.

```ts
type HairLOD = 0 | 1 | 2;

function chooseHairLOD(
  headPx: number,
  previous: HairLOD,
): HairLOD {
  switch (previous) {
    case 0:
      if (headPx < 34) return 2;
      return headPx < 105 ? 1 : 0;

    case 1:
      if (headPx > 135) return 0;
      if (headPx < 34) return 2;
      return 1;

    case 2:
      if (headPx > 135) return 0;
      return headPx > 46 ? 1 : 2;
  }
}
```

Measure depth at the head bone rather than at the character's feet:

```ts
const headView = new THREE.Vector3();

function getHeadPixels(
  head: THREE.Object3D,
  camera: THREE.PerspectiveCamera,
  internalHeight: number,
  measuredHeadHeight: number,
): number {
  head.getWorldPosition(headView);
  headView.applyMatrix4(camera.matrixWorldInverse);

  return projectedHeadHeightPx(
    measuredHeadHeight,
    -headView.z,
    camera,
    internalHeight,
  );
}
```

Call this after character and camera world matrices have been updated.

Additional rules:

- Keep the local character at LOD1 or better during normal play, unless a low-performance mode is necessary.
- Force LOD0 during a close-up photo, romantic interaction, or character-selection scene.
- Require a new LOD request to persist for approximately 100–200 ms before changing it, except for intentional camera cuts.
- Preserve the same large silhouette and highlight placement at every LOD.
- Share the skeleton between LOD meshes. Do not create three independently animated rigs per character.
- When restoring a previously inactive spring chain, initialize it from the current animated pose instead of replaying accumulated elapsed time.
- Disable rendering of inactive LOD meshes rather than merely making their materials transparent.

Three.js supports skinned meshes associated with skeletons and documents the binding modes relevant to sharing one skeleton among multiple meshes. ([threejs.org](https://threejs.org/docs/pages/SkinnedMesh.html))

### How to construct the lower LODs

Do not simply run Decimate over the final hairstyle and accept whatever remains.

The build script already knows which curves are primary, secondary, framing, and accent locks. Use that information.

| Operation | LOD0 → LOD1 | LOD1 → LOD2 |
|---|---|---|
| Long straight portions | Reduce longitudinal samples by 35–50% | Reduce to essential curvature samples |
| Primary cross-sections | 7–8 edges → 5–6 | 5–6 → 3–5 |
| Secondary locks | Merge neighboring compatible locks | Bake into the primary hair design |
| Fringe | Retain major gaps and overlapping ends | Preserve 3–5 principal shapes |
| Tiny wisps | Remove those hidden by other geometry | Remove all subpixel wisps |
| Crown | Simplify concealed geometry | Use a clean continuous cap |
| Back silhouette | Preserve characteristic steps and tip rhythm | Retain its largest 5–8 lobes |
| Normals | Re-transfer from the same overall volume | Re-transfer from the same overall volume |
| Highlight UVs | Reproject from the same reference | Reproject from the same reference |

**Do not regenerate a different random hairstyle for each LOD.** Use stable guide IDs and deterministic parent-child relationships between clumps.

For example:

```text
Back_Main_04
    Back_Secondary_04A
    Back_Secondary_04B
    Back_Accent_04C
```

At LOD1, retain the main lock and the more visible secondary lock. At LOD2, use one wider primary lock incorporating the silhouette of that family.

---

## Production export: Blender 5.1 → meshopt GLB → Three.js r187

This pipeline requires more care than a conventional textured PBR character because much of the visual information is stored in attributes which the ordinary glTF material may not use.

### 1. Define an explicit hair attribute contract

I would standardize the following layout before writing the final Blender generator and shaders.

| Blender data | glTF semantic | Three.js attribute | Purpose |
|---|---|---|---|
| Positions | `POSITION` | `position` | Lock geometry |
| Edited split normals | `NORMAL` | `normal` | Smooth toon-lighting response |
| Tangent frame | `TANGENT` | `tangent` | Strand-direction reconstruction |
| HairFlow UV | `TEXCOORD_0` | `uv` | Across-lock and root-to-tip coordinate |
| HairHighlight UV | `TEXCOORD_1` | `uv1` | Continuous head-space highlight design |
| Vertex color | `COLOR_0` | `color` | Four independent control masks |
| Bone indices | `JOINTS_0` | `skinIndex` | Animation and spring deformation |
| Bone weights | `WEIGHTS_0` | `skinWeight` | Animation and spring deformation |

The exact `uv1` naming is worth emphasizing: in the **r187 GLTFLoader source**, the second UV set is mapped to `uv1`, not `uv2`. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

Suggested vertex color channels:

| Channel | Value 0 | Value 1 |
|---|---|---|
| R | Deeply occluded | Fully exposed |
| G | Suppress highlight | Full highlight |
| B | No outline extrusion | Full outline extrusion |
| A | Thick root | Thin/transmissive tip |

These are data values, not displayed colors. Author them in linear space and verify them after import. If the alpha channel is used as a data mask, the hair shader must not accidentally combine it with ordinary material opacity.

The Blender 5.1 glTF documentation also explains why discontinuous vertex attributes can produce separate exported vertices. Count the exported vertex buffer, not just the unique Blender positions. ([docs.blender.org](https://docs.blender.org/manual/en/5.1/addons/import_export/scene_gltf2.html?utm_source=openai))

### 2. Preserve the root-to-tip direction correctly

A common source of broken anisotropic highlights is assuming that the imported tangent necessarily points down the hair.

If U goes across the lock and V runs from root to tip, the imported tangent represents the U direction. The corresponding **bitangent** represents the V direction.

The glTF 2.0 specification requires reconstruction of that bitangent using the tangent's handedness component. ([registry.khronos.org](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html))

```glsl
// N and T must already be in the same coordinate space.
vec3 N = normalize(vNormal);
vec3 T = normalize(vTangent.xyz);

// Repair interpolation-induced non-orthogonality.
T = normalize(T - N * dot(N, T));

// HairFlow UV: U across, V along the lock.
vec3 hairDirection = normalize(cross(N, T)) * vTangent.w;
```

Confirm whether your exported V actually increases root-to-tip using a diagnostic gradient. Do not guess the sign from the Blender UV editor alone.

A useful debug fragment shader is:

```glsl
outColor = vec4(hairDirection * 0.5 + 0.5, 1.0);
```

All neighboring locks going in the same direction should show broadly similar colors. A single lock displaying an opposite color usually indicates reversed flow or a tangent-space problem.

For an animated character, transform the tangent as well as the normal during skinning. Three.js r187's `skinnormal_vertex` shader chunk explicitly handles the tangent when `USE_TANGENT` is active. A custom shader implementation must preserve equivalent behavior. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/skinnormal_vertex.glsl.js))

### 3. Protect the custom attributes during mesh optimization

Three.js r187 was released on **October 30, 2026**. Its GLTFLoader supports both `EXT_meshopt_compression` and `KHR_meshopt_compression`. Meshoptimizer v1.3 was released on **September 25, 2026**. ([github.com](https://github.com/mrdoob/three.js/releases?after=r76&utm_source=openai))

A conservative first production export using gltfpack 1.3 would be:

```bash
gltfpack \
  -i her.source.glb \
  -o her.optimized.glb \
  -cc \
  -kn -km -ke -kv \
  -vtf -vnf
```

Repeat for the male character.

| Flag | Reason |
|---|---|
| `-cc` | Higher meshopt compression |
| `-kn` | Keep named nodes needed by the runtime |
| `-km` | Preserve named material distinctions |
| `-ke` | Keep extras metadata |
| `-kv` | Keep otherwise unused vertex attributes |
| `-vtf` | Use floating-point texture-coordinate attributes |
| `-vnf` | Use floating-point normal attributes |

The last two are deliberately conservative during visual validation. Once the output matches the reference, test smaller quantized versions and compare the rendered results.

The important detail here is that the optimizer cannot infer that a custom Three.js shader will consume an extra UV set. The meshoptimizer maintainer specifically recommends `-kv` together with `-vtf` when UVs must survive without ordinary texture references. The option definitions are available in the gltfpack source. ([github.com](https://github.com/zeux/meshoptimizer/discussions/728?utm_source=openai))

Do not blindly enable tangent regeneration, normal regeneration, or whole-character simplification when the artist-authored normals and UVs are essential to the result.

### 4. Load and validate the compressed model

```ts
import * as THREE from 'three';
import { GLTFLoader } from
  'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from
  'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const gltf = await loader.loadAsync(
  '/models/her.optimized.glb',
);

const required: Record<string, number> = {
  position: 3,
  normal: 3,
  tangent: 4,
  uv: 2,
  uv1: 2,
  color: 4,
  skinIndex: 4,
  skinWeight: 4,
};

gltf.scene.traverse((obj) => {
  if (!(obj instanceof THREE.SkinnedMesh)) return;
  if (!obj.name.startsWith('Hair_')) return;

  const geometry = obj.geometry;

  for (const [key, size] of Object.entries(required)) {
    const attr = geometry.getAttribute(key);
    if (!attr || attr.itemSize !== size) {
      throw new Error(
        `${obj.name}: missing or invalid ${key}`,
      );
    }
  }

  const triangles = geometry.index
    ? geometry.index.count / 3
    : geometry.attributes.position.count / 3;

  console.table({
    name: obj.name,
    triangles,
    vertices: geometry.attributes.position.count,
    groups: geometry.groups.length,
    bones: obj.skeleton.bones.length,
  });
});
```

This validator assumes the attribute contract above and skinned hair; adjust it for deliberately static, head-parented meshes or simpler LODs.

The decoder import is available in the pinned r187 distribution, and `setMeshoptDecoder()` is the documented GLTFLoader integration point. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/libs/meshopt_decoder.module.js))

### 5. Texture color spaces

| Texture | Initial resolution | Three.js color space |
|---|---:|---|
| Hair painted base color | 1024² | `SRGBColorSpace` |
| Highlight control mask | 512² or 1024² | `NoColorSpace` |
| Lock breakup/flow mask | 512² | `NoColorSpace` |
| Hair AO/data atlas | 512² | `NoColorSpace` |
| Toon ramp, authored as displayed colors | 256 × 4 or 256 × 8 | `SRGBColorSpace` |
| Numeric ramp or lookup table | 256 × 4 | `NoColorSpace` |

Use mipmaps for the ordinary UV-mapped hair textures. For ramp textures, prevent sampling across unrelated ramp rows. When replacing glTF textures with separately loaded files, verify their UV orientation and any texture transforms.

The Three.js color-management documentation distinguishes color textures from non-color data and places lighting calculations in a linear working space. This distinction is particularly noticeable for dark hair: an incorrect extra sRGB conversion can destroy nearly all of the carefully painted dark-value separation. ([threejs.org](https://threejs.org/manual/pages/color-management.html))

---

## Concrete production recipe for the two characters

The following is the actual specification I would hand to the Blender implementer.

**Evidence distinction:** the following centimeters, lock counts, angular limits, shader values, and timing targets are proposed art-direction and engineering starting points. They are not claimed to be measurements of proprietary commercial characters. The published production techniques and measured examples establish the approach; the particular design must be validated on the couple's own meshes.

## A. Her — 1.70 m, long straight black hair, airy bangs, beret

### A1. Design intent

The desired impression is elegant, youthful-adult, warm, and slightly romantic. The hairstyle should make her eyes appear more expressive, her cheeks softer, and her head shape more deliberate without turning her into a doll.

From the front, the defining features should be:

1. A soft, slightly asymmetric fringe.
2. A visible forehead through three or four intentionally placed openings.
3. Two principal face-framing locks descending past the jaw.
4. A clear separation between the cheek contour and the longer hair behind it.
5. A tilted beret compressing the crown naturally.
6. A cool, broken, curved highlight beneath the beret.

From the back, the defining features should be:

1. A broad, continuous dark mass rather than a collection of narrow tubes.
2. Four to six large vertical flow groups.
3. A subtle change of direction around the upper back.
4. Unequal, tapered lower edges.
5. A restrained delay in motion when she turns or lands.

### A2. Establish the reference scale

Measure the actual head mesh first. Do not derive hair dimensions directly from total body height alone.

Suggested starting dimensions for a stylized adult head:

| Dimension | Starting target |
|---|---:|
| Chin-to-skull-top reference | 23–24.5 cm |
| Skull width around temples | 15–16.5 cm |
| Front-to-back skull depth | 18–20 cm |
| Visible hair width at temple level | 18–20 cm |
| Uncompressed crown lift | 2.0–3.2 cm |
| Side volume above scalp | 1.2–2.3 cm |
| Rear volume above scalp | 2.5–3.8 cm |
| Hair length along longest guide | 58–72 cm |
| Approximate hanging width across back | 25–33 cm |

If her actual head differs significantly, scale the short-hair dimensions relative to the measured head width and length. Establish the lower endpoint using the shoulder blade, elbow, or waist landmarks rather than a fixed world coordinate.

### A3. Generate a continuous underlying volume

Create a fitted hair cap and a secondary simplified rear curtain.

- Keep the hair cap approximately 3–7 mm outside the scalp where it is concealed by larger locks.
- Avoid putting the entire cap at the outermost intended hair radius.
- Sculpt the outer hair volume as an asymmetric ovoid, not a sphere.
- Taper the cap around the ears.
- Build the rear curtain behind the main locks to prevent the neck and background flashing through during animation.
- Skin the lower curtain to the principal rear spring chains.
- Keep the visible curtain approximately 4–9 mm inside the detailed rear locks where possible.

For the beret, evaluate its inside surface, then compress or trim the hidden crown. Never leave the original full-volume crown underneath a fitted hat and expect collision detection to fix the rest pose.

### A4. Generate the detailed locks

| Group | Count | Width at broadest point | Thickness | Length along curve | Profile |
|---|---:|---:|---:|---:|---|
| Rear primary | 12 | 3.0–5.5 cm | 0.7–1.3 cm | 48–72 cm | 8-edge flattened lens |
| Rear secondary | 10 | 1.2–2.8 cm | 0.4–0.8 cm | 34–63 cm | 7-edge lens |
| Face framing | 4 | 1.3–2.5 cm | 0.35–0.75 cm | 20–43 cm | 7-edge asymmetric lens |
| Fringe | 8 | 0.55–1.65 cm | 0.2–0.5 cm | 8–15 cm | 6-edge wedge/lens |
| Accent | 10 | 0.25–0.75 cm | 0.12–0.28 cm | 6–36 cm | 5-edge narrow wedge |
| **Total** | **44** | | | | |

Width is the maximum full width of the lock, not the radius parameter of a Blender curve. These widths overlap in depth and are distributed around the head; they are not intended to add up to the visible frontal width.

Suggested relative width progression along a long primary guide:

```python
# (normalized arc length, relative width)
FEMALE_LONG_WIDTH = [
    (0.00, 0.38),
    (0.10, 0.78),
    (0.27, 1.00),
    (0.55, 0.95),
    (0.75, 0.84),
    (0.88, 0.58),
    (0.96, 0.24),
    (1.00, 0.025),
]
```

Vary the point at which taper begins by approximately ±0.06 of normalized length, but do not apply independent noise at every control point.

For long straight hair, most of the length should genuinely be straight. Deliberately place the curvature at the crown, around the shoulder, and in the terminal 10–20% of selected locks.

### A5. Author the bangs manually

This is the most important region to art-direct manually, even if the rest of the hair is generated procedurally.

Use eight main fringe locks, grouped into three visual families rather than eight independent spikes.

| Family | Locks | Function |
|---|---:|---|
| Dominant center-left | 3 | Establish the main sweep and central forehead opening |
| Opposing center-right | 2 | Break symmetry and expose the opposite eyebrow |
| Outer transition | 3 | Connect fringe to temples and framing locks |

Recommended frontal measurements:

- Main forehead opening: **0.8–1.4 cm** at its widest visible point.
- Two secondary openings: **0.4–0.9 cm** each.
- Additional narrow openings: approximately 0.2–0.4 cm, treated as portrait detail.
- Center tips: end around the eyebrows or slightly below the brow line.
- Longer outside tips: approach the outer eye region, without crossing the iris center in the neutral frontal pose.
- Forehead-to-fringe separation: approximately 0.5–1.2 cm over the visible forehead, adjusted for curvature.
- Difference between neighboring fringe tip heights: approximately 0.3–1.0 cm.

Avoid distributing the gaps at regular intervals. Avoid a perfect horizontal cut. Avoid arranging every tip to terminate at the same anatomical landmark.

**The see-through quality should first exist in actual negative space.** If it depends entirely on alpha blending, the hairstyle is not ready.

### A6. Fit the beret

Use a slightly offset, asymmetric beret rather than centering an oversized circular cushion on the head.

Starting values:

| Parameter | Value |
|---|---:|
| Beret tilt | 8–14° |
| Lateral offset | 1.0–2.0 cm |
| Upper-side overhang | 2.0–3.5 cm beyond the hair volume |
| Visible crown compression | 0.7–1.6 cm |
| Band-to-hair clearance | 1–3 mm on exposed contact surfaces |
| Fixed hair region below band | First 2–4 cm of affected guides |

The beret should be rigidly attached to the head bone. Hair under its band should be pinned or strongly constrained.

Allow one or two small locks to emerge naturally from beneath the band. They should reinforce the direction of the rest of the hairstyle, not resemble separate antennae.

### A7. Her highlight treatment

Recommended visual treatment:

- A broad, curved blue-violet highlight across the visible crown and upper side locks.
- Approximately 3–5 deliberate interruptions in the arc.
- A thinner echo on selected framing locks.
- A low-contrast vertical painted gradient toward the lower rear hair.
- Broad dark separations beneath overlapping primary clumps.
- Warm accents only where nearby Christmas lights create a convincing motivated response.

Do not place a bright white stripe all the way around the head.

A starting sRGB palette for the texture artist:

| Region | Color |
|---|---|
| Deep contact shadow | `#090B15` |
| Root shadow | `#111421` |
| Main dark hair | `#1B1F30` |
| Lit hair plane | `#292E43` |
| Broad sheen | `#404966` |
| Selected angel-ring peak | `#66749A` |
| Warm reflected accent | `#806C70` |

These are color-design references, not a requirement to add all the colors together in the shader. Convert authored sRGB colors to linear before doing lighting arithmetic.

### A8. Her spring configuration

| Region | Chains | Moving segments per chain | Fixed fraction | Initial drag at 60 Hz | Maximum suggested deflection |
|---|---:|---:|---:|---:|---:|
| Back main | 5 | 4 | 0.22–0.30 | 0.25–0.36 | 18–25° |
| Rear outer | 2 | 3 | 0.25–0.35 | 0.30–0.40 | 15–22° |
| Face framing | 2 | 3 | 0.30–0.40 | 0.35–0.48 | 10–16° |
| Selected fringe | 2 | 1–2 | 0.55–0.75 | 0.50–0.65 | 4–8° |
| **Total** | **11** | **34–36 moving segments** | | | |

These are initial values for a fixed-step Verlet-style solver, where the inertia multiplier is `1 - drag`. They are not interchangeable with the damping parameter in every physics library.

VRoid's published editor ranges are 1–30 automatically generated groups, 1–16 bones per group, a fixed-point setting of 0.01–0.99, stiffness and gravity of 0–1, and hit radius of 0–0.1. The VRM 1.0 SpringBone specification independently defines drag in the range 0–1 and uses a Verlet-style reference algorithm with sphere and capsule collision. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/900006910023-I-want-to-edit-hair-bounce?utm_source=openai))

For the scarf use a deliberately simplified collider envelope:

- One neck capsule.
- Two shoulder capsules.
- One upper-back capsule.
- One or two scarf-specific capsules or spheres, fitted to the outer scarf volume.
- A head collider and a smaller cheek/jaw collider for the front locks.

Do not attach every collider to the head. Shoulder, upper-back, and scarf colliders should follow the bones that actually move those volumes.

For collision quality, check the positions between spring joints as well as the terminal points whenever a long segment could pass through the scarf. A point-only solution can miss an intersection halfway down a long segment.

---

## B. Him — 1.80 m, soft layered black K-idol hair, side part

### B1. Design intent

His hairstyle should suggest a carefully styled but soft haircut, not a shōnen battle hairstyle and not a smooth plastic helmet.

The distinguishing qualities are:

- An asymmetric 60:40 or 65:35 part.
- Visible lift near the part, followed by a long descending arc.
- Rounded volume above the temples.
- A few tapered, overlapping fringe ends.
- Subtle ear exposure.
- A clean, fitted nape with selected outward-facing ends.
- A different highlight rhythm from hers.

The hairline should expose enough forehead to create a slightly more mature visual impression than her fringe.

### B2. Establish the shape

| Dimension | Starting target |
|---|---:|
| Chin-to-skull-top reference | 24–25.5 cm |
| Skull width | 15.5–17.5 cm |
| Hair width at broadest point | 19–21 cm |
| Crown lift | 2.5–4.0 cm |
| Lift immediately beside part | 1.8–3.0 cm |
| Side volume | 1.0–2.0 cm |
| Rear volume | 1.5–2.7 cm |
| Visible part opening | 0.4–1.0 cm at widest point |
| Main fringe length | 10–16 cm along guide |
| Nape extension | 1–3 cm below the fitted rear cap |

Place the visible part approximately 1.5–2.8 cm away from the head centerline, depending on his actual skull width. Let the division curve toward the crown rather than cutting a perfectly straight slot through the hairstyle.

### B3. Generate his locks

| Group | Count | Width | Thickness | Length | Profile |
|---|---:|---:|---:|---:|---|
| Dominant swept fringe | 5 | 1.6–3.0 cm | 0.5–1.0 cm | 10–16 cm | 7-edge rounded wedge |
| Opposing fringe | 3 | 1.0–2.1 cm | 0.4–0.8 cm | 7–12 cm | 7-edge lens |
| Crown layers | 10 | 2.0–3.7 cm | 0.6–1.2 cm | 9–16 cm | 7-edge lens |
| Side/temple layers | 8 | 1.0–2.2 cm | 0.35–0.8 cm | 5–11 cm | 6-edge lens |
| Nape locks | 4 | 1.2–2.8 cm | 0.35–0.75 cm | 4–8 cm | 6-edge wedge |
| Accent tips | 6 | 0.3–0.75 cm | 0.15–0.3 cm | 3–8 cm | 5-edge wedge |
| **Total** | **36** | | | | |

An example geometry estimate:

```python
male_groups = [
    (7, 14,  8),  # fringe, both sides
    (7, 14, 10),  # crown
    (6, 10,  8),  # side layers
    (6,  9,  4),  # nape
    (5,  7,  6),  # accents
]

print(sum(2 * e * s * n for e, s, n in male_groups))
# 5,340 side triangles before caps and support volume
```

His locks should generally reach their maximum width somewhat earlier than hers:

```python
MALE_SWEEP_WIDTH = [
    (0.00, 0.35),
    (0.12, 0.83),
    (0.28, 1.00),
    (0.48, 0.98),
    (0.67, 0.79),
    (0.82, 0.48),
    (0.94, 0.20),
    (1.00, 0.025),
]
```

### B4. Shape the side part with a deliberate sequence of curves

The dominant fringe should have four visually distinct stages:

```text
Root at side part
      ↗  Lift away from scalp
         →  Rounded sweep across forehead
             ↘  Descending outer arc
                ↙  Slight return toward the face
```

This is a gentle compound curve. The lock should not shoot directly from the crown to the eyebrow in a straight line.

For the five dominant fringe locks:

1. Make the principal central lock the broadest.
2. Add two partially overlapping companions.
3. Add one narrower lock emerging from below the principal sweep.
4. Add one outer transition lock that leads into the temple.
5. Ensure two of the five ends visually combine into a single larger shape at normal gameplay distance.

On the smaller side of the part, expose more forehead and let the locks fall toward the temple. Do not mirror the large side at a smaller scale.

For the nape, construct three or four soft, unequal downward-facing ends. Avoid a row of evenly spaced triangular spikes.

### B5. His highlight treatment

His hair should remain recognizably black, but the sheen can be slightly more neutral and directional than hers.

| Region | Suggested sRGB reference |
|---|---|
| Deep contact shadow | `#090B11` |
| Root shadow | `#11141D` |
| Main hair | `#191D29` |
| Lit hair plane | `#282E3C` |
| Broad reflection | `#414B60` |
| Selected highlight peak | `#657188` |

Give him two or three broken highlight shapes that follow the sweep and divide around the part, rather than a symmetrical uninterrupted ring.

Under warm lighting, introduce a restrained warm reflection on the light-facing side. The main crown should not become orange merely because he is standing beside the tree.

### B6. His spring configuration

| Region | Chains | Moving segments | Initial drag at 60 Hz | Maximum deflection |
|---|---:|---:|---:|---:|
| Main fringe | 2 | 2 each | 0.48–0.62 | 5–9° |
| Opposing fringe | 1 | 1 | 0.55–0.70 | 3–6° |
| Optional side lock | 1 | 1 | 0.55–0.70 | 3–6° |
| **Total** | **4** | **6** | | |

Leave the main crown and most of the nape rigidly attached to the head.

His hair should not behave like a collection of flexible tentacles. During a jump, the fringe should lift and settle slightly; during a run, the changing head orientation should provide most of the visible movement.

---

## C. Shared visual specification for the couple

The two hairstyles should look as if they were designed by the same art director, but not made from the same procedural preset.

| Characteristic | Her | Him |
|---|---|---|
| Dominant line | Long vertical flow | Diagonal sweep |
| Silhouette | Narrow crown under hat, expanding below | Rounded top, fitted sides |
| Forehead | Filtered through fringe | Open at side part |
| Primary highlight | Curved, broken arc | Directional broken bands |
| Highlight hue | Slight violet-blue | Slight cool blue-gray |
| Hair response | Delayed and flowing | Short and restrained |
| Lower edge | Unequal long tapers | Soft fitted nape |
| Facial framing | Two long descending groups | One dominant sweep and temples |

Use the same shader implementation and general value hierarchy, but provide per-character controls.

A reasonable initial material configuration would be:

```ts
interface AnimeHairStyle {
  highlightStrength: number;
  highlightTravel: number;
  highlightBreakup: number;
  anisotropicStrength: number;
  anisotropicExponent: number;
  anisotropicShift: number;
  rimStrength: number;
  rimExponent: number;
  tipTransmission: number;
  outerOutlinePx: number;
}

const herHair: AnimeHairStyle = {
  highlightStrength: 0.72,
  highlightTravel: 0.035,
  highlightBreakup: 0.32,
  anisotropicStrength: 0.12,
  anisotropicExponent: 42,
  anisotropicShift: 0.09,
  rimStrength: 0.17,
  rimExponent: 3.5,
  tipTransmission: 0.10,
  outerOutlinePx: 1.15,
};

const hisHair: AnimeHairStyle = {
  highlightStrength: 0.64,
  highlightTravel: 0.028,
  highlightBreakup: 0.39,
  anisotropicStrength: 0.10,
  anisotropicExponent: 52,
  anisotropicShift: 0.07,
  rimStrength: 0.15,
  rimExponent: 3.8,
  tipTransmission: 0.065,
  outerOutlinePx: 1.10,
};
```

These values assume normalized custom controls, highlight travel measured in UV units, and outline width measured in internal render pixels. The strengths are starting multipliers, not universal shader constants.

### Which highlight solution should actually ship?

I would use the following order of priority:

| Approach | Strength | Weakness | Decision |
|---|---|---|---|
| Completely painted highlight | Stable, inexpensive, exact illustration control | Can look attached to the texture when viewed in motion | Distant fallback |
| UV-controlled moving angel ring | Stable shape with some camera response | Requires carefully authored secondary UVs | **Primary solution** |
| Shifted Kajiya–Kay | Responds convincingly to strand direction and light | Can break into noisy highlights or become metallic | Subtle supplementary term |
| Pure procedural spherical/MatCap highlight | Quick to prototype and broadly coherent | Can slide excessively or look like a plastic ball | Use only with a mask and restricted motion |
| Strand-based physical hair | Excellent for realistic hair under appropriate infrastructure | Wrong visual priority and excessive complexity for this project | Do not implement |

Unity's documented Angel Ring technique explicitly uses a second UV set. Artist MishojiYuki's **December 7, 2025** breakdown demonstrates a particularly relevant refinement: controlling highlight position, limiting excessive movement, introducing curvature, and using RGB masks to control compositing. The artist describes approximately 0.5 as a satisfactory movement correction in their own implementation, not as a universal shader value. ([docs.unity3d.com](https://docs.unity3d.com/ja/Packages/com.unity.toonshader%400.8/manual/AngelRing.html?utm_source=openai))

Scheuermann's original real-time hair shading work establishes the shifted-tangent approach and spatial variation of the shift. It is useful here as a supplementary reflection technique, not a reason to switch to realistic hair cards. ([history.siggraph.org](https://history.siggraph.org/wp-content/uploads/2022/12/2004-Talks-Scheuermann_Practical-Real-Time-Hair-Rendering-and-Shading.pdf?utm_source=openai#page=1))

### Christmas lighting integration

For this particular game, the most attractive solution is likely to separate the principal anime key light from the environmental lights.

Use:

- One stable directional key for the main toon ramp.
- One controlled cool ambient/fill contribution.
- One independently adjustable warm environmental reflection term for the tree and lanterns.
- One restrained rim contribution on appropriate silhouette edges.
- A painted or projected hair-shadow contribution on the face.

Do not calculate a separate high-contrast anime specular stripe for every Christmas bulb.

For the tree's contribution, send the character shader a representative position, color, and intensity. Apply distance attenuation and a broad facing term. This lets the village retain hundreds of visually glowing decorations without requiring every one of them to participate in the hair shader.

The environmental term should brighten an existing lit plane or modify the hue of the existing reflection. It should not create an entirely independent second haircut pattern.

### Hair shadow and visible eyes

For the two proposed characters, prioritize the following production order:

1. Correct physical openings in the fringe.
2. A soft, authored forehead contact-shadow mask.
3. Directional displacement of that shadow as the head turns relative to the key light.
4. Selective eye or eyelash visibility compensation only where genuinely necessary.
5. A separate compositing pass only if close-up tests prove it indispensable.

Aiming's official **September 30, 2024** development article is particularly relevant: its team describes using a front-hair transparency treatment to preserve visible expressions, as well as combining physical hair motion with hand-authored animation where the presentation demands it. The same article gives an approximately 40,000-polygon whole-character target for scenes with as many as eight characters. That is a useful production reference, but not a hair-only budget or a browser benchmark. ([developer.aiming-inc.com](https://developer.aiming-inc.com/game/11216/))

I would not make all bangs transparent merely to imitate the convention of drawing eyebrows over hair. If a special eye-through treatment is needed, restrict it to the selected front-fringe region and the correct character's face. It must not reveal the other player, the sky, or decorative lights through opaque hair.

---

## Mobile rendering and performance acceptance

### Browser versions to validate

For the December 18, 2026 release target:

| Platform | Primary validation version | Additional coverage |
|---|---|---|
| iPhone Safari | Safari **27.3**, released December 14, 2026 | Safari 27.2 and an older iOS 26-series device if available |
| Android Chrome | Chrome **159.0.8154.107**, announced December 15, 2026 | Chrome 158 and a lower-performance Android device |
| iPad Safari | Safari 27.3 | Landscape orientation and larger viewport |
| Desktop development | Chrome 159-series or equivalent WebGL2-capable browser | Useful for debugging, not a mobile performance substitute |

Apple lists Safari 27.4 as a beta released December 15, rather than the stable version to target. Google's Android rollout announcement also notes that updates reach Google Play over several days. ([developer.apple.com](https://developer.apple.com/documentation/safari-release-notes/?utm_source=openai))

Three.js's `WebGLRenderer` requires WebGL2. Test context creation on the actual device before loading the expensive character assets. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html))

**Important iPhone qualification:** do not make successful element fullscreen a prerequisite for selecting the correct hair LOD or outline width. WebKit's tracked iPhone fullscreen limitation was still being documented in October 2026. Use feature detection, provide a viewport-filling fallback, and test the Home Screen web-app experience separately. ([www2.webkit.org](https://www2.webkit.org/show_bug.cgi?format=multiple&id=328773&utm_source=openai))

When fullscreen, orientation, browser bars, or rendering scale changes, update:

- Renderer drawing-buffer size.
- Composer render-target dimensions.
- Camera aspect and projection matrix.
- Hair outline resolution uniform.
- Screen-size-based LOD evaluation.

### Proposed performance targets

The following are acceptance targets, **

not published measurements of a commercial anime game and not benchmark results from the owner's phones.** They are the budgets I would give the implementer before profiling the actual village.

| Metric | Preferred target | Acceptable fallback |
|---|---:|---:|
| Sustained gameplay | 60 FPS | Stable 30 FPS |
| Total frame budget | 16.67 ms | 33.33 ms |
| Hair GPU time, both characters combined | ≤1.0 ms | ≤1.5 ms |
| Hair physics CPU time, both characters combined | ≤0.35 ms | ≤0.6 ms |
| Hair surface draw calls, both characters | 2 | 2–4 |
| Hair outline draw calls, both characters | 2 | 0–2 |
| Additional hair-related mask passes | 0–2 | 0 |
| Combined visible hair triangles, normal gameplay | 8,000–14,000 | 4,000–7,000 |
| Combined visible hair triangles, close-up | 18,000–26,000 | 12,000–16,000 |
| Shared hair texture GPU memory | ≤4 MiB | ≤2 MiB |
| Hair-related frame-time spikes | No visible spikes when approaching the partner | Same |
| Sustained test duration | 20 minutes | 15 minutes |

Count outline geometry separately when measuring actual rendering work. Two characters with 20,000 combined hair triangles and a complete second inverted-hull pass can submit approximately 40,000 hair triangles before considering shadow or mask passes.

The triangle count alone is not a reliable predictor of mobile performance. For corroboration, character artist Jansen Turk's published game-resolution hair-card breakdown reports **9,018 single-sided triangles and 18,036 double-sided triangles**. That is a useful real-world geometry reference, but it is a realistic hair-card asset, not an anime-game mobile budget. ([jansenturk.artstation.com](https://jansenturk.artstation.com/projects/3oZZDo?utm_source=openai))

For this project, I would much rather render 12,000 well-designed opaque triangles than 5,000 triangles covered in overlapping, alpha-blended hair cards.

### Measure the entire render pipeline

Three.js r187 exposes draw calls and submitted triangles through `renderer.info`. When using multiple passes, its automatic reset must be disabled to measure the complete frame rather than just the last render call. This behavior is documented and visible in the r187 implementation. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/webgl/WebGLInfo.js))

```ts
// Development instrumentation — initialize once.
renderer.info.autoReset = false;

const hairStats = {
  physicsMs: 0,
  calls: 0,
  triangles: 0,
  textures: 0,
};

function renderFrame(dt: number) {
  renderer.info.reset();

  updateCharacterAnimations(dt);

  const start = performance.now();
  updateHairSprings(dt);
  hairStats.physicsMs = performance.now() - start;

  composer.render(dt);

  hairStats.calls = renderer.info.render.calls;
  hairStats.triangles = renderer.info.render.triangles;
  hairStats.textures = renderer.info.memory.textures;
}
```

These counters describe the entire frame. To isolate the cost of hair, record measurements with the same camera path and the following configurations:

1. Characters without hair.
2. Opaque hair geometry with a flat material.
3. Toon hair shader enabled.
4. Hair highlight and rim enabled.
5. Hair outlines enabled.
6. Hair physics enabled.
7. Everything enabled, including bloom, snow and voice chat.

Compare the differences between consecutive configurations. Do not treat the JavaScript time spent inside `composer.render()` as the GPU execution time.

Where available, use `EXT_disjoint_timer_query_webgl2` for asynchronous GPU measurements. Read the results in a subsequent frame, discard disjoint measurements and avoid waiting synchronously for completion. The Khronos extension specification, revision 4, is dated **June 1, 2023**. Browser support remains limited, so retain a frame-time-based fallback. ([registry.khronos.org](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/))

### Do not sacrifice the hairstyle to pay for bloom

This matters particularly in this Christmas village.

Three.js r187's stock `UnrealBloomPass` creates:

- One bright-area extraction target.
- Five horizontal blur targets.
- Five vertical blur targets.
- Five progressively smaller blur levels.

The implementation begins the bloom chain at half the input width and height. Its blur kernel sizes are 6, 10, 14, 18 and 22. These are actual values in the r187 source, not estimates. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/UnrealBloomPass.js))

The default `EffectComposer` also creates two half-float color render targets. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/EffectComposer.js))

For perspective, at a **1,600 × 900 internal rendering resolution**, an RGBA16F color buffer requires approximately 10.99 MiB. Two such color buffers require approximately **21.97 MiB**, excluding depth, bloom intermediates, multisampling and other allocations.

At 2,400 × 1,080, those two color buffers alone require approximately **39.55 MiB**.

That is why reducing the rendering resolution or simplifying post-processing may save substantially more mobile GPU work than removing ten carefully designed hair locks. MDN's WebGL performance guidance also recommends considering a smaller drawing buffer and batching draw calls. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices?utm_source=openai))

**Recommended degradation order when a phone becomes hot or slows down:**

1. Reduce snow particle density.
2. Reduce bloom resolution or switch to a cheaper bloom implementation.
3. Reduce distant village shadow complexity.
4. Reduce internal rendering resolution modestly.
5. Disable the secondary anisotropic hair highlight.
6. Reduce the remote character's hair simulation complexity.
7. Switch to lower-detail hair geometry.
8. Remove distant hair outlines if necessary.

Preserve the face-framing locks, bangs openings, primary highlight shape and recognizable silhouette for as long as possible.

---

## Three.js r187 integration checks that can prevent expensive hair bugs

### 1. Verify the exported tangent direction

This is particularly important for the proposed combination of longitudinal hair UVs and Kajiya–Kay highlights.

If the hair texture is mapped with:

- `U` across the width of the lock;
- `V` from root to tip;

then the conventional UV tangent generally runs **across** the hair, whereas the bitangent runs **along** the hair.

The glTF 2.0 specification defines the bitangent using the normal, tangent and tangent handedness. ([raw.githubusercontent.com](https://raw.githubusercontent.com/KhronosGroup/glTF/main/specification/2.0/Specification.adoc))

```glsl
// All vectors must be in the same coordinate space.
vec3 N = normalize(vNormal);
vec3 T = normalize(vTangent.xyz);

// Re-orthogonalize after interpolation and deformation.
T = normalize(T - N * dot(N, T));

vec3 B = normalize(cross(N, T)) * vTangent.w;

// For UVs with V following the lock:
vec3 hairDirection = B;
```

If the highlight runs vertically down the head instead of forming the intended transverse band, inspect this mapping before changing the specular exponent.

In r187, Three.js's automatically generated `USE_TANGENT` condition depends on the tangent attribute and the presence of a recognized normal-map or anisotropy requirement. A custom `ShaderMaterial` should not assume that merely loading a tangent-bearing GLB activates the relevant shader code. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/webgl/WebGLPrograms.js))

For a dedicated hair material with exported tangents, explicitly enable the appropriate define when using the Three.js shader chunks:

```ts
const hairMaterial = new THREE.ShaderMaterial({
  defines: {
    USE_TANGENT: '',
  },
  vertexShader: hairVertexShader,
  fragmentShader: hairFragmentShader,
  uniforms: hairUniforms,
});
```

Do not redeclare `attribute vec4 tangent` if the Three.js-generated shader prefix already declares it.

Also ensure the normal **and tangent** undergo skinning. The r187 skinning shader chunk transforms both when tangent support is enabled. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/renderers/shaders/ShaderChunk/skinnormal_vertex.glsl.js))

Otherwise, the geometry will sway but the anisotropic highlight will behave as though the hair were still in the bind pose.

### 2. Validate the meshopt GLB after compression

The production asset, not the Blender viewport, is the final source of truth.

Three.js r187's `GLTFLoader` supports `EXT_meshopt_compression` and `KHR_meshopt_compression`. Register the meshopt decoder before loading compressed assets. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/loaders/GLTFLoader.js))

```ts
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const gltf = await loader.loadAsync('/models/couple.glb');
```

Add development-time validation rather than silently accepting missing attributes:

```ts
function validateHairMesh(mesh: THREE.SkinnedMesh) {
  const g = mesh.geometry;

  const required = [
    'position',
    'normal',
    'uv',
    'skinIndex',
    'skinWeight',
  ];

  for (const key of required) {
    if (!g.getAttribute(key)) {
      throw new Error(`${mesh.name}: missing ${key}`);
    }
  }

  if (!g.getAttribute('tangent')) {
    console.warn(
      `${mesh.name}: no tangents; use painted-highlight fallback`,
    );
  }

  const triangles = g.index
    ? g.index.count / 3
    : g.getAttribute('position').count / 3;

  console.table({
    name: mesh.name,
    triangles,
    vertices: g.getAttribute('position').count,
    bones: mesh.skeleton.bones.length,
    materialGroups: g.groups.length,
  });
}
```

Additionally check any packed vertex colors, second UV set or custom attributes used by the hair shader.

**Do not call `computeVertexNormals()` indiscriminately after loading.** Doing so can destroy the intentionally edited shading normals that make the anime hair read as a coherent illustrated mass.

### 3. Make the outline use the actual render resolution

The outline should not become twice as thick when the player switches from browser mode to fullscreen or when the adaptive resolution changes.

Use the dimensions of the actual target in which the hair is being drawn, not necessarily `window.innerWidth` and `window.innerHeight`.

```ts
const bufferSize = new THREE.Vector2();

function syncHairResolution() {
  renderer.getDrawingBufferSize(bufferSize);

  // If hair is rendered to a differently sized composer target,
  // use that target's width and height instead.
  hairOutlineUniforms.uResolution.value.copy(bufferSize);
}
```

Three.js documents that `getDrawingBufferSize()` returns the physical drawing-buffer dimensions, unlike `getSize()`, which returns logical dimensions. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer?utm_source=openai))

For clip-space outline extrusion, a useful starting pattern is:

```glsl
vec4 clip = projectionMatrix * mvPosition;

vec2 dir = projectedOutlineDirection;
float len = length(dir);

if (len > 0.0001) {
    dir /= len;
    clip.xy += dir
             * (2.0 * uOutlinePixels / uResolution)
             * clip.w
             * vOutlineWeight;
}

gl_Position = clip;
```

Here `projectedOutlineDirection` must be prepared consistently in screen-pixel space, and `vOutlineWeight` is the artist-authored outline mask.

Suggested initial widths, expressed in **reference-resolution pixels at 900 px render height**:

| Region | Outline width |
|---|---:|
| Outer crown silhouette | 1.4–1.8 px |
| Outer long hair silhouette | 1.2–1.6 px |
| Face-framing locks | 0.7–1.1 px |
| Main bang tips | 0.45–0.85 px |
| Interior overlapping locks | 0–0.5 px |
| Small decorative wisps | 0–0.4 px |
| Contact edge beneath the beret | 0–0.5 px |

Scale these according to render resolution and intended apparent thickness. Avoid enforcing a universal one-pixel minimum on every bang: that can close the carefully modeled forehead openings.

### 4. If using stencil-based eyebrow visibility, configure the render target

Cygames' technical article published **January 15, 2016** documents the use of stencil operations to make anime eyebrows readable in front of hair. This remains a particularly relevant production reference for this problem. ([tech.cygames.co.jp](https://tech.cygames.co.jp/archives/2588/?utm_source=openai))

A Three.js-specific trap is that stencil storage is disabled by default on render targets. Enabling stencil on the canvas context does not automatically add stencil storage to an independently allocated composer target. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/core/RenderTarget.js))

If that technique is actually needed:

```ts
const target = new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType,
  depthBuffer: true,
  stencilBuffer: true,
});

const composer = new EffectComposer(renderer, target);
```

Only use it if the chosen HDR target format is supported and the complete pass chain preserves the intended stencil behavior.

For these two characters, I would still prefer this order:

1. Adjust bang placement to reveal the important facial features naturally.
2. Improve the eyebrow and eye shapes.
3. Use selective eyebrow visibility only where necessary.
4. Avoid drawing full eyes through solid hair by default.

That is generally a more convincing solution than making the entire fringe transparent.

---

## Acceptance tests: how to determine whether the hair actually looks premium

The final approval must happen with the original characters, in the actual Three.js renderer, on the intended phones.

A beautiful Blender render is useful, but it is not sufficient.

### A. Silhouette test

Render both characters as solid black shapes against a white background. Disable textures, outlines, bloom, rim lights, hair physics and facial details.

Capture the following views:

| View | Rotation |
|---|---:|
| Front | 0° |
| Front three-quarter | ±30° |
| Strong three-quarter | ±60° |
| Profile | ±90° |
| Rear three-quarter | ±135° |
| Rear | 180° |
| Slightly elevated | +20°–30° pitch |
| Slightly low | −15°–20° pitch |

Repeat at three displayed head heights:

- **240 px:** close-up inspection.
- **100 px:** ordinary conversational distance.
- **48 px:** distant gameplay readability.

These are proposed art-direction tests, not published industry standards.

#### Her silhouette must pass all of the following

- [ ] The beret reads as resting on the head, not floating above it.
- [ ] The crown remains believable beneath the beret.
- [ ] The fringe is visibly lighter and more open than a solid curtain.
- [ ] The front and side locks frame the cheeks without making the face excessively narrow.
- [ ] The long rear hair reads as a unified, elegant mass.
- [ ] The lower silhouette has distinct, irregular groups of tips.
- [ ] The hair does not form a perfectly straight rectangular back panel.
- [ ] The side view has visible depth behind the skull and neck.
- [ ] The rear silhouette remains attractive without the face being visible.

#### His silhouette must pass all of the following

- [ ] The side part is identifiable without texture information.
- [ ] The dominant sweep and smaller counter-sweep have different visual weights.
- [ ] The top is soft and layered rather than a spherical cap.
- [ ] The fringe has a controlled irregular rhythm.
- [ ] The temples taper naturally toward the ears.
- [ ] The back has volume above the nape.
- [ ] The nape is compact and intentionally shaped.
- [ ] The profile does not resemble a helmet, bowl cut or uniform radial spikes.
- [ ] His silhouette remains distinguishable from a generic anime male character at 48 px head height.

If the silhouettes fail, **return to the modeling stage**. Do not try to compensate with more shader complexity.

### B. Negative-space and bangs test

This is one of the most important checks for the owner's complaint that the faces look strange.

Create a diagnostic render with:

- White face.
- Black hair.
- Red eyebrows.
- Blue irises.
- No shading.
- No outline.
- No bloom.

Inspect the front, ±30° and ±60° views.

For her, the see-through fringe should create deliberately placed openings. It must not look like a uniformly spaced comb.

For him, the side part should expose a recognizable wedge of forehead, with the larger fringe group visually leading toward the eyes rather than covering both of them.

Suggested project acceptance targets:

| Check | Her | Him |
|---|---:|---:|
| Major readable forehead openings, front view | 3–5 | 1–3 |
| Clearly readable eye centers in neutral frontal pose | 2/2 | 2/2 |
| Visible primary eyebrow shapes | Both, at least partially | Both, at least partially |
| Important gap width at 100 px head height | ≥2 px | ≥2 px |
| Bang/eyeball intersections | 0 | 0 |
| Bang/nose intersections | 0 | 0 |
| Visible scalp holes through the crown | 0 | 0 |

Do not make every tiny opening survive the distant LOD. Preserve the **important openings** and allow decorative ones to merge.

#### Why centimeter measurements alone are insufficient

Assume that the visible head width is 18 cm and appears 80 pixels wide on the phone.

Then:

- A 2 mm gap occupies approximately 0.9 px.
- A 4 mm gap occupies approximately 1.8 px.
- A 6 mm gap occupies approximately 2.7 px.
- An 8 mm gap occupies approximately 3.6 px.

A physically recognizable bang separation in Blender can disappear almost entirely in the game.

That is why the primary see-through openings should be judged in **projected screen pixels**, and why the outline mask around those openings matters so much.

### C. Normal and toon-ramp test

Render the hair with a neutral gray base and a single directional light. Disable the painted highlight, anisotropy, rim and outline.

Rotate the light around the head through 360°, capturing one image every 15°.

**Pass criteria:**

- [ ] The major crown shadow moves as one coherent shape.
- [ ] The back hair does not break into dozens of independent cylindrical shadows.
- [ ] Bang shadows remain attractive at oblique angles.
- [ ] There are no unexpected dark triangles near the tips.
- [ ] No inverted normals appear on the side locks.
- [ ] Adjacent locks do not visibly disagree about the overall light direction.
- [ ] The larger shadow masses remain understandable at gameplay distance.
- [ ] The face shadow does not jump when the hair crosses an ordinary toon-ramp threshold.

If this test fails, inspect the transferred normals, smoothing boundaries and ramp thresholds before modifying the highlight texture.

### D. Angel-ring and specular-strip test

Run four versions side by side:

1. Painted highlight only.
2. Anisotropic highlight only.
3. Hybrid highlight.
4. No highlight.

Use the same camera, model pose, lighting and exposure.

A relevant artist reference is Juan Salice's *NPR Breakdown*, which describes masking the hair area in UV space and applying a custom highlight from a separate details texture, rather than relying only on a generic material highlight. ([juansalice.artstation.com](https://juansalice.artstation.com/projects/LR5y6R?utm_source=openai))

For this project, the hybrid version should win the comparison because it combines a designed illustration-like band with restrained movement.

**Reject the result if:**

- The highlight forms a perfectly uniform white ring around the head.
- Every individual lock gets an equally bright stripe.
- Hair looks like black plastic or wet vinyl.
- The highlight moves opposite to the intended lock direction.
- The highlight jumps across mirrored UV islands.
- The beret appears to have the same hair highlight.
- The entire fringe becomes silver under the Christmas tree.
- The two characters' hair becomes indistinguishable from the darkest background objects.

A useful qualitative rule: the painted highlight should establish the design, while the dynamic highlight should make the design feel alive.

### E. Christmas-village lighting test

Use the actual game environment, not just a studio HDRI.

| Lighting scenario | What to inspect |
|---|---|
| Neutral overcast preview | Baseline color and clump readability |
| Cool moonlight from above | Crown separation and top highlights |
| Warm Christmas tree in front | Face framing and highlight clipping |
| Christmas tree behind the character | Rim strength and silhouette separation |
| Warm lamp on one side | Side-part and cheek-lock shadow behavior |
| Very dark street | Black hair retaining internal structure |
| Bright snow beneath the character | Lower hair and tip readability |
| Red decorative light | Black hair not turning saturated red |
| Blue decorative light | Black hair not becoming metallic blue |
| Two opposing colored lights | Stability of the main toon shadow |
| Bloom disabled | Hair still looks attractive |
| Maximum intended bloom | No glowing hair or washed-out features |

Test each character independently, then together.

In particular, take a screenshot of **both characters standing next to each other in front of the glowing tree**, facing the camera. This is likely to be one of the most emotionally important views in the entire gift.

The hair must frame the faces without competing with the tree, and the tree must not erase the black-hair silhouette.

### F. Motion and collision test

Use the final character animations, not a generic bone rotation test.

| Test | Duration/repetitions | Failure conditions |
|---|---:|---|
| Idle breathing | 30 s | Hair vibrating continuously |
| Straight walking | 20 m | Repeating rigid pendulum motion |
| Straight running | 30 m | Hair stretching or exploding |
| Sudden stop | 10 repetitions | Hair remaining displaced or oscillating excessively |
| 180° direction change | 10 repetitions | Hair passing through shoulders or neck |
| Jump and landing | 20 repetitions | Hair entering the head, back or scarf |
| Camera orbit | 360° | Hidden holes, floating roots or bad contours |
| Head turn | ±60° | Side locks penetrating cheeks |
| Look up/down | ±25° | Bangs entering eyes or beret clipping |
| Character teleport | 5 repetitions | Long simulation trails or instability |
| App background/resume | 5 repetitions | Physics explosion on return |
| LOD transition | 20 crossings | Visible snapping or sudden hair disappearance |

Suggested aesthetic settling targets after an ordinary running stop:

- Her long rear hair: return near rest within **0.45–0.8 seconds**.
- Her cheek locks: **0.2–0.4 seconds**.
- Her fringe: **0.12–0.25 seconds**.
- His fringe: **0.15–0.3 seconds**.
- His short rear layers: effectively rigid or settled within **0.2 seconds**.

These are animation targets, not direct substitutes for a solver's damping coefficient.

The VRM 1.0 spring-bone specification defines drag on a 0–1 scale, uses an inertia multiplier of `1 − dragForce` in its reference implementation, and supports sphere and capsule colliders. It also specifies root-to-descendant evaluation. Those details are useful when calibrating the actual solver against the visual targets. ([raw.githubusercontent.com](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_springBone-1.0/README.md))

### G. Two-player proximity test

This is especially relevant to a romantic two-player game and is easy to overlook in a standalone character viewer.

Test both characters:

- Standing shoulder to shoulder.
- Facing each other at conversational distance.
- Walking side by side.
- Running past each other.
- Standing with one character directly behind the other.
- Standing close to the Christmas tree.
- Approaching a wall or narrow doorway together.
- Posing together for a screenshot.

Do not create an expensive universal hair-versus-everything collision system merely to handle these cases.

Instead:

- Keep character movement capsules sufficiently separated.
- Use an optional coarse partner torso collider for intentional close poses.
- Reduce the maximum rear-hair excursion during special poses.
- Author a corrective pose for any planned embrace or photo interaction.
- Keep both hair simulations local to each browser.
- Reset spring state after a large remote-position correction.

There is no need to send every hair bone over the WebSocket. Both phones can derive believable secondary movement from the received character animation and root transforms.

### H. Thermal and frame-pacing test

Test the production HTTPS deployment on the actual two phones, not just a locally served development build.

Run this sequence for at least 20 minutes:

| Time | Activity |
|---|---|
| 0–2 min | Load the village, join the room, establish voice chat |
| 2–5 min | Walk around the village with both characters visible |
| 5–8 min | Run and jump repeatedly |
| 8–11 min | Remain near the glowing tree with snow and bloom active |
| 11–14 min | Orbit the camera around both characters at close range |
| 14–17 min | Repeatedly approach and leave the partner to trigger LOD changes |
| 17–20 min | Continue playing normally with voice chat active |

Record:

- Device model.
- OS version.
- Actual browser version.
- Drawing-buffer resolution.
- Active hair LODs.
- Median frame interval.
- 95th-percentile frame interval.
- 99th-percentile frame interval.
- Hair simulation CPU time.
- Draw calls and submitted triangles.
- Whether the device becomes noticeably warm.
- Whether the browser reloads or loses the graphics context.
- Whether voice chat becomes unstable.

For the December 18, 2026 test record, include the full installed browser build rather than simply writing “latest.” Apple lists Safari **27.3, build 20626.1.17**, released December 14, 2026. Google's Android release announcement from December 8 documents Chrome **159.0.8154.58** as a released build in the 159 series; record the exact installed patch on each test phone. ([developer.apple.com](https://developer.apple.com/documentation/safari-release-notes/?utm_source=openai))

My preferred release thresholds are:

| Metric | 60 FPS configuration | 30 FPS configuration |
|---|---:|---:|
| Median frame interval | ≤17.5 ms | ≤34.5 ms |
| P95 frame interval | ≤22 ms | ≤40 ms |
| P99 frame interval | ≤35 ms | ≤55 ms |
| Persistent physics jitter | None | None |
| Visible LOD popping during normal movement | None | None |
| Browser reloads/context losses | 0 | 0 |
| Persistent eye/hair intersections | 0 | 0 |

A stable 30 FPS presentation with beautiful hair is preferable to an unstable 60 FPS mode that regularly drops below 25 FPS after the phone warms up.

---

## Final implementation checklist for the owner’s project

This is the order in which I would assign the work to the Blender-script and Three.js implementer.

### Phase 1 — Establish the visual design before generating the mesh

- [ ] Create original front, three-quarter, profile and rear hairstyle drawings for both adults.
- [ ] Establish the actual head dimensions from the finished face meshes.
- [ ] Place the major hairline, crown, parting, ear and nape landmarks.
- [ ] Draw the desired outer silhouette over an orthographic head render.
- [ ] Draw the intended forehead openings separately.
- [ ] Decide which locks must survive every LOD.
- [ ] Define the beret contact boundary and scarf clearance region.
- [ ] Obtain approval of the black silhouette before shading.

**Deliverable:** approved hairstyle design sheets and landmark coordinates.

### Phase 2 — Build the Blender 5.1 procedural authoring system

- [ ] Keep editable guide curves separate from the final export meshes.
- [ ] Implement a reusable lock generator with path, width, depth, taper, tilt and cross-section controls.
- [ ] Support flattened lens, rounded wedge and asymmetric leaf-shaped profiles.
- [ ] Support independent root, middle and tip widths.
- [ ] Support per-lock UV width, longitudinal UV coordinate and highlight phase.
- [ ] Support a manually authored outline-weight gradient.
- [ ] Build a smooth scalp/crown support mesh.
- [ ] Generate broad underlying hair masses before individual locks.
- [ ] Add medium locks to establish the intended flow.
- [ ] Add only the few small accents that improve the silhouette.
- [ ] Save the deterministic generation configuration alongside the Blender file.

Blender 5.1's curve geometry controls support custom bevel objects and taper objects. VRoid's own authoring documentation likewise exposes grouped hair, guide editing, cross-section and procedural hair controls. ([docs.blender.org](https://docs.blender.org/manual/it/5.1/modeling/curves/properties/geometry.html?utm_source=openai))

**Deliverable:** reusable scripted hairstyle generator and editable source curves.

### Phase 3 — Produce the two hairstyles

The following compact commissioning sheet is what I would use as the initial production target. Counts refer to visible designed lock groups, not simulated bones or individual hair fibers.

| Property | Her | Him |
|---|---|---|
| Character height | 1.70 m | 1.80 m |
| Primary styling | Long straight black hair | Soft layered black hair |
| Front design | See-through bangs | Approximately 65:35 side part |
| Main fringe groups | 7–10 | 6–9 |
| Fine fringe accents | 4–7 | 3–6 |
| Face-framing groups | 2–3 per side | 1–2 per side |
| Major rear/crown groups | 10–15 | 10–16 |
| Supporting side groups | 3–5 per side | 3–5 per side |
| Approximate total designed locks | 32–48 | 26–40 |
| Typical main bang width | 0.7–1.6 cm | 1.2–2.5 cm |
| Fine accent width | 0.15–0.45 cm | 0.25–0.65 cm |
| Face-framing lock width | 1.2–2.4 cm | 0.7–1.5 cm |
| Main rear/crown lock width | 2.5–5.0 cm | 1.8–3.5 cm |
| Crown volume beyond scalp | 1.5–2.5 cm before beret fitting | 2.0–3.5 cm |
| Longest primary lock, measured along its curve | Approximately 55–70 cm | Approximately 12–19 cm |
| Accessory requirement | Fitted beret and scarf clearance | Scarf and ear clearance |
| Resting appearance | Elegant, restrained, slightly asymmetric | Soft, airy, intentional directional sweep |

These are **my proposed starting dimensions for the original couple**, not measurements extracted from another game's character meshes. Adjust them against the actual skull size and approved drawings rather than treating them as mandatory anatomy.

**Deliverable:** two attractive unshaded meshes with the desired silhouettes.

### Phase 4 — Finish topology, UVs and normals

- [ ] Convert a copy of the approved curves to meshes.
- [ ] Remove invisible overlapping internal geometry where safe.
- [ ] Avoid unnecessary circular cross-section subdivisions.
- [ ] Preserve important pointed tips and outer contour vertices.
- [ ] Create longitudinal UV coordinates consistently across every lock.
- [ ] Mark the root and tip direction consistently.
- [ ] Generate the broad crown-highlight control field.
- [ ] Transfer or edit normals using smooth hairstyle-specific proxy surfaces.
- [ ] Retain selected shading boundaries between major clumps.
- [ ] Generate tangents after the final UV and normal setup.
- [ ] Add outline masks, tip masks and per-lock variation data.
- [ ] Inspect the triangulated mesh rather than relying on the subdivision preview.
- [ ] Create the gameplay and distant LOD meshes manually or with constrained simplification.

VRoid explicitly identifies hair smoothness, thickness and cross-section controls as ways to reduce hair polygon count. That supports optimizing the construction of the locks themselves instead of indiscriminately decimating the finished hairstyle. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/360013210674-How-to-decrease-the-number-of-hair-polygons?utm_source=openai))

**Deliverable:** clean, exportable LOD meshes with stable shading data.

### Phase 5 — Build the final hair material

- [ ] Use a shared custom toon shader implementation for both characters.
- [ ] Provide separate color and highlight parameter presets.
- [ ] Establish a very dark but nonzero black base color.
- [ ] Implement the main two- or three-region toon ramp.
- [ ] Add controlled root darkening.
- [ ] Add the artist-designed angel-ring mask.
- [ ] Add limited lock-specific highlight breakup.
- [ ] Add restrained shifted anisotropic response for the high-quality variant.
- [ ] Add a weak colored rim with an explicit mask.
- [ ] Add tip light transmission without making all hair transparent.
- [ ] Integrate the forehead shadow with the face SDF shader.
- [ ] Implement weighted inverted-hull outlines.
- [ ] Suppress unnecessary internal contours.
- [ ] Validate the shader in the Christmas-tree lighting environment.
- [ ] Verify that disabling bloom does not make the hair look unfinished.

**Deliverable:** a complete material that looks intentional from the front and back, under both neutral and festive lighting.

### Phase 6 — Add secondary motion

- [ ] Build spring chains only for the hair groups that benefit visually.
- [ ] Keep the beret and crown roots fixed to the head.
- [ ] Keep the physical simulation grouped, not per decorative lock.
- [ ] Add head, neck, shoulder, upper-back and scarf colliders as needed.
- [ ] Keep collision geometry coarse and stable.
- [ ] Blend weights carefully through the fixed-to-moving transition.
- [ ] Use a fixed simulation step or a thoroughly tested time-corrected solver.
- [ ] Evaluate character animation before secondary hair motion.
- [ ] Limit catch-up simulation after long frame stalls.
- [ ] Reset simulation after teleportation and app resume.
- [ ] Verify motion independently at 30 and 60 FPS.
- [ ] Disable small-chain simulation at distant LODs.

For a first implementation, I would reserve approximately **6–8 moving groups for her and 2–3 for him**, rather than simulating every visible clump.

VRoid's official hair-bounce editor exposes 1–30 automatically generated groups, 1–16 bones per group and a fixed-point range of 0.01–0.99. Those are documented authoring ranges, not a recommendation to use the maximum. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/900006910023-I-want-to-edit-hair-bounce?utm_source=openai))

**Deliverable:** motion that improves the characters' perceived softness without distracting from their expressions.

### Phase 7 — Export, integrate and profile

- [ ] Export uncompressed reference GLBs first.
- [ ] Export or post-process the final meshopt-compressed GLBs.
- [ ] Compare both versions using exactly the same Three.js material and camera.
- [ ] Verify normals, tangents, weights, UVs and packed masks after compression.
- [ ] Merge compatible hair meshes into a shared skinned primitive per character and LOD where practical.
- [ ] Avoid one material or draw call per lock.
- [ ] Share ramp and detail textures between the two characters where possible.
- [ ] Precompile the required shader variants before normal gameplay.
- [ ] Ensure shader fallback variants do not introduce visible color discontinuities.
- [ ] Test the complete composer with bloom enabled.
- [ ] Verify screen-space LOD selection in fullscreen and viewport fallback modes.
- [ ] Profile both characters simultaneously on Android and iPhone.
- [ ] Run the sustained thermal test with WebRTC voice active.

Three.js provides `compileAsync()` for preparing shader programs and can use the parallel shader compilation extension where supported. This is particularly useful for avoiding the first close-up of the other character causing a compilation stall. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer?utm_source=openai))

**Deliverable:** production-ready, measured GLBs and rendering code.

### Phase 8 — Final art approval

Require the following before calling the hair finished:

- [ ] Front portrait, both characters.
- [ ] Three-quarter portrait, both characters.
- [ ] Left and right profiles.
- [ ] Rear view from the actual third-person camera.
- [ ] Couple portrait in front of the Christmas tree.
- [ ] Walking video.
- [ ] Running and sudden-stop video.
- [ ] Jump-and-landing video.
- [ ] Camera orbit video.
- [ ] Gameplay-distance screenshot on each phone.
- [ ] Low-quality preset screenshot on each phone.
- [ ] Twenty-minute performance and thermal report.

Do not approve the hairstyle exclusively from a carefully selected flattering camera angle.

---

## Recommended priority if development time becomes limited

If the owner has only a few days to improve the existing characters, this is how I would distribute the available hair-production effort.

| Work item | Suggested share of effort |
|---|---:|
| Hair silhouette, crown, layered masses and proportions | 25% |
| Bangs, forehead openings and face-framing design | 20% |
| Clean clump topology and tapered tips | 12% |
| Edited normals and toon-shadow quality | 12% |
| Painted highlight, UVs and per-lock breakup | 12% |
| Outline control | 6% |
| Secondary motion and collision | 7% |
| Mobile optimization and final testing | 6% |
| **Total** | **100%** |

This is a prioritization recommendation, not a measured studio time allocation.

If a feature must be cut, cut the second specular lobe before cutting the face-framing locks. Cut individual wisp physics before cutting crown volume. Cut distant outline detail before sacrificing the important gaps in her fringe.

---

## Final recommendation

For **Giáng sinh của hai ta**, I would ship **opaque, curve-authored, sculptural anime hair with deliberately edited normals, a painted broken angel-ring highlight, restrained directional anisotropy, selectively weighted outlines and grouped spring-bone motion**.

Not realistic strand rendering. Not a collection of identical tapered tubes. Not transparent curtains of overlapping cards. Not physically accurate black plastic.

Her hairstyle should communicate softness through the contrast between a fitted beret, delicate forehead openings, elegant cheek locks and a coherent long rear silhouette.

His hairstyle should communicate softness through an asymmetric crown, believable root lift, layered directional flow, an intentional side part and carefully restrained movement.

The most important practical lesson from the production references is that the desired illustration determines the geometry and shading, not the other way around. Arc System Works' GDC presentation from **March 2–6, 2015** remains a particularly clear articulation of that principle: the artist must remain in control of the final appearance rather than surrendering it to automatic rendering behavior. ([media.gdcvault.com](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf?utm_source=openai#page=6))

**The ultimate acceptance test is simple:** when the couple

 run toward the glowing Christmas tree, stop beneath its lights and turn to face each other, you should recognize both characters from their silhouettes alone, see their hair settle naturally without clipping, and catch the moment their eyes meet through their bangs—all at normal gameplay distance, on a phone held in landscape, without needing to zoom in.

If that moment looks like a beautifully illustrated anime scene **while the player is still controlling the camera**, the hair is ready to ship.

## Cited URLs

