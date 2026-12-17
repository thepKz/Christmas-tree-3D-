# Round 9, lane T: beauty at play distance and in motion (main round 50: T8 faces, S13/S14 hair, K13 shading)
Judge only what the players see: in-game 667x375 at the default follow camera and at the close-up/selfie camera,
under moon, lamp, fire and dawn (D8). Compare against lanes/CHARACTER-LOOK.md "Direction update" and
lanes/RESEARCH-faces-hair.md sections 4-7. Improve whatever still reads plain or doll-like:
- eyes: iris size and wet highlight readable at follow distance, lash line weight, double-eyelid crease, aegyo-sal
  highlight; her eye tail lift; his hooded lids;
- lips and nose: lip gloss highlight and gradient visible in game, nose tip highlight, soft nose-side shadow;
- life: natural blink timing (2-6 s random, 120-180 ms), small eye saccades toward the partner/camera, soft smile
  when the partner is near, blush intensifies during hug/kiss (blendshape + makeup layer), no dead stare.
Keep budgets, rig, blendshape names, eye-over-hair layering; run npm run models:refit after export.
Proof: in-game sheets before/after (follow + close-up, 4 lights), a 6-frame blink/saccade strip, node --test green.
