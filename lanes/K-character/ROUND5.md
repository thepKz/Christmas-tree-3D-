# Round 5, lane K: faces readable at gameplay distance + ready for the Blender characters
User (image of lanes/review/hud-v2-667x375.jpg / r4-walk-667.jpg): "characters look like they have no eyes or nose".
At the walk camera distance (~4-5 m, 667x375) the face features vanish: eyes 2-3 px, no contrast.
1. Measure first: the projected eye height in px at the default walk camera on 667x375 and 1366x768 (write the numbers).
2. Fix the root: default walk camera closer and slightly lower (shoulder framing like third-person anime RPGs, character
   ~40-45 % of screen height), eye whites/iris higher contrast, thicker upper lash line, eye texture mip bias / anisotropy
   so eyes do not blur out, outline on head silhouette, rim light on face; blink/expressions visible.
3. Apply face-review-1 (lanes/review/face-review-1.md) items still open.
4. Prepare the loader for lane S/T Blender GLBs (public/characters/<who>/<who>.glb + face GLB, skeleton.json contract in
   lanes/CHARACTER-SPEC.md): when files exist use them with your toon shader, else fallback; no regressions.
Proof: same-angle before/after at 667x375 and 1366x768 in walk mode, eye px numbers, GPU ms.
