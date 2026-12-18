# Round 13, lane PF: VRoid characters must arrive on slow networks
From V11 (lanes/V-qa/result11.md, defect V26, shots/r11/slow.webp, r11/slow.json):
On a cold HTTPS load at 400 ms RTT / 50,000 B/s, the village is ready at 28 s and walkable at 36 s,
but at 124 s both characters are STILL the fallback model; no VRM bones ever appear.
Suspected root: src/character/index.ts:52 aborts the request after 90 s together with the plaza pack,
and :60/:64 never attach a model once the request was aborted. The two .vrm files total 2.9 MB and
compete with scene assets for bandwidth.

Fix at the root (rule 4):
1. Never end a session on the fallback while the network is alive: retry/continue the VRM fetch
   after abort or failure (backoff), and swap in the VRM live when it arrives (smooth fade, keep
   position, wardrobe, animation state, sync).
2. Priority: the two characters are the gift. Fetch the local player's VRM first, the partner second,
   before non-critical scene extras (interiors, sleigh, ending) - use fetch priority / ordering.
3. Service worker: once a VRM is downloaded it must be cached so a reload is instant (check sw.js).
4. Also from V11 notes: 15x "INVALID_OPERATION: delete: object does not belong to this context"
   after WebGL context restore at 1366x768 - find which objects are deleted across contexts and fix.
Do not edit src/character/vrm/* (lane W owns it); if a hook is needed there, add the smallest one and
note it. Proof: the same slow profile before/after with timings (envelope, ready, walk, VRM attached
for each character), reload-from-cache timing, restore log with 0 errors. All gates. result13.md, commit.
