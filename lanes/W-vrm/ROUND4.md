# Round 4, lane W: VRoid characters are live; fix their colour in the village (coordinator 18/12 14:15)

Opus built both characters in VRoid Studio and they are now on main: public/characters/vrm/her.vrm (19.6k tris, 2 draws) and him.vrm (17.5k tris, 2 draws), VRM 1.0, MToon. Sources: assets-src/vroid/her.vroid, him.vroid (not in git).
Evidence: lanes/review/r50-vroid-ingame.jpg (village close-ups, 1100x620).

## Defects (fix the root, do not repaint the textures)
1. Colours wash out to grey under the village light: his beige trench coat reads light grey, both skins read cold blue-white, her red hoodie is OK only because it is saturated. In VRoid the same models are warm peach skin and beige coat.
   Check, in order: texture colour space (baseColor/shade textures must be sRGB, other maps linear), MToon shadeColor/shadingShift after tuneMToon (src/character/mtoon.ts) and the earlier Blender-character tuning that may be applied to VRM, light colour/intensity the MToon receives (moon blue key light, ambient/hemisphere), tone mapping and exposure in the composer, and outline/rim settings. Measure skin and coat RGB in a frame against the VRoid reference and report numbers.
   Target: skin warm peach under lamp and fire light, still readable under moonlight (no grey/blue cast); coat clearly beige.
2. Hair gets an orange rim band on her crown (rim/matcap too strong): calm it to a thin highlight.
3. Expressions: confirm blink, happy, surprised, shy/relaxed map from VRoid names; idle mouth must stay closed (r50 her close-up shows an open mouth smile at rest).
4. Spring bones: hair and coat swing on walk/run/jump without clipping into the body; keep the joint budget for phones.

Proof: in-game captures her/him at 755x889 close-up and 667x375 play distance, moon/lamp/fire, before vs after with RGB numbers; ?debug=perf frame time not worse; typecheck + node --test + vite build green; result4.md; commit. Do not ask questions.
