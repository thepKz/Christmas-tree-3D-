# Z-vfx vòng 3: tám ngưỡng cửa

## Done

**Đã gỡ lỗi chặn Z2.** Nhánh `lane/z-vfx` bắt đầu tại `0d53420`, đã gộp Z2 `15a022f` với main `e09f4b9`. Không sửa mã làng, giao diện hay hợp đồng sự kiện.

- Tái hiện 9/10 test đạt, lỗi dòng 145 cũ. Test lấy cửa thứ hai trong `thresholds` (nay là hiệu sách 02) nhưng phát sự kiện cho tiệm bánh 04. Mã chạy đã tìm đúng cửa theo ID. Không nới sai số để che lỗi.
- `src/vfx/index.ts:30`, `:59`, `:100`, `:160`: đến gần và quay ra dùng chung hàm nhận Door từ `thresholds(layout(tier), models)`. Bus gửi `detail.house`, lấy đúng point và yaw theo mã. Trong phòng theo world transform của `exit_door`.
- `src/vfx/effects.ts:174`: chỉnh vòm nhà thờ GLB theo panel của `src/village/doors.ts:38` (rộng 0,97/0,62 lần, cao 1,29 lần), giữ cửa dựng dự phòng. Ở cự ly gần trong phòng, giảm chớp từ 0,38 xuống 0,22 m và dùng sao có mặt cắt cho cặp giữa, không thêm hạt. Đã xem atlas astra-local `public/textures/vfx/frost.webp` của Z2, dùng lại sao và tinh thể sẵn có, không cần sinh thêm.
- `src/vfx/movement.test.mjs:113`: 8 cửa × 2 loại mặt tiền. Cùng mã cho vị trí, phòng xoay và cả hai sự kiện. Kiểm XYZ (dưới 0,0001 m), rộng, cao, chống lặp, góc nhìn, gỡ mesh trong phòng và phát lại sau 320 ms. Sau khi thay fixture, trước khi sửa kích thước chỉ còn lỗi nhà thờ GLB (24/25).

## Evidence

### Ảnh đã xem

Đã mở bảng ảnh trong `lanes/review/`, xem riêng [mặt tiền](../review/r9-m-village-667.webp), [nội thất](../review/r11-l5-rooms.jpg), [trong làng](../review/r13-ingame-667.jpg), [nhảy](../review/r6-walk-jump-667.jpg), [Santa](../review/r7-santa-667.jpg) và hai chuỗi [ngoài](proof2/door.webp), [trong](proof2/inside.webp) của Z2.

**[Tám mặt tiền GLB](proof3/registry.webp)**, từ trái sang phải, trên xuống dưới, 01 đến 08. So XYZ đầu phát HALO trong buffer với điểm registry cộng 8 cm theo pháp tuyến và 32 cm theo chiều cao đã scale. Sai khác lớn nhất 0,000000848 m ở 03, không phải sai số từ pixel. Mẫu 02 là (13,4916; 0,3638; 13,4916), 04 là (19,2697; 0,3733; -6,6351), 08 là (-1,4444; 0,4128; -32,2300). Ở 06, đèn sao che người nhưng thấy rõ cả vòm bên phải.

Một Chromium headless 158.0.8127.18, ANGLE D3D11 RTX 3060, cảm ứng mô phỏng, DPR 1, tier 1. Playwright route tĩnh đọc file build, không chạy dev server. Vào làng bằng hồ sơ quay lại, chọn Để sau, Ctrl+Shift+D ẩn bảng đo. Đặt điểm xuất phát qua `__ctx.player`, kéo camera, dùng W, Shift, Space, D, E và nút tương tác thật. Không tự phát cue hay vẽ thêm hạt. Đã xem các chuỗi và đóng Chromium.

Mỗi tấm là sáu khung 667×375 ghép 3×2, không thu nhỏ. Đã kiểm kích thước và sáu hash pixel khác nhau mỗi chuỗi. Mốc lấy ngay trước yêu cầu chụp CDP nên có thể lệch khung hiển thị. Instance tính cả hạt chờ.

| Chuỗi | uTime đầu (s) | Mốc tương đối (ms) | Instance |
| --- | ---: | --- | --- |
| [Đến tiệm bánh 04](proof3/door.webp) | 70.7373 | 0, 165, 310, 462, 608, 758 | 18, 18, 21, 19, 19, 22 |
| [Nhìn ra từ trong 04](proof3/inside.webp) | 73.6872 | 0, 149, 289, 452, 588, 719 | 14, 14, 14, 14, 14, 13 |
| [Ra khỏi 04](proof3/return.webp) | 392.5004 | 0, 190, 335, 495, 559, 816 | 14, 14, 14, 14, 14, 11 |
| [Nhà thờ 08](proof3/church.webp) | 110.9384 | 0, 151, 301, 471, 632, 742 | 17, 20, 18, 21, 19, 19 |
| [Dấu giày và tuyết](proof3/walk.webp) | 254.9667 | 0, 170, 330, 500, 651, 834 | 3, 6, 4, 7, 5, 5 |
| [Chạy](proof3/run.webp) | 178.1236 | 0, 113, 234, 357, 461, 575 | 13, 14, 19, 19, 19, 22 |
| [Vòng đáp](proof3/land.webp) | 116.5282 | 0, 91, 208, 328, 408, 529 | 15, 13, 12, 12, 12, 5 |
| [Cánh Băng ngọc](proof3/glide.webp) | 71.1897 | 0, 129, 224, 344, 464, 569 | 37, 43, 46, 40, 30, 27 |
| [Ôm nhau](proof3/hug.webp) | 258.0728 | 0, 244, 404, 595, 770, 967 | 5, 5, 5, 5, 5, 5 |
| [Nhận quà](proof3/santa.webp) | 266.5582 | 0, 162, 293, 441, 582, 860 | 12, 12, 12, 12, 12, 8 |

