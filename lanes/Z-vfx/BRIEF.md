# Lane Z: movement animation feel + magical VFX
Read research/lane-19-magic-movement-vfx.md (when present), lanes/ART-DIRECTION.md, lane K's src/character/** (do not
edit K's files; expose effects through events and a small hook K/W can call; write the hook as a patch for review).
Own: src/vfx/**, public/textures/vfx/**, lanes/Z-vfx/**.
Effects: footstep snow puffs + footprints that fade, sparkle trail when running (gold, rose, teal motes), jump launch
burst + landing ring of snow + light, glide trail when wings are open ('wings:open'), camera feel (slight FOV kick when
sprinting, gentle shake on hard landing, smooth lag), emote VFX (wave: little stars; hug: hearts), interaction pulse on
glowing doors and memory frames. GPU particles, instanced, tier-scaled (tier 0 minimal). Proof: screenshots / short frame
sequences at 844x390 with ?debug=perf numbers.
