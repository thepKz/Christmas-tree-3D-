# Lane G: the experience (story, camera, UI, audio)
Owns: `src/story/**` (create `src/story/story.css`, import it), `public/audio/`, `public/textures/story/`.
Research: `research/lane-07-gift-ux.md`, `lane-09-interaction-audio.md`, `lane-10-awwwards-art.md` (all main).

Flow (one thumb, touch first; desktop too):
1. Loading/intro: a textured envelope (generate paper + wax seal art via astra-local) with `config.initials` on a burgundy wax
   seal, SVG signature stroke animation while `scene-ready` has not fired. Optional passcode if `config.passcode` set.
2. Tap "Mở quà" -> seal breaks (CSS/GSAP), AudioContext resumes, music starts (synthesised music box or `config.music` file),
   camera flies from high above the forest down to the tree (CatmullRom path, GSAP power3.inOut), `ctx.uniforms.uReveal`
   animates 0 -> 1 over 2.4 s (lights switch on bottom-up), emit `story:phase` reveal.
3. Explore: camera-controls orbit with limits (no going under ground, zoom 3..14 m), gentle auto-rotate when idle, hint chip
   "Chạm vào khung ảnh". On `memory:open` dolly smoothly to the frame (keep the exact pose to return to on `memory:close`).
   On `ornament:tap` play a soft chime at `pitch` (Web Audio, duck music 6 dB on video).
4. Letter: a button "Thư cho em" opens a paper letter (generated paper texture) with typewriter-revealed paragraphs from
   `config.letter`, handwritten-looking signature `config.fromName`.
5. Finale: after the letter, button "Một điều ước" -> emit `finale:heart` with `config.herName`, camera pulls back slowly,
   big serif text `config.finale`, music resolves. Replay button.
- Mute toggle always visible, respects `prefers-reduced-motion`, 44px touch targets, Vietnamese text without `·`/`—`.
- Premium details: custom gold ring cursor on desktop, page transitions with soft blur, no generic spinners.
Budget: DOM/CSS only, no extra draw calls except an optional camera-attached nothing. Bundle ≤ +60 KB gz.
