# Round 15, lane S: hair rebuilt as anime hair clumps (user rejected current hair, 18/12)

User, verbatim: "tóc tai kì vãi ò" (the hair looks really weird). HARD acceptance: no merge until the in-game close-ups below look like a high-end anime game character, judged by eye against the "now" shots.

Evidence of what is wrong NOW on main (658dc12), in-game, browser zoomed to the face:
- lanes/review/r44-hair-her-now.jpg, lanes/review/r44-hair-him-now.jpg, lanes/review/r44-user-hair-complaint.webp

## What is wrong (fix every item at the root, in the Blender build script, not by shader tricks)
Her:
1. Bangs are ONE flat opaque slab with a straight cut edge, covering the whole left eye and a third of the face, like black paper.
2. The crown under the beret is a flat black helmet with no volume; the beret floats on it instead of sitting on hair.
3. Side hair is two flat vertical curtains, same width top to bottom, blunt rectangular ends, no separate locks, no layering.
4. Silhouette is rigid: no tapered tips, no gaps where neck/shoulder show through, no S-flow.
Him:
5. Hair is a pile of random triangular shards; shards stick out sideways over the ears like broken glass. No readable fringe shape, no part.
6. Clump sizes and directions are random; nothing reads as styled hair.
Both:
7. Read as pure black: no midtone, no highlight band, so the shape disappears (shader part is lane K, but your mesh must give K the UVs it needs, see contract).

## How to build it (standard anime-hair technique; research: lanes/RESEARCH-faces-hair.md Part IV, sections 9.1-9.3)
- Author each lock as a Blender CURVE with a bevel profile (lens/almond cross-section, not a flat ribbon) and a TAPER curve that ends in a sharp point. Convert to mesh for export. No flat cards for the main masses.
- Layers: scalp cap, opaque main locks, mid locks, face-framing locks, few flyaways (counts per research table 9.1).
- Her (long straight black hair, see lanes/CHARACTER-LOOK.md):
  - Crown raised 15-28 mm, visible volume pushing out under the beret rim all around; beret sits ON the hair.
  - Bangs: 7-11 pointed locks of varied length, sweeping to one side, covering at most the brow and upper lid of ONE eye; gaps between locks so the eye reads through (eye-over-hair layer from T stays).
  - 2-3 face-framing locks each side in front of the ears, tapering to points at collarbone/chest, slight S curve.
  - Back mass: layered locks, V-shaped tip silhouette at mid-back, ends staggered.
- Him (K-idol soft layered cut):
  - Clear side part; soft fringe of 6-9 locks falling to the brows in 2-3 dominant directions; tips pointed and slightly curled.
  - Sides short and tidy close to the head above the ears; NOTHING sticking out sideways beyond 12 mm from the skull; nape tapered.
  - At most 3 small flyaways on top.
- Every lock: chained spring bones as in S12 (keep the physics budget 40 / 16 joints); colliders head/neck/shoulders; no clipping into face, beret, scarf, collar in idle, walk, run, jump, hug, kiss.

## Contract with lane K (shader), keep it exact
- UV0 on hair: v = 0 at root, 1 at tip along each lock; u = 0..1 across the lock.
- Vertex color R = lock id / 255 (random per lock), G = 1 on face-framing locks, B = outline width scale (tips thinner).
- One hair material per character; draw calls per character stay within MO limits.

## Proof (all from the real game, not Blender renders only)
1. In-game browser close-ups at the SAME zoom as r44-*-now (wheel fully in, 755x889) and at 667x375 follow camera: front, 30°, 60°, profile, back. Side-by-side NOW vs NEW sheet in lanes/review/r45-hair-*.jpg.
2. Pure black silhouette render, front/side/back, both characters: must read as styled hair with pointed tips.
3. Physics strip: walk, run, turn 180°, jump, hug; no clipping.
4. npm run models:refit, npm run typecheck, node --test all green; LOD1/LOD2 rebuilt.
Do not ask questions; do it and report in result15.md.
