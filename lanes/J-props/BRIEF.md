# Lane J: Christmas props, life and rare events (NEW lane, round 2)
Owns: `src/props/**`, `public/textures/props/`. Read lanes/coord.md and lanes/ROUND2.md first.
Research: `research/lane-11-christmas-details.md` (main), `lane-15-micro-motion.md`, `lane-06-environment.md`.
Lane H is building in parallel: `public/models/{train,snowman,sleigh,lantern_star,grotto}.glb` (may be missing while you work:
`loadGLB` returns null; ship a good procedural fallback for each and switch to the GLB when present).
- Toy train looping on its track around the tree base (outside the gifts), steam puffs, gentle chuff timing, it slows and
  toots when tapped (emit `sound:sfx` 'train').
- Snowman near the tree (left front), scarf sways with uWind.
- Path of Vietnamese paper star lanterns (đèn ông sao) on bamboo poles from the camera side toward the cabin, warm glow,
  gentle swing; a small nativity grotto (hang đá) with warm light at the clearing edge (Vietnamese Christmas, research lane 11).
- Rare events: Santa's sleigh silhouette crossing the moon once every ~90 s after reveal; a shooting star every ~45-70 s.
- A wooden sign or mailbox "Gửi Em" with a heart near the path (text from ctx.config.herName).
Budget: ≤ 120k tris tier 2, ≤ 60k tier 1, ≤ 18 calls. Text Vietnamese without `·` / `—`.

## Art direction (read lanes/ART-DIRECTION.md, it overrides realism)
Everything enchanted: lanterns glow strongly, the train puffs sparkling steam, the snowman's scarf has a faint glow,
the grotto light is warm and magical, sleigh crossing the moon leaves a trail of golden sparkles.
