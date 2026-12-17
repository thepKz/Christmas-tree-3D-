# Round 5, lane AN: re-run V23 on main round 45 (S13 sheet hair landed after your base)
Your round-4 hug is accepted visually (lanes/review/r40-an4-hug.jpg), but on main your own test
"V23: T8 hold, all four landmarks from her" (lanes/AN-anim/kinematics.test.mjs:279) fails: the new S13 fringe sheet
and long hair now occlude her landmarks. Merge main, re-stage head/neck/hair-collider offsets (or the side the face
opens to) so both lids, nose and lips stay unoccluded ≥ 90% of hold frames with the S13 hair, without breaking the
hair physics colliders. Re-shoot hug, cheek kiss, turn-and-smile on both roles. Proof: occlusion table, sheets, node --test green.
