# Round 10, lane PF: 30 fps floor while walking (user 18/12: "tăng fps lên tầm 30")

Target: a steady 30 fps or better on a mid-range phone while walking the village, not only on desktop.
Measure on the current main with ?debug=perf at 667x375 landscape, Chrome CPU throttle 4x (and 6x as the low-end tier), three runs:
1. walk a loop around the square past the tree, the market and Santa;
2. stand in front of the tree with both characters on screen;
3. a close-up of the characters (hair shader, face).
Record p50/p95 frame time, fps, long frames > 50 ms, draw calls, triangles and GPU time where available, before and after.

Pass when: p50 >= 30 fps and p95 frame <= 50 ms in all three runs at 4x; 6x runs at >= 24 fps without visible breakage.
Find the cost first (CPU vs GPU; draw calls, shadows, post-processing bloom/DOF, particles/snow, hair shader passes, outline hulls, lights, physics/spring bones, villagers) and fix the root: instancing/merging, LOD and culling, shadow map size and caster count, pixel ratio cap and dynamic resolution, cheaper post chain on the low tier, spring-bone budget, villager animation LOD. Keep the look in close-ups; the low tier may simplify what is far away.
Do not touch the character GLBs, the hair geometry, or the face (lanes S, K and T own them). The K17 hair shader may land later: leave a cost switch for it.
Proof: before/after table with those numbers, screenshots before/after at the same spots, typecheck + node --test + vite build green, result10.md, commit. Do not ask questions.
