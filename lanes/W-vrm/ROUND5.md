# Round 5, lane W: VRoid characters, from "correct" to "beautiful"
W4 is merged (main 6788f65). Colours are right now. Coordinator review of lanes/W-vrm/r4/*-close.webp:

1. Faces are FLAT: almost no shade on the face/neck, so skin reads like paper. Restore a soft anime
   two-tone: a warm peach shade (not grey) under the jaw, neck under the chin, under the bangs and
   on the side away from the key light. Cheek blush as a soft horizontal band (her stronger, him faint).
2. Clothes look like plastic: hoodie and coat have no fabric folds or shading depth. Use the shade
   texture / shadeToony / shading shift so folds and the underside of arms read. Keep it anime (2-3 tones).
3. Hair: keep the strand highlights, add a faint cool rim on the side facing the moon so black hair
   separates from the dark sky.
4. Eyes must stay bright and readable at play distance (667x375).

Do not change .vrm geometry or textures by hand unless a texture tweak is the only way; if you add
texture, keep sizes and the 2-draw / <=24998 tri budget (src/character/vrm/index.ts budget check).
Do not touch src/perf/* or village LOD files (lane PF owns them this round).

Proof: same harness as W4. Before/after sheets moon/lamp/fire, close-up and play, plus RGB at
cheek, jaw shade, coat fold. All gates: tsc, full node --test, vite build. Write result5.md, commit.
No questions: do it, then report in result5.md.
