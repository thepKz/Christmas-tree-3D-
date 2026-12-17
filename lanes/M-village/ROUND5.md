# Round 5, lane M: prove entering houses works and looks warm
Your round-4 code is merged with lane L's interiors (public/models/village/interior_0{1,4,7}.glb). Nobody has seen it run.
Run ONE headless Chromium (playwright) at 844x390 and 1366x768: walk to each glowing door (teleport ctx.player near it via
?debug), interact, screenshot inside (look around 3 angles), exit, screenshot. Fix what looks wrong: lighting too dark or
blown out, scale vs character (1.6-1.75 m), colliders, camera clipping walls inside (third-person camera must pull in
or go first-person-ish when walls are close), fire/photo frames, exit reliability. Perf inside each interior.
Shots in lanes/M-village/shots/. Use the new HUD zones (lanes/MOBILE.md) for the door prompt (bottom-right arc).
