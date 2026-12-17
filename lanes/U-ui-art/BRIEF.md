# Lane U: crafted game UI art (every button, icon, frame), not browser defaults
User (2026-12-17, image lanes/review/hud-v2-667x375.jpg): "the buttons must be crafted with real effort, not default;
you may generate 1000-2000 images freely for assets and elements, like proper ornate button frames".
Read lanes/ART-DIRECTION.md, lanes/TYPE.md, lanes/MOBILE.md (HUD zones are fixed: keep positions and sizes, restyle).
Own: `public/ui/**` (assets), `src/ui/**` (skin CSS + helpers), and the VISUAL styling (not behaviour) of: src/character/walk.css,
src/story/story.css (.gs-action, .gs-secondary, .gs-round, dialogs), src/mobile/mobile.css, src/social/**/*.css,
src/memories/**/*.css. Do not change layout zones or JS behaviour; coordinate class names with what exists.
1. Art direction for the UI: an ORIGINAL "winter fairy-tale" game UI: champagne-gold filigree on midnight-blue enamel,
   frosted glass, small gem/star accents, soft glow; cohesive like a premium anime RPG's HUD, but not copied from any game.
2. Generate with astra-local (`node tools/gen-image.mjs <out> "<prompt>" transparent 1024x1024`, ≤ 3 at a time): many
   variants per element (aim 15-30 each), pick the best, iterate prompts. Elements: round action medallion (large, small,
   pressed state), pill button frame (9-slice friendly: plain centre, ornate caps), icon set drawn in one consistent style
   (jump, wave, tree/home, letter, mute/unmute, full screen, chat, voice/mic, hug, hold hands, sit, dance, snowball,
   camera, close, back, next/prev, wish lantern), joystick base ring + knob, dialog/panel frame (9-slice), name plates for
   the character switch (her/him portraits as small round crests), toast/notification frame, progress bar for loading.
   Post-process with Python/PIL: trim, centre, consistent size, alpha clean edges, export webp (+@2x), build atlases.
3. Implement: 9-slice via border-image for frames; icons as masked images (mask-image) so colour states still work;
   states: idle, hover, pressed, disabled, active (gold glow), focus-visible; reduce motion respected; total UI assets
   ≤ 1.5 MB, preloaded (low priority) after first paint.
4. Proof: before/after screenshots of every screen at 844x390, 667x375 and 1366x768 (intro, explore dock, walk HUD,
   letter, memories, social/chat, mobile dialogs), an asset contact sheet `lanes/U-ui-art/sheet.jpg`, and the count of
   images generated vs kept.
