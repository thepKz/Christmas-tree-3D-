# Round 15, lane PF: keep the sharp phone render AND hit 30 fps while walking
PF14 merged (thanks: DPR-1 root fixed, iPhone now tier 1 at DPR ~2.47). Open: tier-1 walking is
82 draws / 510k triangles (budget 80 / 450k) and the 6x walk misses (24-26 fps, 4-11% long frames).
Get tier 1 walking under budget and 6x to >= 28 fps avg, p95 <= 50 ms, < 3% long frames WITHOUT
lowering resolution below PF14's floors: LOD/culling of distant houses and props, instancing of
repeated decor, cheaper particles/bloom on tier 1, shadow map size and update rate, skip work when
off-screen. Keep the iPhone/Android/low sharpness proofs from r14 (same shots, no regression).
All gates. result15.md, commit.
