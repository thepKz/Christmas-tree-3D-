# Round 2, lane O: network robustness (V04, V05) + letter label
Issue list with screenshots, repro commands and file:line: lanes/V-qa/ISSUES.md (shots in lanes/V-qa/shots/). Rerun the e2e scripts in tests/e2e/ to prove each fix (before/after). You MAY run ONE headless Chromium at a time.
V04 (p2): on slow 3G, "Vào luôn" opens but the letter shows "Chưa tải được thư" (gift/config.json request aborted;
src/net/boot.ts:81/:45/:63). Letter/config must be first priority, retried, and cached; never lose the letter.
V05 (p2): offline reopen keeps video but loses GLBs (village houses 9 -> 0, plinth) because public/sw.js:105 ignores
non-GET and src/core/gltf.ts:11 does HEAD before GET. Fix at the root (drop the HEAD or let SW answer HEAD from cache),
prove offline reopen identical to online.
Also: the explore dock button reads "Thư gửi Em" — must use config herName ("Thư gửi Công Túa"), grep every
"Em" placeholder in UI strings that should be herName.
