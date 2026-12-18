# Round 15, lane K: hair shading review of K14 (coordinator, 18/12 08:50)

K14 (eeb26ae) is NOT merged yet. Reviewed lanes/review/r45-hairshade-moon.jpg:
- Good: locks now separate, layers read on his crown, forehead shadow under bangs.
- Wrong: both heads now read as GREY/ash wigs, not black hair. The whole mass got lifted to a dull grey with thin dense grey streaks everywhere ("wet plastic" look). Black identity from CHARACTER-LOOK.md is lost.

Fix (keep everything else from K14, build on your branch):
1. Base stays INK BLACK: lit side max ~#2c2a36, shadow ~#121118. No overall grey lift; separation comes from value steps between locks (per-lock offset ±6%), not from brightening the whole mass.
2. Highlights concentrated, not spread: ONE broken angel-ring band on the crown (bright, cool #9aa0c8 on her, violet #9a86c8 on him), plus short glints on lock edges facing the light. Remove the dense fine grey streak texture over the whole surface.
3. Rim: thin, only on the light-facing silhouette.
4. Must still look good on lane S's new hair (S15 running, same UV/vertex contract) and on the current hair.
Proof: same sheet format as r45 (NOW 524dd54 / K14 / K15 three columns), moon + lamp at minimum, plus 667x375 follow. typecheck + node --test green. Report in result15.md. Do not ask questions.
