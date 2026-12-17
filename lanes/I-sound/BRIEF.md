# Lane I: music, sound effects, ambience (the page must sound like a joyful Christmas)
Owns: `src/sound/**`, `public/sound/**`.
Research: `research/lane-12-music.md` and `research/lane-13-sfx-ambience.md` (main), `lane-09-interaction-audio.md`.

Music: an UPBEAT, happy, romantic Christmas medley ("yêu đời"), 2-3 min seamless loop, arranged by you from carols whose
compositions are public domain (Jingle Bells, Deck the Halls, We Wish You a Merry Christmas, Joy to the World, Up on the
Housetop...). Performed in the browser with Web Audio: sleigh bells, glockenspiel/celesta, pizzicato strings, walking bass,
brushed swing drums, warm pad, light swing feel, humanised timing/velocity, stereo spread, convolution reverb from a generated
impulse. It must sound produced, not like a ringtone. You may synthesise instruments, or render short instrument samples
offline with code (e.g. Python/numpy additive + noise synthesis -> OGG via ffmpeg) into `public/sound/` (total ≤ 1.5 MB).
**Do not download audio from the internet** (licensing is decided by the coordinator); everything must be made by you.
A quieter, tender variation plays during the love letter; a swell/resolve for the finale.

SFX (procedural or pre-rendered by you): wax seal crack, paper unfold, page turn, ornament glass tink at `pitch`, lights-on
shimmer, sparkle whoosh, UI tick, heart-finale swell, snow footsteps on camera moves. Ambience: soft winter wind, very distant
church bells now and then, faint fireplace crackle from the cabin direction (PannerNode at the cabin).

Wiring (via `ctx.on`, see `src/types.ts` BusEvents): start AudioContext + music on `story:phase` 'reveal' (it follows a user tap;
also resume on first `pointerdown` as fallback). `story:phase` 'letter' -> tender variation, 'finale' -> swell then main theme.
`ornament:tap` -> tink at pitch. `memory:open` with a video -> duck music -6 dB, restore on `memory:close`.
`sound:mute` -> fade master. `sound:sfx` {name} -> play that one-shot. Loudness: music around -16 LUFS, SFX never clip,
master limiter (DynamicsCompressor). Respect iOS: unlock on gesture, handle `visibilitychange` (suspend when hidden).
Note: lane G may have written its own music box in `src/story/audio.ts`; the coordinator will remove it at merge. Yours wins.
Also add a tiny offline test: `node src/sound/selftest.mjs` (or similar) that renders 10 s of the music with OfflineAudioContext
is NOT available in Node, so instead render your pre-rendered samples' durations/peaks with ffprobe and report them.
