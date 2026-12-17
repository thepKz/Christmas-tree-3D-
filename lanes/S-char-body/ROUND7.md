# Round 7, lane S: adult proportions 1.80 / 1.70 (user hard requirement)
Read lanes/CHARACTER-LOOK.md (section Proportions). Your round-6 black hair is approved in direction; it is held only
because the body change broke lane X's wardrobe cuts (src/wardrobe/wardrobe.test.mjs:86 "Rebake ... indices").
1. Rebuild both bodies to adult proportions: him 1.80 m, her 1.70 m, ~7.5 heads; keep the skeleton contract
   (bone names) and all animation clips retargeted (Idle_01, Walk, Run_Forward, Jump, Wave, Hug, ...).
2. Lane T (running) is reshaping the FACES to the references at the same time: merge lane/t-char-face when it has new
   commits; head scale must follow the new 7.5-head body.
3. Re-run lane X's tools/blender/wardrobe/couture.py + pack so every outfit is rebaked for the new body index counts,
   and the wings/accessories re-fitted. node --test fully green (wardrobe + vrm + character tests).
4. Proof: height chart with a 1 m ruler, front/side full body vs references, in-game 667x375 walk shot.
