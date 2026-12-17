# Round 5, lane T: faces that feel (now that the camera shows them: lane K8 moments)
Main a00254c has close-ups for hug / hold hands / dance / sit / Santa / portrait (src/character/moments.ts). Make the
faces act: per moment, an expression curve using your shape keys (blink, smile, shy, surprised, A I U E O):
hug -> eyes soften + gentle smile + light blush; dance -> smile + occasional look at partner; Santa -> surprised then
smile; portrait idle -> slow blinks, micro head/eye movement toward the camera; chat bubble -> mouth visemes while
the bubble types. Eye look-at toward the partner/camera with limits (no wall-eye). Keep the reference look
(lanes/CHARACTER-LOOK.md): subtle, adult, not cartoonish. Also finish the painted skin shading asked in round 4 if
still missing (warm shadow under bangs/jaw, her nose-tip/cheek tint, his cool neck shadow).
Proof: close-up frame sequences per moment at 667x375 in the village, node --test green.
