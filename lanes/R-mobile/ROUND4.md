# Round 4, lane R: tier drop must not punish fast phones on first seconds
Observed on main 'round 31' (dev server, busy host): tier dropped to 0 right after entering the village. Make the
thermal/tier logic ignore the first 8 s after scene entry and after any loading hitch (shader compile, GLB decode),
require sustained slow frames, and step one tier at a time with hysteresis; log decisions in ?debug=perf. Prove with
throttled and unthrottled runs on the production build that a capable device stays at tier 1-2 and a 6x throttled
one settles at tier 0 within 20 s. node --test green.
