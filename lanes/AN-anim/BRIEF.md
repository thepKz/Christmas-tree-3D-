# Lane AN: film-quality anime acting for the couple (Blender + three.js)

User (17/12 23:20): "Thiết kế kĩ model nhân vật bằng mọi giá phải sao cho chuẩn anime, như phim ... động tác ôm hôn
hay động tác quay lưng ... tối ưu như genshin". Read lanes/CHARACTER-LOOK.md, lanes/review/ref-her.jpg, ref-him.jpg,
the current rig (public/characters/*/skeleton.json, src/character/rig.ts, animation.ts, moments.ts,
src/social/motion.ts) and the S/T/K result files.

Goal: the couple's motion looks like a hand-keyed anime film, not a game prototype.
1. Locomotion set authored in Blender on the existing rigs (both 1.80/1.70 bodies): idle (2 variants), walk, jog,
   run, sprint, start/stop (foot plant, weight shift), turn-in-place 90° and 180° ("quay lưng"), pivot turn while
   running, jump (anticipation, air, land soft/hard), stairs/slope lean. Root-motion-aware, feet locked (no sliding):
   measure foot slip < 2 cm per step.
2. Couple acting clips with contact: hug (approach, arms wrap at correct heights for 1.80/1.70, her head on his
   shoulder, sway), cheek kiss (he leans, she rises on toes, eyes close via T5 acting), forehead kiss, hold hands
   (hands meet via two-bone IK at runtime, swing in sync while walking), back hug (he hugs her from behind), turn
   around to face the partner then smile, lift-and-spin. Runtime: two-bone IK for hands and feet, look-at for head and
   eyes, alignment so the pair meets at the exact distance and facing; no clipping through coats/hair (check with
   capsules on chest/head/arms).
3. Blending: 0.15-0.3 s crossfades, additive breathing/lean, upper-body layer so waving works while walking.
4. Budget like Genshin-class mobile: per character ≤ 60 bones skinned, ≤ 4 influences, clips compressed (keyframe
   reduction + quantization), total clip data ≤ 1.5 MB, no per-frame allocations.
Proof: Blender playblasts (contact sheets of each clip at 8 frames), in-game 667x375 sequences of hug, kiss,
turn-around, hand-holding walk, foot-slip and clipping measurements, node --test green.
