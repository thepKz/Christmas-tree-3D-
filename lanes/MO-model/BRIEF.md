# Lane MO: production audit of the character models (Genshin-class mobile standard)
Apply the checklist the user gave (lanes/MO-model/BRIEF.md is the only spec; see also lanes/CHARACTER-LOOK.md):
1. Topology: no holes, no non-manifold, no duplicate verts, applied transforms, quads on deforming areas
   (shoulder, elbow, knee, neck, jaw), hair/clothes/accessories as separate parts. Write tools/blender/audit.py that
   reports these per object for her/him bodies, faces and all wardrobe outfits; fix every failure in the sources.
2. Budgets: body+face+hair per character ≤ 45k tris LOD0, ≤ 15k LOD1, ≤ 5k LOD2 (distance-switched), ≤ 5 materials,
   texture set ≤ 2048² atlases (webp/KTX2), ≤ 60 skinned bones, ≤ 4 weights; corrective shapes for shoulders/knees.
3. Weights: full range-of-motion pose sheet (arms up, crouch, sit, hug pose, kiss lean) with no mesh penetration;
   fix weights where coats/scarf/hair intersect.
4. Hand-off docs: per character a Technical_Notes.md (budgets measured, colour spaces of each map, channel packing,
   known limits) and a turntable render.
Proof: audit report before/after, pose sheet renders, size table, in-game 667x375, node --test green.
