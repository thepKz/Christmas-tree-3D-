# Lane D: the world around the tree (must look real)
Owns: `src/environment/**`, `public/textures/env/`, `public/env/`.
Research: `research/lane-06-environment.md` (main), `lane-10-awwwards-art.md`, `lane-08-mobile-perf.md`.

Goal: a moonlit snowy pine clearing that looks like a film still. Cold blue world, warm tree.
- Sky: procedural shader dome with deep midnight gradient, dense twinkling stars (varying size/colour), Milky Way band
  (generate a texture via astra-local), slowly flowing aurora curtains (teal/violet, noise-driven ribbons), a detailed moon
  with halo. Optionally a painted panorama layer generated with astra-local (e.g. 3 layers: far mountains, mid forest
  silhouettes, near treeline) on cylinders for parallax, alpha cut.
- Ground: snow with sparkle (glints, HDR flecks), soft undulating drifts (displaced plane), footprint path leading to the tree,
  contact darkening under the tree, subtle blue shadows; generated snow albedo/normal (seamless).
- Mid-ground: 20-60 instanced pine trees in a ring 12-40 m away (load `public/models/pine.glb` via `loadGLB` from
  `src/core/gltf.ts` if it exists, otherwise build a decent procedural low-poly pine), snow on them, fog/atmospheric depth.
- A distant glowing log cabin (load `public/models/cabin.glb` if present, else procedural) with warm windows (emissive > 1),
  chimney smoke (cheap animated sprite sheet or shader), maybe a lantern post near the path.
- Gifts: place `public/models/gifts.glb` (if present) around the trunk base, nicely arranged, reflecting warm light.
- Lighting: moon DirectionalLight (cool), hemisphere, and set `ctx.envMap` + `scene.environment` from a PMREM of your sky so
  ornaments reflect the night + aurora. Volumetric moon rays / ground fog layer (cheap planes with soft noise).
Budgets: draw calls ≤ 25, GPU ≤ 2.5 ms on tier1. Triangles tier0 ≤ 60k, tier1 ≤ 120k, tier2 ≤ 300k.
Note: lane H (Blender) is producing `public/models/{pine,cabin,gifts}.glb` in parallel; code must work with or without them.
