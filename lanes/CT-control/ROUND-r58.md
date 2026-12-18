# Lane CT, round r58: camera, joystick, guide markers on a real phone
Read lanes/r58-PHONE-ISSUES.md and open every image in lanes/review/r58/. Own P1-C, P1-D, P2-F:
1. Third-person camera like top anime action games: fixed comfortable distance (about 3.2-4.5 m
   walking), pitch clamped to [-10, 35] deg, smooth damping, never inside the player/partner (min
   distance ~1.6 m, push out), never inside geometry (sphere-cast + collision layers incl. reindeer,
   sleigh, props, NPCs, rocks), never top-down or worm's-eye unless the user drags there.
   Auto-recenter behind the player only when moving and the user is not dragging.
2. Joystick: anchored zone bottom-left; the floating ring must stay inside that zone, never drift
   to mid-screen; right half is camera drag only.
3. Guide footprints (src/story/footprints.ts): flat on the ground, small (~25 cm), a few metres ahead,
   fade out within 2.5 m of camera and player, never between camera and player, never in the air.
4. Spawn: no NPC between camera and player at start; NPCs keep out of the camera corridor.
Test on 844x390 and 932x430 touch emulation with a scripted 60 s walk like the user's (around the
plaza, past Santa/reindeer, houses). Proof: frame strip before/after at the same seconds, plus an
automated check: camera-to-player distance and occlusion per frame (0 frames inside geometry,
0 frames closer than 1.4 m). All gates. result-r58.md, commit. Do not edit src/character/vrm/*.
