# Round 4, lane A: scale the whole tree to the village (you own every tree-attached module this round)
Evidence: `lanes/review/r3-village.jpg`, `lanes/review/r3-walk-front.jpg`: the tree (4.2 m) is smaller than the houses and
barely taller than the characters (1.7 m). lanes/ROUND3.md asked for TREE_HEIGHT 8.4, BASE_RADIUS 3.2, TRUNK_HEIGHT 0.8.
This round you may edit: src/tree/profile.ts (coordinator hands it to you), src/tree/**, src/ornaments/**, src/lights/**,
src/memories/**, src/props/** (train track, gifts, snowman placement), src/particles/** (sparks around the tree),
src/story/camera.ts (framing numbers only). Not: src/village (lane M finished; if the plaza ring must change, do it in
src/village/layout.ts minimally and say so), src/character, src/sky, src/net, src/social, src/mobile.
1. Set the profile constants; then fix every absolute size so proportions match the round-2 look at the new scale
   (ornament radii, bulb sizes, garland thickness, memory frame size, star topper, gift boxes, train track radius so it still
   circles the trunk with clearance, snowman/grotto/signs not inside the canopy). Keep tris/draw-call budgets.
2. The tree must be the hero of the plaza: ~2x the eave height of the nearest houses, readable from every street.
3. Story camera: intro/reveal/explore framing so the tree still fills 75-85 % of frame height (desktop and 844x390 landscape).
4. Collider: register the trunk + lower canopy as a circle collider so characters walk around the skirt, not into it.
Proof: screenshots before/after from the same 3 viewpoints (explore view, walk view at (0,0,7) looking at the tree,
from the east street ~25 m away), perf numbers, tsc/check-dau/build.
