# Lane 13: Sound design: SFX & ambience sources + procedural recipes

> model gpt-6.3-astra xhigh · 36 web searches · 446s · attempt 1

## 1. Verdict

**Use real recordings for physical intimacy, procedural synthesis for Christmas magic.** Paper, snow, sleigh bells and burning wood should sound tangible. Ornaments, fairy lights and the particle heart should share a musical identity created specifically for *Giáng sinh của hai ta*.

The signature moment: the wax cracks, paper unfolds, two sets of footsteps approach, sleigh bells pass overhead, then the tree illuminates from bottom to star in a rising cascade of crystalline notes. During the love letter, almost everything falls silent. The heart finale recalls the notes associated with the couple’s photographs.

Use **C-major pentatonic (C–D–E–G–A)** throughout, transposed if necessary to match the soundtrack. Avoid continuous magical noise.

## 2. Ranked sound palette and synthesis recipes

Every linked asset in this table is **[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)**, including commercial use without mandatory attribution. I verified the asset listings and licence declarations; these are audition candidates, not personally auditioned recordings. ([creativecommons.org](https://creativecommons.org/publicdomain/zero/1.0/))

Recipes below are proposed production settings. `BP`, `LP`, `HP` mean band-, low- and high-pass `BiquadFilterNode`; use exponential gain decays unless specified.

| Priority / exact source | Direction and procedural Web Audio recipe |
|---|---|
| **1. Sleigh bells** — [ondrosik, One-shot 05](https://freesound.org/people/ondrosik/sounds/877663/) | Christmas's strongest identifier. Two shakes, 180 ms apart, second softer. Generate 24–32 random collisions over 140 ms, exciting parallel resonances at 2,500/5,300/6,500 Hz, ±4% variation, 35–100 ms tails. Based on Perry Cook's PhISEM model. ([freesound.org](https://freesound.org/people/ondrosik/sounds/877663/)) |
| **2. Fairy-light ignition** — [Qvantor, Magic Shimmer Swell](https://freesound.org/people/Qvantor/sounds/880769/) | Synchronize 10 ascending notes C5→A6 to successive illuminated tree bands over 1.2 s. Sines at 1×/2×/3.01×, gains 1/.22/.07, attack 4 ms, decay 450 ms. Finish with sustained C7 at the star. ([freesound.org](https://freesound.org/people/Qvantor/sounds/880769/)) |
| **3. Snowy night** — [TSP-Talk, Quiet Winter Night](https://freesound.org/people/TSP-Talk/sounds/845502/) | Beautifully matched recording description: rural snowfall with intermittent gusts. Extract a traffic-free 20–24 s stereo segment. Alternative: independent pink-noise channels, HP 90 Hz, LP 1.6 kHz; slowly wander BP 350–750 Hz using smoothed random modulation every 4–12 s. ([freesound.org](https://freesound.org/people/TSP-Talk/sounds/845502/?utm_source=openai)) |
| **4. Glass ornament tink** — [RevenginGoat, Glass Tink](https://freesound.org/people/RevenginGoat/sounds/789987/) | Assign each photograph a stable pentatonic note between C5–A5. Additive sines with glass-mode ratios `[1,2.32,4.25,6.63]`, gains `[1,.22,.08,.025]`, decays `[1.3,.55,.25,.12]` seconds, 2 ms attack. Add a tiny noise strike. ([freesound.org](https://freesound.org/people/RevenginGoat/sounds/789987/)) |
| **5. Heart finale** — [interstellarcat, C-major smooth-pad crescendo](https://freesound.org/people/interstellarcat/sounds/787556/) | Swell C3–G3–C4–E4–G4–D5 (Cadd9). Layer triangle and sine voices detuned ±4 cents. Open LP 450→3,200 Hz over 2.8 s, release 4 s. Resolve D5→C5 as heart closes. ([freesound.org](https://freesound.org/people/interstellarcat/sounds/787556/?utm_source=openai)) |
| **6. Wax seal cracking** — [Finnssound, chocolate snap](https://freesound.org/people/Finnssound/sounds/660866/) + [Cerise_Virtuelle, wax stamp](https://freesound.org/people/Cerise_Virtuelle/sounds/759526/) | Use the chocolate recording's final clean snap as brittle wax Foley, not the wrapper. Layer 3–5 noise impulses at 0/7/19/32 ms, BP 1.8–4 kHz, plus a 240→130 Hz triangle thud lasting 55 ms. ([freesound.org](https://freesound.org/people/Finnssound/sounds/660866/)) |
| **7. Envelope unfolding** — [Aurelon, Opening and closing a letter](https://freesound.org/people/Aurelon/sounds/698199/) | Separate flap lift, paper slide and unfold. White noise HP 600 Hz, LP 7 kHz, three irregular 120–300 ms amplitude humps; overlay 20 tiny, uneven crackles. Paper needs both friction and buckling. ([freesound.org](https://freesound.org/people/Aurelon/sounds/698199/?utm_source=openai)) |
| **8. Cabin fireplace** — [Sadiquecat, Inside fireplace](https://freesound.org/people/Sadiquecat/sounds/800660/) | Warm brown noise LP 350 Hz; irregular 2–6 pops/s from BP noise bursts, 800–3,500 Hz, 8–65 ms. Apply LP 1.1 kHz through the distant cabin walls. ([freesound.org](https://freesound.org/people/Sadiquecat/sounds/800660/?utm_source=openai)) |
| **9. Distant church bells** — [TuneSeeker, Distant church bells](https://freesound.org/people/TuneSeeker/sounds/802078/) | Two distant strokes, once during arrival. A3=220 Hz × `[.5,1,1.189,1.4985,2]`; decays `[5,4,2.8,2,1.5]` s. Soft 12 ms strike, LP 1.8 kHz, generous reverb. Ratios follow measured church-bell modes. ([freesound.org](https://freesound.org/people/TuneSeeker/sounds/802078/)) |
| **10. Magic sparkle whoosh** — [Qvantor, Whoosh Magic Sparkle](https://freesound.org/people/Qvantor/sounds/877981/) | Camera transitions only. Noise BP sweeps 350→4,500→900 Hz over 620 ms, Q 1.4; crescendo then rapid fade. Scatter five pentatonic micro-chimes on the trailing edge. ([freesound.org](https://freesound.org/people/Qvantor/sounds/877981/?utm_source=openai)) |
| **11. Couple's footsteps** — [SoundsLikeYukon, Two people walking on snow](https://freesound.org/people/SoundsLikeYukon/sounds/721936/) | Perfect narrative detail: an actual pair walking together. Synthesize heel/toe bursts 110 ms apart, BP noise 400/660 Hz plus granular 1–4 kHz crunch; stagger second walker by 170 ms. ([freesound.org](https://freesound.org/people/SoundsLikeYukon/sounds/721936/)) |
| **12. Page turn** — [OpenGameArt, Book Flip Sounds](https://opengameart.org/content/book-flip-sounds) | Choose three of the 13 WAVs. Alternative: 280 ms noise sweep BP 900→3,800→700 Hz, ending with a soft 180 Hz paper landing. ([opengameart.org](https://opengameart.org/content/book-flip-sounds)) |
| **13. Gift opening** — [DrFahrts, Handling wrapped present](https://freesound.org/people/DrFahrts/sounds/774573/) | Ribbon release: 90 ms rising filtered hiss. Wrapping paper: denser envelope recipe, 400 ms, 35 crackles; lid release: muted 160 Hz impact. ([freesound.org](https://freesound.org/people/DrFahrts/sounds/774573/)) |
| **14. UI hover/tap** — [Kenney UI Audio](https://kenney.nl/assets/ui-audio) | Hover: 880 Hz sine, 16 ms, extremely quiet. Tap: 660→440 Hz triangle over 35 ms plus 4 ms filtered noise. No hover sound on touchscreens. ([kenney.nl](https://kenney.nl/assets/ui-audio)) |

### Shared reverb and performance

Generate one stereo impulse response rather than downloading one. Use a shared parallel `ConvolverNode`, not one per ornament. The impulse must match the context sample rate. ([w3.org](https://www.w3.org/TR/webaudio-1.1/))

```ts
function winterIR(ctx: BaseAudioContext, seconds = 1.65) {
  const sr = ctx.sampleRate;
  const ir = ctx.createBuffer(2, Math.ceil(sr * seconds), sr);
  for (let c = 0; c < 2; c++) {
    const x = ir.getChannelData(c);
    for (let i = Math.ceil(.018 * sr); i < x.length; i++) {
      const t = i / sr - .018;
      x[i] = (Math.random() * 2 - 1) * Math.exp(-6.91 * t / seconds);
    }
  }
  return ir;
}
```

LP the wet return at 5.5 kHz. Start with 3–5% wet paper, 12% ornaments, 25% magic, 35% distant bells. Pre-render complex collision sounds into reusable buffers with `OfflineAudioContext`. Schedule against `ctx.currentTime`, not animation-frame timing. Ramp exponentially to `0.0001`, never zero. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/OfflineAudioContext/startRendering))

### Mix and spatialization

Proposed targets, measured from a representative complete playthrough—not mandatory web standards:

- **Master:** −21 LUFS integrated, ceiling −1.5 dBTP; finale approximately −17 LUFS short-term. ITU gaming guidance provides useful reference levels, including portable-device considerations. ([itu.int](https://www.itu.int/epublications/publication/itu-t-h-872-2024-10-safe-listening-for-video-gameplay-and-esports?utm_source=openai))
- **Beds:** wind −34 LUFS-S; distant fire −39; music −25. **Transient peaks:** UI −28 dBFS, paper −17, glass −15, sleigh −13.
- **Ducking:** reduce music/ambience 4 dB during the letter, 10–14 dB during audible personal videos; 100 ms attack, 700 ms recovery. Validate using FFmpeg `ebur128=peak=true`. ([ffmpeg.org](https://ffmpeg.org/ffmpeg-filters.html))
- Attach one `THREE.AudioListener` to camera. Use `THREE.PositionalAudio` for cabin, church and active ornaments. **r187 explicitly defaults to HRTF**; override `sound.panner.panningModel = 'equalpower'` on phones. Use inverse distance, `refDistance=2`, `rolloffFactor=.65` in metre-scale scenes. Keep UI, letter, wind and music non-positional. Pool 4–6 spatial voices. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/audio/PositionalAudio.js))

### iOS 26 Safari and delivery

- Offer **“Mở thư · Bật âm thanh”** and a silent alternative. Create the listener and call `listener.context.resume()` synchronously inside the genuine click handler, before any `await`. Never block visuals waiting for audio. Handle `interrupted`/`suspended` after backgrounding, with a visible retry control. Test Home Screen reopening separately: Safari 26.2 fixed a related playback regression. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices?utm_source=openai))
- Video previews: `muted playsinline`; explicitly start audible playback from a tap. ([developer.apple.com](https://developer.apple.com/documentation/webkit/delivering-video-content-for-safari?utm_source=openai))
- **Budget:** ≤100 KB intro, ≤600 KB total effects excluding music/video, ≤16 MiB decoded. Use Ogg Opus 96 kbps stereo ambience, 48–64 kbps mono Foley, MP3 fallback, tiny PCM WAV transients. Safari 18.4 added Ogg Opus/Vorbis. Crossfade loops offline; 20 seconds stereo decoded at 48 kHz consumes 7.3 MiB. ([webkit.org](https://webkit.org/blog/16574/?utm_source=openai))

## 3. Additional sources and licence boundaries

- [Freesound CC0-filtered sleigh bells](https://freesound.org/browse/tags/?f=tag%3A%22sleigh-bells%22+license%3A%22Creative+Commons+0%22): use `license:"Creative Commons 0"`. Preserve source URL, creator and licence snapshot in the repository. ([freesound.org](https://freesound.org/browse/tags/?f=tag:%22sleigh-bells%22+license:%22Creative+Commons+0%22))
- **Excellent alternative:** [Sonniss GDC 2026](https://gdc.sonniss.com/) includes 344 Audio’s Magic Christmas Bells 2, Sleigh Movement, Opening Present 1 and Antique Books Slow Page Turns 6. [File list](https://docs.google.com/spreadsheets/d/1MkoGwA6FfgNXhye9wLnY0gNLvjEp4H2iYXM1YxMI6Qs/edit?usp=sharing). [#GameAudioGDC Bundle Licence v2.0](https://sonniss.com/gdc-bundle-license/), effective August 27, 2026: free commercial synchronization, no attribution, no standalone redistribution or AI training. ([docs.google.com](https://docs.google.com/spreadsheets/d/1MkoGwA6FfgNXhye9wLnY0gNLvjEp4H2iYXM1YxMI6Qs/edit?usp=sharing))
- [Pixabay Christmas Sleigh Bells Jingling](https://pixabay.com/sound-effects/musical-christmas-sleigh-bells-jingling-451852/) — [Pixabay Content License](https://pixabay.com/service/terms/): free commercial incorporation, credit optional, no standalone redistribution. Not CC0. ([pixabay.com](https://pixabay.com/sound-effects/musical-christmas-sleigh-bells-jingling-451852/?utm_source=openai))
- **Exclude [BBC Sound Effects](https://sound-effects.bbcrewind.co.uk/licensing).** RemArc does not grant general free commercial rights; separate commercial licensing required. ([sound-effects.bbcrewind.co.uk](https://sound-effects.bbcrewind.co.uk/licensing?utm_source=openai))

## 4. What sounds cheap

- Constant jingling, casino-like reward chords, stock fantasy sweeps on every click.
- Perfectly repeated footsteps, obvious loop seams, shrill glass notes and cathedral reverb outdoors.
- Hearing a distant fireplace as though seated beside it.
- A generic cinematic boom when the heart forms. **Instead, replay the first two ornaments she touched, from opposite sides, resolving together at center.** That is the detail that makes this particular Christmas belong to them.

## Cited URLs

