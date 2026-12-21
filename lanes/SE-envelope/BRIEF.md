# Lane SE-envelope: premium, smooth envelope-open transition

## What the owner said (verbatim, Vietnamese)
"mở thư thì thư transition (mượt và xịn, không cho thấy thư chi tiết)"
= Opening the envelope must be a smooth, premium transition, and it must NOT show the letter in detail (no close-up reading of the letter content during the opening).

## Current flow (find it yourself in code)
Envelope card "Gửi Công Túa" + button "Mở quà" (src/story/view.ts ~line 51-260, src/story/story.css, src/story/opening.ts, src/story/arrival.ts) → letter section `.gs-letter` → cinematic tree film (src/story/camera.ts / opening.ts) → village.
First record what happens today: headless 844x390 and 1920x1080, tap "Mở quà", capture a frame every 100 ms for the first 4 s into lanes/SE-envelope/before/ and build a contact sheet. Note frame drops (use performance long tasks), hard cuts, letter text visible, layout jumps.

## Target
- One continuous motion ~1.6-2.4 s: seal breaks (subtle), flap opens in 3D perspective, warm light spills out, the card dissolves into a soft golden glow / light particles that become the scene (the 3D tree film starts out of the light). No hard cut, no white flash, no layout jump.
- The letter is NOT shown in detail during this transition (at most a blurred/out-of-focus paper edge). The letter stays readable later through the existing "Thư gửi Công Túa" button.
- Pure CSS transforms/opacity/filter (GPU), plus at most a small canvas or the existing WebGL scene. 60 fps on desktop, no long task > 50 ms caused by the transition (measure).
- Respect `prefers-reduced-motion` (short cross-fade).
- Works at 844x390 landscape, 390x844 portrait overlay, 1366x768, 1920x1080.

## Owned paths
src/story/view.ts, src/story/story.css, src/story/opening.ts, src/story/arrival.ts, src/story/arrival.css, src/story/*.test.mjs, lanes/SE-envelope/.
Do not edit src/main.ts or other folders.

## Evidence required
- before/ and after/ contact sheets (same viewport, same timestamps), plus an mp4 or webm of the after transition (lanes/SE-envelope/after.webm, keep < 8 MB). Look at them and describe each frame.
- Long-task numbers before/after. tsc, vite build, node --test tails.
