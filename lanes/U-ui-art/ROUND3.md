# Round 3, lane U: HUD, leaner and more premium (user: "tối ưu hơn nữa về hub")
Audit every HUD element on main at 667x375, 844x390, 932x430 and 1366x768 (walk mode, near partner, near Santa,
inside a house, wardrobe open, chat open). Targets:
- Max 5 always-visible controls in walk mode on phones; the rest folds into one ornate "menu" medallion (radial).
- Top bar: fullscreen + crests (with name tags from config, lane G) + home on the left; letter/chat/mute on the right;
  consistent 44 px hit targets, 12 px safe-area aware gaps, no overlap with notches (env(safe-area-inset-*)).
- Every icon from your astra-local sets, one family; pressed / disabled / notification-dot states; haptics helper
  wired (navigator.vibrate guarded) on press.
- Contextual prompts (door "Vào nhà", Santa "Gặp ông già Noel", bench "Ngồi") as one floating prompt chip near the
  bottom centre, never a second set of buttons.
- Lane Q is reshaping the two-person wheel in round 7: do not touch src/social/**; consume its classes.
Proof: before/after grid at the 4 sizes, element count, overlap test (bounding boxes) in tests/e2e.
