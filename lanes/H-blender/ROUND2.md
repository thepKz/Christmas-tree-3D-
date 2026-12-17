# Lane H round 2: more hero assets (same pipeline, each GLB ≤ 1.5 MB, write sizes/tris in public/models/README.md)
1. `public/models/train.glb`: a toy steam train (engine + 2 wagons, red/gold/black enamel, gold trim, tiny wheels and rods)
   and a separate circular track object `track` of radius 1.15 m (fits around the tree base, outside the gifts). ≤ 25k tris.
   Name the engine `engine`, wagons `wagon_1`, `wagon_2`; origin at each vehicle's bottom centre facing +X.
2. `public/models/snowman.glb`: charming snowman with knitted scarf (burgundy), top hat, carrot nose, coal buttons, stick arms. ≤ 12k tris.
3. `public/models/sleigh.glb`: Santa's sleigh with 4 reindeer as a dark silhouette-friendly model (for crossing the moon). ≤ 8k tris.
4. `public/models/lantern_star.glb`: a Vietnamese paper star lantern (đèn ông sao), 5-point, red paper with gold trim and a
   candle glow material named `star_glow`, on a bamboo stick. ≤ 3k tris.
5. `public/models/grotto.glb`: a small nativity grotto (hang đá) made of rock/paper-rock with a warm light inside and a star on
   top, stylised, no detailed human figures (simple silhouettes are fine). ≤ 15k tris.
Render previews like round 1 and look at them.

## Art direction addendum (read lanes/ART-DIRECTION.md)
6. Keep geometry detailed; give materials names so the web side can add glow (e.g. `*_glow`, `*_emissive`).
