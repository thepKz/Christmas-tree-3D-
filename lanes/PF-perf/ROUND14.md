# Round 14, lane PF: crisp rendering on real phones (P1-B in lanes/r58-PHONE-ISSUES.md)
User's iPhone renders the whole game pixelated/blocky (lanes/review/r58/phone-overview-pixelated.jpg,
video sheets). It was on tier 0. Find the root: refineMobileTier (plazaLink() forces tier 0),
render-scale/DPR caps, dynamic resolution, PF11 distance.ts low-res distant views, post chain.
Rules: an iPhone 12+ / recent Android flagship must get >= tier 1 and render at DPR >= 2 x 0.75
(or native with FXAA/SMAA), distant views captured at >= the screen resolution or not used on
those devices; text on signs must be readable. Low-end phones may stay tier 0 but must not look
like pixel art: prefer lowering effects over resolution, minimum render scale 0.75 of CSS px x DPR.
Keep the 4x/6x walk targets (measure). Proof: same-scene before/after at 844x390 DPR 3 iPhone UA
and Android UA, and the tier/DPR/render-scale chosen for each. All gates. result14.md, commit.
