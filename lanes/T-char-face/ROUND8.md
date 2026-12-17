# Round 8, lane T: from "has a nose" to beautiful (coordinator review of lanes/review/r36-t7-her.jpg, r36-t7-him.jpg, r36-s12-game.jpg)
T7 is real progress (nose bridge, lips, profile now read). Still not beautiful:
1. Faceted: jaw, chin and cheeks show polygon facets and hard silhouette corners at 30/60/90°. Add edge loops /
   subdivide where the silhouette curves (jaw line, chin, cheek, nose tip, lips), smooth normals, keep the LOD
   budgets by moving density to the silhouette. No visible facet at 667x375 close-up.
2. Her chin is too long and pointed (needle V). Soften to a small rounded V, shorter lower third. Make the eyes larger
   and more alive: visible double eyelid crease, aegyo-sal ridge with highlight, lower lash line, iris highlight,
   slightly larger iris. Lips: fuller lower lip, gloss highlight visible in game.
3. Him: jaw facet at the corner, ears too far back on the 90° view, eyes a bit small; add a subtle double eyelid,
   stronger brow ridge, natural lip colour.
4. In game (r36-s12-game.jpg) both faces look washed-out white and flat. Your makeup/contour atlas must survive the
   in-game shader: coordinate with K via lanes/K-character/ (leave a NOTE), and show in-game 667x375 at 0/30/60° with
   visible nose shadow, blush and lip colour.
5. After exporting, run the model refit described in lanes/MO-model/ROUND3.md (npm run models:refit once MO lands;
   until then run tools/blender/audit.py + node lanes/MO-model/pack.mjs) so model.test.mjs stays green.
Proof: same 4-angle studio sheet + in-game sheet, before/after, node --test green.
