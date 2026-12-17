# Lane E: snow, magic dust, heart finale
Owns: `src/particles/**`, `public/textures/particles/`.
Research: `research/lane-05-particles-snow.md` (main), `lane-07-gift-ux.md` (finale).

- Falling snow, vertex-shader animated (no CPU per particle): 3 depth layers, real snowflake shapes (generate a sheet of
  6-10 crystal flakes via astra-local on transparent bg, pack into an atlas), big soft bokeh flakes near camera,
  wind drift from `uWind`, flakes catch warm light near the tree. Counts tier0 2k, tier1 5k, tier2 12k.
- Golden magic dust drifting up around the tree after reveal (`uReveal`), and a sparkle trail following the pointer/finger
  (raycast to a plane through the tree).
- Finale: listen `ctx.on('finale:heart', ({name}) => ...)`: dust lifts from the tree, spirals, forms a beating rose-gold 3D heart,
  then morphs into `name` written in luminous particles (sample text from a 2D canvas), holds, then gently dissolves.
  Expose nothing else; all driven by the bus event.
- Optional: heart-shaped burst when `ornament:tap` fires.
Budgets: draw calls ≤ 6, GPU ≤ 1.5 ms tier1.
