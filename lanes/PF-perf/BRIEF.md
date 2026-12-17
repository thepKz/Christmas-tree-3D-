# Lane PF: performance budget (V02, V10) — phones first
Issue list with screenshots, repro commands and file:line: lanes/V-qa/ISSUES.md (shots in lanes/V-qa/shots/). Rerun the e2e scripts in tests/e2e/ to prove each fix (before/after). You MAY run ONE headless Chromium at a time.
V02 (p1): every tier is over the render budget: tier 1 explore 115 calls / 582k tris, walk 125 / 643k vs budget 80 / 450k;
tier 2 127 / 1.18M vs 95 / 900k. Measure per module (temporarily hide each module group, record calls/tris/GPU ms with
?debug=perf JSON) and write the table first. Then fix the biggest offenders at the root, coordinating by patch files for
other lanes' modules when the change is non-trivial (put patches in lanes/PF-perf/patches/ and apply them yourself if
the owning lane is not running: currently running lanes R, T, K, X, Y, O, Q, M, W — do not edit their owned files;
everything else you may edit): instancing/merging static props, shared materials, LOD and frustum culling, shadow
casters, transparent overdraw (snow, sparkles, lights), post-processing passes per tier, pixel ratio per tier.
Also V10: false "GLB timeout" warning although the room rendered (src/core/gltf.ts HEAD-then-GET + timeout logic).
Accept: all three tiers within budget in explore and walk at 667x375 / 1366x768, same look (before/after screenshots).
