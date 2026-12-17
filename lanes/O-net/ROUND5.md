# Round 5, lane O: two-player market bauble game (M10) over the room
Implement the hooks requested in lanes/O-net/M10-request.md: relay the {"action":"baubles","picked","hung"} snapshot
as a room event, validate (integers 0-31, hung subset of picked), merge by OR, replay the latest snapshot on rejoin
(room lifetime only), idempotent under duplicates/reordering. Also accept the market gift id 'market-starlight'
("Ánh sao chợ Noel") in the gift flow (Q9) without touching the Santa milestone. Proof: two real Chromium clients
over the room server at 667x375 picking/hanging on different devices, rejoin mid-game, node tests for the merge
rules, node --test green on main.
