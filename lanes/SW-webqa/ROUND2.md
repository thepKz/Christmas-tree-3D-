# Lane SW-webqa, round 2

Round 1 merged to main (thanks). Coordinator review of after/hud-1366x768.png and after/hud-844x390.png found what the machine audit missed:
1. Nameplate under the left avatar is cut to "Công T..." at 1366x768 (top-left, under the red-haired avatar). The full name must show ("Công Túa"), or the plate must be sized so it never truncates. Check all viewports.
2. The objective "Lá thư dưới cây" appears TWICE at the same time: a pill at top-centre AND the objective card at the left ("Lá thư dưới cây 1/6 Đọc thư"). Keep one (the left card, which is tappable and has the step count) and remove the duplicate, unless the top pill is a short-lived toast; if it is, make it disappear after ~3 s. Find the root in code.
3. Your round-1 audit could not open: together menu, wardrobe, settings, photo mode, snowball game, album grid, finale; and on portrait/desktop the HUD never opened. Fix the audit script first (the game exposes `window.__ctx` with ?debug=1; buttons can be clicked with element.click() through page.evaluate when taps time out), then audit those panels at 844x390 and 1366x768, and fix what you find in your owned paths.
4. Add the audit as a node test only if it can run without a browser; otherwise keep it a script and document the command in result2.md.

Owned paths: as round 1, plus src/story/guide.css and src/story/guide.ts (the objective card) — NOT story.css/view.ts/camera.ts/opening.ts (lane SE owns those right now).
Evidence: before/after screenshots per fix at the same viewport, audit output before/after, tsc, vite build, node --test tails. Write lanes/SW-webqa/result2.md and commit.
