# Lane K-character, vòng 5 | 17/12/2026

Nhánh `lane/k-character`, mốc so sánh `52b1fe4`. Ở 667×375, mắt Anh lúc vào Dạo làng tăng từ **2–3 lên 4 px** dù khung toàn thân của Em giảm từ 53,6% xuống 40,8%. Nếu giữ nguyên camera và vị trí cũ, mắt Anh đạt 5 px. Đây là số đo trên rig dự phòng, không phải con số suy từ file JPEG hay áp cho mọi avatar.

## Done

1. `src/character/camera.ts:5`, `src/character/camera.ts:39`, `src/character/index.ts:84`, `src/character/index.ts:146`. Thu cần camera ngang từ 3,82 xuống 3,55 m, hạ tầm máy mặc định từ 1,763 xuống 1,511 m và lệch vai nhẹ trên màn ngang. Cảnh cũ đã lớn hơn mục tiêu 40–45%, nên mở góc dọc từ 43° lên 59,5° khi đi, về 43° khi zoom sát. Đặt người đồng hành gần hơn và khi đứng gần thì nhìn về khoảng giữa người chơi và máy nếu máy ở sau vai. Không đổi điều khiển hay va chạm. Thoát walk trả máy cho story.
2. `src/character/toon.ts:99`, `src/character/toon.ts:327`, `src/character/animation.ts:94`. Kích thước mắt, nét mày, mi trên, bóng mũi và miệng phụ thuộc kích thước điểm ảnh. Tăng tương phản đồng tử và lòng trắng; bias mip -0,85, anisotropy 2×/4×; giữ hai điểm sáng. Kéo dài nhịp khép mắt để đọc rõ lúc đang đi. Dùng lại atlas mống mắt gốc của astra-local từ vòng 4: ảnh cận đã đủ chi tiết, vấn đề là thu nhỏ và góc nhìn. Không phát sinh lượt tạo ảnh hay tệp texture mới.
3. `src/character/design.ts:7`, `src/character/design.ts:241`, `src/character/toon.ts:65`. Áp dụng năm mục face-review-1: tăng số lát dọc, vuốt lọn và mở mái để lộ mày, hai tông tóc và dải sáng; da ngà với bóng hồng, má và viền sáng; thu mặt, sửa hàm Anh, cằm và độ mở mắt Em; hạ hai vòng khăn để lộ cổ; nét bao mặt/tóc màu nâu sẫm, tier 0 không thêm lượt viền. Giảm khối tóc chồng ở hai thái dương Anh để giữ trần tam giác.
4. `src/character/avatar.ts:7`, `src/character/blender.ts:34`, `src/character/blender.ts:65`, `src/character/rig.ts:21`, `src/character/animation.ts:64`, `src/character/toon.ts:10` và `src/character/toon.ts:198`. Dự phòng hiện ngay. Nếu có `characters/<who>/skeleton.json` đúng người, nạp động Meshopt của Three và thử cặp `<who>_lod1.glb` / `face_lod1.glb` trước. Nếu thiếu, thử cặp `<who>.glb` / `face.glb`. Kiểm rest matrix, nối xương mặt theo tên, giữ thứ tự và inverse bind của mặt. Chỉ thay cả bộ sau khi đủ rig, clip, vật liệu và `face_sdf.webp`. Khi thiếu hoặc sai, giữ đường VRM rồi rig dự phòng, vẫn có giới hạn 12 s. Không thêm dependency.
5. GLB dùng toon chung với map sRGB, SDF tuyến tính không đảo Y, đảo U theo hướng sáng, màu đỉnh, `_surface`, `_outline`, morph trước skin, nét mày riêng có depth test. Điều chỉnh độ mở vùng mắt theo khoảng cách và mốc mắt trong contract. Một mixer cho thân và mặt, dùng 11 clip cho các trạng thái có sẵn, không ghi đè khớp bằng dáng thủ tục. Chớp, cười, há miệng và nhìn theo mục tiêu dùng key riêng của từng mesh. Test mới ở `src/character/walk-view.test.mjs:1`.

## Evidence

### Ảnh đã xem

Đã mở 24 ảnh của `lanes/review/`, trong đó xem riêng bản gốc [hud-v2-667x375](../review/hud-v2-667x375.jpg), [r4-walk-667](../review/r4-walk-667.jpg), [wip-k-faces](../review/wip-k-faces.jpg), [wip-k-expressions](../review/wip-k-expressions.jpg). Ảnh HUD thực tế 1334×750, không đếm trực tiếp như ảnh 667. Xem 20 ảnh còn lại trên bảng thu nhỏ, gồm [r3 trước](../review/r3-walk-front.jpg) và [r3 sau](../review/r3-walk-back.jpg). Vấn đề rõ nhất là mắt người đối diện chìm vào da và sáng nền, không phải thiếu chi tiết trong ảnh iris.

Ảnh sau đây là **render ngoại tuyến cách ly**, không phải screenshot game toàn cảnh. Tất cả đã xem trực tiếp hoặc qua bảng ảnh/crop, kiểm SHA-256 bản sao của 24 WebP lossless (2.982.302 byte, không vào gói web). `post-front-667.webp`: `d1ac3581c3b59c0aaa30d42a47da2c8e966b67b4fb74d2134c20955be16b1291`.

