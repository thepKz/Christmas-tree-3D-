# Lane 12: Joyful Christmas music: public-domain carols, arrangement, sourcing

> model gpt-6.3-astra xhigh · 39 web searches · 405s · attempt 1

# Giáng sinh của hai ta — Christmas music direction

## 1. Verdict

**Create a bespoke, gently swinging Christmas medley using real instrument samples.** Think of a small jazz ensemble playing beside a fireplace, with a little orchestral Christmas magic outside the window. Joyful first, romantic second, never melancholy or childish.

Use **Jingle Bells → Deck the Halls → original love theme → Joy to the World**, with recurring sleigh bells and sparkling celesta. Render the accompaniment offline for production; retain interactive musical accents in Web Audio.

Best ready-made alternative: **Kevin MacLeod’s Nouvelle Noel**. Its jazz instrumentation and bright, relaxed character are unusually well matched to this brief. ([remote.incompetech.com](https://remote.incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1700072&utm_source=openai))

## 2. Concrete implementation, ranked by impact

### ① Establish the Christmas sound immediately

- **120 BPM, D major, 4/4, 58–61% swing.** At 120 BPM, place swung offbeats approximately 295–305 ms after each quarter-note onset.
- Warm acoustic piano carries the melody; celesta answers. Glockenspiel doubles only selected phrase endings an octave higher.
- Real sleigh bells, bouncing pizzicato strings, walking upright bass, brushed snare on beats 2 and 4, restrained cymbal swishes.
- Sustained strings swell underneath the romantic passages. Keep percussion and bells noticeably quieter than the piano.
- Introduce a personal five-note motif, **F♯–A–B–A–F♯**, corresponding to the five syllables of *Giáng sinh của hai ta*. Reprise it when the heart forms.

### ② Arrange a seamless 2:24 medley

| Bars | Time | Arrangement |
|---|---|---|
| 1–4 | 0:00 | Sleigh-bell pickup, celesta motif, recognizable Jingle Bells quotation; tree illuminates. |
| 5–20 | 0:08 | Jingle Bells chorus, piano lead, playful pizzicato answers and brushed swing. |
| 21–36 | 0:40 | Deck the Halls; walking bass, glockenspiel answering the *fa-la-la* phrases. |
| 37–44 | 1:12 | Original romantic theme, half-time feel, piano and warm strings; bells disappear. |
| 45–60 | 1:28 | Joy to the World, broad strings and bright descending melody; restore rhythm section gradually. |
| 61–68 | 2:00 | Jingle Bells reprise interleaved with the couple’s motif. |
| 69–72 | 2:16 | Decrescendo, Em9 → A13 turnaround, sleigh-bell pickup into bar 1. |

**Harmony:** favor D6/9, Bm7, Em9, A13, Gmaj9. For the love theme try `Dmaj9 | F♯m7 | Gmaj9 | Gm6 | D/F♯ | B7 | Em9 | A13`. The borrowed minor IV supplies a fleeting emotional ache before returning home. Voice D6/9 as bass D2, upper F♯3–A3–B3–E4.

Humanize accompaniment by ±8–14 ms and ±5–9 MIDI velocity units; slightly roll piano chords. Alternate two or three recordings of repeated bells. Use one shared 1.3–1.8-second warm room reverb, approximately 10–15% wet.

### ③ Make the score respond to their memories

- **Envelope tap:** resume audio immediately; play a delicate bell flourish.
- **Opening a photograph:** one soft, chord-compatible celesta note; avoid playing a complete jingle on every tap.
- **Video:** duck accompaniment by 14–18 dB over 250 ms; recover over 800 ms.
- **Letter:** switch to a separately loopable piano-and-strings variation at the next bar boundary.
- **Heart finale:** return to the full ensemble, resolve A13 → D6/9 precisely when the particles meet.

Schedule visual accents from the audio clock. Do not force users to reach the letter or finale at predetermined timestamps.

### ④ Build a tiny sampler, not a full synthesizer

Extract approximately 30–45 useful samples offline, with pitched roots every 3–5 semitones, two velocity layers for piano, and round-robin percussion. Concatenate into a mono audio sprite with JSON offsets.

```ts
const buf = await ctx.decodeAudioData(
  await (await fetch('/audio/xmas.mp3')).arrayBuffer()
);

function note(t: number, midi: number, s: Sample, velocity: number) {
  const src = ctx.createBufferSource();
  const gain = ctx.createGain();
  src.buffer = buf;
  src.playbackRate.value = 2 ** ((midi - s.root) / 12);
  gain.gain.value = velocity ** 1.6;
  src.connect(gain).connect(musicBus);
  src.start(t, s.offset, s.duration);
}
```

Add short attack/release ramps and cap simultaneous voices at 20–24. Schedule every 25 ms, approximately 120 ms ahead using `AudioContext.currentTime`, never directly from the Three.js render loop. Reuse `THREE.AudioListener.context`; connect the music bus to `listener.getInput()`. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start?utm_source=openai))

