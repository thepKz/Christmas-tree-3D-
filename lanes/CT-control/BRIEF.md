# Lane CT: controls that feel like a polished 3D action-RPG (phone first)

User (17/12 23:20): "điều khiển nó dễ dàng ... tối ưu như genshin hoặc các game 3d nhân vật". Read src/character/
input.ts, camera.ts, physics.ts, framing.ts, src/mobile/*, src/ui/walk-hud.css and the R/K/U result files.
Build an original third-person controller with the feel players expect from top mobile action-RPGs:
- Left: floating joystick (appears where the thumb lands in the left 45%), analog speed (walk → jog → run by stick
  distance), a sprint button that holds/toggles; right half drag = camera orbit with smoothing; pinch = zoom (3 steps).
- Character turns smoothly toward camera-relative input (turn rate ~720°/s, slower when running), turn-in-place
  plays the AN lane's 90/180 clips when input reverses; starts and stops use AN clips (exposed hooks if not ready).
- Jump with coyote time 0.12 s and buffer 0.15 s; snap to slopes and stairs; never stuck on props (capsule slide).
- Camera: auto-recentre behind the character after 1.5 s of movement without camera input, collision pull-in with
  smooth return, no clipping into walls or the partner, gentle look-ahead, special framing during couple actions.
- Interact: one context button that shows the best nearby action (door, Santa, partner, bauble) with an icon.
- Desktop: WASD + mouse drag, Shift sprint, Space jump, E interact.
Measure: input-to-motion latency, turn smoothness, no stuck spots on a 200-step random walk around the plaza.
Proof: 667x375 sequences and a short metrics table, node --test green. Coordinate with AN via exported hooks only.
