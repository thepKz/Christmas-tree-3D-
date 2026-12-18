# Round 19, lane K: clean anime faces (follow-up to K18)
K18 merged. Coordinator review of proof18/lamp.webp, moon.webp, her-turn.webp:
1. Face shadow is muddy: at front and 3/4 views her face gets a large soft grey-pink shadow over
   one cheek and under the eye, which reads dirty. Top anime games keep the face almost fully lit,
   with ONE clean shadow shape (SDF) only when the key light is clearly to the side, plus a tiny
   nose shadow. Make the face lit side dominate (>= 80% of visible face area lit at camera-key
   azimuth +-45 deg), sharp edge, warm shadow tint, no shadow under the eyes.
2. Orange/brown line across the forehead under the bangs on BOTH characters (visible in W6 and K18
   shots, e.g. lanes/review/r54-k18-ink.jpg). Find the source (texture seam on the VRoid face atlas,
   hair-shadow band, outline of the hairline, rim) and remove it. Lane W also has this on its list;
   whoever lands first wins - coordinate via a NOTE in lanes/.
3. Outline on the face: keep the jaw/chin line, but no ink at the nose bridge or inner eye area.
4. Bloom the eye catchlights slightly so eyes sparkle at play distance.
Same harness and proof as K18 (+ 8-angle turntables for both). Perf within K18 numbers. All gates.
result19.md. Avoid src/character/vrm/body.ts and animation files (W). No questions.
