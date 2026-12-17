# Round 10, lane Q: V25 p3 — heart particles cross her lips during the hug (lanes/V-qa/ISSUES.md V25, shots/r10/heart.webp)
src/social/effects.ts:270: hug hearts orbit through the couple's centre and pass over her mouth/chin. Keep particles
out of a screen-space face mask for both faces (project the head landmarks, push or fade particles inside), like the
kiss branch at :277 already splits them. Check both roles, with and without wings. Proof: before/after sheets at
667x375, node --test green.
