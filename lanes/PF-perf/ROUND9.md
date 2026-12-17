# Round 9, lane PF: the envelope must not wait for the 3D scene (V10, lanes/V-qa/r10/load.json, shots/r10/cold.webp)
On a 4 Mbit/s down, 1 Mbit/s up, 150 ms RTT, 4x CPU profile the envelope appears at 38.5 s because it only shows at
scene-ready (38.4 s). The envelope, the letter and the "Mở quà" button are DOM/CSS: they must paint and be usable
within 3 s on that profile while the 3D scene keeps streaming behind them (progress ring shows real bytes). Find
where the envelope gate is tied to scene-ready (src/story, src/net/boot.ts, plaza loader), decouple at the root; if
the user taps "Mở quà" before the scene is ready, show the letter/tree reveal as soon as possible without a dead
wait (a graceful "đang thắp cây..." state, never a frozen screen). Then cut the bytes before first interaction on
that profile (measure what is loaded before scene-ready and defer anything not needed for the first view).
Proof: 10 cold runs on that exact profile (time to envelope, to letter, to walk), node --test green, no regression
on the fast profile.
