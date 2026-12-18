# Round 12, lane T: repaint the VRoid textures to top-tier anime quality
User: the VRoid characters look ugly next to top anime 3D games. Model geometry stays (VRoid);
the textures are the other half of the gap. Source models are in assets-src/vroid/ (her.vrm,
him-lite.vrm, .vroid files; gitignored, do not commit them). The shipped files are
public/characters/vrm/her.vrm and him.vrm (built with tools/vrm/optimize.mjs, face 1024).

Repaint, keeping UV layouts (extract images from the .vrm, edit, write back with a small node
script using the existing tools/vrm code; never hand-edit binary blindly):
1. Eyes (both): layered iris (dark top shade under the lid, mid gradient, bright lower crescent,
   limbal ring, pupil), two catchlights, clean lash line with thicker upper lashes and a small
   flick, lower lash hint. Her iris grey-black with a faint violet; his grey. Use astra-local
   (tools/gen-image.mjs) for paint passes where useful, then clean up to exact UV.
2. Face: soft blush, subtle lip colour (hers rosy gloss, his natural), tiny nose highlight,
   eyebrow strokes painted (not a flat blob). No real-person likeness.
3. Hair: painted gradient (darker roots, lighter mid lengths with violet/blue sheen), strand lines.
4. Clothes: knit/cotton detail on hoodie, wool weave on the trench coat, seams and stitching.
5. Ship at face/eyes 2048 (optimize.mjs supports 2048), others 1024; keep each .vrm <= 3 MB.
Check in game at close-up and play distance (same harness as lane W). Before/after sheets.
All gates. result12.md. Do not edit src/character/vrm/* (lanes W and K own code there).
No questions; do it.
