# Round 7, lane K: shading for the user's new look target
Read lanes/CHARACTER-LOOK.md + lanes/review/ref-her.jpg, ref-him.jpg. Lanes S (black hair) and T (faces) are rebuilding
assets to it in parallel; build the runtime look now and verify again when their branches land (merge
lane/s-char-body and lane/t-char-face into yours when they have new commits).
- Black hair rendering: never a flat black blob — blue-violet / violet-grey sheen streaks along strands (anisotropic-ish
  band, not a perfect ring), soft rim from the tree glow, fine strand line detail visible at walk distance.
- Skin: pale porcelain two-tone with warm (her) / cool (him) shadow, very light blush, thin lines; outlines thinner and
  tinted (dark brown-violet), width by distance.
- Eyes: dark/grey irises keep a readable wet highlight at 667x375 walk distance.
- Same treatment applied to VRM via lane W's runtime (patch file for W if needed).
Proof: before/after close-ups + walk view 667x375 and 1366x768, GPU ms.
