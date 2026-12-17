# Lane T: faces (the most important part: the user will check them closely)
Read lanes/CHARACTER-SPEC.md, lanes/coord.md. Owns tools/blender/characters/face_*.py, public/characters/*/face*,
lanes/T-char-face/**. Wait for lane S's public/characters/<who>/skeleton.json in its worktree
(C:/Users/Admin/Desktop/JOB/ct-lanes/S-char-body); meanwhile research and build the face kit.
Build for both characters: anime head (clean quad topology around eyes/mouth/jaw, cheek line, small nose, ear), eyes
(separate sclera, layered iris with gradient + rim, pupil, 2 highlight cards, eyelash/eyeline geometry, eyelid shadow),
brows (render through hair), mouth interior; shape keys (spec item 4); face SDF shadow map baked for the head (threshold by
light angle); blush decal; outlines on head with smoothed normals. Generate ORIGINAL anime eye/face paint textures with
astra-local (front view, flat colours), never trace an existing character. Render close-ups (front, 3/4, profile; neutral,
smile, blink, surprised, shy) at 1024 px, LOOK AT THEM, iterate until they are cute and polished; compare against your
own previous render each iteration and say what improved. Export face GLB per character skinned to the shared skeleton.
