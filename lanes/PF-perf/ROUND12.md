# Round 12, lane PF: close the 6x gap (walk loop)
PF11 merged (main 65e8bbb). 6x walk: 26.3 fps mean, p95 53-55 ms, 6-7% frames > 50 ms.
Target unchanged: mean >= 28, p95 <= 50 ms, long frames < 3%. 4x must stay at ~30.

Attack the PREMISE first (rule 3, this is retry 2 on 6x): list the 60-70 long frames of one
6x walk run and classify each: GC pause, shader/program compile, texture upload, distance.ts
view capture, skinning, layout/style recalc (DOM HUD), audio. Use the perf overlay JSON and a
Chromium trace (Playwright tracing) for one run. Fix the biggest class at its root, then the next.
Ideas only if the data points there: pre-warm programs (renderer.compile) before walk, spread
distance.ts captures, avoid per-frame allocations in the hot loop, HUD style recalcs.

Do not touch src/character/vrm/* (lane W owns it this round). Do not reduce visual quality on
tier 1/2; on tier 0 any cut must come with a before/after shot of the same scene.
Proof: before/after tables (2 runs each, 4x and 6x), long-frame classification table, shots,
all gates (tsc, full node --test, vite build). Write result12.md, commit. No questions.
