# Lane S: characters body, outfit, hair, rig, animation clips in Blender
Read lanes/CHARACTER-SPEC.md (contract and acceptance), lanes/coord.md, lanes/H-blender/BRIEF.md (Blender pipeline notes),
lane K's src/character/ (runtime that will load your GLB: rig names, physics). Owns tools/blender/characters/** (except
face_*.py), public/characters/** (except */face*), lanes/S-char-body/**.
Order: 1) skeleton.json for both (commit early, lane T waits for it). 2) her body + outfit + hair, renders, iterate.
3) him. 4) clips. 5) LOD1, optimise (meshopt, webp), README. Proof: renders you looked at, tri counts, GLB sizes,
a pose sheet render (no interpenetration), and a three.js load check (node script with GLTFLoader + MeshoptDecoder or a
browser screenshot) showing the skinned model animates.
