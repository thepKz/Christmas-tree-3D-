# Round 14, lane K: anime hair shading (user rejected current hair, 18/12)

User: "tóc tai kì vãi ò". Evidence: lanes/review/r44-hair-her-now.jpg, r44-hair-him-now.jpg, r44-user-hair-complaint.webp.
Lane S rebuilds the hair geometry in parallel (lanes/S-char-body/ROUND15.md). You own the hair SHADER only (src/character/*). Do not touch the GLBs.

## Problems you own
- Hair renders as near pure black: shape and lock separation vanish; no highlight band, no rim.

## Target (high-end anime game hair, original look; research lanes/RESEARCH-faces-hair.md Part IV)
- Two/three-tone ramp: lit ~#3a3848, mid ~#24222f, shadow ~#15141c (blue-violet ink, never #000). His hair keeps the violet sheen from CHARACTER-LOOK.md.
- Angel-ring highlight: a broken, wavy band across the crown driven by UV v and view/light, with per-lock offset from vertex color R so it is not one ruler-straight stripe.
- Rim light from the moon/lamp side, thin and soft.
- Slightly lighter, softer tips (v near 1), anti-aliased alpha-to-coverage or dither only at the very tips.
- Outline: inverted hull or existing outline, width × vertex color B, colour dark warm brown, thinner than on the body.
- Hair casts a soft shadow band on the forehead under the bangs (existing face SDF/shadow path).
- Works on the CURRENT hair too (fallback when UV/vertex colours are missing) so you are not blocked by lane S.

## Contract with lane S (exact)
UV0: v 0 root → 1 tip; u across. Vertex color R lock id, G face-framing flag, B outline width.

## Proof
- In-game browser close-ups (wheel fully in, 755x889) and 667x375 follow camera, both characters, under moon/lamp/fire/dawn: NOW vs NEW sheet lanes/review/r45-hairshade-*.jpg.
- No fps regression with ?debug=perf (report frame ms before/after).
- npm run typecheck, node --test all green. Report in result14.md. Do not ask questions.
