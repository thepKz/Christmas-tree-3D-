# Round 6, lane K: runtime anime face + hair shading per research 18 (three.js)
Read research/lane-18-anime-face-design.md §4.7 onward (three.js r187 implementation) and the hair/skin ramp sections.
Lane T is producing, in parallel: face_sdf.webp (+ face_sdf.md convention), an "eye_over" mesh/material for eyes and
brows, smoothed-normal outline data, new shape keys. Build the runtime side now with a fallback when T's files are not
there yet (keep current look): face SDF shadow (light angle per head, computed once per frame), eyes/brows drawn over
hair (render order + depth/stencil within the head), hair ramp + angel-ring specular band + rim, skin two-tone ramp with
warm shadow and soft subsurface tint, outline width by distance using smoothed normals, eye highlight that follows the
camera slightly. Must also apply to VRM models via lane W's runtime (MToon parameters tuned to match; do not edit W's
files: give W a patch file if needed). Tier 0 keeps it cheap.
Proof: close-ups at 3 light angles, walk view 667x375 and 1366x768 before/after, GPU ms.
