# Lane SW-webqa: phone UX audit and fixes (lauren-agent §10)

Audit the whole journey at 844x390 (main target, landscape phone, hasTouch, deviceScaleFactor 2), 390x844 portrait, 1366x768 and 1920x1080:
welcome screen, envelope, after the film, village HUD (joystick, action wheel "together" menu, buttons, objective line, wardrobe, memories/album, photo mode, snowball game, settings), letter, finale.

For each screen: screenshot, then check by machine AND by eye:
- no horizontal/vertical scrollbar on the page (known bug: a horizontal scrollbar at 844x390 on the "Chào mừng trở lại" screen), no element overflowing the viewport;
- no overlapping controls, no clipped or cut-off text, touch targets ≥ 44 px, text ≥ 13 px, readable contrast on the 3D scene;
- nothing covers the character in normal walking view more than necessary;
- portrait phone shows the "rotate to landscape" prompt cleanly.
Write each finding as an issue line in result.md: screenshot path (with viewport), selector, measured numbers, file:line of the cause.
Then fix them at the root.

## Owned paths
src/ui/**, src/mobile/**, src/styles/**, src/social/*.css, src/wardrobe/*.css, src/memories/*.css, lanes/SW-webqa/.
NOT src/story/** (lane SE-envelope owns it; list story issues under "Requests to coordinator").

## Evidence required
before/after screenshots for every fix at the same viewport, a machine check script lanes/SW-webqa/audit.cjs that prints overflow/overlap/target-size findings (0 after), tsc, vite build, node --test tails.
