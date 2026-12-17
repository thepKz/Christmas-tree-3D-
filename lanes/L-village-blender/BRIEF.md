# Lane L: village architecture in Blender (headless, same pipeline as lane H: lanes/H-blender/BRIEF.md)
Owns: `tools/blender/village/**`, `public/models/village/**`. Read lanes/ROUND3.md and lanes/ART-DIRECTION.md.
Build a modular, cosy, slightly fairy-tale Christmas village (European alpine style with warm Vietnamese touches allowed),
procedurally in bpy, baked AO, compressed GLB (meshopt + webp ≤ 1024 px), each file ≤ 1.5 MB:
- `houses.glb`: 8 distinct house variants as separate named objects `house_01..08` (timber frame, stone base, steep snowy roofs,
  chimneys, dormers, balconies, shutters, wreaths on doors, window frames with material `window_emissive`, string-light
  anchor empties named `lights_*` along eaves). Real footprint 6-10 m, 2-3 floors. ≤ 18k tris each.
- `church.glb`: small church with a bell tower (bell visible), rose window with `window_emissive`. ≤ 25k tris.
- `market.glb`: 4 market stall variants `stall_01..04` (wooden, striped awnings, goods: gingerbread, ornaments, mulled wine
  pot with steam anchor `steam_*`), plus `lamp_post`, `bench`, `fence`, `signpost`, `well`. ≤ 8k tris each.
- `plaza.glb`: cobblestone plaza disc radius 14 m with a raised ring for the tree, low snow-capped wall segments. ≤ 20k tris.
Write `public/models/village/README.md` with object names, footprints (for colliders), tris, sizes. Eevee previews to
`lanes/L-village-blender/preview-*.png` (look at them; fix ugly ones).
