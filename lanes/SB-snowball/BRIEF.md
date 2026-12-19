# Lane SB: snowball fight (user 19/12: "Muốn đánh nhau thì sao?") - cute, Christmas, no violence/blood
Build a light action combat mode in the village square that works on phone landscape and desktop:
- Controls: right-side buttons "Ném" (tap = quick throw, hold = charged arc with aim line), "Né" (dodge roll with i-frames 0.25 s), "Nặn tuyết" (reload, 3 balls max, shown as icons). Desktop: left mouse / F throw, Shift+Space dodge, R reload. Auto-aim assist to nearest target in a 25-degree cone.
- Physics: ballistic arc, splash VFX (GPU particles + decal) on hit, snow puff on miss, hit reaction animation, character gets snowy overlay that fades.
- Opponents: Anh (AI with simple behaviour tree: take cover behind snow forts, strafe, throw with lead, taunt lines), kids NPC team optional; online partner mode via existing net/social layer if simple, else note it.
- Arena: 2 snow forts, a few cover piles, scoreboard first to 5 hits, round end hug/laugh animation, rematch.
- Juice: hit stop 40 ms, small camera shake, combo text "Trúng rồi!", sound effects (generate or reuse), score UI matching the game's ornate HUD style (lanes/U-ui-art).
- Performance: pooled balls, no allocations per frame, < 2 draws added per ball group (instanced).
Integration: new folder src/combat/, one entry hook from the square (interact prompt "Chơi ném tuyết" near the snow forts) and an exported start function for lane G's story act 3. Do not edit camera/input internals; add your own action buttons layer.
Proof: screenshots and a short frame strip at 844x390, AI vs player scripted match result, tests for hit detection and scoring, gates typecheck, node --test, vite build. Write lanes/SB-snowball/result.md.
