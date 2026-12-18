# Round 17, lane S: premium anime hair from research lane 24 (coordinator, 18/12 13:30)

User: "tóc phải tốt nhất xịn nhất" (hair must be the best, top-tier). Current in-game state: lanes/review/r49-faces-ingame.jpg (faces now accepted direction; hair is the weakest part).
Read and follow: research/lane-24-top-tier-anime-hair-realtime.md (copied to lanes/ in your worktree). Use its Part II recipe literally: §3 shape language, §4 Blender 5.1 procedural modelling (cross-section profiles, taper tables), §5 her exact recipe, §6 / "Character recipe B" his exact recipe, §7 UV layout + custom normals, outline normal field, LOD architecture.
Also match the painted targets lanes/T-char-face/target/her.webp, him.webp (hair shape, parting, bangs gaps, face-framing locks).

## What is still wrong (r49)
- Her: side locks are thick rubbery tubes with blunt flat ends; bangs read as a solid black visor; no wisps; hair does not frame the face the way the target does (soft locks along the cheeks, see-through bangs with 3-5 gaps).
- Him: hair is a blocky helmet with flat slabs; the target has a soft side part, swept textured fringe, tapered sides and nape, separated tips.

## Must
- Recipe numbers from lane 24 (lock counts, widths, thickness, taper), UV v root→tip contract with K, custom normals for clean toon shading, outline normals.
- Beret still sits on her hair; no clipping in idle/walk/run/jump/hug/kiss; physics budget kept.
- Proof: in-game close-ups 755x889 front/30/60/90/back for both vs target (3 columns: TARGET | r49 | S17), silhouette, motion strip, models:refit, typecheck, node --test green. Report result17.md. Do not ask questions.
