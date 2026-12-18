# Round 6, lane W: VRoid pair, signature accessories + wardrobe on VRM
W5 merged (main fed4f5b). Faces, fabric and hair now read well. Next, character identity and play:

1. Signature accessories from lanes/CHARACTER-LOOK.md, attached to VRM bones (head / neck), as small
   separate meshes in the same draw-call budget where possible (merge into one extra draw max per rig):
   - Công Túa: pink polka-dot hair clip on the side of the bangs, red wool beret, cream knit scarf.
   - Anh: dark grey knit scarf.
   Make them in Blender (tools/blender, headless) with clean toon-friendly shapes and MToon-like
   material, or procedurally in Three.js if simpler; they must sit on the hair/neck without clipping
   during walk, run, jump, hug, kiss-cheek (spring bones on scarf tails optional).
2. Wardrobe (src/wardrobe) with VRM characters: check every outfit/wing/accessory/colour option.
   Whatever was built for the Blender rig and cannot apply to VRM must either be ported (wings,
   accessories, colour tint of hoodie/coat via MToon colour) or hidden for VRM, never broken.
   Sync to the other player must still work.
Budget: <=24998 tris and <=5 calls per rig (src/character/vrm/index.ts budget check) - keep margin.
Do not touch src/perf/* or src/render/* (lane PF owns them).
Proof: close-ups and play-distance shots (moon/lamp), hug and kiss frames showing no clipping,
wardrobe grid of every option on VRM. All gates. Write result6.md, commit. No questions.
