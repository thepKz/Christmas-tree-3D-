# Round 18, lane K: "Genshin-grade" rendering for the VRoid pair (user: "xấu thua xa genshin")
The user compares our VRoid characters with top anime 3D games and calls them ugly. Coordinator
diagnosis from lanes/review/r53-w6-*.jpg and src/character/vrm/index.ts:
- NO OUTLINES: index.ts:99 enables the MToon outline pass only if calls+outlines<=5 AND
  triangles+outline<=24998. Each rig is 17-20k tris, so the ink pass is always OFF. Anime look
  without line art reads as a cheap doll. This is the #1 gap.
- Shading is MToon defaults + W5 tweaks: no ramp, no SDF face shadow, plain hair, flat lighting.
- Characters share the night village light, so they read dull. Top anime games light characters
  with their own key/rim rig.

Build, in NEW files under src/character/vrm/ (e.g. anime.ts) with the smallest hooks in index.ts
(lane W is editing body.ts/animation code for couple actions in parallel; avoid those files):
1. Outlines on: inverted-hull outline with width in screen space, thinner at distance, colour from
   the albedo darkened and warmed (not black), suppressed on the face interior except jaw/chin.
   Raise the per-rig budget to calls <= 6 and triangles (incl. outline) <= 46000 on tier 1/2.
   Tier 0: outline only when the rig is within 8 m of the camera. Keep 6x walk >= 28 fps (measure).
2. Ramp shading: a small ramp texture per material group (skin warm peach, cloth, hair) with a
   crisp but slightly soft terminator; shadow colour saturated, never grey.
3. Face: SDF face-shadow map (generate it for the VroId face UV: bake in Blender headless or
   compute) so the face shadow is a clean anime shape that follows the key light; nose shadow small.
4. Hair: anisotropic "angel ring" highlight band that slides with the view, hair shadow cast onto
   the forehead (screen-space or a depth trick), cool rim from the moon.
5. Eyes: catchlights emissive and slightly bloomed, iris never dimmed by scene light.
6. Character light rig: a per-character key + rim that follow the camera azimuth in a pleasing
   3/4 setup, blended with village light so it stays believable (lamp warm, moon cool).
Proof: same harness as W4-W6 (moon/lamp/fire, close-up 755x889 and play 667x375), before/after,
plus a turntable of 8 angles for the face shadow. Perf table 4x/6x walk. All gates. result18.md.
No questions; do it.
