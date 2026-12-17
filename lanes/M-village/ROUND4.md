# Round 4, lane M: entering houses
Lane L is building interiors (public/models/village/interior_0{1,4,7}.glb, see lanes/L-village-blender/ROUND4.md for
names: spawn_in, exit_door, col_*, fire_*, photo_*, *_emissive, lightmap uv2). Implement in src/village/: doors on those
3 houses glow softly and show an interact prompt within 1.5 m (E / tap); entering fades (0.4 s), loads the interior on
demand (cache after first load, loading ring, fallback: a nice procedural room if the GLB is missing or times out),
teleports ctx.player to spawn_in, hides the exterior village (keep the tree visible through windows as a cheap far layer),
registers interior colliders in a separate collider set, warm interior light + fire particles + crackle sfx
('sound:sfx' 'fire'), puts the couple's photos from ctx.config.memories into photo_* frames; exit through the door
restores everything. Emit 'world:enter' {house} / 'world:exit' events (add to types via coordinator note in result).
Never stuck: if loading fails or the player ends up outside colliders, return to the plaza in front of the door.
Proof: screenshots outside the door, inside each interior, and after exit; perf numbers inside.
