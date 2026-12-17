# Round 2, lane I: sound that makes it magical (audit + polish, no downloads without coordinator approval)
Since your round 1 the game gained: walk mode, interiors (doors), Santa (sfx 'santa', 'sparkle'), wardrobe + wings
(glide), social (hug, dance, chat), sky events (fireworks, sleigh), VFX cues. Audit every bus 'sound:sfx' name emitted
in src/** against what src/sound/** can play; implement the missing ones with Web Audio synthesis or your existing
licensed samples (list any new sample you want in lanes/I-sound/DOWNLOADS.md with URL + licence + size: do NOT
download), e.g. door creak + indoor muffled music (low-pass when inside), fireplace crackle loop near hearths,
sleigh bells passing, firework thumps with distance delay, wing whoosh, glide wind, Santa "Hô hô hô" (synth/vocoded
or text cue), footsteps on snow vs wood indoors, gentle UI clicks matching lane U's medallions, hug chime.
Mix: ducking under the letter reading, night ambience bed, master limiter, mobile-safe levels; respects mute.
Proof: node tests + a short WAV render (OfflineAudioContext) per cue in lanes/I-sound/cues/, peak/RMS table.
