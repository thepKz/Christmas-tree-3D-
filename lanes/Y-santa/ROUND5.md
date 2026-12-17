# Round 5, lane Y: two p1 release blockers from lane V round 7 (lanes/V-qa/ISSUES.md "Vòng 7")
V20 p1: after the sleigh ride both characters end up upside down under the ground on Công Túa's device (world up
flips from +1 to -1, Euler X ≈ -π). Suspects: src/santa/ride.ts:126 restore after render, src/santa/passengers.ts:55.
Find the root cause (quaternion/Euler restore, parent change, matrixAutoUpdate), fix it at the source, and sweep every
place that re-parents characters (sleigh, piggyback, couple actions, wardrobe preview, interiors) for the same bug.
V19 p1: Anh never gets the invitation to board on his device; Công Túa flies alone. Lane O is not running: implement
the message relay on both client and server/room.mjs yourself (allow-list it), with the solo fallback kept.
Proof: two Chromium touch 667x375, the exact V repro steps, world-up and foot/head heights after landing, both
devices in the sleigh; node --test green.
