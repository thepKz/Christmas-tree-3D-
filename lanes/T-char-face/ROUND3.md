# Round 3, lane T: faces to the user's new look target
Read lanes/CHARACTER-LOOK.md and look at lanes/review/ref-her.jpg, ref-him.jpg (user's references, 2026-12-17).
Lane S is rebuilding HAIR to the same target in parallel (long straight black + bangs for her, messy black for him);
you own the faces only (tools/blender/characters/face/**, face GLBs, face_sdf, eye textures).
- Her: dark grey-black eyes with wet highlight, heavier upper lash line, slightly droopy outer corners, beauty mark
  under one eye, smaller soft nose shadow, natural lips, light blush under the eyes (reduce the round cartoon blush).
- Him: grey almond eyes with dark rims, heavy upper lid line, thin straight brows, sharper V jaw, slender neck,
  tiny nose line, neutral mouth.
- Semi-realistic refined anime proportions (less chibi), skin palette per the spec. Keep shape keys / eye_over contract.
Proof: ours vs reference side by side, 0° and 30°, plus 3 light angles; re-export; node --test green.
