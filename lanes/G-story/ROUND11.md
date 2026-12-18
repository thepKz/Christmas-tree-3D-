# Lane G, round r58: closing scene with the VRoid characters
Read lanes/r58-PHONE-ISSUES.md and lanes/review/r58/phone-closing-tpose.jpg. Own P1-A:
in the closing scene (src/sky/closing.ts, "Bỏ qua") both VRoid characters stand in T-POSE and her
eyes are black blobs. Find the root (the scene probably poses/animates the old Blender rig API, or
skips the VRM update/expressions/spring bones and the K18 studio lighting uniforms). Make the closing
scene use the same animation, expression and lighting path as gameplay: a tender pose (holding hands
or hug, looking at each other / up at the sky), eyes normal, blink. Check every other scripted
scene/cutscene (Santa visit, sleigh ride, letter, photo, memories) for the same bug.
Proof: frames of each scene on 844x390 before/after. All gates. result-r58.md, commit.
Do not edit src/character/vrm/* except the smallest hook if unavoidable (note it).
