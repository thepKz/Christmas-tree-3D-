# Round 9, lane M: V18 + village sound anchors
1. V18 (lanes/V-qa/ISSUES.md): the companion blocks the frame centre at the attic exit; fix camera/companion spacing
   at room exits for every interior (src/village/doorView.ts:99, src/character/index.ts:170), with K if needed.
2. Expose positions for lane I to attach spatial sounds (bonfire crackle, carolers, rink skates, cat purr, sledge
   laughter, chimney wind) via a small exported list; no audio code in M.
Proof: exit shots for all 8 rooms at 667x375, node --test green.
