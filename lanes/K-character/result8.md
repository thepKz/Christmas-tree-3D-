# Lane K-character, vòng 8: góc nhìn cận mặt

## Done

Nhánh `lane/k-character`, gốc `26f0aca`. Không sửa Q, Y, camera cửa, composer, cấu hình hay dependency. Không thêm texture: lỗi chính là cỡ hình chiếu và hướng nhìn. Giữ atlas S7/T4 và vải/tóc K7, không cần gọi astra-local.

- `src/character/index.ts:31` lấy chiều mắt theo rig khi lắp, kể cả khi tải chậm. `src/character/index.ts:161` giữ camera đi bộ làm mốc trước khi Q cập nhật.
- `src/character/moments.ts:34` lấy pose cuối sau Q qua `scene.onBeforeRender`, nối tiếp hook cửa, trả hook khi dispose. `:50` theo sự kiện Santa, `:70` nhận hoạt động đôi, `:92` chọn phía trống 30° so với pháp tuyến của cặp. `:129` nội suy góc, cần máy, tâm và FOV trong 0,6 s mỗi chiều. Máy ngang ngực, theo vòng khiêu vũ nhưng không nhún theo chân. Ngắt ngay khi có input, trả máy mềm và không giành lại cùng hoạt động. Tắt chuyển cảnh tự động của K khi hệ điều hành yêu cầu giảm chuyển động.
- `src/character/focus.ts:4` chép màu từ render target rồi lọc bảy mẫu ở phía sau mặt phẳng nét bằng depth test sẵn có. Không vẽ lại làng, không làm mờ mặt. Không có pass ở tier 0. Không gọi đọc điểm ảnh về CPU trong ứng dụng.
- `src/character/input.ts:111` bắt cả chạm joystick khi chưa vượt vùng chết. `:143` chụm hai ngón hoặc cuộn lên để ngắm, tách ngón hoặc cuộn xuống để lùi. `src/character/camera.ts:69` cự ly yêu cầu tối thiểu 0,82 m, xoay dần về trước mặt, kéo để chỉnh tay. Sau 8 s không nhập, máy xoay chậm trong 9 s. `src/character/camera.ts:52` chọn hướng thoáng khi vật cản ép sát tóc. `src/character/physics.ts:114` giữ va chạm trụ/hộp và chỉ bỏ trụ trùng với chính ông Noel khi quay ông.
- `src/character/animation.ts:35` và `:105` trả pose trước khi chạy mixer để track tĩnh không giữ đầu gối gập của Q. `:100`, `src/character/blender.ts:62` và `src/character/toon.ts:302` dùng cười, shy, chớp mắt lệch pha và điểm bắt sáng riêng cho cự ly cận.

## Evidence

Đã mở toàn bộ ảnh trong `lanes/review/` dưới dạng contact sheet. Đã xem riêng `r13-ingame-667.jpg`, `r13-s7-her-667.jpg`, `r10-k7-front-667.jpg`, `r7-santa-667.jpg`. Ở ảnh đi bộ, hai người chỉ chiếm một phần chiều cao và thường nhìn từ lưng. Ở lần dựng thử, mái che mắt Em khi ôm, người đi cùng che trọn cảnh Noel, máy hụt cả hai lúc rời cảnh nhảy/ngồi và chân Em còn gập ở lượt sau. Đã đổi hướng ưu tiên, loại người chắn tiền cảnh lúc nói chuyện, giữ pose khi rút máy và trả xương cho mixer. Đã xem lại toàn bộ 17 WebP cuối (2.197.840 byte, ngoài gói web).

### Ảnh đã xem

Mỗi ô điện thoại là 667×375, tier 1; ảnh đơn là 1366×768, tier 2. Đọc trái sang phải, trên xuống dưới: trước, 0,3 s, 0,6 s, gần cuối hoạt động, sau khi dừng 0,3 s và 0,6 s. Lấy mẫu 60 Hz, giữ khiêu vũ 24 s, các cảnh còn lại chủ động kết thúc sau 106 tick. Bản desktop lấy tick 44 của tương tác. Bảng px đo bằng chiếu đoạn thẳng đứng 0,20 m từ xương mắt trái xuống dưới ở tick 36, không phải đo cả mũ/tóc. Cột góc là bước lớn nhất trên toàn chuỗi đã đo ở 60 Hz.

| Cảnh | Chuỗi điện thoại | Desktop | px Em / Anh (667) | px Em / Anh (1366) | Độ/tick |
| --- | --- | --- | ---: | ---: | ---: |
| Ôm | [667](proof8/hug-667.webp) | [1366](proof8/hug-1366.webp) | 85,0 / 105,5 | 174,0 / 216,0 | 1,186 |
| Nắm tay | [667](proof8/hands-667.webp) | [1366](proof8/hands-1366.webp) | 87,2 / 107,7 | 178,5 / 220,5 | 4,781 |
| Khiêu vũ | [667](proof8/dance-667.webp) | [1366](proof8/dance-1366.webp) | 89,9 / 99,9 | 184,2 / 204,6 | 0,932 |
| Ngồi | [667](proof8/sit-667.webp) | [1366](proof8/sit-1366.webp) | 86,0 / 106,9 | 176,1 / 219,0 | 0,932 |
| Noel | [667](proof8/santa-667.webp) | [1366](proof8/santa-1366.webp) | 103,5 / không đo ông | 212,0 / không đo ông | 1,157 |

