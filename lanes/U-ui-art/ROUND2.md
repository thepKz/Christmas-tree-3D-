# Round 2, lane U: skin every remaining screen + more and better art
Coordinator review (lanes/review/r5-walk-667.jpg): walk HUD now looks like a real game. Keep it. Next:
1. Skin every other screen with the same language (you may run ONE headless Chromium at a time now, 844x390, 667x375,
   1366x768; screenshot before/after each): intro (envelope screen buttons), explore dock (Dạo làng, Thư, Xem lại),
   letter reader, memories viewer and its frame, wish input, finale, passcode, rotate-phone guide, full-screen prompt,
   social chat bubbles/phrase wheel (lane Q is placing them now: style via classes), wardrobe panel (lane X, coming:
   provide .ui-panel/.ui-card/.ui-tab components + doc in src/ui/README.md so X uses them).
2. The user allowed 1000-2000 generated images: generate many more variants (aim ≥ 300 this round) for: panel frames,
   tabs, cards, dialog headers with snow/garland ornaments, a loading screen illustration, toast, quick-phrase wheel,
   name plates, a "Dạo làng" hero button, cursor/selection sparkle. Keep the best; total shipped UI assets ≤ 2.5 MB.
3. Micro-interactions: press squash, glow pulse on the active medallion, sparkle burst on tap (CSS, cheap), haptics via
   navigator.vibrate(8) where supported, respects prefers-reduced-motion.
Proof: before/after screenshots of every screen at 667x375 and 1366x768 in lanes/U-ui-art/shots2/.
