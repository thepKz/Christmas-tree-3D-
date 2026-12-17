# Lane R: phone first, landscape, full screen (the couple will mainly play on phones)
User (2026-12-17): "especially it must be playable on phones, full screen, landscape; investigate thoroughly".
Read lanes/coord.md, lanes/ROUND3.md, lanes/TYPE.md (if present). Deep research is being written right now to
`research/lane-16-mobile-fullscreen-landscape.md` and `research/lane-17-mobile-webgl-perf-controls.md` (in the MAIN repo
folder C:/Users/Admin/Desktop/JOB/christmas-tree/research/, not your worktree): poll for them for up to 25 minutes while you
start on the parts that do not depend on them; follow them where they are better than this brief, and cite them.
Owns: `src/mobile/**`, `<head>` meta tags in index.html (viewport, theme-color, apple-*), `public/manifest.webmanifest`,
`public/icons/**`, `src/styles/base.css` (global touch/overscroll rules only; lane P owns typography there: keep edits small),
`lanes/MOBILE.md` (rules for every other lane). Do not edit src/character, src/village, src/sky, src/net, src/social (lanes
K, M, N, O, Q own them): file precise issues for them in lanes/MOBILE.md with screenshots instead.
Module: `createMobile(ctx)` in src/mobile/index.ts (coordinator wires it, call order: before story).
1. **Full-screen landscape shell**:
   - A "Chơi toàn màn hình" step after the envelope (one tap = user gesture): requestFullscreen on <html> (with
     webkit prefix), then screen.orientation.lock('landscape') where supported, Wake Lock while playing; re-request after
     returning from background; graceful when unsupported (no error toasts).
   - iPhone Safari (no element fullscreen on iPhone): detect, show a beautiful one-time guide "Thêm vào Màn hình chính" with
     the share icon steps; the PWA manifest (`display: fullscreen`, `orientation: landscape`, icons 192/512/maskable,
     apple-touch-icon, apple-mobile-web-app-capable / status-bar-style black-translucent) makes it full screen from the home
     screen. Generate the icons with astra-local (a glowing tree on midnight blue, no text).
   - Portrait detection → a designed rotate-device overlay (animated phone turning, glowing, Vietnamese text), the scene
     keeps rendering behind it blurred; never blocks desktop.
   - In-app browsers (Zalo, Messenger, Facebook, Instagram, TikTok): detect via UA, show "Mở bằng Chrome/Safari" with the
     copy-link button and, on Android, an intent:// link to Chrome; still playable if they ignore it.
2. **Gesture hygiene**: no pinch/double-tap zoom, no pull-to-refresh, no swipe-back stealing, no text selection or long-press
   callout on the canvas/controls; but chat input and the letter stay selectable/typeable. Safe-area insets (notch / Dynamic
   Island in landscape) for every fixed UI element. Use dvh/visualViewport; on-screen keyboard in landscape must not break the
   layout (chat box above the keyboard).
3. **Performance on phones**: verify the tier detection picks tier 0/1 on phones, DPR caps, adaptive scale works with the
   GPU timer (iOS has no timer query: frame-time fallback with strong hysteresis is already in src/core/quality.ts; tune it,
   coordinator-owned file but you may edit it for mobile), thermal: after 10 min sustained, step down. Pause rendering when
   hidden; handle WebGL context loss on iOS background (restore cleanly).
4. **Proof (non-negotiable)**: screenshots via Chromium device emulation at 844x390 (iPhone 14 landscape), 915x412 (Galaxy
   S-series landscape), 667x375 (iPhone SE landscape) and portrait 390x844 (overlay), with touch emulation, for: intro,
   envelope, full-screen prompt, explore, walk mode (once K is merged; otherwise the controls placeholder), letter, chat box
   with keyboard. Record GPU/frame numbers from `?debug=perf` at tier 0 and 1. Write `lanes/MOBILE.md`: rules + issue list per
   lane (K controls layout, Q chat/keyboard, G/F UI) with screenshots.
