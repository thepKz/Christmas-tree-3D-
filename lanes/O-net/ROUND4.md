# Round 4, lane O: two phones, bad networks, it must never get stuck
The gift is played by two people on two phones over the VPS. Prove robustness end to end with server/room.mjs +
two Chromium clients: join order (her first / him first / simultaneous), one side reloads mid-walk, network drop
10 s / 60 s and back (positions, outfit, chat history resync), tab in background 5 min (iOS-like suspend) and back,
one side offline the whole time (solo play stays fully usable, partner shown as "đang trên đường tới"), duplicate
tabs of the same person (last one wins, clear message), server restart (clients reconnect with backoff). Fix what
breaks in src/net/** and server/**. Write deploy/ROOM.md (Vietnamese) on running the room server with systemd.
Proof: an e2e script with a table of scenarios -> pass/fail + timings; node --test green.
