# Round 10, lane T: faces to TRUE anime proportions (user rejected faces, 18/12 10:00)

User, verbatim: "Nhìn mặt ngu quá mày trình bày chuẩn anime nhìn kì lắm" (faces look dumb; make it proper anime, it looks weird).
Evidence (main 8d9b3fb, in-game): lanes/review/r47-face-now.jpg (crop of r46-k15-s15.jpg).

## Diagnosis (fix at the root in the Blender head build + textures)
The heads are semi-realistic 3D heads with anime eyes pasted on: two styles mixed = uncanny.
1. Eyes too SMALL and set too HIGH; iris small; no big readable highlight. Gaze unfocused (looks past everything) = vacant "dumb" look.
2. Mid/lower face too LONG: big distance eye→nose→mouth; heavy wide jaw and broad cheeks (him especially, long horse-like face).
3. Nose is a long realistic wedge with a grey shading block down the front.
4. Mouth too wide, realistic lips; her lips heavy red gloss; his mouth hangs slightly OPEN by default (teeth line visible) = blank expression.
5. Blush patches under the eyes read like bruises.
NOTE on the earlier direction ("high nose, Douyin makeup, K-idol"): keep it as anime convention, not realism: a refined nose = small defined tip + a thin bridge line visible in 3/4 and profile, almost no front shading. Makeup = soft rosy eye corners, thin wing liner, small glossy lip highlight, cheek blush as a soft horizontal haze ACROSS the cheekbones, not under-eye blobs.

## Target proportions (front view, measured on the head, write them into a landmarks test)
- Eye line at ~50-52% of head height (crown to chin); eye height ≈ 0.11-0.13 × face width for her, 0.09-0.11 for him; iris a tall oval filling ~70% of eye height; 2 highlights (big upper, small lower) + soft lower-iris glow.
- Eye-to-chin compact: nose tip at ~35% and mouth at ~22% of the distance chin→eye line measured from the chin... keep lower face SHORT; small pointed V chin; jaw width at mouth level ≤ 0.72 × cheekbone width (her), ≤ 0.78 (him).
- Mouth width ≈ 0.9-1.0 × eye width (her), closed by default with a slight soft smile; him: closed, calm, corners neutral-up.
- Brows thin, gently arched (her) / straighter, slightly thicker (him), higher above the eye than now.
- Neck slimmer; face skin shading flat (2 tones via K's SDF), no realistic gradients baked into the albedo.
- Default gaze: look at the camera in portrait/close shots, at the partner when near, otherwise forward. Never unfocused.

## Method
1. FIRST make the visual target: generate 20-40 ORIGINAL anime character face concepts (front, 3/4, profile turnaround) with astra-local: `node tools/gen-image.mjs` (see lanes/T-char-face/result9.md for usage; prompt: original characters, high-end anime game art style, Vietnamese couple, black hair per lanes/CHARACTER-LOOK.md; NO real person likeness, NO existing game characters). Pick the best pair; save the picks in lanes/T-char-face/target/ and a contact sheet in lanes/review/r47-face-targets.jpg.
2. Rebuild the head shape/topology to the target; keep all blendshapes/visemes/blink/eyes-over-hair working (re-target them).
3. Repaint face textures (albedo, makeup, eye layers) to the target.

## Proof
- Sheet: TARGET concept | NOW | NEW, both characters, front / 30° / 60° / profile, in-game browser close-up 755x889 and 667x375 follow camera, moon + lamp. lanes/review/r47-face-*.jpg.
- Expressions strip: neutral, smile, blink, shy, surprise.
- Landmark test with the numbers above; npm run models:refit; typecheck; node --test green.
Report result10.md. Do not ask questions.
