# K-character, vòng 7: tóc đen, da sứ và ánh mắt

## Done

Đã ghép S6 `6331002` ở `7f4eae3` và T3 `2ab30e3` ở `d81e07c` trên `lane/k-character` theo `ROUND7.md`. Không sửa GLB của S/T. So [bản mốc, cùng GLB đổi shader và góc 30°](proof7/compare.webp) hoặc xem [Em](renders/look/her.webp) và [Anh](renders/look/him.webp) ở 0° và 30° cạnh mẫu.

- `src/character/toon.ts:214`: tóc đen của Em bắt ánh xanh tím, tóc Anh phản tím xám. Dùng hướng sợi từ đạo hàm UV và vị trí, nửa vector đèn và mắt, hai cỡ vân và độ rộng điểm ảnh. Dải phản sáng đứt theo lọn, giữ độ sáng chân và ngọn từ COLOR_0 và albedo, không cộng lại mask B của S. Giảm hắt cam trên nền tóc, vẫn còn viền ấm ở mép. Tier 0 chỉ dùng nét theo UV có lọc theo độ phân giải, không tải silk hay vẽ viền.
- `src/character/toon.ts:85`, `:202`, `:257`: viền mặt và tóc nâu tím mảnh, co theo phối cảnh. Chuyển giữa hai tông da với bóng hồng ấm cho Em, tím lạnh cho Anh. Giữ má, nốt ruồi, nét mũi và miệng của T3, bỏ mũi vẽ chồng. `src/character/design.ts:8` và shader nhân vật dự phòng cũng đổi bảng màu.
- `src/character/toon.ts:63`, `:98`, `:290`: khi soi gần, mái che mắt bên trái khung hình của Em thay vì mắt nổi trên tóc. Khi đi bộ, bù hốc mắt nhỏ theo chiều cao chiếu và đốm sáng theo diện tích pixel. Giữ depth, parallax và tín hiệu nhắm mắt. Không thay FOV hay vị trí camera.
- `src/character/index.ts:47`, `mtoon.ts:4`, `portrait.test.mjs:66`: truyền vai vào MToon của W. Tách vùng tóc của atlas Winter và vật liệu tóc riêng, giữ ánh sáng cây và độ mờ viền do W điều khiển. Bù ánh mắt cho `eye_over`, giữ điểm sáng đã vẽ với iris riêng. Không thay shader của vật liệu ngoài MToon. Phòng thử của W có [patch](w-preview.patch), chưa áp vào tệp của W.

## Evidence

### Những ảnh đã mở và kiểm tra

Đã mở bảng 46 ảnh trong `lanes/review/` và xem lớn [ref-her](../review/ref-her.jpg), [ref-him](../review/ref-him.jpg), [r7-y-k](../review/r7-y-k.jpg), [r6-t-faces](../review/r6-t-faces.jpg), [r6-walk-jump-667](../review/r6-walk-jump-667.jpg), [r5-walk-667](../review/r5-walk-667.jpg). Mốc cũ có dải sáng ngang trán màu đồng, mắt đỏ và xanh. Giữ nguyên S6/T3 nhưng dùng shader cũ vẫn thấy dải đồng và mắt xuyên mái. Sau lượt thử với shader mới đã giảm độ nâng mắt xuyên mái khi soi gần, giữ lòng trắng tự nhiên và tách dải sáng tier 0 thành sợi.

Đã soi bảng đối chiếu phía trên, [đèn ±85°, gáy và chớp mắt](proof7/angles.webp), [walk 667](proof7/walk.webp), [crop 1366](proof7/walk-hd.webp), [đốm mắt](proof7/glints.webp), cận cảnh cả hai cỡ và [tier 0 cận](proof7/low-close0-667.webp) / [đi bộ](proof7/low-front-667.webp). Đây là framebuffer GPU ngoại tuyến của rig thật trên nền trơn, không phải ảnh trình duyệt hoặc ảnh compositor.

