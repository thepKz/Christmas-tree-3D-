# Round 11, lane T: T10 NOT accepted, close the gap to your own target (coordinator review, 18/12 10:45)

Your targets (lanes/T-char-face/target/her.webp, him.webp, "Mẫu 05") are excellent: that is the look. Keep them as the only reference.
T10 in-game (lanes/review/r47-face-her-moon.jpg, r47-face-him-moon.jpg, column "Sau") is far from them:

1. EYES are the whole face in this style and T10 eyes are wrong:
   - too small and ROUND with white sclera all around the iris = startled/blank stare (this is exactly the "mặt ngu" complaint).
   - Target: wide almond eyes, upper lid heavy and slightly lowered over the iris, thick dark upper lash line with a wing (her) / sharp straight lid line (him), iris large and dark covering the eye height top to bottom with almost no visible white above/below, big soft highlight, double eyelid crease line, lower lash hint.
   - Eye width in front view ≈ target ratio: measure eye width / face width on her.webp/him.webp and match within ±8%.
   Do it the way anime games do: the eye (lashes, liner, iris, highlights, crease, brows) is PAINTED from the target onto the face texture / eye decal layers at high resolution (2048 for the eye region atlas), on a mostly flat eye-socket surface; the mesh only gives the shape. Blink/expressions switch or deform these painted layers.
2. Face is a blank flat plate: no blush, no form. Target: soft cheek blush haze, pink eye corners, shading only from K's SDF. Add the painted blush/eye makeup from the target.
3. Lower face still too long, mouth too low; chin too wide on him. Match the target landmark ratios (eye line, nose tip, mouth, chin) within ±5% of face height, measured from the target images, put the numbers in your landmark test.
4. Nose: target = tiny tip + thin highlight line; T10 is a long thin line from brow to tip. Shorten.
5. Mouth: target is a small soft smile line with a light lip tint; T10 a hard dark line.
6. Brows: target thick-ish, dark, close to the eye (him), soft arch (her); T10 brows too thin/high or hidden.
7. 60°/90° views: the face must keep volume (cheek curve, chin) like the target turnaround, not a flat mask.

## Proof (same format, plus an overlay)
- Sheet per character: TARGET | T10 | T11 at 0/30/60/90, in-game 755x889 moon + lamp; and a 50% opacity overlay of T11 front on the target front (aligned on eye line and chin).
- Expression strip; landmark test numbers; models:refit, typecheck, node --test green. Report result11.md. Do not ask questions.
