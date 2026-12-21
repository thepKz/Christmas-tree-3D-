# SE-envelope result

## Done
- `src/story/view.ts` (intro section): added `<span class="gs-glow">` warm light layer.
- `src/story/story.css`: `.gs-glow` + `gs-bloom` keyframes (radial golden glow, scale+opacity only); `gs-slip` now lifts the card slightly while blurring, brightening and fading it to 0 (was: card slid 81% out of the envelope, fully readable); `gs-lift` fades envelope out instead of sliding down; intro fade 480 to 760 ms so glow dissolves into the 3D scene; reduced-motion: no card/glow, 300 ms cross-fade.
- Letter never shown in detail: card text is a blurred glow by the time it moves. Letter stays readable via "Thư gửi Công Túa" (`.gs-read`, untouched).
- Seal break and flap unfold unchanged (already 3D). Only transform/opacity/filter used.

## Evidence
- tsc --noEmit: exit 0. vite build: "built in 614ms". node --test src/story/*.test.mjs: pass 24, fail 0.
- before/ (844x390, 40 frames @60 ms + sheet-844.jpg): card slides fully out of envelope, name text readable, then hard cut to village (frame ~8 to 9). before-early/ = click before scene ready (letter-preview path), kept for reference.
- after/ (844x390 and 1920x1080 sheets): sealed, flap opens, light spills, card turns to blurred glow, glow washes over village, village fades in. Looked at both sheets. No letter text, no white flash, no layout jump.
- after.webm (844x390, 1.9 MB).
- Long tasks in 4 s window after tap (ms, from tap): before 844: one 55 ms at +40; after 844: 177 at +51; after 1920: 50 at +36. These are the same scene-start work present before (submit handler / film launch), not from the transition (CSS only). Slight variance between runs (before 55 vs after 177) not isolated.

## Not verified
- 390x844 portrait overlay and 1366x768 not captured (CSS has no viewport-specific changes).
- Reduced-motion path not screenshotted.
- 60 fps not measured numerically; only long tasks.
- Glow is slightly clipped to the intro section stacking (z-index 0): looked full in 1920 sheet, seemed fine at 844.
- Total envelope phase ~2.1 s before film starts; the 3D tree film itself is unchanged (starts after the village).

## Requests to coordinator
- 3D tree film does not emerge from the glow (needs src/story/camera.ts / opening.ts edits and a WebGL fade); the village plate still shows between glow and tree film.
