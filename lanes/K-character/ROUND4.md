# Round 4, lane K: character beauty pass (the user's girlfriend loves high-end anime games: this must impress)
Evidence: `lanes/review/r3-walk-front.jpg`, `r3-walk-back.jpg` (1024x768): silhouettes and outfits read well, but faces are
flat and simple (eyes small details, no SDF face shadow visible, mouth/nose missing), hair is a solid shell without strands
or the anisotropic highlight band, hands are blocks, the boy's colours fall into the dark background (needs rim light).
Fix, in order: 1) face: layered anime eyes (iris gradient, pupil, two highlights, upper lash line, eyelid shadow), brows,
small nose shadow, mouth with expressions (smile, open, blink every 3-6 s, look-at); generate original face textures with
astra-local at 1024 and bake as an atlas; SDF face shadow working. 2) hair: strand cards/clumps with tips, angel-ring
highlight, ahoge, side locks with spring physics. 3) hands: mitten/glove shapes with thumb; 4) rim light tinted by the tree
glow and lanterns so both characters pop off the dark; 5) outfit detail: coat buttons, seams, scarf knit texture and fringe,
fur trims, boots laces; 6) idle variety (look around, rub hands for warmth, breath vapour puffs in the cold).
Proof: close-up front / 3-4 / back for both characters at 1366x768 and 844x390, same angles as before, GPU ms.