| Điều kiện | 667×375, tier 1 | 1366×768, tier 2 |
|---|---|---|
| Vừa vào walk, không kéo máy | [trước](proof5/pre-spawn-667.webp) / [sau](proof5/post-spawn-667.webp) | [trước](proof5/pre-spawn-1366.webp) / [sau](proof5/post-spawn-1366.webp) |
| Quay người, khóa cùng camera, vị trí và góc gốc | [trước](proof5/pre-front-667.webp) / [sửa mặt](proof5/fixed-front-667.webp) | [trước](proof5/pre-front-1366.webp) / [sửa mặt](proof5/fixed-front-1366.webp) |
| Quay người, camera mới | [Em](proof5/post-front-667.webp) / [đổi Anh](proof5/post-swap-front-667.webp) | [Em](proof5/post-front-1366.webp) / [đổi Anh](proof5/post-swap-front-1366.webp) |
| Cặp GLB S/T theo ma trận walk mới | [cả hai](proof5/glb-front-667.webp) | [cả hai](proof5/glb-front-1366.webp) |

- Cận fallback: [trước mặt](proof5/post-close-1366-0.webp), [40°](proof5/post-close-1366-40.webp), [sau](proof5/post-close-1366-180.webp). Cận S/T: [trước mặt](proof5/glb-close-1366-0.webp), [40°](proof5/glb-close-1366-40.webp), [sau](proof5/glb-close-1366-180.webp).
- [Khép mắt](proof5/post-blink-front-1366.webp), [vẫy tay, cười](proof5/post-wave-front-1366.webp), tier 0 [fallback](proof5/post-low-front-1366.webp) và [GLB](proof5/glb-low-667.webp). Ở 19,90 s mắt Em khép, Anh vẫn mở. Khi vẫy cả hai đạt expression.w = 1.

### Cách đo và số liệu mắt

Đo trước sửa, sau đó chạy lại cùng harness. `createCharacter` thật, DOM giả và fetch 404, `mode:change` walk, về gốc cây, 180 bước 1/60 s kết thúc ở uTime 22,30. Ảnh front giữ Q 70 bước rồi thả; không kéo hay zoom. `fixed` dùng index và camera `52b1fe4`, các tệp mặt mới. Nền trơn, cùng đèn thử. Xuất ma trận máy, model, inverse bind, xương, uniforms, texture và shader sang ModernGL. Lượt chẩn đoán riêng trên đúng khung đo khoảng từ hàng đầu tới hàng cuối có độ phủ lòng mắt > 0,5 cho từng bên sau depth test, không tính mi. Tỷ lệ thân tính trên chiều cao silhouette không tính bóng, hơi thở hay viền. Các số sau ghi trái/phải theo ảnh, pixel buffer 1:1.

| Khung | Anh đối diện, 667 | Anh đối diện, 1366 | Em quay lại, 667 | Em quay lại, 1366 |
|---|---:|---:|---:|---:|
| Trước | 2/3 | 5/6 | 6/5 | 12/11 |
| Sửa mặt, khóa máy cũ | 5/5 | 8/8 | 8/8 | 14/13 |
| Máy mới | 4/4 | 7/7 | 6/6 | 11/11 |

Em quay lưng khi spawn, không tính mắt bị che là 0. Em lúc vào chiếm 153/375 và 313/768 (40,8%); quay lại 157/375 và 321/768 (41,9% và 41,8%). Chọn Anh quay lại: 169/375 và 346/768 (45,1% làm tròn), mắt 6/5 và 9/8. Không phải mọi số đo đều tăng: ở 1366 mắt Em giảm một hàng bên trái với góc máy rộng hơn.

### Hiệu năng

Đếm tất cả mesh và index/3 mỗi người bao gồm bóng, viền và hơi thở nếu có. CPU cho cả hai, median / p95 ms, 1.200 mẫu sau làm nóng. Fallback gồm update, ma trận, skeleton, 101 collider; GLB là bài riêng cho mixer, xương, morph và ma trận, không phải thời gian toàn game.

| Rig / tier | Em: draw / tris | Anh: draw / tris | CPU ms |
|---|---:|---:|---:|
| Fallback 0 | 3 / 7475 | 3 / 7469 | 0,0427 / 0,1256 |
| Fallback 1 | 4 / 21206 | 4 / 21530 | 0,0383 / 0,0900 |
| Fallback 2 | 4 / 24600 | 4 / 24836 | 0,0401 / 0,0653 |
| S/T 0 | 4 / 10492 | 4 / 10342 | 0,0464 / 0,0954 |
| S/T 1 | 6 / 20906 | 6 / 20606 | 0,0799 / 0,1758 |
| S/T 2 | 6 / 20906 | 6 / 20606 | 0,0670 / 0,1328 |

