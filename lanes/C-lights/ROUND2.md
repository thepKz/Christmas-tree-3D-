# Lane C round 2
Coordinator already cut your bulb triangles (commit 618491e "lights: cut bulb triangles"): keep that.
1. [p1] Chain reaction: on `tree:touch`, a golden ripple travels along the garland outward from `point` (distance along the
   garland + 3D distance), brightening bulbs by ~2x then settling, 1.2 s.
2. [p1] `sound:beat`: subtle breathing on the beat (5-10% brightness), a gentle chase every 4 bars along the garland; never disco.
3. [p2] Warm light pool: the tree should throw warm light onto the snow around it (cheap: a projected radial decal / light pool
   mesh on the ground with additive warm falloff, or a PointLight with no shadows at the trunk). Today the ground near the tree
   looks grey (r1-wide). Coordinate by owning only `src/lights/**`: put the pool mesh in your module.
4. [p2] Post: check the grade on r1-wide: the scene is a bit washed-out blue-grey. Deepen blacks slightly, keep snow white,
   warm highlights; aim for "film still" contrast.
Budget: lights ≤ 200k tris at tier 2, ≤ 6 calls.

## Art direction addendum (read lanes/ART-DIRECTION.md, it overrides realism) — you own the LOOK
5. [p1] Post: much more contrast (deep blacks, luminous subject), stronger layered bloom (tight core + wide haze, threshold
   lower so emissives and sparkles glow, intensity up), star-glint / anamorphic streaks on the brightest points (tier 2; a
   cheaper version on tier 1), light halation, dreamy grade (teal-violet shadows, gold/rose highlights), soft glow vignette.
   Provide `?look=0` URL param to compare with the old grade. Report the GPU ms per tier from the timer (`?debug=perf`
   overlay shows gpu ms; estimate in code if you cannot run a browser).
6. [p1] Lights: bigger soft halos per bulb, a few light ribbons spiralling around the tree (luminous thin strips with flowing
   gradient), more micro-lights; everything breathes.
