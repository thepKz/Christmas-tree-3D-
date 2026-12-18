# K-character vòng 18 | Ánh sáng VRoid

Nhánh `lane/k-character`, đối chứng `c6e7ca7`, ngày 18/12/2026. Bản cuối đạt 31,85 FPS ở phép đo đi bộ 6× **trong harness EGL của W**, không phải kết quả CDP toàn ứng dụng. [Ảnh trước/sau dưới trăng](proof18/moon.webp).

## Done

- `src/character/vrm/ink.ts:3` và `src/character/vrm/index.ts:116`: dùng lại hai lượt mặt sau MToon, đẩy đỉnh trong không gian chiếu theo kích thước buffer, giảm độ dày theo khoảng cách. Màu mực lấy từ albedo tuyến tính, thiên đỏ mận. Chặn nội diện, mắt, miệng; giữ đường hàm và cằm. Cùng biến dạng gấu áo với mặt trước. Tier 0 tắt cả hai lượt từ 8 m. Khi gắn cánh, nhường lượt hàm cho phụ kiện, giữ viền thân và tóc. Sự kiện thêm/bỏ cánh có hiệu lực ngay cả khi giữ pose.
- `src/character/vrm/index.ts:83`, `src/character/index.ts:83`, `src/character/vrm/preview.ts:68`: chốt tải thường, tải qua delivery và cảnh thử dùng chung giới hạn. Trước đây đổi riêng điều kiện outline vẫn khiến delivery loại cả hai VRM. Phần nới chỉ cho rig studio được nhận diện; vẫn dành 1 lượt và 2 tam giác cho bóng nền khi nhận rig. Không sửa `body.ts`, animation, tệp nhân vật hay tủ đồ.
- `src/character/vrm/animeMaps.ts:9` và `:42`: tạo DataTexture tuyến tính 64 × 3 cho da, vải, tóc và RG 192 × 144 cho mặt (56.064 byte dữ liệu/rig tính cả hai texture). R là trường khoảng cách ngang có dấu tới đường phân sáng được nắn theo má/cằm trong ô UV 0..0,5, mã hóa thành ngưỡng góc. G là mặt nạ mái riêng từng người. Chiếu các tam giác tóc phía trước từ VRM thật (z > 53 mm ở pose nghỉ), giản lược đường bao thành các điểm theo mm trên mặt phẳng đầu. Không phải shadow map động của từng sợi. Không thêm yêu cầu mạng. Không dùng Astra để vẽ lại atlas: T12 phụ trách albedo, K18 cần dữ liệu hình học và ngưỡng số chính xác.
- `src/character/vrm/studio.ts:77`, `src/character/vrm/studioLight.ts:39`, `src/character/vrm/anime.ts:12`: dùng ma trận sống của J_Bip_C_Head. Ánh chính và viền tính riêng theo phương vị camera từng người, pha hướng trăng và đèn điểm, không tạo đèn cảnh mới. Tách ánh mắt khỏi độ sáng làng, kẹp vùng trắng bên dưới điểm bắt sáng HDR. `anime.ts:46` chiếu bóng mái bằng chênh độ sâu trong hệ đầu, đảo U theo phía sáng, thêm bóng mũi nhỏ. `:90` dùng tiếp tuyến dọc, góc nhìn và UV để bẻ dải sáng tóc. Giữ nếp, cúc và nhuộm vải W6.
- `src/character/vrm/anime.test.mjs:10`: thêm 3 test kiểm bản đồ, hai vai trên 3 tier, 7,99/8,01 m, tải từ xa, đổi cánh, gấu áo và giải phóng texture. Không cần thay test fixture W, không tăng ngân sách cho VRM bất kỳ. Phép đếm offline không có renderer không kích hoạt viền theo pixel.

## Evidence

### Ảnh đã mở

Đã mở riêng `lanes/review/r53-w6-her.jpg`, `r53-w6-him.jpg` và `r53-w6-hug-issue.jpg`, xem các ảnh review còn lại ở dạng bảng thu nhỏ. Dưới đây là các bảng K18 đã xuất và mở lại từ ảnh đọc bằng glReadPixels, không dùng ảnh AI thay cho render.

