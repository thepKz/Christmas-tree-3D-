# Round 8, lane W: no T-pose anywhere (root fix) + sit/dance on VRM
W7 merged (studio.ts/studioLight.ts kept K's version; your `male` forehead arg dropped - K19 already
removes the forehead line). Review of lanes/W-vrm/r7/contact-*.webp:
- Peaks of hug/cheek/forehead/backHug/liftSpin are good now.
- But every START/END frame, SIT (him arms straight out), DANCE (arms forward/out) and the
  a1 angle frames show arms horizontal = T-POSE. The user's phone also shows T-pose in the closing
  scene (lanes/review/r58/phone-closing-tpose.jpg, lane G is on that scene).
ROOT (rule 4): VRoid rest pose is a T-pose; the old Blender rig rested in an A-pose. Any path that
does not drive the arms leaves them horizontal. Fix ONCE at the source: a relaxed base pose
(arms down ~70-75 deg, slight elbow bend, relaxed fingers) applied to every VRM as the bottom layer
before locomotion/performer/IK, so un-driven bones fall back to relaxed, never T. Then check every
consumer: idle, walk/run/jump/glide, couple actions incl. sit and dance, wardrobe preview, portrait,
closing scene, Santa/sleigh, photo, memories. Leave a NOTE for lane G (lanes/NOTE-W8-G.md) with the
API so the closing scene uses it.
Also: sit must look seated side by side (hands on knees or holding hands), dance must be a slow
couple dance (hands joined / on waist-shoulder) with feet moving, not arms stiff.
Proof: contact sheets like r7 for all 9 actions incl. start/end, plus idle/walk/run and a frame of each
scripted scene. Automated test: no upper-arm bone within 25 deg of horizontal in any sampled frame
outside actions that need it. All gates. result8.md, commit. Do not edit camera (CT) or partner AI (Q).
