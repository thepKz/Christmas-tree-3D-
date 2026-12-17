# Character production spec (lanes S body, T face, K runtime): read fully
User (2026-12-17): characters at the level of top anime action-RPGs, graphics "like Unreal Engine 5"; the girlfriend loves
that genre. ORIGINAL designs only (no existing game characters, outfits, names, logos). Pipeline = Blender (headless bpy,
C:/Program Files/Blender Foundation/Blender 5.1/blender.exe) → GLB → three.js toon shader (lane K's src/character/toon.ts).
Reference look: `lanes/review/r3-walk-front.jpg` is the CURRENT procedural fallback (too simple). Keep the outfit ideas:
- **Her** ("Công Túa"): ~1.60 m, long chestnut hair with soft waves + side braid + ahoge, cream wool coat with fur trim and
  big buttons, burgundy knitted scarf with fringe, burgundy beret, dark tights, burgundy short boots, mittens, small gold
  star hairpin (emissive accent). Gentle, cheerful expression.
- **Him**: ~1.75 m, dark navy-black messy hair with highlights, navy duffle coat (toggles, hood), grey knitted scarf,
  dark trousers, brown boots, leather gloves. Kind, calm expression.
## Shared rig contract (both lanes must match exactly)
- Bone names = VRM humanoid names: hips, spine, chest, upperChest, neck, head, leftEye, rightEye, jaw(optional),
  left/right Shoulder, UpperArm, LowerArm, Hand, thumb/index/middle/ring/little Proximal/Intermediate/Distal,
  UpperLeg, LowerLeg, Foot, Toes. Plus spring chains: hair_*, braid_*, scarf_*, coat_tail_*, ahoge.
- Units metres, +Y up in glTF, facing +Z, rest pose A-pose 30°. Scale applied, transforms applied.
- Head/face meshes (lane T) are separate GLB files skinned to `neck`, `head`, `leftEye`, `rightEye`, `jaw` of the SAME
  skeleton: lane S exports `public/characters/<who>/skeleton.json` (bone names, rest matrices) FIRST (within your first
  30 minutes) and commits it; lane T builds against it. Neck seam hidden by scarf/collar.
## Acceptance (PM checklist from the user)
1. Model: manifold, no holes, no duplicate verts, quads at shoulders/elbows/knees/neck/jaw, hair as separate chunky clumps,
   clothes/accessories separate objects, budget ≤ 30k tris per character (LOD1 ≤ 12k), smoothed normals stored in a vertex
   colour/attribute for outlines.
2. UV + textures: low distortion, hidden seams, even texel density; hand-painted-style base colour (generate original
   painted textures with astra-local, then project/bake), material ID/mask map, shadow-colour ramp, AO; face shadow
   (light) map; correct colour spaces (sRGB only for colour). Textures ≤ 2048 face/hair, ≤ 1024 others, webp.
3. Shader targets (implemented runtime by lane K; preview in Blender with an Eevee toon node group you write):
   2-3 tone cel, shadow colour, specular, metal matcap, rim light, inverted-hull outline from smoothed normals, face SDF.
4. Rig: weights without interpenetration in a pose sheet (arms up, squat, run, sit, hug pose), corrective shape keys for
   shoulders and knees, facial shape keys (lane T): blink L/R, smile, open mouth A/I/U/E/O, surprised, shy blush, angry,
   sad, wink; eye bones for look-at.
5. Clips (lane S): Idle_01, Idle_Cold (rub hands, breath), Walk_Forward, Run_Forward, Jump_Start, Jump_Air, Jump_Land,
   Turn_L/R, Wave, Hug, Hold_Hands_Walk, Sit, Sit_Idle, Dance_Waltz, Throw_Snowball, Photo_Pose. Baked into the GLB.
6. Delivery: `public/characters/<who>/<who>.glb` (+ `_lod1.glb`), `assets-src/characters/<who>/` .blend + painted
   sources (gitignored folder is fine for large sources, but commit the bpy scripts in tools/blender/characters/),
   `public/characters/<who>/README.md` (bones, clips, shape keys, colour spaces, tris, limits), renders:
   turntable front / 3-4 / side / back / close-up face at 1024 px in lanes/<lane>/renders/ — LOOK AT THEM and iterate
   until they are beautiful; ugly face = not done.