- [Trăng](proof18/moon.webp), [đèn](proof18/lamp.webp), [lửa](proof18/fire.webp): mỗi bảng trái W6, phải K18; trên Em, dưới Anh. Mỗi vai gồm chân dung 755 × 889 (FOV 33°, z cách 1,20 m) và chơi 667 × 375 (40°, z cách 4,55 m). Cùng pose sau 57 bước 1/30 s, yaw thân -0,18 rad. Dùng tier 1, DPR 1. Trăng #bdd6ff 1,28 và hemisphere; thêm riêng đèn #ffce95 4,45 hoặc lửa #ff862d 1,2 tại quảng trường.
- [Em](proof18/her-turn.webp) và [Anh](proof18/him-turn.webp): mỗi bảng 8 góc từ trái qua phải, trên xuống dưới. Góc camera theo radian: -1,66; -1,23; -0,83; -0,47; -0,18; 0,25; 0,79; 1,39. FOV 40°, bán kính 0,78 m; cắt 610 × 610 từ khung 755 × 889. Đường má đổi phía, mái đổ bóng xuống trán; khi nhìn nghiêng tóc thật vẫn có thể che mắt. Bản thử đầu lóe trắng mắt Em, mất độ đậm cúc Anh và có nét quanh miệng. Đã hạ đỉnh sáng, trả tương phản cúc và loại mực ở giữa mặt trước khi chụp lại.
- [Hai người đi](proof18/walk.webp): trước trái, sau phải. Mở thêm cận lamp tier 0/2, 8 khung hug và cánh vàng gập/mở trong thư mục tạm. Không nhận sửa tư thế ôm của W. Ở vòng thử cánh có 7 lượt trước khi animation cập nhật. Đã chuyển sang theo dõi trực tiếp socket và đo lại 6 lượt với cả ice, gold, silk.

Cầu EGL/ANGLE D3D11 trên RTX 3060, Three WebGLRenderer, createVillage, parseVrm, tuneMToon, animate và createPost. Dùng bản sao cục bộ của harness W6 trong `assets-src/K-character/r18` (gitignored). Lệnh tại gốc nhánh, baseline ảnh chạy trước khi sửa; benchmark đọc lại module gốc từ Git:

~~~text
python assets-src/K-character/r18/capture.py flow after batch baseline
python assets-src/K-character/r18/capture.py flow after batch turn fit
python assets-src/K-character/r18/capture.py flow after batch low
python assets-src/K-character/r18/capture.py flow after batch high
python assets-src/K-character/r18/capture.py flow after batch grid
python assets-src/K-character/r18/capture.py flow after batch duet
python assets-src/K-character/r18/capture.py flow after batch perf low
python assets-src/K-character/r18/proof.py
~~~

Các lượt render cuối exit 0, cầu kiểm glGetError sau từng lệnh, onShaderError ném lỗi. Đã sửa lỗi GLSL do tên dành riêng `cast` trong lượt đầu. Cảnh mẫu không có HUD, cây và toàn bộ bootstrap. Cầu không đưa canvas Element 480 × 384 vào texture nền (log này có cả trước lẫn sau).

### Ngân sách

Số đếm riêng VRM bằng `tools/vrm/runtime.mjs:totals`, gồm WinterKnit, chưa cộng mesh bóng nền rời của controller. Tải mặc định: cộng bóng thành 6/40.547 cho Em và 6/35.562 cho Anh. Hàng cánh chỉ tính riêng rig đã mặc, bóng rời thêm 1 lượt ngoài rig.

| Điều kiện | Em: lượt / tam giác | Anh: lượt / tam giác |
| --- | ---: | ---: |
| W6 hoặc K18 tier 0 từ 8 m | 3 / 20.961 | 3 / 18.100 |
| K18 tier 0 dưới 8 m, tier 1 và 2 | 5 / 40.545 | 5 / 35.560 |
| K18 thêm cánh gold, tier 1 | 6 / 36.819 | 6 / 32.332 |

