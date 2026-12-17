# Round 2, lane CT: V21 p1 and V22 p2 (read lanes/V-qa/ISSUES.md "V21" and "V22", shots in lanes/V-qa/shots/r8/)
V21 p1: when both characters stand at the tree spawn (0,0,7), holding the stick left only spins her in place
(yaw 3.1 -> 23.5 rad, speed 0, turn90 fires, start never fires). Suspects: partner placement at
src/social/motion.ts:310, partner avoidance in src/character/camera.ts:108/:138 feeding the turn target at :88/:91,
heading in src/character/index.ts:147. Find the first wrong value (log the turn target and the move vector per frame
in a test that reproduces two actors at the same spot), fix at the root, sweep the same pattern. A held horizontal
direction must go from turning to stepping in < 0.25 s for both roles, left/right, walk/run, and after the finale.
Also make sure two actors never spawn on the same spot (offset the second one on arrival).
V22 p2: during the hug the camera flips sides 7 times (jumps > 2 m in 22-40 ms). In src/character/framing.ts:146/:158
and src/character/moments.ts:123 keep the chosen side while both faces stay visible (hysteresis), only re-evaluate on
contact and release, and ease any change (no cuts > 0.5 m per frame). Coordinate with AN's current main (round 39).
Proof: a node test reproducing V21 (fails before, passes after), the camera path table for hug/kiss, browser
sequences at 667x375, node --test green on main.
