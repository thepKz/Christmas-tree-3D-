# Round 13, lane K: faces must read their 3D form in game (read the "Direction update" at the end of lanes/CHARACTER-LOOK.md)
In game (lanes/review/r36-s12-game.jpg) both faces look washed-out white and flat: the new T7 nose bridge, lips,
contour and blush almost vanish. Root-cause where the form is lost (SDF face shadow overriding normals? exposure /
tone mapping on skin? makeup atlas sampled in the wrong colour space?), fix there. Target: soft light from the key
with a gentle shadow on the nose side and under the lower lip, warm skin with subtle subsurface tint, blush and lip
gloss visible, eyes with a sharp catchlight; no plastic shine, no pure white. Keep 4/6 draws per character and the
tier budgets. Proof: in-game 667x375 close-up and play distance at 0/30/60°, under moon, lamp and fire, before/after.
