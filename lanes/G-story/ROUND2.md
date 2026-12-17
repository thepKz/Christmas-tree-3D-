# Lane G round 2
1. [p1] Sound is now owned by lane I (`src/sound`). Remove your own music/synth from `src/story/audio.ts` (delete the file if
   nothing else needs it). Instead emit: `sound:mute` from the mute button, `sound:sfx` 'seal' (wax crack), 'paper' (envelope
   unfold, letter open), 'page' (letter paragraphs), 'sparkle' (finale), 'tick' (buttons). Keep `story:phase` emissions.
2. [p1] Mobile portrait framing (r1-mobile): the tree is too small; frame it to fill ~70% of the height in explore mode on
   portrait, and keep the bottom buttons from covering the gifts.
3. [p2] Intro is beautiful (r1-intro): add the wax seal cracking into pieces, the envelope flap opening, and a short card inside
   "Gửi Em" that slides out before the camera fly-in.
4. [p2] Letter scene: add a subtle candlelight flicker on the paper and a pressed dried flower or a small photo clipped to it.

## Art direction addendum (read lanes/ART-DIRECTION.md, it overrides realism)
5. [p1] Bigger: the tree fills 75-85 % of the frame height in explore view on desktop and phone portrait (closer camera,
   adjust FOV/limits); the reveal flight ends on that framing.
6. [p2] UI transitions feel like a dream: soft glow, blur dissolves, floating motes behind text.
