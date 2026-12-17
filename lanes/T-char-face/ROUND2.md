# Round 2, lane T: premium anime faces per research 18 (assets in Blender)
Read research/lane-18-anime-face-design.md fully (it is long: sections 2-4 and the Blender parts are yours) and
lanes/CHARACTER-SPEC.md. Current faces: lanes/review/r4-st-l-sheet.jpg and
../S-char-body renders round5-comparison.jpg (copied in lanes/review? if not, render your own "before").
Own: tools/blender/characters/face/**, public/characters/{her,him}/face*, face textures, lanes/T-char-face/**.
Lane S finished its round; lane K implements the runtime shader in parallel (contract below).
1. Proportions to the research's recommended couple presets (eye line, eye size/spacing, nose/mouth simplification,
   jaw/chin), both faces, original designs.
2. Eyes as layered illustrations: sclera, iris with gradient + rim + 2 highlights (one moves with view), pupil, upper lash
   mass + liner, lower lash hint, eyes/brows render over hair (stencil-ready: put eyes+brows in their own mesh/material
   named "eye_over" so K can draw them after hair with depth test off inside the head mask).
3. Face SDF shadow map per character (research §4.4/4.5), 1024², linear, with the direction convention written in
   public/characters/<who>/face_sdf.md; face normals transferred from a sphere/ellipsoid proxy; smoothed normals for
   outline baked into vertex colour (RG) or tangents (document which).
4. Expression shape keys per research list (blink L/R, smile, laugh, shy, surprised, sad, pout, A I U E O), clean.
5. Re-export (same skeleton), renders close-up front/30°/60°/profile under 3 light angles, side by side with before.
