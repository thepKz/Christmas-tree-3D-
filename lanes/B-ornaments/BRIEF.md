# Lane B: ornaments on the tree + star topper
Owns: `src/ornaments/**`, `public/textures/ornaments/`.
Research: `research/lane-03-ornaments.md` (main), `lane-10-awwwards-art.md` (premium details 8, 13), `lane-09-interaction-audio.md` (tap).

Goal: jewellery-grade ornaments. Each type modelled for real, not spheres:
- Mercury-glass baubles (silvered inside: metal 1, low roughness) in champagne, burgundy, ivory, deep green; some with
  painted/etched patterns (generate seamless pattern textures and glitter bands with astra-local), gold metal cap with
  crimped edge + wire hook + thin hanging thread to the branch.
- Shapes: round, teardrop, finial/onion, ribbed, a few glass icicles, pine cones (lathe + scales), small felt hearts with
  stitching, candy canes (twisted stripe), tiny bells.
- Velvet burgundy bows on the tree (sheen material, real folded loops + tails), and 2-3 satin ribbon cascades.
- Star topper: a faceted 3D star (extruded, bevelled, gold + inner glow emissive > 1), with fine filigree, slow shimmer.
- Placement: `ornamentSlots(n)` from profile.ts, skip slots within MEMORY_CLEAR_RADIUS of `memorySlots(6)`. Ornaments hang
  (pivot at hook), gentle sway with `uWind`; on tap they swing `θ=A*exp(-3t)*sin(9t)` around the hook and emit
  `ctx.emit('ornament:tap', {object, pitch})` with one of 5 pentatonic pitches. Push hit targets into `ctx.interactive`.
- Use `ctx.envMap` for reflections (it may be null at first: read it when building materials; environment runs first).
- Glitter: sparkle flakes in shader (view-dependent hash, HDR > 1 tiny sparkles so bloom catches them).
Counts: tier0 60, tier1 110, tier2 180 ornaments. Budgets: draw calls ≤ 14 (instance per material/shape),
triangles tier0 ≤ 40k, tier1 ≤ 80k, tier2 ≤ 160k.