| Cảnh | Mốc 0a433db | S6/T3, shader và silk cũ | S6/T3, K7 |
| --- | --- | --- | --- |
| Cận 667×375 | [trước](proof7/before-close0-667.webp) | [đối chứng](proof7/old-close0-667.webp) | [sau](proof7/after-close0-667.webp) |
| Cận 1366×768 | [trước](proof7/before-close0-1366.webp) | [đối chứng](proof7/old-close0-1366.webp) | [sau](proof7/after-close0-1366.webp) |
| Xoay 30° 667×375 | [trước](proof7/before-close30-667.webp) | | [sau](proof7/after-close30-667.webp) |
| Xoay 30° 1366×768 | [trước](proof7/before-close30-1366.webp) | | [sau](proof7/after-close30-1366.webp) |
| Đi bộ 667×375 | [trước](proof7/before-front-667.webp) | [đối chứng](proof7/old-front-667.webp) | [sau](proof7/after-front-667.webp) |
| Đi bộ 1366×768 | [trước](proof7/before-front-1366.webp) | [đối chứng](proof7/old-front-1366.webp) | [sau](proof7/after-front-1366.webp) |
| Hướng vào cây 667×375 | [trước](proof7/before-spawn-667.webp) | | [sau](proof7/after-spawn-667.webp) |
| Hướng vào cây 1366×768 | [trước](proof7/before-spawn-1366.webp) | | [sau](proof7/after-spawn-1366.webp) |

Đối chứng riêng ở 667×375, chỉ đặt `gleam` bằng 0 trên cùng bộ buffer rồi vẽ lại: trung bình ba kênh RGB 8-bit tại (310,163) tăng từ 40 lên 231, (318,164) từ 35 lên 212, (370,151) từ 41 lên 232, (376,151) từ 38 lên 228 khi bật bù. Gốc ảnh ở trên trái. [Ảnh phóng pixel](proof7/glints.webp) không nội suy. Điểm phản sáng nhỏ cỡ một pixel, không phải cam kết nhìn rõ ở mọi hướng quay.

### Đo GPU và ngân sách

Node 24.18.0, GLTFLoader + Meshopt, 11 clip, 1.500 lần cập nhật, bỏ 300 lần đầu khi đo CPU. Camera walk FOV 59,5°, vị trí (0; 1,51139; 10,53718) nhìn (0,26; 1,21; 7). Cận đôi FOV 34°, z = 0,963 m. Ảnh đơn dựng đầu ở 0°/30°, z = 0,83 m. Xuất shader, UV, morph và xương thật sang ModernGL GLSL 330, FP16, gamma 1/2,2. GPU `NVIDIA GeForce RTX 3060/PCIe/SSE2`, 15 lần làm nóng, 100 timer query, gồm clear và skinned mesh của cả hai, không gồm bóng nền, môi trường, HUD và hậu kỳ. Số dưới đây là median / p95, đơn vị ms. Không suy ra FPS toàn cảnh.

| Cảnh | 0a433db | S6/T3, shader cũ | S6/T3, K7 |
| --- | --- | --- | --- |
| Đi bộ 667×375 tier 1 | 0.0471 / 0.0513 | 0.0461 / 0.0532 | 0.0461 / 0.0492 |
| Đi bộ 1366×768 tier 2 | 0.0492 / 0.0543 | 0.0492 / 0.0553 | 0.0471 / 0.0533 |
| Cận 667×375 tier 1 | 0.0604 / 0.0635 | 0.0584 / 0.0625 | 0.0589 / 0.0625 |
| Cận 1366×768 tier 2 | 0.0937 / 0.0973 | 0.0942 / 0.0993 | 0.1034 / 0.1055 |
| Đi bộ 667×375 tier 0 | | | 0.0236 / 0.0297 |

| Tier | Em: draw / tam giác | Anh: draw / tam giác | CPU hai người đi bộ ms, median / p95 |
| --- | --- | --- | --- |
| 0 | 4 / 11862 | 4 / 11846 | 0.0697 / 0.1634 |
| 1 | 6 / 23090 | 6 / 23086 | 0.1020 / 0.3224 |
| 2 | 6 / 23090 | 6 / 23086 | 0.0896 / 0.1860 |