GPU ms median / p95, **hai người** cùng khung, NVIDIA GeForce RTX 3060, timer query, FP16, 15 lượt nóng + 100 lượt đo gồm clear. GLSL 330 với tiền tố tương đương, bỏ tonemap và chuyển gamma lúc xuất. Bài S/T vẽ các mesh skinned, không tính quad bóng. Ảnh và số đo S/T dùng GLB thật từ hai worktree bên cạnh, loader Meshopt, mixer, ảnh WebP giải mã bằng PIL. Tám tệp input (hai bộ thân, mặt, skeleton và SDF) khớp Git blob của S `2096f31` và T `0a3c12e` lúc kiểm tra. Không đưa tài sản của S/T vào commit K.

| Walk, hai mặt | 667×375 | 1366×768 |
|---|---:|---:|
| Trước | 0,0271 / 0,0348 | 0,0374 / 0,0440 |
| Khóa máy cũ | 0,0271 / 0,0369 | 0,0369 / 0,0451 |
| Mới | 0,0261 / 0,0348 | 0,0333 / 0,0410 |
| S/T | 0,0399 / 0,0441 | 0,0440 / 0,0461 |

GPU S/T cận 1366: 0,0732 / 0,0768 ms. Bộ đo cục bộ nằm trong `assets-src/character/r5/` (gitignored, kế thừa bộ vòng 4). Ví dụ lệnh đã chạy từ gốc worktree, phải xuất buffer trước mỗi lượt render:

```text
node assets-src/character/r5/measure.mjs pre-front 1 667 375
python assets-src/character/r5/render.py pre-front 667 375
node assets-src/character/r5/measure.mjs fixed-front 1 667 375
python assets-src/character/r5/render.py fixed-front 667 375
node assets-src/character/r5/measure.mjs post-front 2 1366 768
python assets-src/character/r5/render.py post-front 1366 768
Walk/run/step/jump/swap/wave/return/dispose OK
walk 1366 768 GPU ms median p95 [0.0333 0.041 ]
node assets-src/character/r5/st.mjs glb-front 2 1366 768
python assets-src/character/r5/st.py glb-front 1366 768
CPU median/p95 0.0670 0.1328
GPU ms median p95 [0.044  0.0461]
```

### Kiểm tra mã

```text
node assets-src/character/vrm-test.mjs
VRM 0 joints 15 materials [ 'MeshStandardMaterial' ] loaded, posed
VRM 1 joints 15 materials [ 'MToon' ] loaded, posed
over-budget and invalid file rejected

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

node --test src/character/*.test.mjs
ℹ tests 15
ℹ suites 0
ℹ pass 15
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 270.7234
focused exit 0

node --test 'src/**/*.test.mjs' 'server/*.test.mjs'
ℹ tests 61
ℹ suites 0
ℹ pass 61
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2544.3664
suite exit 0

npx vite build
dist/assets/avatar-C83nzTIs.js                    2.09 kB │ gzip:   1.15 kB
dist/assets/preload-helper-COjnMMT-.js            2.79 kB │ gzip:   1.34 kB
dist/assets/blender-sRiPncej.js                   3.96 kB │ gzip:   1.95 kB
dist/assets/meshopt_decoder.module-DJFPZKxS.js   26.46 kB │ gzip:   7.28 kB
dist/assets/GLTFLoader-LuQok_bL.js               50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js    147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BDKJd82p.js                   622.78 kB │ gzip: 241.96 kB
✓ built in 384ms
build exit 0

git diff --check
diff check exit 0
```

So với `npx.cmd vite build` trên `52b1fe4`: tổng JS các chunk +9,34 kB / +3,37 kB gzip; CSS không đổi. Không suy từ riêng index vì GLTFLoader và Meshopt tách chunk. Lần đầu bộ đo áp dư transform, đã sửa inverse bind rồi mới lấy mốc. Hai lỗi kiểu ở bộ nạp đã sửa; lượt render quá giờ đã chạy lại. Lệnh phụ tìm số dòng bằng glob trên Windows báo lỗi sau build, đã chạy lại bằng `rg` với `--glob`.

## Not verified / risks

- Mục 9 của coord cấm chạy browser/dev server. Chưa kiểm hậu kỳ toàn cảnh, ánh sáng nền thực, tải HTTP từ server, frame time WebGL2 hay điện thoại thật. Ảnh không có làng và HUD. Phép đo không chứng minh 60 fps trên điện thoại.
- Cặp gốc S/T LOD0 là 28.986 và 24.928 tam giác ngay trước viền/bóng. Ưu tiên đồng bộ LOD1 kể cả desktop để giữ 6 draw / 25.000 tris, nên lọn tóc GLB vẫn có cạnh ở góc rất gần. Nếu chỉ cung cấp LOD0 vượt trần thì giữ fallback; test cặp không hậu tố dùng fixture nhỏ. Không thử tất cả phối hợp biểu cảm và clip. VRM 0/1 là fixture, không phải avatar sản xuất.

## Requests to coordinator

Ghép đủ bộ S/T kèm LOD1 và SDF để thấy GLB. Kiểm lại khi vào Dạo làng ở 667×375 và 1366×768, đổi vai, Q, vẫy, zoom và trả story với bloom thật. Không cần đổi API hoặc dependency.
