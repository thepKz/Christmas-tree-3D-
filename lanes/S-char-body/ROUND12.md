# Round 12, lane S: silky hair and clothes with physics (read the "Direction update" in lanes/CHARACTER-LOOK.md)
Rebuild both hairstyles as layered strand cards with alpha (root volume, tapered locks, flyaways, a few loose strands
over the face), anisotropic shine, her long straight black hair with bangs and pink clip, his messy layered black hair
with volume (not flat on the skull). Add physics: chains of spring bones (or verlet on the GPU-light path) for hair
locks, her long back hair, scarf ends, coat hems and capes, with gravity, damping, wind from the D7 weather uniform,
and colliders (head, neck, shoulders, chest, collar) so nothing passes through the body. Budget: ≤ 40 simulated
joints per character at tier 1, ≤ 16 at tier 0, no per-frame allocations. Proof: Blender beauty renders, in-game
667x375 sequences of walk, run, turn 180°, jump, wind gust showing hair and scarf motion, collision table, node --test.
