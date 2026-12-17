# Lane K-character, vòng 6

## Done

- `src/character/toon.ts:517`: tính góc đèn một lần cho mỗi đầu sau pose. Dùng hướng từ target đến nguồn sáng trong hệ xương đầu, giữ góc cũ khi đèn thẳng đứng. Đọc đúng `face_sdf.md` của T: R là ngưỡng góc/π cho phía -X, đảo U khi +X, G là AO, B phân vùng. Không lấy G làm góc thứ hai. `toon.ts:199` và `toon.ts:316`: bóng hồng ấm, chuyển sắc giữa hai tông, tóc có dải sáng theo hướng nhìn, vân sợi và viền sáng. Tier 0 không tải vân và không vẽ hull.
- `src/character/blender.ts:105`: nhận cả FaceBrows cũ và eye_over mới. Giữ rig, UV, morph, dùng eyeLine của mesh. Thiếu WebP SDF thì dùng normal, không bỏ cả GLB. `toon.ts:62`: chỉ dịch đốm có _glint, tắt khi chớp/cười nhắm mắt. Không bóp mặt mới. Bù độ cao lớp mắt khi hình chiếu dưới 6 px; khi soi gần dùng nguyên hình T. `toon.ts:83`: viền từ _outline đã skin, rộng theo phối cảnh. `toon.ts:94`: vẽ mắt sau tóc, chỉ dịch độ sâu có giới hạn ở vùng hốc mắt phía trước, giảm về 0 khi xoay. Giữ depthTest, không cần đổi stencil của composer.
- `src/character/index.ts:40`: nối hook của W. Ưu tiên VRM cá nhân, tiếp đến GLB, vẫn có đường VRM cũ và nhân vật thủ tục. `src/character/mtoon.ts:3` chỉnh MToon da, tóc, vải trong gameplay, không thay material, không ghi đè mắt và bản đồ bóng riêng. Giữ xử lý spring, biểu cảm, độ rộng viền và giới hạn của W. Phòng thử qua ?vrm, liên kết chỉ trong ?debug.
- Astra-local: `node tools/gen-image.mjs assets-src/character/r6/locks.png "…" opaque 1024x1024`, một ảnh vân tóc xám dọc không vệt sáng ngang. Đã mở bản gốc (1.654.566 byte) và bản xử lý. Hòa biên hai trục và chỉnh tương phản bằng PIL, `public/textures/character/silk.webp` 512², 72.536 byte. Tổng texture của K 772.184 byte. Không vẽ lại dữ liệu SDF, không chép GLB sang nhánh này.

## Evidence

### Ảnh đã xem

Mở liên ảnh gồm 34 ảnh trong `lanes/review/`, xem riêng [mặt cũ](../review/wip-k-faces.jpg), [bản S/T](../review/r4-st-l-sheet.jpg) và [đi bộ](../review/r5b-walk-667.jpg). Đối chiếu [nhận xét](../review/face-review-1.md). Trong bộ K dưới đây đã xem vùng nhân vật ở cả 20 ảnh, bao gồm phóng to vùng mắt khi chỉnh. Đây là ảnh framebuffer ngoại tuyến của rig thật, **không phải ảnh chụp trình duyệt**.

![Ba góc đèn, từ trái sang phải: -85°, 0°, +85°](proof6/three-lights.webp)

Bảng trên cắt 1:1 từ ba ảnh toàn khung [trái](proof6/new-close-left-1366.webp), [giữa](proof6/new-close-center-1366.webp), [phải](proof6/new-close-right-1366.webp). Camera và pose giữ nguyên, chỉ đổi phương vị nguồn sáng thế giới. Bóng đổi bên qua sống mũi, tròng mắt không đổi màu theo bóng má. Đã kiểm [góc 34°](proof6/new-close-34-1366.webp), [chớp một người](proof6/new-close-blink-1366.webp), [sau đầu](proof6/new-close-back-1366.webp). Không thấy mắt hiện ở gáy. Cùng asset cũ và đèn 0°: [trước](proof6/before-close-1366.webp), [sau](proof6/after-close-1366.webp).

