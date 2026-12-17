# T-char-face, vòng 4

[Đối chiếu với mẫu 0° và 30°](renders/round4/comparison.jpg) | [Cận đôi 667×375](renders/round4/close0-667.webp) | [Thước 1 m](renders/round4/height.webp)

## Done

- Da: `tools/blender/characters/face/sources.py` thêm lớp màu gouache gốc `veil` bằng astra-local. Đã mở ảnh trước khi bake. `bake.py:66` và `:85` vẽ bóng dưới mái theo từng người, chuyển sắc ở hàm, gân cổ và lõm mắt. `:159` bù ngưỡng SDF đối xứng, bóng mái bất đối xứng ở albedo không lật khi đổi hướng sáng. Dùng chung atlas, không thêm texture tải ngoài hay draw.
- Em: sắc hồng nhẹ ở đầu mũi và dưới mắt, môi đầy hơn với ánh môi dưới đi theo biểu cảm. Giữ mắt than đen, nốt ruồi và đuôi mi hạ. Anh: bóng chữ V lạnh trên cổ, mặt phẳng nhỏ ở sống mũi, mày mảnh cao hơn 5 mm ẩn sau mái, mí dưới dài hơn, nếp mí đôi và tai thấp hơn 12% về chiều cao. Xem `winter_face.py:19`, `:67`, `:130`, `:164` và `:246`. UV cổ cũ gần như không đổi theo chiều dọc; UV mới trải theo độ cao và bề ngang. Độ mở mắt chia bề rộng là 30,2% và 27,8%, so với 64% và 49% ở T2, 34,5% và 32% ở T3. Không thu thêm một nửa trên T3 vì bản đó đã thu mắt.
- Đã xuất lại cả bốn GLB và hai SDF. Không sửa rig thân, runtime, tóc hoặc đồ. Bím là mesh của S, [yêu cầu S](S-request.md). Bản thử S7 đã thay bím bằng tóc thẳng, vẫn có kẹp hồng. `portraits.py:82` ghép cả trang phục LOD1 khi thử mặt LOD1.

## Evidence

### Ảnh đã xem

Đã mở bảng thu nhỏ toàn bộ ảnh trong `lanes/review/` của nhánh này, xem lớn `ref-her.jpg`, `ref-him.jpg`, `r9-t3-comparison.jpg`, `r9-s-look.jpg` và `r9-q7-wheel-667.jpg`. So thêm bảng `r6-t-faces.jpg`, `wip-k-faces.jpg`, `wip-k-expressions.jpg`, `r4-st-l-sheet.jpg` và hai ảnh `r10-k7-compare.jpg`, `r10-k7-front-667.jpg` bên main. T3 có cổ gần như một màu, trong khi ảnh mẫu có bóng rõ ngay dưới cằm.

- Eevee: đã xem bản nháp đến 90°, soi crop mắt, môi và hàm. Bóng nháp của Anh có một tam giác rời gần thái dương, nét mi dưới cách lòng trắng. Đã canh lại biên bóng, giảm độ lệch mi từ 0,48 xuống 0,21 mm và thu bóng sống mũi. So lại [bảng cuối](renders/round4/comparison.jpg), [LOD0 với LOD1](renders/round4/detail.jpg), [biểu cảm](renders/round4/expressions.jpg) và [đèn 36°, 84°, 132°](renders/round4/light.jpg). Ở bảng đèn, ẩn tóc để kiểm SDF nên vẫn thấy màu bóng mái đã vẽ.
- GPU: đã xem [0°](renders/round4/close0-667.webp), [30°](renders/round4/close30-667.webp), [chớp mắt](renders/round4/close0blink-667.webp), [tier 0](renders/round4/low-close0-667.webp) và [1366×768](renders/round4/hd-close0-1366.webp). Mái phủ một mắt Em, vẫn thấy nốt ruồi và ánh môi; bóng cổ Anh rõ ở cả hai góc. Kiểm chớp độc lập bằng morph vì ảnh có tóc không chứng minh được mắt khuất.
- [Thước](renders/round4/height.webp): tư thế nghỉ, chiếu trực giao 600 px/m, vạch từ đế giày tới đỉnh tóc không tính mũ. Đo trực tiếp ở cả hai LOD S7: Em 1,700 m, cằm 1,473333 m; Anh 1,800 m, cằm 1,560000 m. Cả hai 7,500 đầu.

### Lệnh đã chạy

Tại root, Python 3.14 với Pillow và NumPy, Blender 5.1.2. Dữ liệu gốc T1/T3, lớp màu T4 và ảnh trung gian ở `assets-src/T-char-face/` (gitignored). Tạo lại màu bằng Astra có thể khác vân. Lệnh xuất đầu tiên dùng skeleton của nhánh T. `fit4.py` dùng riêng skeleton và phép `face_height` của S7, xuất vào bản thử, không sửa bên S.

