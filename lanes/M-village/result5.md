# M-village | Vòng 5 | 17/12/2026

**6/6 lượt vào và ra đúng nhà.** Ba nội thất Blender thật ở 844 × 390 và 1366 × 768. Cảnh quảng trường ở 667 × 375 dùng nhà Blender cả tier 1 và 0. [Chạy lại bằng Playwright](verify5.cjs).

## Done

- `src/village/doors.ts:68` và `doors.css:1`: bỏ nhãn nổi phía trên, dùng biểu tượng vòm và mũi tên đổi hướng ở góc dưới phải. Giữ tên đọc tiếng Việt, E, chạm, giới hạn 1,5 m và ẩn khi HUD đi bộ bị khóa. Kiểm 12 lần tại hiên và cửa ra: không giao với nút khác, joystick hay dải phím. Hộp (x, y, rộng, cao) là (762, 238, 50, 50) và (1278, 604, 54, 54).
- `src/village/doorView.ts:5`, `landscape.ts:44`, `layout.ts:60` và `people.ts`: ảnh đầu thấy thông che hiên 01/04, lớp tuyết cũ tràn bậc và cột đèn nằm đúng đường nhìn về cây. Chỉ dời các instance thông chắn lối, hạ lớp tuyết trùng quanh hiên, trả lại khi dispose. Dịch ba đèn dọc vành; không vẽ người qua đường quá sát máy.
- `src/village/doorView.ts:56`: vòng cập nhật hạt tự bật lại tuyết sau khi vào phòng, còn camera gốc bị ép vào vòng lá và sau gáy. Xử lý sau cập nhật nhân vật, trước render của máy chính. Giữ cơ chế thu camera của K, chuyển sang tầm mắt 1,49/1,58 m khi khoảng lùi dưới 2,04 m, trả góc thứ ba khi có 2,32 m. Trần máy 2,28 m, FOV phòng 60°, khôi phục 43° đi bộ. Không thay rig hay tỉ lệ avatar.
- `src/village/rooms.ts:30` và `roomLight.ts:97`: sửa hộp cây, bàn ca cao xoay bị bó hẹp, tránh nhảy lên vật dụng thấp. Giảm cháy sáng, giữ UV2, hạ các đỉnh lửa đặc thành than khi texture tải xong, căn ngọn lửa theo hướng khung trên bệ và dùng uTime chung. Giữ lửa dự phòng khi mất ảnh. Hai ảnh từ cấu hình mỗi phòng. Cảnh qua kính chọn LOD theo máy chụp cửa sổ riêng.
- `src/village/architecture.ts:74`, `materials.ts:32` và `index.ts:19`: trước đây camera cách dãy nhà phía sau cây hơn 34 m và ngân sách bị dùng cho nhà khuất sau lưng. Kiểm frustum trước khi cấp ngân sách, xét cả xoay và đổi góc chiếu. Nhà đầy đủ trong tầm 44,6 m nếu đủ ngân sách; LOD xa lấy từ cùng mesh Blender, dùng chung thuộc tính đỉnh, giữ các ô kính, atlas và shader nhẹ hơn. Chỉ dùng hình học dựng bằng mã cho nhà nếu thiếu mẫu. Không sửa file của L, K hay core.

## Evidence

Đã mở 25 ảnh trong `lanes/review/` bằng hai bảng ảnh, soi riêng `issue-hud-v1.png`, `hud-v2-667x375.jpg`, `r3-village-blender.jpg`, `r4-walk-667.jpg` và `r4-st-l-sheet.jpg`. Đọc thêm NOTE-r5b của điều phối. Hai ảnh `r5-tier1-houses-667.jpg` và `r5-walk-844-desktop.jpg` chưa nằm trong worktree M nên đã mở từ `christmas-tree/lanes/review/`. Ảnh chứng minh bên dưới do M chụp từ build cục bộ, không dùng ảnh Blender ngoại tuyến.

### 47 ảnh đã mở và kiểm tra

Sau khi build, Playwright phục vụ trực tiếp dist qua route nội bộ, chặn mạng ngoài và service worker. Một Chromium headless 158.0.8127.18, từng viewport nối tiếp. Chọn Mở quà, Để sau nếu có, Dạo làng. Dùng `?debug=1&tier=…` đặt chân cách ngưỡng khoảng 2,07 m, kéo chuột quay camera, giữ W tới khi hiện nút. Chạm trên 844 (Em), E trên 1366 (Anh). Quay máy qua nhiều góc, nhảy khi ngẩng cần máy, đi W tới cửa, ra bằng đúng phương thức vào. Riêng ảnh lò desktop dùng thêm đặt vị trí trong phòng và zoom, sau đó trả lại spawn trước bài thử ra. Không chỉnh sửa pixel hoặc ẩn HUD để chụp.

