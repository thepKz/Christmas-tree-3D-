# Lane A: the tree itself (hero object)
Owns: `src/tree/**` EXCEPT `src/tree/profile.ts` (read-only shared shape), `public/textures/tree/`.
Research: `research/lane-02-tree-geometry.md` (main), `lane-08-mobile-perf.md`, `lane-04-lighting-post.md` (needle lighting).

Goal: a lush, photoreal **Nordmann fir / blue spruce** that makes people say "is that real?". NOT a cone. Must follow
`radiusAt(y)` silhouette from profile.ts (outer branch tips touch that radius; nothing pokes far beyond it).
Required detail:
- Real trunk with bark texture (generate bark albedo via astra-local), root flare, slight lean/twist.
- Branch whorls: tiered, each branch a curved, drooping tube that tapers, with secondary and tertiary twigs.
- Needles: instanced needle clusters / needle cards (generated needle-cluster alpha textures via astra-local, transparent bg)
  plus real tapered needle geometry near silhouette edges. Alpha-to-coverage or alphaTest + dithering, no sorting issues.
- Shading: two-tone needles (darker underside, lighter silvery-blue tips), fake translucency (wrap lighting / backlight
  term toward the moon and toward the fairy lights), per-instance colour variation, ambient occlusion darker toward the trunk.
- Leave openings within `MEMORY_CLEAR_RADIUS` of every `memorySlots(6..12)` slot so photo frames nestle inside.
- Light snow dusting on top surfaces of branches (normal.y-based mask) and a few snow clumps.
- Wind sway in the vertex shader from `ctx.uniforms.uWind` + `uTime` (tips move more than base).
- Use `ctx.envMap`, MeshStandardMaterial + onBeforeCompile (keep PBR).
Budgets: draw calls ≤ 10. Triangles: tier0 ≤ 45k, tier1 ≤ 90k, tier2 ≤ 220k. Build geometry once at startup in < 250 ms on
desktop (measure with performance.now and report); use a seeded RNG so the tree is identical every load.
Also export from `src/tree/index.ts` nothing new (keep `createTree`).
