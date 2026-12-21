# Rules for Sonnet lanes (read first)

Project: "Giáng sinh của hai ta", a Three.js r187 + TypeScript + Vite Christmas gift game for the owner's girlfriend ("Công Túa").
Phone-first, landscape 844x390 is the main target. Live: https://dang-xinh.minthep.com (private invite only). Debug: `?debug=1` exposes `window.__ctx` (scene, camera, renderer, player), `?debug=perf` shows a frame-time graph.

## pstack rules (lauren-agent)
1. Do not ask questions. Do the work, report in `lanes/<LANE>/result.md`.
2. Prove it runs. Before finishing, run and paste the real output tail of `npx tsc --noEmit` (exit 0), `npx vite build` ("built in"), and `node --test` (pass/fail counts). For visual work you MUST capture screenshots or video yourself and LOOK at them (Read the image). Typecheck passing is not visual proof.
3. Attack the premise: if a fix fails twice, write down the shared assumption, measure it, then fix.
4. Fix at the root (file:line), and grep for every other place with the same bug.
5. Smallest change that gives a premium result. No new dependencies. Delete code you replace.
6. Stay in the paths your brief gives you. Never edit another lane's paths.
7. Text shown to users is Vietnamese, must not contain `·` (U+00B7) or `—` (U+2014).
8. Keys: never print or commit `.env` values or invite links.

## Machine safety (the PC blue-screened twice from too many browsers)
- Wrap EVERY browser run, `vite build`, and video render with the lock: `bash tools/with-lock.sh <command>` (path from repo root; the main repo is C:/Users/Admin/Desktop/JOB/christmas-tree, use that copy of tools/with-lock.sh). Keep each locked job under 15 minutes.
- Headless Chromium via Playwright: `require(require.resolve('playwright', { paths: ['C:/Users/Admin/Desktop/JOB/christmas-tree/lanes/G-story'] }))`. Launch with `args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']`. Close the browser when done.
- To serve your build: `npx vite preview --port <4300 + lane number> --strictPort` in the background, kill it when done (only your own process).
- Shell output short: `| tail`, `| head`.

## Done
- Commit your work + result.md on your lane branch (`git add` only your paths). Never merge, never push, never deploy.
- result.md: Done (what, file:line) / Evidence (commands + output tails, image paths you looked at, numbers) / Not verified / Requests to coordinator.
