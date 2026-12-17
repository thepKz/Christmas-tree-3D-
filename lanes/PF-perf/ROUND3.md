# Round 3, lane PF: budget after the content wave
Main grew since your round 2: adult characters (S7) with K7 shader, N6 sky (aurora/motes/shooting stars), Y3 Santa
encounter, F3 attic polaroids + projector, U3/U4 HUD, L5 interiors. Lanes M (villagers), Z (VFX), K (camera close-ups)
land next. Re-measure your 12 samples on current main + the attic (room 06) and Santa encounter; find the top costs,
fix within budget (draw calls ≤ 80, tris ≤ 450k at tier 1; tier 0 phone 667x375 smooth: frame time p95 from the
perf overlay), add a guard test that fails if a module exceeds its declared draw-call share. Also measure first-load
bytes for walk mode on a cold cache and list the 10 biggest files with a recommendation (KTX2/meshopt/webp).
