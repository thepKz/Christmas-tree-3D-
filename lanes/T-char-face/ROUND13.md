# Round 13, lane T (+ body/hair/coat for HIM): male look is wrong (user 19/12: "ngoại hình nhân vật nam có vấn đề")
Evidence: lanes/review/r64-him-vs-ref.jpg (left = user's look target lanes/review/ref-him.jpg, right = current in game). Also read lanes/CHARACTER-LOOK.md (him 1.80 m).
Wrong, fix all (source: assets-src/vroid/him.vrm + the build scripts in tools/vrm or tools/blender/characters; output public/characters):
1. Head too small vs shoulders, shoulders and coat far too wide and boxy. Target 7.3 heads tall, shoulder width ~2.0 head widths, slim idol build. Coat: tailored camel wool coat with collar lapels, slight waist, sleeves tapered, visible fabric thickness, no box silhouette.
2. Hair: currently short helmet. Target = ref: messy layered fluffy black hair with volume on crown, long fringe that falls between and over the eyes, wispy separated strands at sides and nape, ears partly covered. Use hair cards / VRoid hair groups with spring bones (no clipping into scarf). Angel-ring highlight subtle, blue-grey.
3. Face: too round and wide. Target V-shaped jaw, narrower cheeks, slightly longer face, calm half-lidded grey eyes as in ref, thin straight brows partly behind fringe, small nose with a line, small mouth. Neck visible and slimmer (scarf lower/looser).
4. Skin: pale neutral (ref), not orange-pink.
Proof: same 3-column sheet (ref / before / after) at front, 3/4 and walking distance in the real game build, plus a full-body turnaround; result13.md lists measured head-height ratio and shoulder/head ratio. Gates: typecheck, node --test, vite build. Do not change HER.