| Walk, cùng camera | 667×375, tier 1 | 1366×768, tier 2 |
|---|---|---|
| Quay ra trước, K cũ | [trước](proof6/before-front-667.webp) | [trước](proof6/before-front-1366.webp) |
| K mới, giữ GLB cũ để tách hiệu ứng shader | [sau](proof6/after-front-667.webp) | [sau](proof6/after-front-1366.webp) |
| K mới và T vòng 2 | [sau ghép thử](proof6/new-front-667.webp) | [sau ghép thử](proof6/new-front-1366.webp) |
| Hướng vào cây | [trước](proof6/before-spawn-667.webp) / [sau ghép thử](proof6/new-spawn-667.webp) | [trước](proof6/before-spawn-1366.webp) / [sau ghép thử](proof6/new-spawn-1366.webp) |

Tier 0 ở 667×375: [GLB cũ](proof6/after-low-667.webp), [T mới](proof6/new-low-667.webp). Mắt chỉ còn vài pixel ở khung này; không dùng ảnh cận thay bằng chứng gameplay.

### Đầu vào và phương pháp

- Trước = shader/loader `be675ab` đọc qua Git. Sau = K vòng 6. Cả hai dùng thân, skeleton và LOD1 tại nhánh K. Các tệp new-* dùng bộ mặt đọc từ worktree T bên cạnh, kiểm blob trước và sau loạt đo, khớp `52f7aab`: Em face_lod1 `7195d22dc4`, SDF `1e10b994e1`; Anh face_lod1 `ba1ffbbbb1`, SDF `de7d95f337`. Không merge.
- Node 24, Three r187, GLTFLoader + Meshopt, 11 clip, cập nhật 1.500 frame. Walk FOV 59,5°, camera (0; 1,51139; 10,53718) nhìn (0,26; 1,21; 7), hai gốc (0; 0; 7) và (0,94; 0; 6,04). Dùng hướng trăng ngang trong sky.ts, uReveal = 1. Cận FOV 34°, máy ở z = 0,963 m, khung 1366×768. Xuất buffer xương, morph, UV, texture và shader. PIL giải WebP; ModernGL trên NVIDIA GeForce RTX 3060/PCIe/SSE2, GLSL 330 với tiền tố tương đương, FP16, xuất gamma không hậu kỳ. Timer query tính cả clear và các mesh skinned của hai người, không tính quad bóng nền. Làm nóng 15, đo 100 lượt. CPU tính hai animator, cập nhật world và xương, bỏ 300 frame đầu.
- Script đo trong `assets-src/character/r6/`, gitignored như vòng 5, không thuộc bundle. Chạy từ gốc worktree, xuất lại buffer ngay trước mỗi ảnh. Ví dụ lệnh thực:

```powershell
node --import ./assets-src/character/r6/before.mjs assets-src/character/r6/st.mjs before-front 1 667 375 - 0
python assets-src/character/r6/st.py before-front 667 375
node assets-src/character/r6/st.mjs new-front 2 1366 768 - 0
python assets-src/character/r6/st.py new-front 1366 768
node assets-src/character/r6/st.mjs new-close-right 2 1366 768 85 0
python assets-src/character/r6/st.py new-close-right 1366 768
```

### Ngân sách

| Mỗi nhân vật, đã cộng quad bóng | Tier 0: lượt vẽ / tris Em / Anh | Tier 1 và 2: lượt vẽ / tris Em / Anh |
|---|---|---|
| GLB cũ | 4 / 11864 / 11810 | 6 / 23650 / 23542 |
| GLB T mới | 4 / 11844 / 11762 | 6 / 23054 / 22918 |
| Thủ tục | 3 / 7475 / 7469 | tier 1: 4 / 21206 / 21530; tier 2: 4 / 24600 / 24836 |

| GPU ms của cả hai, median / p95 | Trước | Sau cùng GLB | Sau ghép T |
|---|---|---|---|
| 667×375 tier 0 | không đo | 0,0164 / 0,0256 | 0,0164 / 0,0215 |
| 667×375 tier 1 | 0,0410 / 0,0461 | 0,0456 / 0,0523 | 0,0440 / 0,0502 |
| 1366×768 tier 2 | 0,0461 / 0,0492 | 0,0486 / 0,0532 | 0,0471 / 0,0543 |
| Cận 0° | 0,0963 / 0,1004 | 0,0973 / 0,1034 | 0,0963 / 0,1035 |

