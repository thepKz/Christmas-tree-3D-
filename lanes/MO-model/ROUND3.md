# Round 3, lane MO: refit after T7 + S12, fix the open edges at the root, make refit part of every model export
1. Merge main, then merge lane/t-char-face and lane/s-char-body into your branch (they are approved but held because
   your fitting goes stale whenever a model changes).
2. Run your pipeline (Blender audit.py, then pack.mjs). After that the only failure left is real:
   "herBody 3522: open or non-manifold edges: 6" in model.test.mjs (S12 body/hair or the LOD1 decimation). Find the
   first place the open edges appear (source mesh vs decimation), fix it there, sweep the same pattern on him.
3. Lesson into structure: add one command `npm run models:refit` (audit + pack, Blender path from env or the default
   install) and a check that fails with a clear message "run npm run models:refit" when fits are stale. Write a
   2-line rule in lanes/CHARACTER-LOOK.md: any lane that exports character/wardrobe GLBs must run it and commit the
   result. Proof: node --test green on main + T7 + S12, before/after audit counts.
