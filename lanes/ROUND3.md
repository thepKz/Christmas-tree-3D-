# Round 3: a Christmas village you can walk in (all lanes read this + lanes/ART-DIRECTION.md)
User request (2026-12-17): the tree taller and bigger; houses around it, a whole village celebrating Christmas; walk,
run and jump with a rigged male or female anime-style character; things happening all over the sky.

## World scale (coordinator changes src/tree/profile.ts at the start of this round)
- Metres. Character ~1.65-1.75 m. Tree: TREE_HEIGHT 8.4, BASE_RADIUS 3.2, TRUNK_HEIGHT 0.8 (was 4.2 / 1.65 / 0.45).
  Everything that used profile functions scales automatically; anything sized in absolute metres must be re-checked
  (ornament sizes ~1.6x, bulbs, memory frames ~1.5x, gifts, train track radius ~2.3 m).
- Layout: the tree stands at (0, 0) in the centre of a round snowy plaza (radius 14 m, cobblestone under snow).
  Ring road at 14-17 m. Houses on the ring and along 4 streets leaving N/E/S/W out to ~60 m. A small church with bell tower
  on the north side (z ≈ -38), a frozen pond with skaters' area to the east (x ≈ 30), a Christmas market (stalls) on the
  south-west, the existing cabin becomes the house at the end of the west street. Mountains stay as the far backdrop.
- Walkable area: radius ~70 m, soft invisible boundary (fog + gentle push back).

## Shared contracts (src/types.ts, src/core/world.ts)
- `ctx.world.addBox/addCircle(...)` register static colliders (top = height you could stand on); `ctx.world.groundHeight`
  is the terrain function (village lane owns it). The tree registers a circle collider of radius ~0.9 at the trunk.
- `mode:change` {mode: 'story' | 'walk'}: story lane shows a button "Dạo làng" after the reveal; character lane takes the
  camera in walk mode and gives it back (exact pose) in story mode.
- `ctx.player` {position, active}: set by the character lane.

## Added after user message (2026-12-17): hosted on a VPS, one private link for the two of them
- Lane O: private room link, both walk together, service worker caching, every failure degrades (see lanes/O-net/BRIEF.md).
- Lane K: high-end anime toon rendering for ORIGINAL characters + never-stuck rules (see addendum in its brief).
- Boot is already hardened by the coordinator: each module has a 15 s timeout and is skipped on error, GLB loads time out
  at 12 s, config.json retries 3 times then falls back, WebGL context loss is handled. Your module must not rely on another
  module existing (check ctx fields, listen to events).

## Queue
- Lane P (typography + Vietnamese) running.
- Lane Q (interactions + talk: text bubbles, WebRTC voice, hold hands, hug, sit, dance, snowballs, photo, shared wish lantern) starts after K and O merge.
