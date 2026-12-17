# Round 4, lane PF: rebase the budget work + the round-24 frame-time regression
1. Your round 3 branch conflicts with main (N7 finale, D5 horizon): src/environment/sky.ts, src/ornaments/index.ts,
   src/sky/flight.ts, src/sky/sky.test.mjs. Merge main, keep both intents (D5 replaced the old sky cylinders, N7
   added the finale path), re-measure all 26 poses.
2. Read lanes/PF-perf/NOTE-r24.md (if missing: main 'round 24' measured median 29.9 ms, p95 40.4 ms, gpu 1.41 ms at
   667x375 tier 1 in the plaza, CPU-bound; round 20 was 60 fps). Profile per-module update() CPU time (add a
   ?debug=perf breakdown if there is none) and fix whichever module regressed. Proof: per-module ms before/after,
   frame times, node --test green.
