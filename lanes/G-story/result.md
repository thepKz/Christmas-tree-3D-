# Lane G-story result

## Done

- `src/story/view.ts:12`, `src/story/index.ts:11`, `src/story/story.css:99`: dựng phong bì ngay khi nạp module, trước khi các lane tải xong. Hai phông nhung, giấy dập nhũ, tên người nhận, sáp đỏ có chữ lồng. Nét ký SVG đợi `scene-ready`. Mở bằng phong bì hoặc nút, kiểm mật mã nếu có. Tách niêm và lật nắp ở `src/story/story.css:235`.
- `src/story/camera.ts:12`, `src/story/camera.ts:62`: hai đường Catmull-Rom, GSAP `power3.inOut` theo `uTime`, bay 4,6 s. `uReveal` tăng từ 0 đến 1 trong giây 1,9 đến 4,3. Sau đó bàn giao cho camera-controls, không pan, giới hạn zoom và góc ngẩng, tự xoay sau 5 s nghỉ. `src/story/camera.ts:102`: nhớ vị trí và điểm nhìn trước khi soi, đi vòng thân cây và trả góc khi đóng.
- `src/story/audio.ts:9`, `src/story/index.ts:118`: Web Audio khởi tạo trong thao tác mở, nhạc hộp tự tổng hợp hoặc tệp `config.music`, chuông theo Hz, giảm nhạc 6 dB khi mở video, phục hồi khi đổi sang ảnh hoặc đóng. Đưa nút âm thanh và vòng chuột vào hộp thoại khi xem kỷ niệm.
- `src/story/view.ts:83`, `src/story/story.css:265`, `src/story/index.ts:176`: thư đánh máy theo cụm ký tự, bản đầy đủ cho trình đọc màn hình, đọc hết, Escape, ký tên, `finale:heart`, lùi máy, kết nhạc và xem lại từ phong bì. `src/story/view.ts:120`, `src/story/story.css:349`: vòng vàng cho chuột, giảm chuyển động theo hệ thống.

## Evidence

Trên `lane/g-story`, bản gốc `e896962`. Kết quả cuối, bỏ mã màu:

```text
> npm run typecheck

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0
```

```text
> npx vite build
vite v8.4.4 building client environment for production...
transforming...
✓ 28 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index-BQJzWrVY.css     12.22 kB │ gzip:   4.10 kB
dist/assets/index-DaDFCvS4.js   1,041.70 kB │ gzip: 307.27 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 273ms
build exit 0
```

- Cùng lệnh `npx vite build` trước khi sửa: CSS `index-6Kxp8DJy.css` gzip 0,51 kB, JS `index-diBP1lfx.js` gzip 274,61 kB. Sau sửa JS + CSS theo Vite: 311,37 thay vì 275,12 kB, tăng **36,25 kB gzip**, dưới giới hạn 60 kB. Đo độc lập bằng Node `zlib.gzipSync` từng tệp: 273.738 → 309.796 byte, tăng 36.058 byte. HTML không đổi. Không thay dependency.
- Chạy `node tools/gen-image.mjs` với astra-local, tối đa 3 ảnh đồng thời, đã xem cả 5 ảnh gốc trên bảng ghép `assets-src/G-story/review.jpg` không commit. Đầu ra thư mục nguồn:

```text
saved assets-src/G-story/envelope.png 3492669 bytes
saved assets-src/G-story/paper.png 2731528 bytes
saved assets-src/G-story/seal.png 2445020 bytes
saved assets-src/G-story/table-portrait.png 2279799 bytes
saved assets-src/G-story/table.png 2427797 bytes
```

Pillow đã đọc lại 7 WebP trong `public/textures/story/`: envelope 1024×612 (276458 B), paper 640×640 (70980 B), seal 400×400 (50532 B), velvet 1024×576 (85270 B), velvet-tall 683×1024 (65416 B), velvet-hd 1672×941 (218162 B), velvet-tall-hd 1024×1536 (150744 B). Tổng **917.562 byte** dưới hạn 2,5 MB. Chỉ tier 2 dùng nền HD. Kiểm tra 7 URL sau build đều trỏ tới tệp có thật trong `dist`.

Kiểm tra tạm bằng `node --input-type=module -` với jsdom 23.0.1 có sẵn, Three.js, camera-controls và GSAP thật. Đếm geometry bằng `mod.object.traverse` trên từng tier: Group rỗng, **0 draw call và 0 tam giác** thêm vào WebGL ở cả ba tier. Không phải phép đo thời gian GPU. Lần chạy cuối có gọi `createLightbox` từ worktree F-memories tại thời điểm kiểm tra:

```text
Wheel 0 3.000 14.000
PASS F: photo -> video -> photo, mute, duck, restore
PASS tier=0 calls=0 tris=0 return_m=0.00e+0 idle_m=0.830 reduced=false audio=synth
Wheel 1 3.000 14.000
PASS F: photo -> video -> photo, mute, duck, restore
PASS tier=1 calls=0 tris=0 return_m=3.55e-15 idle_m=0.000 reduced=true audio=file
Wheel 2 3.000 14.000
PASS F: photo -> video -> photo, mute, duck, restore
PASS tier=2 calls=0 tris=0 return_m=0.00e+0 idle_m=0.660 reduced=false audio=fallback
```

Đã kiểm tra chặn mở trước khi sẵn sàng, sai/đúng mã có số 0 đầu, mốc `uReveal` 0/0,5/1, zoom bằng wheel, ngắt chuyển cảnh khi mở liên tiếp, hoàn nguyên vị trí và quaternion, `pitch=659.25`, gain `10 ** (-6 / 20)`, nút âm thanh trong hộp ảnh, thư đầy đủ/đọc ngay/Escape, tên trong sự kiện tim, mở lại và dispose. Các lần thử đầu với F thiếu `getAnimations` và `photo.scale` trong đối tượng giả; đã sửa mô phỏng, không sửa F.

## Not verified / risks

- Theo `lanes/coord.md`, không mở trình duyệt hoặc dev server. jsdom mô phỏng dialog, Web Animations, media và AudioContext; chưa xác minh hình ảnh ghép WebGL, chất âm, chính sách phát của Safari, thao tác cảm ứng hoặc FPS trên thiết bị thật.
- Cảnh báo chunk lớn đã có ngay ở bản gốc (JS 958,39 kB). Con số trên so với stub lane G, không phải bản ghép cuối các lane. Mật mã nằm trong JSON phía client, chỉ là bước mở quà, không bảo mật nội dung.
- F hiện chỉ phát `memory:open` lúc bắt đầu, không phát lại khi vuốt. G theo dõi thay đổi phần tử video trong `dialog.memories-view` để chỉnh âm và chuyển nút vào lớp modal. Cần kiểm lại nếu F đổi selector hoặc thời điểm tạo dialog.

## Requests to coordinator

Không cần đổi contract. Sau ghép lane, kiểm cảnh dọc/ngang, vùng an toàn, chuyển ảnh sang video rồi đóng, âm lượng thật, mốc sáng đèn, vị trí tim/tên so với lời chúc và chạy lại trên điện thoại. Kiểm cả chế độ giảm chuyển động và nhạc tùy chọn.
