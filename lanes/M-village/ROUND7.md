# Round 7, lane M: villagers (the village celebrates with them)
The village is beautiful but empty. Add life, phone-safe (InstancedMesh / shared skinned clips, ≤ 8 draw calls,
LOD + culling, tier 0 keeps ≤ 6 figures):
- Carolers (3-4) singing near the church door (lane I: emit 'sound:sfx' {name:'carol'} with position; I will add it),
- children building a snowman and throwing snowballs on the plaza edge,
- a couple skating on the frozen pond, a vendor at each market stall handing cocoa,
- a few people walking between houses with lanterns, windows with silhouettes moving behind curtains.
Style must match the main characters (adult 7.5-head proportions, same toon shading from src/character/toon.ts,
winter clothes), simpler meshes. Build them in Blender (tools/blender/**, lane S's rig + clips are reusable).
They never block the path (colliders/avoidance), wave when the player passes close.
Proof: 667x375 + 1366x768 shots, draw calls / tris before-after, node --test green.