Cận -85°: 0,0952 / 0,1024 ms; +85°: 0,0942 / 0,0973 ms. CPU new-front median / p95: 0,0881 / 0,2922 ms (667), 0,0773 / 0,2064 ms (1366). Tier 0 0,0712 / 0,7478 ms. Không phải thời gian cả làng.

### Kiểm thử và build

Worktree thiếu các devDependency W đã có trong lockfile. Đã kiểm tra node_modules không phải junction rồi chạy `npm install --offline --ignore-scripts --no-audit --no-fund --no-save` (8 package từ cache). Không thay manifest hoặc lockfile. Các lệnh dưới đều exit 0:

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test src/character/*.test.mjs
ℹ tests 18
ℹ suites 0
ℹ pass 18
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1009.3765

$tests=git ls-files '*.test.mjs'; node --test @tests
ℹ tests 87
ℹ suites 0
ℹ pass 87
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7596.7684

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-iRsXFn7z.js                   624.63 kB │ gzip: 241.36 kB
✓ built in 457ms
```

Tổng JS trong dist/assets trước và sau (gzipSync từng chunk): 1.625.992 lên 1.647.284 byte (+21.292), gzip 499.335 lên 508.324 (+8.989). Có cả phần VRM tải theo nhu cầu. CSS preview 2,41 kB và Noel 60,05 kB thuộc W, tách khỏi texture tóc.

- `node assets-src/character/r6/measure.mjs fallback-front 2 1366 768`: `Walk/run/step/jump/swap/wave/return/dispose OK`, tải 404 mô phỏng. Test K mới kiểm quay hai đầu, nguồn sáng thẳng đứng, blink/laugh, SDF mất, depth và MToon. Lần đo thử phát hiện trùng tên socket ở nhánh FaceBrows dù TypeScript qua; đã đổi socketRadius và dựng lại cả hai thế hệ GLB.
- Fixture W: kiểm `loadVrmCharacter`, tune, update; ban đầu mock chặn cả blob, đã chuyển blob cho fetch gốc và xác nhận texture 512 px. FacePaint shift 0,28, toony 0,86 và shade [0,815; 0,521; 0,646]. Với mặt cũ tier 0 là 4 / 11864; tier 1 và 2 là 5 / 21710. `node --import ./assets-src/character/r6/w-probe.mjs assets-src/character/r6/vrm.mjs` dùng hook cô lập với tên mới và asset T, tương ứng 4 / 11844 và 5 / 21690. Không sửa tệp W. `git apply --check lanes/K-character/w-fixture.patch lanes/K-character/w-preview.patch` đạt.

## Not verified / risks

Mục 9 của coord cấm browser và dev server. Chưa xác minh WebGL2 trong composer, HUD, bloom, tải qua HTTP, GPU điện thoại hay VRM cá nhân. Không suy ra 60 fps từ phép đo RTX. Đây là kỹ thuật depth một lượt thay vì thêm lượt stencil thứ bảy; kiểm thêm vật cản xuyên sát hốc mắt (bias tối đa 38 mm). Một số cạnh lọn tóc LOD1 vẫn thấy ở cự ly cực gần. MToon dùng thông số theo tên vật liệu, không giả định VRM có atlas SDF và _glint của T.

## Requests to coordinator

1. Ghép T `52f7aab` cùng K. Không áp lại k-hook.patch cũ. W áp [w-fixture.patch](w-fixture.patch) để fixture nhận cả eye_over và FaceBrows, [w-preview.patch](w-preview.patch) để phòng thử gọi đúng preset như gameplay. Các patch chưa áp vào W theo phạm vi lane.
2. Kiểm Dạo làng ở hai kích thước trên với post thật: quay đầu, chớp mắt, nhìn từ sau, đưa tay ngang mắt, đổi vai. Thử VRM hợp lệ / hỏng và quay về story. Không cần đổi API hay thêm dependency.
