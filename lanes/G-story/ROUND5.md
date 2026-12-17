# Round 5, lane G: the opening must feel magical but never make her wait
Issue p1 (image lanes/review/issue-reveal-slow-667.jpg, 667x375): from tapping "Mở quà" until "Dạo làng" is usable takes
~35-40 s on the coordinator's machine (it was loaded; measure on an idle tier-1 profile too). Users drop off; it also
looks stuck (envelope with cracked seal held for many seconds).
1. Measure each phase (seal crack, letter rise, card, camera fly-in, dock) with performance.mark; write the table.
2. Target: first interactive control in ≤ 8 s after tap; whole cinematic ≤ 14 s; every phase skippable by a tap
   anywhere (a subtle "Chạm để bỏ qua" hint after 2 s); second visit (localStorage) offers "Vào thẳng làng" on the intro.
3. No frozen frames: each phase must keep moving (sparkles, parallax), and assets for the next phase preload during the
   previous one (no waiting on network/shader compile: use renderer.compileAsync before the fly-in).
4. Use lane U's skin classes for any new UI. Do not touch src/character or src/social.
Proof: phase table before/after, screenshots at 667x375 and 1366x768, ONE headless Chromium.
