# Round 16, lane K: anime face shading (user rejected faces, 18/12 10:00)

User: "Nhìn mặt ngu quá ... chuẩn anime nhìn kì lắm". Evidence lanes/review/r47-face-now.jpg. Lane T rebuilds the head (lanes/T-char-face/ROUND10.md, read it). You own face SHADING in src/character/*:
1. Face must shade like anime: flat skin with ONE soft-edged shadow shape from the face SDF; remove the realistic gradient and the grey nose-front block; nose shows as a small tip shadow on the side away from the light + tiny highlight.
2. Skin colours: warm porcelain lit, peach-rose shadow (not grey/brown). Rim light thin on the cheek/jaw silhouette.
3. Eyes read big and bright at play distance: iris lit independent of scene light (minimum brightness), highlights always visible, slight emissive on highlights.
4. Lips: small soft highlight, no heavy gloss streak; blush as soft horizontal haze.
5. Outline on face thinner than body, none across the nose bridge in front view.
Must work on the current head and on T10's new head. Proof: NOW / NEW sheets in-game 755x889 and 667x375, moon/lamp/fire/dawn, typecheck + node --test green, fps not worse. Report result16.md. Do not ask questions.
