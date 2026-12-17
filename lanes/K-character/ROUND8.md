# Round 8, lane K: let her SEE the faces (camera moments)
The new adult faces (S7/T4/K7 on main) are only ~20 px tall at walk distance on a phone. Add cinematic close-ups:
- Social moments (hug, hold hands, dance, sit together; bus events from lane Q) and talking to Santa (lane Y bus):
  the camera eases (0.6 s) to a two-shot at chest height, 30° off-axis, faces ~1/4 screen height at 667x375, gentle
  depth of field on tier ≥ 1, then eases back; any joystick input cancels immediately.
- A "Ngắm" (look) gesture: pinch-in on phones / mouse wheel zooms smoothly down to a close portrait of the player
  character (min distance clamp, no clipping into hair; camera collision with houses and the tree).
- Idle: after 8 s without input the camera slowly orbits to show the character's face (stops on input).
- Face readability at that distance: eye highlights + blink + small idle expressions (T's shape keys) visible.
Proof: 667x375 sequences for each moment, 1366x768, no motion sickness (no snaps), node --test green.
