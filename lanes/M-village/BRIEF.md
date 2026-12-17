# Lane M: lay out and bring the village to life
Owns: `src/village/**`, `public/textures/village/`. Module `createVillage(ctx)` in src/village/index.ts (coordinator wires it).
Read lanes/ROUND3.md (layout), lanes/ART-DIRECTION.md, research/lane-11-christmas-details.md, lane-15-micro-motion.md.
- Terrain: own `ctx.world.groundHeight` (gentle slopes outside the plaza, flat plaza), snow with paths/streets (packed snow,
  cobbles showing through), footprints, snowbanks along streets.
- Place lane L's assets from `public/models/village/*.glb` via `loadGLB` (they may not exist yet while you work: build clean
  procedural placeholder houses with the same footprints so everything works; switch to GLB automatically when present).
  Instance repeated objects. Register colliders for every building, stall, wall, lamp post, bench, the tree trunk.
- Life: windows glowing warm with occasional silhouettes, string lights along eaves and garlands zig-zagging across streets,
  wreaths, chimney smoke, steam from the mulled wine stall, a few lanterns, an ice pond with reflections and two skater
  silhouettes gliding, simple villager silhouettes/NPC couples walking slow loops (cheap, low-poly, toon).
- Performance: this is the biggest scene part: LOD + distance culling (houses beyond 45 m use simplified material), merged
  static geometry, ≤ 40 draw calls, tier2 ≤ 450k tris, tier1 ≤ 200k tris; mobile tier 0 may show only the inner ring.
