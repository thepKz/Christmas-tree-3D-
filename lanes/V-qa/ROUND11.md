# Round 11, lane V: release acceptance on main f2a65ee (VRoid characters + PF12)
Since your last pass: VRoid characters replaced the Blender ones (W4-W6: colour, shading,
beret/clip/scarves, wardrobe on VRM), PF11-12 perf work (distance views, HUD invalidation trims,
program warm-up). Lane W is fixing couple actions on VRM right now (do not report hug/kiss poses,
W owns them; report anything else).

Run the full journey on a production build (vite build + preview), one browser at a time:
first visit (envelope, letter, password, enter village) and return visit ("Chào mừng trở lại"),
at 667x375, 844x390, 932x430 landscape, portrait rotate prompt, 1366x768 and 1920x1080 desktop.
Cover: walk/run/jump/glide, enter houses and come out, Santa visit, sleigh, bauble game, wardrobe,
chat, two-player sync (two contexts), memories, sound start, offline reload (service worker),
slow 3G first load, WebGL context loss.
Each defect: screenshot with the spot marked, size, steps, suspected file:line, severity, owner lane.
Fix small, clearly-owned UI/text bugs yourself if <= 30 lines and not in src/character/vrm/*;
list everything else. All gates after any fix. result11.md, commit. No questions.
