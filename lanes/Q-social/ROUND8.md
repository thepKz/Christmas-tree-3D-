# Round 8, lane Q: chat bubble clipping (p2)
lanes/review/issue-bubble-clip-667.jpg (667x375, main 019fbc9+): the partner's bubble reads "Đi thêm một vòng nh" —
the text is cut at the right edge instead of wrapping. Root cause in src/social/** bubble layout (fixed width +
overflow hidden / ellipsis-less clip?). Fix: wrap to max 2 lines, max-width ~ 42vw on phones, auto width for short
lines, tail centred on the speaker's head, keep inside the viewport (clamp to safe area), Vietnamese diacritics not
clipped vertically. Grep every other bubble/label with the same CSS pattern and fix them all.
Proof: 667x375 and 844x390 with a short, a long (60 chars) and a 2-line message; e2e bounding-box test.