- 04: `world:enter` lúc 72,2872 s, halo trong phòng ở (19,9581; 0,3733; -7,5532). Lượt ra chụp riêng: `world:exit` lúc 391,9952 s, origin.w = 392,3152 s, XYZ trùng mẫu tới cửa. Góc xiên để thấy vòm khi bạn đồng hành đi ngang.
- Trang cánh có hai mesh `wardrobe:ice`, mở/đóng lúc 70,9894/71,7995 s. Các mẫu có 8, 14, 18, 18, 20, 18 đoạn SILK. Cue ôm lúc 258,0728 s (5 tim), Santa lúc 265,7702 s (4 tinh thể và 8 chớp lúc đầu).

### Chi phí

[Overlay](proof3/perf.webp): trái `0d53420` dựng bằng `npx vite build --outDir assets-src/vfx/r3-base`, phải bản cuối `index-DEUIyLKI.js`. Hàng trên đứng 3,6 s ở (0; 13), dưới Shift+W về z khoảng 7,1. Cùng `?debug=perf&tier=1`, scale 1.

| Mẫu | FPS | GPU ms | p95 ms | Hitch | Calls | Tam giác |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Trước đứng | 60 | 7,04 | 20,2 | 1 | 81 | 437k |
| Sau đứng | 59,9 | 3,48 | 20,6 | 0 | 81 | 437k |
| Trước chạy | 57,9 | 7,39 | 20,5 | 2 | 80 | 441k |
| Sau chạy | 60 | 5,21 | 21,1 | 0 | 80 | 439k |

Overlay cập nhật theo kỳ. Ngay trước ảnh chạy, renderer.info là 79 calls, 439104/439102 tam giác với 22/21 instance. Đo riêng từng mesh bằng chênh lệch renderer.info trước/sau draw: ngoài trời 3.094 mẫu (đỉnh 44 tam giác), trong phòng 242 (28), lượt cánh 587 (96). Mọi mẫu đúng 1 call và 2 tam giác/instance, không hạt thì 0 call. Trần Z là 6 calls. Test ép đầy:

~~~text
tier 0: contacts=8, glidePeak=37, calls=1, max=48, tris=96
tier 1: contacts=8, glidePeak=60, calls=1, max=112, tris=224
tier 2: contacts=8, glidePeak=74, calls=1, max=176, tris=352
~~~

Cộng các chunk JS dưới assets bằng Buffer.length và gzipSync từng tệp: 1.783.162 → 1.783.344 byte (+182), gzip 560.373 → 560.470 (+97). Atlas giữ 134.158 byte, SHA-256 nguồn và dist cùng 6E661739715C4810434C20EE74ED00A7FD1C8BE658593E024D3084F8833AA845. Ảnh bằng chứng nằm ngoài public.

### Kiểm tra tại gốc worktree

Node v24.18.0. Lần đầu chạy toàn bộ thiếu sharp tại tools/vrm/codec.mjs (160 đạt, 1 lỗi nạp). Kiểm node_modules riêng, không junction, dry-run chỉ thêm 8 gói đã khóa. `npm install --no-save --offline --ignore-scripts --no-audit --no-fund` từ cache, không đổi package.json hoặc lockfile. Chạy lại `node --test tools/vrm/vrm.test.mjs` đạt 10/10 rồi toàn bộ:

~~~text
node --test src/vfx/movement.test.mjs
ℹ tests 25
ℹ suites 0
ℹ pass 25
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 735.0542
focused exit=0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit=0
node --test
ℹ tests 170
ℹ suites 0
ℹ pass 170
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13050.4976
full exit=0

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DEUIyLKI.js                   741.51 kB │ gzip: 285.28 kB

✓ built in 633ms
vite exit=0
~~~

Main tiến tiếp trong lúc chụp. Kiểm bổ sung trên bản sao tạm `git archive e1a8918 src server package.json tsconfig.json ':(exclude)src/vfx'`, chép src/vfx của nhánh vào đó. Lần xuất trước thiếu server/social-rules, đã bổ sung server khi xuất lại: `tsc -p <bản sao>/tsconfig.json --noEmit` exit 0, `node --test <bản sao>/src/vfx/movement.test.mjs` 25 đạt, 0 lỗi. Không sửa main.

## Not verified / risks

- 170 test và ảnh là của nhánh Z, không phải bản tích hợp U4/K8. Chưa đo điện thoại thật. Không suy ra 60 FPS ổn định; toàn cảnh đứng 81 calls cả trước và sau khi Z không vẽ.
- Chặn service worker và nguồn ngoài. Hai VRM tùy chọn trả 404, ảnh dùng nhân vật dự phòng. Không kiểm hai người qua mạng. Có lượt chụp khựng hơn 250 ms làm mất hạt do reset hiện có; đã chụp lại đi bộ và ôm với đủ hạt.

## Requests to coordinator

Không cần đổi bus. Tích hợp cả nhánh Z (gồm Z2 và atlas), không chỉ cherry-pick phần tăng thêm của Z3. Kiểm lại E, nút chạm U4, góc ôm và tặng quà K8 trên máy đích.
