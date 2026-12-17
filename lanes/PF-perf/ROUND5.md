# Round 5, lane PF: production build on a weak phone profile
Build dist (vite build), serve it, and measure at 667x375 with Chrome CPU throttling 4x and 6x (a mid/low Android
proxy): first load to envelope, envelope to walk, walk-mode frame times at the 6 key spots (tree, church, market,
rink, attic, sleigh ride mid-air) and during the finale. Fix the top 3 CPU costs from the per-module breakdown,
and make tier selection pick tier 0 quickly on such devices. Proof: table before/after, node --test green.
