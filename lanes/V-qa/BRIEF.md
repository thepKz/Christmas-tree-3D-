# Lane V: full QA audit (find, prove, report; do not fix product code)
User: "re-check everything". Run the app (npm run dev -- --port 5190 --strictPort in your worktree) and drive it with a
headless Chromium (playwright or puppeteer you may add as devDependency in your worktree only) with touch emulation at
844x390, 915x412, 667x375 (landscape), 390x844 (portrait), and desktop 1366x768 / 1920x1080.
Walk every flow: load, intro, passcode (set one in a temp config), envelope, reveal, full-screen prompt, explore, memories
(open each, video), letter, wish, finale, Dao lang, walk (joystick, run, jump, camera drag, pinch), house doors if present,
social (two pages in the same room via lane O server: chat, emotes), back to story, mute, reload mid-flow, background tab,
slow 3G profile, offline second visit (service worker), WebGL context loss (WEBGL_lose_context), resize/rotate mid-flow.
For each problem: screenshot (circle the spot), steps, URL, size, suspected file:line, severity p1-p3, owner lane.
Output: lanes/V-qa/ISSUES.md + screenshots in lanes/V-qa/shots/, console error log, perf numbers per size (?debug=perf JSON).
Also write tests/e2e/*.mjs scripts you used so the coordinator can rerun them (commit them).
