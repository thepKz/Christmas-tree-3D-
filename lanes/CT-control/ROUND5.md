# Round 5, lane CT: poses must look like a REAL HUMAN (user 19/12, screenshot lanes/review/r66-user-jump-unhuman.png)
User: "nhân vật vị trí có giống con người không? suy nghĩ lại". Answer: no. Your r65 strip (lanes/review/r65-ct4-feel.png) proves the numbers (slide, accel) but the POSES are not human. Rethink the approach, do not tweak constants.

## What is wrong (coordinator review of the user's frame "Bật nhảy" and the strip)
HIM (companion, foreground):
1. Deep squat with knees splayed wide, torso bolt upright, hips not pushed back. Humans landing/anticipating flex hips AND knees together (hip flexion ~ knee flexion), torso leans forward 20-35 deg, knees track over toes (not outward).
2. Elbows flared out sideways, fists at hip height, wrists cocked: "gorilla arms". Human arms hang from the shoulder close to the body (upper arm 5-15 deg from torso), elbows slightly bent 10-25 deg, palms facing thighs, fingers relaxed and curled, never fists unless gripping.
3. He squats while SHE jumps: the companion must not copy the player's jump/landing state. Companion keeps its own locomotion (walk/idle) unless it jumps itself.
HER (player at jump apex, 6 m/s):
4. Arms straight, rotated outward, held away from the body and pointing down: still T/A-pose residue. In a running jump arms swing forward/up in opposition to the legs, elbows bent ~90 deg.
5. Torso vertical at 6 m/s. Running humans lean forward ~8-15 deg (sprint 15-20), head stays level looking ahead.
6. Feet pointed like ballet. In flight the lead knee lifts (hip flexion 60-90 deg), trail leg extends behind, ankles near neutral (dorsiflexed on landing approach).
ALSO in the other frames: walk start has elbows out and torso stiff; stop has legs too wide.

## Rethink (required)
- Procedural poses built by rotating VRoid bones with guessed axes produce these artifacts. Verify every bone rotation against the VRM 1.0 normalized humanoid rest pose (VRoid rest = T-pose; arms along +/-X). Write down the local axes you rely on per bone in result5.md, with a test that fails if an arm points more than 25 deg away from the torso in idle/walk/run.
- Prefer real human reference: build the walk, run, sprint, jump (anticipation, take-off, flight, landing), stop and idle cycles from measured human gait data (published joint-angle curves: hip, knee, ankle, shoulder, elbow over the gait cycle; e.g. biomechanics textbook values) as keyframes, not ad-hoc numbers. Cite the source values you used in result5.md. DO NOT download motion-capture files; if you believe mocap is needed, list exact files and licences in result5.md and stop there for that part.
- Arms: counter-swing in opposition to legs, amplitude scales with speed (walk ~20-30 deg, run ~45-60 deg at shoulder), elbows walk ~20 deg, run ~80-90 deg.
- Joint limits: add a clamp layer (elbow 0-145 flex only, knee 0-150 flex only, no hyperextension, wrist +/-40, shoulder abduction <= 30 deg in locomotion) applied after every clip so no layer can produce inhuman joints.
- Companion state machine: its own jump only when it actually needs to cross something; never mirror the player's crouch/land.

## Proof (no merge without it)
- Side view AND 3/4 view frame strips for: idle, walk, run, sprint, jump anticipation/take-off/apex/landing, stop. Both characters, same frames, 844x390, plus a skeleton overlay or joint-angle readout per frame.
- Table of measured joint angles per phase vs the human reference values you cited.
- Keep CT4 numbers: foot slide < 2 cm, accel times, jump apex 0.9 m.
- Gates: typecheck, node --test all pass, vite build. Write lanes/CT-control/result5.md.
## UPDATE from coordinator (user approved mocap, 19/12)
Real human motion capture is now available: assets-src/mocap/cmu/*.bvh (CMU subject 16: walk, run, jog, stops,
90-degree turns, forward jumps; licence in NOTE.md, free incl. commercial). USE IT as the primary source:
retarget BVH -> VRM normalized humanoid offline (a Node/TS script in tools/, output compact clips into the existing
animation bank format), trim to clean loops (walk/run cycles), keep root motion only for jump/stop, and keep the
procedural layers only for foot-lock IK, lean, speed blend and the joint-limit clamp. Compare your procedural
version vs the mocap version in the proof strips and pick what looks more human. Do NOT download anything else.
