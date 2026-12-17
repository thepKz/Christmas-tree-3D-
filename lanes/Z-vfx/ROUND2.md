# Round 2, lane Z: VFX you can see on a phone (proof in the real game)
Your round 1 is wired (factory + step/hug cues). Door cue was skipped (doors.ts changed by M): re-add it against
current src/village/doors.ts via the bus, not by editing M's file if a bus event exists ('world:enter'/'world:exit').
Then make the effects read at 667x375: footprints and snow puffs while walking, sparkle trail while running, landing
ring on jump, wing glide trail (lane X wings, glide state), hug hearts, door threshold shimmer, Santa gift burst.
Budget: ≤ 6 draw calls total for all VFX, no per-frame allocations, respects quality tier.
Proof: ONE headless Chromium, 667x375 frame sequences (6 frames per effect) + perf overlay numbers before/after.