Đếm index của từng mesh kể cả hull và cộng một quad bóng mỗi vai. CPU gồm animator, world matrix và xương, không phải cả game. Không thêm draw. JS trong `dist/assets` cộng từng chunk trước/sau: 1.690.368 → 1.693.575 byte (+3.207), gzipSync 524.926 → 526.081 (+1.155). Một lần astra-local qua `node tools/gen-image.mjs` chế độ opaque 1024x1024, đã xem PNG `assets-src/character/r7/filaments.png` 1.652.644 byte và WebP sau ghép mép. `public/textures/character/silk.webp` 512×288, 72.536 → 31.960 byte. Tổng texture K 731.608 byte.

### Lệnh và đuôi log thật

Harness đo cục bộ trong `assets-src/character/r7/` (gitignored như vòng 6). Bộ đo đã bổ sung phân giải `../vfx/cue` cho Node và gọi `onBeforeCompile` trước khi link shader W để có đúng macro revision. Không chỉnh dependency hoặc tệp W. Mốc `before` chụp trước thay đổi. `old` đọc shader và silk từ Git `0a433db` với GLB mới. `after` và `low` đọc worktree sau ghép.

```powershell
./assets-src/character/r7/snap.ps1 before
./assets-src/character/r7/final.ps1
./assets-src/character/r7/snap.ps1 low 'front,close0' '667'
python assets-src/character/r7/proof.py
node assets-src/character/r7/measure.mjs fallback-front 2 1366 768
Walk/run/step/jump/swap/wave/return/dispose OK
node assets-src/character/r7/vrm.mjs
2 5 21752 FacePaint false true 0.28 0.86 [ 0.779, 0.626, 0.633 ]
node assets-src/character/r7/inspect.mjs
python assets-src/character/r7/link.py
linked Winter 29
linked Hair 29
linked Iris 29
linked Winter (Outline) 32
linked FacePaint 29
linked eye_over 29
git apply --check lanes/K-character/w-preview.patch
```

Fixture W qua `loadVrmCharacter`, chỉnh MToon rồi cập nhật với texture 512 px: 4 / 11862 ở tier 0, 5 / 21752 ở tier 1 và 2. Hair và Iris là hai biến thể đặt tên riêng trên bản sao vật liệu, bốn biến thể còn lại từ fixture. `git apply --check` thoát 0.

```text
node --test src/character/*.test.mjs
ℹ tests 19
ℹ suites 0
ℹ pass 19
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1190.1458

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck:0

$tests=git ls-files '*.test.mjs'; node --test @tests
ℹ tests 110
ℹ suites 0
ℹ pass 110
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9466.423

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-De4iHHxN.js                   655.69 kB │ gzip: 252.66 kB
✓ built in 552ms
```

## Not verified / risks

Không chạy trình duyệt hoặc dev server theo mục 9 của coord. Chưa kiểm camera tương tác, ánh sáng và bloom trong composer, VRM cá nhân hay GPU điện thoại thật. Ở cự ly rất gần vẫn thấy góc lọn tóc LOD1. MToon dựa vào tên vật liệu và điểm chèn của bản vendored; VRM không có atlas Winter hoặc eye_over không bị gán nhầm UV này. Đã kiểm runtime và liên kết shader VRM, chưa chụp VRM qua WebGL. Không kéo bản S đồng bộ toàn bộ main sau `6331002`: không có thay đổi thân/tóc ở lần đồng bộ đó.

## Requests to coordinator

Kiểm Dạo làng với hậu kỳ thật ở hai kích thước trên, xoay từ chính diện sang nghiêng trong lúc chớp mắt. Nếu cần đồng nhất phòng thử VRM, W áp `w-preview.patch` trên phiên bản tương ứng. Gameplay đã gọi preset trực tiếp.
