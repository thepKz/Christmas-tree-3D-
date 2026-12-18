# User phone test, 18/12/2026 (iPhone, landscape, link via tunnel). User: "rất kì, ux tệ, di chuyển kì,
# shader material khá tệ, nhiều lỗi". Evidence: lanes/review/r58/ (two screenshots + 1 fps contact
# sheets of a 51 s video, seconds labelled; video-problems.jpg = frames 0.5/19/21/34/40/44 s).
Full video (local only, gitignored): assets-src/user-phone-video.mp4 - extract frames with ffmpeg.

P1-A Closing scene (src/sky/closing.ts, "Bỏ qua"): both VRoid characters in T-POSE, arms straight
     out; her eyes render as BLACK BLOBS like sunglasses. (phone-closing-tpose.jpg)
P1-B Whole frame is PIXELATED / blocky on an iPhone (phone-overview-pixelated.jpg, every video frame):
     tree, houses, text on signs, character edges. iPhone was put on tier 0. Suspect
     src/render/mobileTier.ts refineMobileTier (plazaLink() forces tier 0), render scale / DPR caps,
     and PF11 distance.ts low-res distant views. An iPhone must render crisp.
P1-C Camera: jumps around; goes INSIDE geometry (19 s white mesh fills screen, 20 s reindeer),
     too close to / inside her head (21, 34, 35, 43-46 s), extreme low angle looking up (39-42 s),
     near top-down (33 s). Joystick ring wanders across the screen (32 s it sits mid-screen).
P1-D Golden footprint guide markers: drawn huge, near the camera and in the air, covering her and the
     screen (21, 34, 35, 43-47 s). Must sit flat on the ground ahead, small, fade near camera/player.
P2-E Partner "Anh" (AI follow): glued to the player (21, 28 s cheek to cheek), overlaps, walks into
     reindeer (20 s), floats with legs in the air (40 s). Needs personal space, avoidance, grounding.
P2-F A villager NPC stands right in front of the camera at spawn (0.5 s); NPC low-poly look clashes.
P2-G Walk/run animation on VRM looks stiff/sliding; her run pose odd (15 s).
