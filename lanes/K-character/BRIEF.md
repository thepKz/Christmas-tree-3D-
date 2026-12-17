# Lane K: playable characters (walk, run, jump) and third-person camera
Owns: `src/character/**`, `public/characters/**`, `public/textures/character/`. Read lanes/coord.md, lanes/ROUND3.md,
lanes/ART-DIRECTION.md. Module: `export async function createCharacter(ctx: Ctx): Promise<SceneModule>` in src/character/index.ts
(coordinator wires it into main.ts).
Goal: an original anime-style couple (one male, one female, user picks who to play; the other can idle near the tree or follow).
**Never copy characters, names, outfits or art from Genshin Impact or any other game.** Original designs: winter outfits
(she: cream coat, burgundy scarf, beret; he: navy duffle coat, knitted scarf), soft anime shading.
1. Format: support VRM 0.x/1.0 via `@pixiv/three-vrm` (you may add that dependency, pin the version) with MToon toon shading,
   spring bones for hair/scarf. Expected files: `public/characters/her.vrm`, `public/characters/him.vrm` (the coordinator will
   provide them after the user approves sources; do NOT download any model or animation from the internet yourself).
2. Until those exist, ship a good procedural fallback character built in code (stylised anime proportions, big eyes decal
   generated with astra-local, coat, scarf with cloth-like sway, hair cards) driven by the SAME skeleton/animation layer, so
   the controller is fully playable now.
3. Animations: idle, walk, run, jump start / air / land, turn-in-place, wave; procedural where no clips exist (pose-space
   animation on the humanoid bones: stride from speed, foot planting on `world.floorAt`, arm swing, breathing, head look-at
   toward the tree or the other character). Crossfade between states. Expose clip slots so VRMA/glTF clips can replace them later.
4. Controller: WASD/arrows, Shift run, Space jump, mouse drag/orbit camera; mobile: virtual joystick (left), jump button and
   drag-to-look (right), 44 px targets. Gravity, coyote time, jump buffering, step-up ≤ 0.35 m, collision via
   `ctx.world.resolve/floorAt`, slope via `groundHeight`. Third-person camera with collision against colliders, smoothing,
   zoom, auto-recentering. Footstep `sound:sfx` 'step-snow', jump 'jump'.
5. Mode: listen `mode:change`; in 'walk' take over the camera (camera-controls from story must be disabled by story lane on the
   same event), spawn on the plaza facing the tree; set `ctx.player`.
Budget: ≤ 6 draw calls per character, ≤ 25k tris each, CPU ≤ 1 ms/frame for both characters.
