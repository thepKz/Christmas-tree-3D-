# Round 2, lane Y: Santa must be found, seen and loved IN the game (not merged yet)
Your Blender work is excellent (lanes/review/r5-x-y.jpg). Coordinator could not find Santa in the game:
home (-15.85, 0, 9.94) seems to be outside the walkable plaza; teleporting the player near it puts the camera inside
pine foliage / terrain (lanes/review/issue-santa-spot-pine.jpg, issue-santa-spot-terrain.jpg, 1024x576).
1. Wire `createSanta` into src/main.ts factories yourself this round (after createCharacter) and rebase on main.
2. Place Santa + sleigh + reindeer on a clearly visible, walkable spot of the market street (check lane M's village
   layout + ctx.world colliders + lane L's market stalls), facing the plaza, visible from the default walk camera within
   ~10 s of walking, with a glowing path cue (lantern line / sparkle) leading there; colliders so players cannot walk
   through the sleigh/deer; never inside trees.
3. You MAY run ONE headless Chromium (playwright) at 844x390 and 1366x768: walk the player there with real input
   (keyboard/joystick, not teleport), screenshots: approach, Santa waving, giving the gift (present in hands), the finale
   sleigh flight around the tree and across the moon. Console must stay clean.
4. Phone budget: load santa/deer/sleigh lazily when the player first enters walk mode (not during the intro), LOD1 on
   tiers 0-1; report download bytes per tier.
