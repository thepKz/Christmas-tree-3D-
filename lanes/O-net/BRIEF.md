# Lane O: private link, two people in the same village, offline-proof caching
Owns: `src/net/**`, `server/**`, `public/sw.js`, `deploy/**` (coordinator wrote deploy/nginx.conf; extend, don't break).
Read lanes/ROUND3.md, deploy/README.md. Module `createNet(ctx)` in src/net/index.ts (coordinator wires it).
User story: the boyfriend hosts on his VPS, sends ONE link to his girlfriend, both open it (phone or laptop) and walk
together in the village as their characters; strangers who don't have the link cannot get in.
1. **Private room link**: `server/room.mjs` (Node 24, `ws` only dependency, pinned). URL `https://host/?r=<roomId>#k=<key>`:
   key in the fragment (never sent in HTTP logs), proven over WS with HMAC challenge. `node server/room.mjs --new` prints a
   fresh link. Max 2 players per room (plus reconnecting same identity), rate-limit joins, drop malformed messages.
2. **Sync**: 15 Hz snapshots of {position, yaw, velocity, anim state, character choice, emote}; client interpolation
   with 100 ms buffer + extrapolation cap; shared events (open gift, release sky lantern, fireworks) broadcast so both see them;
   'wave' / 'hug' emote when close (hug: both characters play the hug when within 1.2 m and one presses it).
3. **Every failure case must degrade, never hang** (write each as a test in `server/room.test.mjs` + a client unit
   `src/net/net.test.mjs` run with `node --test`):
   no server / 404 / WS refused → single-player silently, small status dot; wrong key → clear message, single-player;
   room full → "phòng đã đủ hai người"; disconnect mid-walk → partner fades to ghost, auto-reconnect with backoff
   (1, 2, 4, 8 s, max 30 s), resume identity; tab hidden for long → resync on return; partner frozen > 5 s → fade;
   clock skew; duplicate tab of same person → newest wins.
4. **Service worker** `public/sw.js`: precache the app shell, cache-first for /models /textures /sound /characters with
   versioned cache name (build id injected at build), network-first for /gift and index.html, cleanup of old caches,
   never cache /ws. Second visit must load fully offline except the room. Register only on https or localhost.
5. Loading UX on slow phones: progress bar from the `boot-progress` events (coordinator emits them), and a "Vào luôn"
   button after 20 s that skips whatever is still loading.
Proof: tests output, two browser tabs walking together (screenshots), SW offline reload screenshot.