~~~powershell
python -B tools/blender/characters/face/sources.py
saved assets-src\T-char-face\look\veil.png 2194147 bytes
python -B tools/blender/characters/face/bake.py
her R at left/center/right [195 127  71]
him R at left/center/right [198 126  75]
$b='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
& $b -b --factory-startup --python-exit-code 1 -P tools/blender/characters/face/portraits.py -- export
foreach ($mode in 'final','low') {
    & $b -b --factory-startup --python-exit-code 1 -P lanes/T-char-face/fit4.py -- $mode ../S-char-body
}
python -B lanes/T-char-face/proofs3.py --round4
comparison (1862, 1336) 6 frames
light (1442, 2104) 12 frames
detail (1540, 1724) 16 frames
expressions (1598, 2192) 30 frames
~~~

S7 thay xương tà áo giữa hai lượt nên thử thước báo `Invalid rest matrix: coat_tail_left_1` rồi `Face joint mismatch`. Không nới kiểm tra. Chụp bản sao đồng bộ GLB thân và skeleton, chạy lại hai lệnh fit với `--no-render`, nạp lại bằng K7. SHA-256 LOD1 thân bắt đầu bằng `58cf3c89ee72` và `20b04de15891`. Năm WebP cận dựng lại trùng SHA-256 với lượt trước. Bộ chụp cục bộ dựa trên `../K-character/assets-src/character/r7/st.mjs` và `st.py`, dùng cùng một Three.js của K cho loader và rig (sửa lỗi `document is not defined` khi nạp hai bản). K7 `1fdc955`, camera cao 1,607 m, z=0,963 m, FOV 34°, không nâng riêng từng người. Đọc từ `fit4/`; script chụp và bộ ModernGL của K là công cụ kiểm tra cục bộ, không phải phụ thuộc mới của dự án.

~~~text
node assets-src/T-char-face/look/gpu4/st.mjs close0 1 667 375 - 0
her 1 6 22374 clips 11 [ 'herBody', '', 'eye_over', 'Face', '' ]
him 1 6 23086 clips 11 [ 'himBody', '', 'eye_over', 'Face', '' ]
python -B assets-src/T-char-face/look/gpu4/st.py close0 667 375
NVIDIA GeForce RTX 3060/PCIe/SSE2
GPU ms median p95 [0.0532 0.0584]

node lanes/T-char-face/verify.mjs
him_lod1: 235404 B, 2 draws, 1948 + 9792 = 11740 tris, 66 joints, 15 keys, 17 clips
OK: 1531842 public bytes including 249582 texture bytes
T4 exit=0
node lanes/T-char-face/verify.mjs assets-src/T-char-face/look/fit4 assets-src/T-char-face/look/fit4
him_lod1 height 1.800000 chin 1.560000 heads 7.500
him_lod1: 235992 B, 2 draws, 1948 + 9896 = 11844 tris, 70 joints, 15 keys, 17 clips
OK: 1534338 public bytes including 249582 texture bytes
S7 exit=0
~~~

`verify.mjs:132` kiểm tai và UV cổ; `:164` lấy mẫu WebP bên trong GLB; `:236` đo tỷ lệ trong bản ghép. Mỗi mặt 2 draw trước viền. GLB đầy đủ Em/Anh 4.702/4.628 tam giác; LOD1 1.970/1.948. Cộng với thân S7: 29.116/25.804 và 11.502/11.844. K7 dùng LOD1 trong ảnh GPU. Cả nhân vật gồm các pass và mặt phẳng hơi thở theo bộ đếm K: tier 0 là 4 draw, 11.504/11.846 tam giác; tier 1 và 2 là 6 draw, 22.374/23.086. Đã kiểm 15 key mặt, 10 key mắt và lấy mẫu ở 43% mỗi clip trong 17 clip GLB, khác với 11 clip runtime K nạp.

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit=0
node --test
ℹ tests 126
ℹ suites 0
ℹ pass 126
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8791.8106
tests exit=0
npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-56iGltP7.js                   711.55 kB │ gzip: 274.71 kB
✓ built in 1.99s
vite exit=0
dist SHA-256 8/8 bytes 1436032 -> 1536418 (100386)
~~~

Tám tệp public tăng 100.386 B so với `2849f3c`, trong đó GLB và SDF tăng 99.840 B. Không đổi JS/CSS chạy trong game. Đã so từng SHA-256 với dist bằng Get-FileHash.

## Not verified / risks

Các khung game là framebuffer GPU ngoại tuyến của rig, animation và shader game thật trên nền trơn. Không phải ảnh trình duyệt có làng, HUD và hậu kỳ. Theo mục 9 của coord không chạy browser hoặc dev server. Chưa đo FPS trên điện thoại. Mái và viền tóc LOD1 còn thấy cạnh khi phóng lớn. Bóng mái tĩnh không trượt theo từng sợi tóc. S7 là bản đang làm, không phải cam kết cho mọi lượt xuất sau này.

## Requests to coordinator

Sau khi nhập T4 vào S7, dùng atlas T4 ở `assets-src/T-char-face/look/{her,him}.png` của T và SDF đi cùng, chạy lại xuất mặt theo `studio.portrait` với skeleton S7 cuối. Không lấy trực tiếp GLB theo skeleton cũ của nhánh T để ghép thân mới. Chạy lại `node lanes/T-char-face/verify.mjs` và kiểm trong Dạo làng có hậu kỳ ở 667×375.
