# Round 6, lane Q: chat missing in the default build (V03)
Issue list with screenshots, repro commands and file:line: lanes/V-qa/ISSUES.md (shots in lanes/V-qa/shots/). Rerun the e2e scripts in tests/e2e/ to prove each fix (before/after). You MAY run ONE headless Chromium at a time.
V03 (p2): two connected pages receive gestures but have 0 chat buttons: src/social/index.ts:13 and channel.ts:17 exist
but src/main.ts factory list and src/net/index.ts:44 never wire them. Wire them yourself (main.ts factories + net
config), keep lane U's skin classes, prove with tests/e2e/network.mjs social (no test plugin): each page sends and
receives chat, voice button present, quick phrases, keyboard open on 844x390.