| Rộng | Nhà | Hiên | Vào | Trong | Nhân vật | Cửa | Gần cửa | Ra | Cận |
|---|---|---|---|---|---|---|---|---|---|
| 844 | 01 | [Hiên](shots/844-01-porch.jpg) | [Vừa vào](shots/844-01-entry.jpg) | [Chính diện](shots/844-01-room.jpg) | [Góc bên](shots/844-01-side.jpg) | [Nhìn lại](shots/844-01-door.jpg) | [Nút ra](shots/844-01-threshold.jpg) | [Ra ngoài](shots/844-01-exit.jpg) |  |
| 844 | 04 | [Hiên](shots/844-04-porch.jpg) | [Vừa vào](shots/844-04-entry.jpg) | [Chính diện](shots/844-04-room.jpg) | [Góc bên](shots/844-04-side.jpg) | [Nhìn lại](shots/844-04-door.jpg) | [Nút ra](shots/844-04-threshold.jpg) | [Ra ngoài](shots/844-04-exit.jpg) |  |
| 844 | 07 | [Hiên](shots/844-07-porch.jpg) | [Vừa vào](shots/844-07-entry.jpg) | [Chính diện](shots/844-07-room.jpg) | [Góc bên](shots/844-07-side.jpg) | [Nhìn lại](shots/844-07-door.jpg) | [Nút ra](shots/844-07-threshold.jpg) | [Ra ngoài](shots/844-07-exit.jpg) |  |
| 1366 | 01 | [Hiên](shots/1366-01-porch.jpg) | [Vừa vào](shots/1366-01-entry.jpg) | [Chính diện](shots/1366-01-room.jpg) | [Góc bên](shots/1366-01-side.jpg) | [Nhìn lại](shots/1366-01-door.jpg) | [Nút ra](shots/1366-01-threshold.jpg) | [Ra ngoài](shots/1366-01-exit.jpg) | [Lò và ảnh](shots/1366-01-fire.jpg) |
| 1366 | 04 | [Hiên](shots/1366-04-porch.jpg) | [Vừa vào](shots/1366-04-entry.jpg) | [Chính diện](shots/1366-04-room.jpg) | [Góc bên](shots/1366-04-side.jpg) | [Nhìn lại](shots/1366-04-door.jpg) | [Nút ra](shots/1366-04-threshold.jpg) | [Ra ngoài](shots/1366-04-exit.jpg) | [Lò và ảnh](shots/1366-04-fire.jpg) |
| 1366 | 07 | [Hiên](shots/1366-07-porch.jpg) | [Vừa vào](shots/1366-07-entry.jpg) | [Chính diện](shots/1366-07-room.jpg) | [Góc bên](shots/1366-07-side.jpg) | [Nhìn lại](shots/1366-07-door.jpg) | [Nút ra](shots/1366-07-threshold.jpg) | [Ra ngoài](shots/1366-07-exit.jpg) | [Lò và ảnh](shots/1366-07-fire.jpg) |

Quan sát: 01 nhìn rõ tất và ảnh hai bàn tay trên lò, bàn có hai cốc và đĩa bánh. 04 thấy hai tầng bánh, vòm và vòng lá khi quay về cửa; quầy sát lưng nên góc nhìn lại chuyển sang mắt người. 07 thấy ảnh bờ biển bên lò, ảnh thứ hai trên sofa và cây ngoài ô kính. Cả sáu lượt không còn hạt tuyết trong phòng. Mỗi cặp sự kiện world:enter/world:exit khớp ID; scene khôi phục cùng hàm địa hình và từng collider đúng thứ tự. Đỉnh nhảy 0,789 đến 0,790 m; mắt máy cao nhất 2,28 m. Tọa độ X/Z sau khi ra lần lượt (6,14; 17,83), (18,07; -6,22), (-5,90; -17,12).

### Số đo

RTX 3060, ANGLE D3D11. Mỗi phòng đo 90 khoảng requestAnimationFrame sau khi ổn định tại góc bên có nhân vật. GPU đọc kết quả truy vấn TIME_ELAPSED của ứng dụng, không suy từ FPS. Cột phòng cộng mesh hiện trước culling. Cột khung là renderer.info của cả ứng dụng gồm post. Tier 1 ở 844, tier 2 ở 1366, DPR 1, scale 1. Không khung trên 50 ms trong 540 khoảng đo, WebGL getError = 0, hai memory-print và texture lửa đã nạp mỗi lượt.

