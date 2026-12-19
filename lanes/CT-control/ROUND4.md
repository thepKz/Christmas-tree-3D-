# Round 4, lane CT: walk/run FEEL (user 19/12: "sửa cảm giác đi chạy")
Reference feel: modern action-adventure games on phone (third-person, anime). Learn the techniques, copy nothing.
Problems seen in user's phone video (lanes/review/r58/video-*.jpg): character slides/skates, turns snap, run starts instantly at full speed, stops dead, feet slide, jump is floaty, partner stride not in sync.
Do, in priority order (files: src/character/input.ts, walk*.ts, camera.ts, src/character/vrm/animation.ts locomotion parts only):
1. Acceleration curves: walk 0->1.6 m/s in ~0.18 s, run 4.2 m/s, sprint 6 m/s (hold/double-tap), deceleration ~0.12 s with a short stop animation/lean. Analog stick: speed proportional to stick deflection with dead zone 0.12 and walk/run threshold 0.6.
2. Turning: rotate body toward input at ~720 deg/s max with smoothing; 180-degree quick turn plays a pivot; lean into turns by up to 8 degrees at run speed.
3. Animation speed matched to ground speed (stride = velocity / cadence) so feet never slide; blend walk/run by speed, not by a switch. Foot IK / ground snap on slopes and steps.
4. Jump: anticipation 0.06 s, apex height 0.9 m, faster fall (gravity x1.6 on descent), landing squash + dust puff, coyote time 0.1 s, jump buffer 0.12 s.
5. Camera follow: slight lag and lead in move direction, gentle FOV +4 at sprint, tiny head-bob none (no nausea).
6. Snow footstep sounds and footprint decals synced to foot plants (reuse existing sound/footprints modules).
Proof (required, no merge without it): a scripted 844x390 run that logs foot-slide (cm per plant, target < 2 cm), turn rate, accel times; a frame strip PNG of start, turn, stop, jump; numbers in result4.md. Gates: typecheck, node --test all pass, vite build.
