# Round 7, lane W: couple interactions on the VRoid rigs
W6 merged. Coordinator review of lanes/W-vrm/r6/contact.webp (copy: lanes/review/r53-w6-hug-issue.jpg):

1. HUG IS BROKEN ON VRM: both partners' arms stick out straight and level like a T-pose / salute,
   hands floating in the air at shoulder height, torsos apart, heads not close. Root cause is likely
   the AN-lane interaction clips/IK built for the Blender skeleton (bone names, rest pose, arm
   length, A-pose vs T-pose rest) being retargeted onto VRoid humanoid bones. Find the first wrong
   step (rule 4) and fix there. Target: arms wrap around the partner (his around her back/waist,
   hers around his neck or back), chests close, her head tilted onto his shoulder, sway.
2. Same check for every couple action on VRM: hug, kiss cheek, forehead kiss, back hug, hold hands,
   dance, sit together, look back and smile, spin carry. Each must look natural, hands on the
   body (no floating, no penetration > 1 cm), eyes looking at each other.
3. Him: a thin orange/brown line across the forehead under the bangs (r53-w6-him.jpg). Find source
   (hair shadow band, rim, signature mesh, outline) and remove.
Keep W4-W6 look. Budgets unchanged. Do not touch src/perf/* or src/render/*.
Proof: contact sheet of every action, 3 frames each (start, peak, end), two camera angles, both
leads. All gates. result7.md, commit. No questions.
