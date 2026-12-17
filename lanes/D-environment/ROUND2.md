# Lane D round 2
1. [p1] Snow ground reads flat grey (r1-wide, r1-mobile): needs visible sparkle glints, soft drifts with self-shadowing
   (fake AO in shader), blue shadows, footprints path towards the cabin, and darker contact under gifts and the tree.
2. [p1] Aurora is too faint and the sky too flat-blue: richer midnight gradient, more visible (but not dominating) aurora
   curtains with slow motion, a few clouds lit by the moon.
3. [p1] Cabin (from `public/models/cabin.glb`): wreath with bow on the door, candles/warm glow in windows, smoke from chimney,
   string lights on the eaves, snow on the roof edge. If cabin.glb lacks a piece, add it procedurally in your module.
4. [p2] Fog and depth: subtle ground mist band, distant forest fading to blue, moon god-rays (cheap).
Budget: ≤ 300k tris tier 2, ≤ 25 calls, GPU ≤ 2.5 ms tier 1.

## Art direction addendum (read lanes/ART-DIRECTION.md, it overrides realism)
5. [p1] Dream sky: deep blue-black with dense coloured stars and nebula wisps (violet/teal/rose), aurora curling overhead
   like silk (more saturated, slowly flowing), a moon far too big with soft halo rings.
6. [p1] Ice-mirror floor near the tree: dark glossy snow/ice that reflects the tree's glow (cheap fake: a mirrored, blurred,
   faded copy of the bright tree silhouette / light pool on the ground, plus sparkles), fading into powder snow further out.
7. [p1] Mountains and forest go to soft silhouettes in glowing haze (less detail, more atmosphere), glowing mist band.
