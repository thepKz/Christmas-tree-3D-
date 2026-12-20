# Round 13, lane G: cinematic moments (Santa + reindeer pass, tree reveal with cut shots)

User (20/12): Santa and the reindeer pass "rất kỳ và không có hiệu ứng gì"; the tree needs real cinematography: "phải có cắt scene, các khung hình thì phải có những thẳng cảnh, camera phải đi chậm cảnh với cây thông Noel để khoe hình".

## 1. Tree reveal sequence (when the village first opens and at the finale)
A shot list of 5–7 shots, each 2.5–4 s, hard cuts or quick dissolves, letterbox 2.35:1 bars, skippable:
1. Wide establishing: village at dusk, slow dolly in.
2. Low angle slow crane up the trunk, ornaments passing in foreground (shallow focus).
3. Macro on a glass bauble reflecting lights, rack focus to the couple.
4. Orbit 90° around the tree at mid height, lights twinkling on beat.
5. Star at the top: tilt up, star ignites with bloom flare and sparkles.
6. Pull back to the couple in front of the tree.
Use eased camera paths (Catmull-Rom splines), constant slow speeds, no jerk. Music swell sync.

## 2. Santa sleigh + reindeer flight
Arrival from the sky: sleigh bells, trail of golden sparkles behind the sleigh and hooves, reindeer legs galloping cycle (not static), Rudolph nose glow, swoop with banking, landing puff of snow, then gift drop. Shots: follow cam alongside, then low-angle as it passes over the moon (moon is now dim, keep it so). Departure: climb, trail fading into stars.

Performance budget: sparkles one InstancedMesh/Points; works on low tier (fewer particles). Proof: frame strip of each shot at 844x390 + short MP4/GIF if possible, tests green.

## 3. "Tôi nên làm gì?" (user, 20/12)
The player does not know the next step. Add a clear objective system like action games: one current objective line at top-left ("Treo 5 quả châu lên cây · 2/5"), a world marker (diamond + distance) on the target, a soft trail on the ground, and a short toast when a step completes, leading to the next. Steps follow the 5-act story (G12). Never more than one objective at a time; hide during cinematics.
