# Lane W: VRoid / VRM characters (the user is making the couple in VRoid Studio himself)
Read lanes/CHARACTER-SPEC.md, lanes/MOBILE.md, src/character/** (lane K owns the runtime; K round 5 is wiring the Blender
GLBs from lanes S/T right now: do not edit K's files except through the small hook described below).
Own: src/character/vrm/**, public/characters/vrm/** (README only; the .vrm files come from the user/coordinator),
tools/vrm/**, lanes/W-vrm/**.
1. `?vrm` preview page mode (also reachable from the debug menu): drag-and-drop or file-pick a .vrm (VRM 0.x and 1.0) and
   see it immediately in the village at the walk camera, with idle/walk/run/jump from our animation layer retargeted to
   the VRM humanoid, expressions (blink, smile, surprised, shy), look-at, spring bones (hair, skirt, scarf), MToon tuned to
   our scene (rim tinted by the tree glow, outline width by distance, shade colour warm), a turntable button and a
   screenshot button. This lets the user check his VRoid export in seconds.
2. Production path: `public/characters/vrm/her.vrm` and `him.vrm` when present take priority over the Blender GLBs and
   the procedural fallback (expose `loadVrmCharacter(who)` in src/character/vrm/index.ts; ask K's loader to call it first:
   write the 10-line hook as a patch file lanes/W-vrm/k-hook.patch AND apply it yourself if K's file has not changed
   since main; say exactly what you touched).
3. Optimisation for phones: VRoid exports are heavy (often 20-60k tris, many 2048 textures, many materials): write
   `tools/vrm/optimize.mjs` (gltf-transform) that keeps VRM extensions, merges materials where safe, resizes textures
   (face 1024/2048, others 1024), webp, meshopt, and reports before/after size, tris, draw calls; never breaks spring bones
   or expressions (verify by reloading).
4. Write `public/characters/vrm/README.md` in Vietnamese for the user: recommended VRoid export settings (polygon reduction,
   texture atlas, material count, VRM version), where to drop the files, how to test with ?vrm.
Test without downloading anything: build a tiny VRM 1.0 fixture programmatically (GLTFExporter + VRMC_vrm extension JSON
with humanoid mapping on lane S's skeleton) for automated tests. Proof: screenshots of the preview with the fixture,
node --test for the optimizer and loader fallbacks.
