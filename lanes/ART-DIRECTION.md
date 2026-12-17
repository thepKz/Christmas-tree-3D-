# Art direction v2: "Mộng ảo" (enchanted, dreamlike, otherworldly) — OVERRIDES realism everywhere
User feedback on round 1 (2026-12-17): "needs more contrast, more bloom, bigger, more illusion, more magical and
stranger; right now it is too realistic." Keep all the modelled detail, but push the look from photoreal to a
luminous fairy-tale dream. Think: a Christmas tree glimpsed in a dream, glowing from within under a sky that is
too beautiful to be real. Still unmistakably Christmas and romantic, never horror, never neon-cheap.

Look rules
1. **Contrast**: surroundings sink to deep blue-black (#05081A..#0B1930), the subject is luminous. Crush blacks a little,
   let highlights bloom. The tree must be by far the brightest, most saturated thing on screen.
2. **Bloom**: strong and layered: a tight bright core + a wide soft haze around every light; star-glint / cross-flare on
   the brightest points (star topper, some bulbs, sparkles); light halation on bright edges. Glow is the main material.
3. **Colour**: jewel tones. Gold and rose-gold light, champagne, burgundy, with magical accents of violet, magenta and
   teal/cyan (aurora, iridescence, sparkles). Opalescent / iridescent glass, frosted surfaces that glitter.
4. **Magic in everything**: fresnel rim glow on objects, slow breathing light, floating glowing motes rising (not only snow
   falling), light ribbons spiralling around the tree, slow-motion glowing snow, everything gently alive.
5. **Bigger**: the tree fills 75-85 % of the frame height in explore view on desktop AND phone portrait.
6. **Strange (lạ kỳ), in a lovely way**: a moon too big with halo rings, aurora curling overhead like silk, the snow floor
   like a dark mirror of ice reflecting the tree's glow, stars dense with coloured nebula, mist that glows.
Performance: measured GPU time on main is 1.7 ms at 1024x768 (RTX 3060), so there is headroom for glow, but phones still
need tier 0-1 fallbacks: every new effect must scale with ctx.quality.tier.