| Rộng | Nhà | Collider | Phòng: lượt / tam giác | Khung: lượt / tam giác | FPS | p95 khung ms | GPU trung vị / p95 ms |
|---|---|---|---|---|---|---|---|
| 844 | 01 | 13 | 11 / 34590 | 24 / 54809 | 60 | 16.7 | 0.958 / 4.542 |
| 844 | 04 | 14 | 11 / 44742 | 23 / 64959 | 60 | 16.8 | 2.704 / 4.519 |
| 844 | 07 | 13 | 11 / 35392 | 24 / 55611 | 60 | 16.8 | 0.696 / 4.294 |
| 1366 | 01 | 13 | 11 / 34614 | 31 / 58762 | 60 | 16.7 | 1.523 / 4.502 |
| 1366 | 04 | 14 | 11 / 44766 | 30 / 68912 | 60 | 16.7 | 1.317 / 4.524 |
| 1366 | 07 | 13 | 11 / 35416 | 31 / 59564 | 60 | 16.8 | 1.273 / 5.332 |

**Góc 667 × 375** tại (-1,04; 4,35; 16,81), DPR thiết bị giả lập 2. Ảnh JPEG 1334 × 750. Số liệu toàn khung, không phải riêng nhà. Sáu mẫu 01, 04, 05, 06, 07, 08 đều có instance GLB chi tiết ở hai tier, không còn hộp nhà cũ.

| Ảnh | DPR render | Mẫu GPU | GPU trung vị / p95 ms | Lượt / tam giác toàn khung |
|---|---|---|---|---|
| [Tier 1](shots/667-tier1-houses.jpg) | 1.6 | 99 | 1.058 / 2.263 | 115 / 595029 |
| [Tier 0](shots/667-tier0-houses.jpg) | 1.25 | 100 | 1.291 / 2.812 | 108 / 331295 |

Chi phí **riêng làng**: chạy lại bộ đo Node trong result.md với bộ giả DOM, bus, hook CSS, PerspectiveCamera(43,667/375,0.05,400) nhìn về (0; 2,4; 0). 3.854 vị trí mỗi tier; hai cực đại tính độc lập. Thử thêm hướng thay đổi theo vị trí, cả GLB và thiếu toàn bộ GLB đều trong hạn mức.

```text
L tier0 GLB=19 poses=3854 start=18/84001 max=26/114000 colliders=331
L tier1 GLB=19 poses=3854 start=22/112466 max=32/197876 colliders=338
L tier2 GLB=19 poses=3854 start=23/149679 max=34/247749 colliders=338
```

Astra-local: `node tools/gen-image.mjs assets-src/village/embers-r5.png "Game VFX asset, straight-on single horizontal band of soft realistic fireplace flames ..." opaque 1536x1024`. Đã xem PNG trả về 1774 × 887 (1.185.648 byte) và WebP sau nén 768 × 384 q91 (37.164 byte). Tổng texture làng 1.832.474 byte. JS dist trước 1.613.500, sau 1.619.150 byte, **+5.650 byte** chưa gzip. Ảnh kiểm chứng nằm ngoài public và dist.

### Lệnh, kết quả cuối

```text
node --test src/village/doors.test.mjs
ℹ tests 9
ℹ pass 9
ℹ fail 0
ℹ duration_ms 1570.0658

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 68
ℹ suites 0
ℹ pass 68
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2562.2407

npm run check:dau
check-dau: 0 hits

node src/sound/selftest.mjs
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP

npx vite build
dist/assets/rooms-D4emtxEa.js                  15.28 kB │ gzip:   6.90 kB
dist/assets/index-DIn6ncIJ.js                 623.36 kB │ gzip: 242.36 kB
✓ built in 437ms
```

Tất cả exit 0. Tái hiện ảnh sau build: môi trường Node có sẵn Playwright, đặt PW_EXE nếu Chromium mặc định không có. Lượt này tái sử dụng cùng browser qua hàm export của verify5.cjs. Có thể chạy độc lập bằng PowerShell:

```powershell
$env:PW_EXE="$env:LOCALAPPDATA\ms-playwright\chromium_headless_shell-1254\chrome-headless-shell-win64\chrome-headless-shell.exe"
node lanes/M-village/verify5.cjs
```

## Not verified / risks

- Đây là Chromium máy bàn mô phỏng kích thước và cảm ứng. Không suy ra 60 FPS trên máy thật, Safari, Zalo hoặc mạng chậm. Chưa kiểm đồng bộ hai người hay nghe âm thanh trong browser. Selftest không chứng minh cue lửa.
- LOD xa bỏ tam giác nhỏ, có thể thấy đổi mức chi tiết khi đổi hướng nhanh. Hình người qua đường là hình cách điệu; đôi khi đi ngang lúc ra nhà. Bài đo không bao gồm thời gian tải lạnh hay tất cả giao điểm camera có thể có.

## Requests to coordinator

Kiểm trên điện thoại thật sau tích hợp, nhất là góc quay nhanh, nút cửa cạnh hành động mới và camera nếu thay rig. Bộ điều chỉnh hiên hiện nhận diện tên Fir: và Windblown powder; nếu lane môi trường thay cấu trúc, kiểm lại 01/04. Không thêm gói, không sửa hợp đồng chung.
