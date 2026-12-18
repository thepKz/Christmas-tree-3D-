# Lane Q, round r58: partner AI that behaves like a real companion
Read lanes/r58-PHONE-ISSUES.md and lanes/review/r58/. Own P2-E: the partner glues to the player,
overlaps, walks into reindeer, floats. Fix: follow at 1.2-2.0 m to the side/behind, personal space
(never closer than 0.7 m unless a couple action is running), steer around props/NPCs/animals,
stay grounded (raycast to ground every frame, no floating), turn smoothly, match speed (walk/run),
idle glances at the player when stopped. Also remove any jitter when the player stops/starts.
Proof: 60 s scripted walk top-down trace of both positions + min distance stats + frame strips.
All gates. result-r58.md, commit. Do not edit src/character/vrm/* (W) or camera files (CT).