### Đi bộ tier 0, 667 × 375

[Thời gian từng khung, ms](proof18/walk.json). Chạy xen kẽ A/B rồi B/A, 30 khung làm nóng và 240 khung đo mỗi bản mỗi mức. Hai actor bước tại chỗ với gait speed 1,6, 30 Hz, cập nhật village, skin palettes tier 0, render hậu kỳ và glFinish. Mô phỏng chậm JS trong harness: đo phần update và tạo lệnh Three ngoài thời gian gửi/đợi cầu, thêm thời gian chờ bằng (hệ số - 1) nhân phần JS. Đo đồng hồ thực cả vòng, kể cả IPC, thời gian chờ và EGL, không nhân FPS suy đoán. FPS = 240.000 / tổng ms. Đây không phải Emulation.setCPUThrottlingRate. Bỏ lượt thăm dò 25 mẫu dùng Atomics.wait vì Windows làm tròn chờ lên khoảng 15,6 ms; thay bằng sleep độ phân giải cao ở cầu Python cho cả A và B.

| Phiên | FPS | p50 ms | p95 ms | >50 ms | JS gốc ms | Cầu + EGL ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| W6 4× | 35,15 | 28,65 | 36,98 | 5 | 4,19 | 10,40 |
| K18 4× | 34,26 | 29,80 | 35,84 | 3 | 4,42 | 10,57 |
| W6 6× | 30,00 | 28,43 | 40,27 | 4 | 3,93 | 8,39 |
| K18 6× | 31,85 | 29,98 | 41,84 | 2 | 4,08 | 5,77 |

Cả cảnh W6 23 lượt/94.593 tam giác, K18 27/131.637. Không suy ra K18 nhanh hơn từ FPS 6× vì thời gian cầu khác nhau. Riêng cập nhật cả đôi kèm updateMatrixWorld cưỡng bức khoảng 1,70 ms cả hai bản ở lượt 6× trước tính chờ, cao hơn mục tiêu lịch sử 1 ms của K. Không có GPU timer riêng.

### Kiểm tra bản cuối

Node v24.18.0. Các lệnh sau exit 0:

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test src/character/vrm/anime.test.mjs src/character/*.test.mjs tools/vrm/vrm.test.mjs src/wardrobe/wardrobe.test.mjs
ℹ tests 81
ℹ pass 81
ℹ fail 0
ℹ duration_ms 6903.3493

node --test
ℹ tests 489
ℹ pass 489
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11843.6331

npx vite build
dist/assets/vrm-WXr_sjvm.js    31.81 kB │ gzip: 13.13 kB
dist/assets/index-gBRoQ8Q9.js 981.31 kB │ gzip: 374.00 kB
✓ built in 669ms
(!) Some chunks are larger than 900 kB after minification. Consider:

git diff --check
~~~

So build gốc cùng máy: chunk VRM chính 25,00 → 31,81 kB (+6,81 kB; gzip +2,69 kB); index 981,29 → 981,31 kB. Cảnh báo 900 kB có sẵn. Ảnh proof không thuộc bundle. Không thêm dependency.

## Not verified / risks

Theo `lanes/coord.md` mục 9, không mở browser hoặc dev server. Ngưỡng 28 FPS vượt trong phép thử EGL ở trên, chưa kết luận cho tuyến đi bộ CDP đầy đủ hoặc điện thoại thật. Mặt nạ mái khớp dáng nghỉ, không mô phỏng mọi biến dạng spring. Hai atlas trên nhánh này là W6, chưa có bản vẽ T12.

## Requests to coordinator

Đo lại tuyến PF 17 mốc bằng CDP 4×/6× trên bản ghép, tính cả bóng nền nếu áp giới hạn cho cả actor thay vì riêng rig đeo cánh. Xem lại độ sáng mắt và luồng tóc với atlas T12 cùng các tư thế ôm W7.
