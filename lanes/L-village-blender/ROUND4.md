# Round 4, lane L: house interiors you can walk into
User: "có thể vô nhà" (we can go inside houses). Build 3 detailed, cosy interiors matched to exterior variants
house_01 (family home), house_04 (a bakery / café), house_07 (the couple's little home), as separate GLBs
`public/models/village/interior_01.glb`, `interior_04.glb`, `interior_07.glb` (≤ 2 MB each, ≤ 60k tris), each with: walls,
floor (wood planks), ceiling beams, fireplace with fire anchor `fire_*`, decorated Christmas tree, stockings, sofa/armchairs,
rug, bookshelves, table with cookies and cocoa, window seat, wall photos frame anchor `photo_*` (the couple's photos go
there at runtime), warm lamps with `*_emissive`, stairs blocked by a decoration, kitchen corner (bakery: counter, display
of cakes, ovens); door frames matching the exterior door positions; spawn empty `spawn_in`, exit trigger empty `exit_door`;
colliders as named simple boxes `col_*`. Baked lightmaps (Cycles bake to a 2048 lightmap, uv2) for a UE5-like warm GI look.
Renders from eye height (1.6 m) in lanes/L-village-blender/renders/ — look at them, iterate.