**Mobile budget:** 36 seconds of mono samples at 96 kbps ≈432 KB downloaded, 6.9 MB decoded at 48 kHz. A complete 144-second stereo buffer consumes 55.3 MB decoded. Prefer streaming a pre-rendered backing track through a media element, keeping only interactive sounds buffered. Supply MP3 fallback for pre-iOS 18.4 Safari. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/AudioBuffer))

## 3. Sources with licenses

### Public-domain compositions

These historic melodies are strong international public-domain candidates. Copyright remains territorial; no single database guarantees worldwide clearance. **Modern arrangements, translations, MIDI performances and recordings have separate rights.** ([wipo.int](https://www.wipo.int/en/web/treaties/ip/berne/summary_berne?trk=article-ssr-frontend-pulse_little-text-block&utm_source=openai))

| Composition | Historic basis | Recommended use |
|---|---|---|
| Jingle Bells | Pierpont, 1857 | Main hook ([loc.gov](https://www.loc.gov/item/2023812429/?utm_source=openai)) |
| Deck the Halls | Welsh tune, published 1784 | Playful centerpiece ([imslp.org](https://imslp.org/wiki/Deck_the_Halls_(Welsh_Folk_Music))) |
| Joy to the World | Watts 1719; ANTIOCH, 1830s | Triumphant reveal ([hymnary.org](https://hymnary.org/hymn/CYBER/3419?utm_source=openai)) |
| O Christmas Tree | Traditional German; text 1824 | Romantic waltz ([library.osu.edu](https://library.osu.edu/site/copyright/2018/12/21/public-domain-christmas-songs/)) |
| Up on the Housetop | Hanby, 1864 | Gift-opening cue ([ohio.org](https://ohio.org/travel-inspiration/articles/hanby-house-up-on-the-housetop-holiday-song?utm_source=openai)) |
| Jolly Old St. Nicholas | In print by 1874 | Playful secondary theme ([piano.org](https://piano.org/songs/christmas/jolly-old-st-nicholas/?utm_source=openai)) |
| God Rest Ye Merry, Gentlemen | Traditional English, documented circa 1850 | Minor-key contrast ([hymnary.org](https://hymnary.org/tune/god_rest_you_merry_11554?utm_source=openai)) |
| Silent Night | Gruber/Mohr, 1818 | Letter only ([musopen.org](https://musopen.org/music/31009-silent-night/?utm_source=openai)) |

**We Wish You a Merry Christmas:** traditional antecedents, but its familiar documented arrangement is Warrell’s 1935 version. Avoid treating that particular score as universally public domain. ([bristol.ac.uk](https://www.bristol.ac.uk/news/2017/december/we-wish-merry-christmas.html?utm_source=openai))

Excellent transcription resource: [Mark Feezell’s 41 Christmas Carols](https://drfeezell.com/wp-content/uploads/christmas-carols-solo-oboe.pdf), **CC0 1.0**, 2024. Includes the principal melodies above. ([drfeezell.com](https://drfeezell.com/wp-content/uploads/christmas-carols-solo-oboe.pdf#page=18))

### Ready-made recordings

Ranked by likely creative fit from published instrumentation and metadata, not listening tests. Sizes correspond to documented file versions; MB values follow Commons’ display.

| Track / exact source | Duration | Size | License |
|---|---:|---:|---|
| [Nouvelle Noel — MacLeod](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Nouvelle%20Noel.mp3) · jazz, bells, vibraphone | 3:11 | 5.84 MB | CC BY 4.0 ([remote.incompetech.com](https://remote.incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1700072&utm_source=openai)) |
| [We Wish You — MacLeod](https://incompetech.com/music/royalty-free/mp3-royaltyfree/We%20Wish%20You.mp3) · accelerating orchestral arrangement | 2:18 | 5.38 MB | CC BY 4.0 ([incompetech.com](https://www.incompetech.com/music/royalty-free/index.html?isrc=USUAN1100369&utm_source=openai)) |
| [Jingle Bells — MacLeod](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Jingle%20Bells%203.mp3) · piano, glock, celesta | 1:42 | 3.99 MB | CC BY 4.0 ([remote.incompetech.com](https://remote.incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100187&utm_source=openai)) |
| [Oh, Christmas Tree — MacLeod](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Oh%20Xmas.mp3) · jazzy guitar/piano | 0:49 | 1.97 MB | CC BY 4.0 ([incompetech.com](https://www.incompetech.com/music/royalty-free/index.html?isrc=USUAN1100366&utm_source=openai)) |
| [Christmas Eve — TRG Banks](https://commons.wikimedia.org/wiki/File:TRG_Banks_-_01_-_Christmas_Eve.ogg) · ambient alternative | 2:00 | 2.97 MB | CC0 1.0 ([commons.wikimedia.org](https://commons.wikimedia.org/wiki/File:TRG_Banks_-_01_-_Christmas_Eve.ogg)) |
| [Snowfall — TRG Banks](https://commons.wikimedia.org/wiki/File:TRG_Banks_-_03_-_Snowfall.ogg) · letter alternative | 2:36 | 3.38 MB | CC0 1.0 ([commons.wikimedia.org](https://commons.wikimedia.org/wiki/File:TRG_Banks_-_03_-_Snowfall.ogg)) |
| [O Tannenbaum — Gerloff](https://commons.wikimedia.org/wiki/File:%22O_Tannenbaum%22.ogg) | 0:45 | 681 KB | CC0 1.0 ([commons.wikimedia.org](https://commons.wikimedia.org/wiki/File:%22O_Tannenbaum%22.ogg)) |

Additional finds:

- [Deck the Halls — John Bartmann](https://freemusicarchive.org/music/John_Bartmann/public-domain-lofi-xmas-sludge/deck-the-halls-1/), FMA **CC0 1.0**, 2:33. [Commons OGG](https://commons.wikimedia.org/wiki/File:John_Bartmann_-_Deck_The_Halls.ogg) is 3.47 MB, 2:34, marked **CC BY 4.0**; credit him if using that copy. ([freemusicarchive.org](https://freemusicarchive.org/music/John_Bartmann/public-domain-lofi-xmas-sludge/deck-the-halls-1/?utm_source=openai))
- [Jingle Bells Christmas Swing — JuliusH](https://pixabay.com/music/traditional-jazz-jingle-bells-jazzy-style-christmas-swing-music-1284/), 1:28, MP3. [Pixabay Content License](https://pixabay.com/service/terms/), commercial integration and adaptation allowed, attribution optional, standalone distribution prohibited. Original size not published. ([pixabay.com](https://pixabay.com/music/traditional-jazz-jingle-bells-jazzy-style-christmas-swing-music-1284/))
- [Musopen Christmas catalog](https://musopen.org/music/form/christmas-carols/): useful score reference; I could not verify a sufficiently documented recording with both license and file size for this shortlist. ([musopen.org](https://musopen.org/music/form/christmas-carols/?utm_source=openai))

MacLeod’s current Incompetech listings grant [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); some older Commons mirrors retain CC BY 3.0. Archive the applicable license and include visible credits identifying track, creator, source, license and edits. ([creativecommons.org](https://creativecommons.org/licenses/by/4.0/))

### Sample libraries — download locally, ship only extracts

| Source | Original size | License / purpose |
|---|---:|---|
| [VCSL](https://versilian-studios.com/vcsl/) | 5 GB | **CC0 1.0**; real sleigh bells, glockenspiel, chimes, upright piano. ([versilian-studios.com](https://versilian-studios.com/vcsl/?utm_source=openai)) |
| [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | 3 GB | **CC0 1.0**; orchestral strings; smaller packs available. ([versilian-studios.com](https://versilian-studios.com/vsco-community/?utm_source=openai)) |
| [FreePats Upright KW](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html) | 2.9 MiB compact FLAC | **CC0 1.0**; intimate piano. ([freepats.zenvoid.org](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html)) |
| [Meatbass](https://github.com/sfzinstruments/karoryfer.meatbass) | 242 MB | **CC0 1.0**; four-layer plucked double bass. ([github.com](https://github.com/sfzinstruments/karoryfer.meatbass)) |
| [Brush drum kit](https://freesound.org/people/Srirachasocks/sounds/843460/) | 52.5 MB | **CC0 1.0**; raw jazz kit, January 2026. ([freesound.org](https://freesound.org/people/Srirachasocks/sounds/843460/?utm_source=openai)) |
| [Sleigh bells](https://freesound.org/people/ondrosik/sounds/877669/) | 160.8 KB | **CC0 1.0**; individual shake, November 2026. ([freesound.org](https://freesound.org/people/ondrosik/sounds/877669/?utm_source=openai)) |
| [Salamander Grand V3](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html#SalamanderGrandPiano) | 394 MiB WAV archive | **CC BY 3.0**, Alexander Holm; 16 velocity layers. ([freepats.zenvoid.org](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html)) |
| [FluidR3 GM](https://packages.debian.org/trixie/fluid-soundfont-gm) | 145,172 kB installed | **MIT**; retain copyright/license notices. ([packages.debian.org](https://packages.debian.org/trixie/fluid-soundfont-gm)) |
| [GeneralUser GS 2.0.3](https://github.com/mrbumpy409/GeneralUser-GS) | 30.7 MB RAM | **GeneralUser GS License v2.0**; commercial music allowed, but author acknowledges uncertain sample provenance. Prefer CC0 alternatives. ([github.com](https://github.com/mrbumpy409/GeneralUser-GS/blob/main/documentation/LICENSE.txt?utm_source=openai)) |

## 4. Pitfalls — what sounds cheap

- Continuous high-pitched bells, naked sine-wave melodies, identical MIDI velocities and perfectly quantized piano.
- A relentless children’s sing-along tempo, or the opposite mistake: sleepy ambient piano throughout.
- Reverb on everything, sub-bass that disappears on phone speakers, and abrupt loop boundaries. Wrap reverb tails into the beginning and test ten consecutive loops.
- Restarting the soundtrack whenever a gift opens. Preserve musical continuity.
- Assuming Jingle **Bell Rock**, Winter Wonderland or modern pop Christmas hits are public domain. They are not equivalent to historic carols. ([library.osu.edu](https://library.osu.edu/site/copyright/2018/12/21/public-domain-christmas-songs/))
- Autoplay, no mute control, or music drowning out the couple’s actual voices.

**Spend the effort on the real piano, varied sleigh bells and a recurring personal melody.** Those three details will make this feel like *their Christmas*, rather than a generic Christmas website.

## Cited URLs

