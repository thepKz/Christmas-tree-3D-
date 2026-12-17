# Round 8, lane PF: rebase on main round 40 (CT2 changed src/character/index.ts) and keep tests green
Your round 7 conflicts with main in src/character/index.ts. Merge main, resolve keeping CT2's steering fix and your
guarded VRM manifest, re-run node --test and your cold-load measurement (10 runs). Also chase the 11.7 s of PF6 vs
12.5 s now: find what added the 0.8 s (profile the first load), fix at the root. Proof: node --test green, cold-load table.
