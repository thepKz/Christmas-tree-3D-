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

## Addendum (user, 2026-12-17): "shader, material, xịn như Genshin" because his girlfriend loves Genshin
Target the *quality level and technique family* of modern anime action-RPG rendering, with ORIGINAL characters
(no Genshin characters, names, outfits, logos, UI or assets — and do not mention the game in shipped UI text):
- Custom toon shader (ShaderMaterial or onBeforeCompile on MeshToonMaterial), per material type:
  - Body/clothes: lit/shadow split with a 2D ramp texture (warm shadow tint, not grey), soft step via `smoothstep`,
    material ID map so cloth, leather, metal, skin get different ramps; specular highlight shapes for metal/hair (anisotropic
    hair "angel ring" band); subtle matcap for metal trims; rim light (fresnel × depth-difference style) tinted by the
    scene's glow colour; receive the scene's lights (tree glow, lanterns) as coloured rim/ambient.
  - Face: SDF face-shadow map (generated texture, threshold by light angle in head space) so the face shadow is clean and
    stylised; blush; eyes with layered iris, highlight sprites that follow the camera, eyebrows rendered through hair.
  - Outlines: inverted-hull pass with per-vertex width (thinner at tips), coloured outline (dark warm tone of the base),
    scaled by camera distance; disabled on tier 0.
  - Hair/scarf/coat-tail physics: spring bones (VRM) or your own verlet chain on the fallback rig, collision with body capsules.
  - Bloom-friendly: emissive accents (earrings, scarf embroidery) that catch the post bloom.
- The procedural fallback must already look like a polished stylised 3D character (not a capsule man): sculpt-like
  silhouette from lathe/tube/skinned parts, hair cards with the hair shader, real face texture from astra-local
  (generate an original anime face texture: big eyes, front view, flat colours, transparent bg).
- **Never get stuck** (user requirement): unstuck routine (if the capsule overlaps a collider for 0.5 s or velocity is zero
  while input is held for 1.5 s, step out along the shortest resolve vector; failing that teleport to the last safe
  position); respawn button "Về gốc cây"; fall below ground → respawn; out-of-bounds → gentle push back; loading the VRM
  fails or times out (12 s) → fallback rig, game still playable; switching character mid-walk keeps position.
Proof: before/after screenshots of the character close up (front, 3/4, back) at 1366x768 and phone portrait, the unstuck
test (`node --test src/character/*.test.mjs`) and GPU ms with both characters on screen.
