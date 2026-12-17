# Lane C: fairy lights + post-processing look
Owns: `src/lights/**`, `src/render/post.ts`, `public/textures/lights/`.
Research: `research/lane-04-lighting-post.md` (main), `lane-10-awwwards-art.md` (detail 5 sequential illumination).

Goal: thousands of warm fairy lights that make the tree glow like a movie, plus the cinematic grade.
- Real bulbs: modelled tiny bulbs (glass envelope + socket), instanced, on a thin dark-green wire following
  `garlandPoint(s)` (tube geometry), plus a second garland of tiny "seed" micro-lights scattered on branch tips.
  Counts: tier0 600, tier1 1400, tier2 3000.
- Colour: champagne warm white (2700K), a few gold, rare soft burgundy; HDR emissive 4..12 with per-bulb seeded twinkle
  (slow breathing, not disco). Sequential reveal: store normalised garland distance; brightness = smoothstep(d, d+0.06, uReveal)
  so lights switch on from the bottom spiralling up to the star in 2.4 s.
- Fake light on needles: a few (≤ 4 on mobile, ≤ 8 desktop) PointLights tracking the garland's density centroid, warm,
  no shadows; plus an emissive glow halo sprite per bulb only on tier 2 if affordable.
- Post (`src/render/post.ts`): keep pmndrs postprocessing. Tune mipmap bloom for soft dreamy halos (not radioactive),
  AgX tone mapping, subtle colour grade (cool shadows/warm highlights, can use a generated LUT or custom effect), vignette,
  fine film grain, slight chromatic aberration at edges on tier 2, bokeh DOF only tier 2 (focus on tree) and only if
  ≤ 2 ms. Export the Post interface unchanged.
Budgets: lights draw calls ≤ 5. Post GPU cost: tier0 ≤ 3 ms, tier1 ≤ 4 ms (estimate by pass count/resolution, report).
