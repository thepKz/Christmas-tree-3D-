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
