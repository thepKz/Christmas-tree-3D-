# Lane F: memories (photos + video) living in the tree
Owns: `src/memories/**`, `src/memories/memories.css` (import it from your module), `public/textures/memories/`.
Research: `research/lane-07-gift-ux.md` (main), `lane-10-awwwards-art.md` (details 6, 10, 12), `lane-09-interaction-audio.md`.

- Each memory in `ctx.config.memories` hangs at `memorySlots(n)[i]` as a **physical object**: brass/gold bevelled frame
  (real geometry, engraved back, hanging cord + small bow) OR a polaroid with cream paper border (paper texture generated via
  astra-local, slight curl) with the date handwritten-style under it. Mix both. Preserve aspect ratio, sRGB textures,
  slight glass reflection (envMap) over the photo but keep faces readable (photo unlit / emissive ~1.0 so it is not dark).
- Video memories: show poster on the frame; when opened play `<video playsinline muted>` as `VideoTexture` on the frame AND
  in the lightbox; only one video decodes at a time; pause when closed.
- Interaction: tap/click a frame (raycast; push frames into `ctx.interactive`), emit `ctx.emit('memory:open', {index, object})`,
  then open a gorgeous fullscreen HTML lightbox (photo/video large, caption in Source Serif 4 italic, date/place small,
  next/prev arrows, swipe on mobile, Esc/close), emit `memory:close` on close. Frames gently sway with uWind.
  Hover on desktop: frame tilts toward the cursor slightly.
- Text Vietnamese, no `·` or `—`.
Budgets: ≤ 3 draw calls per memory, textures ≤ 1024 px on tier 0-1.
