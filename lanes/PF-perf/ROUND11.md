# Round 11, lane PF: make the low tier comfortable (coordinator 18/12 15:40)
PF10 merged (4x: walk mean 29.8 fps, p95 40 ms, PASS). 6x walk is still 22-25 fps with 117-160 frames > 50 ms, and the scene costs 68 draw calls and ~300k triangles in the walk loop while characters are only ~37k.
Goal: 6x CPU walk loop mean >= 28 fps, p95 <= 50 ms, long frames < 3 %; 4x must not regress.
Attack, in this order, with numbers per step: draw calls (merge/instance static village props, market, lamps, garlands; target <= 40 on the low tier), triangles on the low tier (distance LOD/impostors for houses, tree baubles, Santa sleigh; target <= 160k), render ms (shadow casters, post chain, transparent snow overdraw), then update ms (villagers, particles, spring bones at distance).
Keep close-ups and the tree hero look. Do not touch src/character/vrm/* or the VRM files (lane W is fixing colour now).
Proof: same table as result10 (before/after, 4x and 6x, three scenes, repeated run), screenshots same spots, typecheck + node --test + vite build green, result11.md, commit. Do not ask questions.
