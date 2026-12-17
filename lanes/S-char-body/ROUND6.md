# Round 6, lane S: hair is now the weakest part — make it premium
Coordinator review of lanes/review/r6-t-faces.jpg (lane T's new faces on your round-5 bodies): eyes and faces improved;
HAIR now looks worst: his back/side hair = chunky blocky shards with hard steps; her side hair = flat strips with
stripey texture; silhouette noisy at 60-90°.
Read research/lane-18-anime-face-design.md hair sections (ramp, angel ring, specular texture, clump construction).
1. Rebuild both hairstyles as layered, tapered clumps (curve-based or sculpted cards with thickness), smooth flow
   lines, strand groups that overlap like anime illustrations, clean tips, no stepped edges; her: long layered hair with
   the braid and side locks framing the face under the beret; him: soft layered short cut with a few accent locks.
2. Hair texture: smooth gradient base, subtle strand lines (not stripes), angel-ring band mask in UV (document channel),
   tip lightening; vertex colours for AO in the roots.
3. Spring-bone friendly: separate chains for side locks / braid / back layers, named per lanes/CHARACTER-SPEC.md.
4. Keep the skeleton contract and lane T's face files untouched (T's branch lane/t-char-face: merge it first so your
   renders show the new faces). Budget: hair ≤ 9k tris each (LOD1 ≤ 4.5k).
Proof: 0/30/60/90/180° renders before/after under 3 light angles + a 667x375 in-game shot if you can run ONE headless
Chromium; re-export her.glb/him.glb (+LOD1).