- Ngắm [Em 667](proof8/portrait-667.webp), [Em 1366](proof8/portrait-1366.webp), [Anh 667](proof8/him-667.webp), [Anh 1366](proof8/him-1366.webp): tick 0, 32, 65, 72, 91 và 145. Ô thứ tư là lúc Em nhắm mắt. Đến tick 145 đo được Em 130,6 px và Anh 130,3 px ở 667. Mái bất đối xứng vẫn che một mắt theo mẫu.
- [Đứng yên 667](proof8/idle-667.webp), [1366](proof8/idle-1366.webp): tick 420, 690, 960 và 1040. Bước lớn nhất 0,521°/tick. [Hủy 667](proof8/cancel-667.webp): input W tick 55 khi vẫn đang nắm tay. Kiểm riêng qua sự kiện con trỏ giả lập: pinch 288 → 64 px cho Em 130,5 px; chạm đúng giữa joystick, FOV từ 23,75° ở tick 54 sang 23,79° ngay tick 55, 38,23° tick 72 và 59,5° tick 91.

### Cách đo

Đây là **render cách ly, không phải screenshot trình duyệt**. Theo mục 9 coord không mở browser hay dev server. Dùng harness cục bộ gitignored trong `assets-src/character/r8/`, kế thừa bộ đo K7. Node chạy `createCharacter`, `motion` thật của Q và hook Scene, GLB S7/T4, mixer Santa và shader Y, giả DOM/đồng hồ/sự kiện, trụ cây 3,34 m và trụ ông Noel ở vị trí Y3. Tệp VRM riêng không có, đã kiểm đúng hai GLB có eye_over. Xuất ma trận, skin, morph, uniform và shader sang ModernGL 330 trên NVIDIA GeForce RTX 3060, FP16, nền sao thử, gamma 1/2,2. Bộ đo ngoại tuyến đọc framebuffer để cấp cho shader DOF, không chứng minh đường sao chép WebGL2. Chạy lần lượt:

```powershell
node assets-src/character/r8/capture.mjs 0
node assets-src/character/r8/capture.mjs 1
python assets-src/character/r8/render.py
python assets-src/character/r8/proof.py 667
node assets-src/character/r8/capture.mjs 2
python assets-src/character/r8/render.py hug-44 hands-44 dance-44 sit-44 santa-44 portrait-145 idle-1040 him-145
python assets-src/character/r8/proof.py 1366
node assets-src/character/r8/pointers.mjs 1
```

Ở lần cuối render điện thoại, chỉ chọn các frame cần thiết, bỏ tick 107 và 1441 ngay sau dừng đã xem riêng ở lần trước. Đếm index từng mesh, kể cả outline và quad bóng, không tính ông Noel của Y. CPU Node gồm K, chuyển động Q, cập nhật ma trận, hook và giả lập lời gọi renderer, không gồm raster, HUD hoặc toàn làng.

| Tier | Em draw / tris | Anh draw / tris | Lens chung khi cận | CPU median / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| 0 | 4 / 11504 | 4 / 11846 | 0 | 0,078 / 0,200 |
| 1 | 6 / 22374 | 6 / 23086 | 1 draw, 1 tri | 0,092 / 0,258 |
| 2 | 6 / 22374 | 6 / 23086 | 1 draw, 1 tri | 0,159 / 0,592 |

Tổng JS `dist/assets` trước và sau (cộng từng file, gzipSync từng chunk): 1.780.131 → 1.788.274 byte (+8.143), gzip 559.205 → 562.500 (+3.295). Không thêm tài sản tải qua mạng.

### Kiểm tra cuối

10 test mới trong `src/character/moments.test.mjs`. Đo từng tick kể cả lúc trả camera, thử Q thật với các pose khác, va chạm, camera cửa, không HUD, ngắt ngay và hồi phục đầu gối. Test bus lần đầu thiếu pose nắm tay; đã cấp đúng pose và bỏ hẳn document trong test này. Đuôi log:

```text
node --test src/character/*.test.mjs
ℹ tests 29
ℹ suites 0
ℹ pass 29
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 411.2613

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck:0

node --test
ℹ tests 163
ℹ suites 0
ℹ pass 163
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10090.484

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CjLAo4hD.js                   745.28 kB │ gzip: 286.79 kB
✓ built in 815ms
build:0
```

## Not verified / risks

Chưa đo GPU thực trong composer, cảm giác say máy trên thiết bị, thiết bị cảm ứng thật, HUD che mặt, hai máy online hoặc toàn bộ va chạm ở các cửa. Đặc biệt nắm tay khi đang nhìn lưng có cung xoay dài nhất (0,300 m/tick ở mẫu 60 Hz). Không suy ra 60 fps trên điện thoại. Q hiện khóa HUD đi bộ cho một số tương tác nên joystick chỉ có thể ngắt khi có sự kiện tới K. Vẫn có thể ngắt qua canvas nếu không bị modal chặn. Camera của Q gốc vẫn hoạt động khi yêu cầu giảm chuyển động.

## Requests to coordinator

Bản gốc chưa có bus trạng thái đôi chung. K nghe `vfx:cue` cho ôm, nhận `social:pair` nếu có, còn Q8 hiện dùng nút `.qs-stop` và hướng, khoảng cách, độ nghiêng pose cuối để phân biệt hoạt động. Đề nghị Q phát `social:pair` với `{active:true,kind}` khi bắt đầu và null khi kết thúc, cả solo và online. Y2 phát `sound:sfx` tên `santa` lúc trao quà, nên có đoạn 4,2 s thay thế; đã đọc Y3 tại `fcd535b`, cùng tín hiệu lúc mở, bám `.noel-talk.open` tới khi đóng. Không nhập nhánh Y. Kiểm lại với Q/Y đã ghép, bubble và DOF thật ở 667×375, 1366×768 và khi quay sát cửa.
