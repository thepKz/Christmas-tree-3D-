# Lane SE-envelope, round 2: the glow must flow straight into the tree film

Coordinator review of round 1 (contact sheet lanes/review/se-envelope.jpg in the main repo, 844x390, frames after/f00..f09):
- GOOD: seal breaks, flap opens, card no longer slides out with readable text, golden light, no white flash. Merged to main.
- NOT OK 1: the glow is a flat horizontal ellipse band behind the card (f04-f06). It should feel like warm light pouring OUT of the opened envelope: radial bloom centred on the envelope mouth, a few soft light motes drifting up, slight lens-like falloff. Not a wide flat band.
- NOT OK 2: after the glow, a top-down village with large white snowflake glyphs and a paper corner in the bottom-right appears (f07-f09) before the tree film. The owner wants one continuous move: envelope → light → the cinematic tree film's first shot fades up out of the light. No intermediate village view, no glyph snowflakes, no leftover paper corner.
  Root cause is yours to find (you reported it lives in src/story/camera.ts / src/story/opening.ts). You now also own src/story/camera.ts and src/story/opening.ts for this round.
- Keep the letter readable later via "Thư gửi Công Túa", reduced-motion cross-fade, and returning visitors (second open) still skip the film as today.

Evidence: same capture at 844x390 and 1920x1080, 100 ms frames for the first 5 s, contact sheet, after2.webm (< 8 MB), long-task numbers. tsc, vite build, node --test tails. Write lanes/SE-envelope/result2.md and commit.
