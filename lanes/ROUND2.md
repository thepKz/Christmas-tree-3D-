# Round 2: obsessive detail pass (all lanes read this, then your lanes/<lane>/ROUND2.md)

Round 1 is merged on main (tag v2-r1). **Read `lanes/ART-DIRECTION.md` first: the user wants dreamlike magic, not realism.** Look at the review screenshots first (open them):
`lanes/review/r1-wide-1024x768.jpg`, `r1-closeup-1024x768.jpg`, `r1-mobile-375x812.jpg`, `r1-intro-1024x768.jpg`.
The user wants "chi tiết hết mức có thể": every object must survive a close-up, the scene must feel joyfully,
unmistakably Christmas, cosy and alive. New research to read for this round: `research/lane-11-christmas-details.md`,
`lane-14-textures-pbr.md`, `lane-15-micro-motion.md` (+ `lane-12/13` for sound-aware work).

New contracts on main (see `src/types.ts`):
- `tree:touch` {point, strength}: emitted when the user taps something in the tree (ornament or memory frame).
  Chain reaction: tree branch near `point` dips and springs back (A), snow powder tumbles from it (E),
  a golden ripple runs through the fairy lights outward from `point` (C), nearby ornaments swing (B), a tiny bell (I).
- `sound:beat` {beat, bar, bpm}: lights may breathe/chase on the beat (C), subtle.
Measured on main at tier 2 (1024x768): 70 draw calls, 828k triangles, GPU 1.7 ms (RTX 3060). Tier 1 (375x812): 63 calls, 398k tris.
Hard caps this round: tier 2 total ≤ 900k tris and ≤ 95 calls; tier 1 ≤ 450k tris and ≤ 80 calls. Do not exceed your
lane's previous budget unless your ROUND2 says so. Same rules as lanes/coord.md (evidence, commit on your branch, result2.md).
Write your report to `lanes/<lane>/result2.md`.
