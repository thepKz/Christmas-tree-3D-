# Round 6, lane CT: smooth third-person camera in tight spaces + her hands + frame time

User (20/12, phone, Grep free): "khi chạy nhanh hay di chuyển, ở góc hẹp nhỏ trong nhà, camera góc nhìn thứ ba giật và rất khó nhìn" + "tay của nữ đang có vấn đề" + "mọi thứ rất giật, rất nặng".

## 0. FIRST: her hands in every action (user 20/12 again: "Tay em và hành động, cái vị trí tay của em có vấn đề")
Audit HER (Công Túa) hand and arm placement in EVERY action, with close-up renders (both hands, front + 3/4, 2x res) per state:
idle, idle variants (cold rub, look around), walk, run, sprint, jump (takeoff/apex/land), stop, turn, wave (F), interact (E), hang ornament, throw snowball, hug, back hug, cheek kiss, forehead kiss, lift spin, turn smile, hold hands (walking + standing + finale src/sky/couple.ts), dance, sit, carry, photo poses, wardrobe preview, finale gestures (hands on chest).
For each state write a row: where the hands should be (real human reference), where they are, defect (floating, through body/scarf/coat, bent-back wrist, stiff open palm, wrong height, mirrored, T-pose leftovers, not touching partner), fix, after image.
Root cause first: most actions were authored for the old Blender rig; after the VRoid + CMU switch the arm targets/heights (e.g. couple.ts used 1.145 m wrist height = chest) are wrong. Grep every hand/arm goal and IK call (solve(, reach(, tip.rotation, hand targets) and fix them all at once by expressing targets relative to the character's own shoulder/hip bones, not hard-coded meters.
Hands relaxed by default: fingers slightly curled (VRM finger bones), thumb in, wrist neutral.
Gate: a test that, for each scripted action at its key frame, checks hand-to-body distance > 3 cm (no penetration) and wrist bend within human limits.

## 1. Camera (p1)
Reproduce: enter a house interior (village doors), run along a wall and through the door, turn in a corner; also sprint outdoors past lamp posts/fences.
Root causes to check (measure, do not guess): collision probe snapping distance in one frame; probe hitting thin props (lamps, fences, NPCs, door frames); pitch/yaw coupled to collision; camera following physics position without interpolation (fixed step vs render step jitter).
Do it like shipped action games:
- Spherecast (radius ~0.2 m) from a pivot at the shoulder to the desired position; pull in fast (≤0.08 s) but ease back out slowly (0.35–0.5 s), never pop outward.
- Ignore small/thin colliders and characters for occlusion (fade them instead: dither/opacity on occluders between camera and player).
- Indoors: shorter boom (1.8–2.2 m), slightly higher pivot, wider FOV +6°, auto-center behind the player after 1.2 s idle input.
- Interpolate render position between physics steps (no stutter at 60/90/120 Hz).
- Velocity look-ahead and damping tuned so sprinting does not shake; no camera roll.
Acceptance: script that records camera position per frame along a run through a house and a corner; max per-frame jump < 4 cm at 60 fps, no outward pop > 2 cm/frame; screenshots indoor corner before/after at 844x390.

## 2. Her hands (p1)
Look at her hands in idle, walk, run, jump, hold-hands (explore + finale src/sky/couple.ts) and wardrobe. Fix any bent-back wrist, fingers through sleeve, open stiff palm, glove/skin clipping. Hands relaxed (fingers slightly curled) by default. Proof: close-up strip of both hands per state.

## 3. Frame time (p1)
Measure with ?debug=perf on mid and low tier (CPU 4x / 6x). List top 5 costs per frame (draw calls, tris, shadow, post, particles, skinning, JS update). Cut the biggest without visible quality loss (instancing repeated props, shadow distance, particle counts by tier, skip work offscreen, cap pixel ratio by tier). Target: walk village 30 fps stable on low tier, no frame > 50 ms during walking.

Keep: CT5 mocap, foot lock, all tests. Report result6.md with numbers before/after and images.

## 4. Framing too tight (user: "khung hình rất chặt")
Default outdoor boom 4.2–4.6 m, FOV 58–62° on landscape phones, player at lower third; show more of the scene. Indoors per section 1.
