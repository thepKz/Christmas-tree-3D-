# Lane H: Blender hero assets (headless)
Owns: `tools/blender/**`, `public/models/**`.
Blender 5.1 is installed at `C:/Program Files/Blender Foundation/Blender 5.1/blender.exe`. Run it headless:
`"C:/Program Files/Blender Foundation/Blender 5.1/blender.exe" -b --factory-startup -P tools/blender/<script>.py -- <args>`.
Research: `research/lane-02-tree-geometry.md`, `lane-03-ornaments.md`, `lane-06-environment.md`, `lane-08-mobile-perf.md` (asset pipeline).

Build each asset fully procedurally in Python (bpy), bake what is static, export GLB:
1. `public/models/gifts.glb`: 5-7 wrapped gift boxes for under the tree (different sizes, one round hat box),
   wrapping paper textures (generate seamless patterns via astra-local: champagne gold foil, burgundy with ivory pattern,
   evergreen plaid, kraft paper with stars), satin ribbons crossing the box with real thickness, big bows with folded loops
   and tails, small gift tags. Bake AO into the textures (Cycles bake, low samples OK). ≤ 30k tris total.
2. `public/models/cabin.glb`: a small log cabin (seen from 25 m: silhouette + warm windows matter most), snow on the roof,
   chimney, porch lantern. Windows as a separate material named `window_emissive`. ≤ 15k tris.
3. `public/models/pine.glb`: one snowy pine for instancing in the background, ≤ 4k tris, alpha-tested needle cards OK,
   material names `pine_needles`, `pine_bark`, `pine_snow`.
Pipeline: export GLB (+Y up, metres, apply transforms, origin at base centre), then compress:
`npx --yes @gltf-transform/cli@4 optimize in.glb out.glb --compress meshopt --texture-compress webp --texture-size 1024`.
Each GLB ≤ 1.5 MB. Write `public/models/README.md` with sizes, tri counts, material names, bounding boxes.
Verify by reloading each GLB in Blender (import) and printing tri counts + bbox; render one preview PNG per asset with
Eevee to `lanes/H-blender/preview-<name>.png` (look at it; fix ugly results).
