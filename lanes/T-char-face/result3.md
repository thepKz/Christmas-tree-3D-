# Lane T-char-face, vòng 3

## Done

[Đối chiếu mẫu với 0° và 30°](renders/look/comparison.jpg) | [Ba hướng sáng](renders/look/light.jpg) | [Hai LOD](renders/look/detail.jpg) | [Biểu cảm](renders/look/expressions.jpg)

- Công Túa: tròng xám đen, chấm sáng ướt và vệt phản chiếu nhỏ, mi trên đậm, đuôi hạ 2,6°. Nốt ruồi dưới mắt trái nhân vật (+X), hồng nhẹ ngay dưới mí, mũi gọn, môi hồng nhạt có cung và ánh dưới môi. Dải bóng da ấm #e8c9c0 tới #c9a2a0.
- Anh: mắt hạnh nhân xám viền than, mí trên nặng và mày thẳng mảnh, nét mũi ngắn, miệng khép trung tính. Thu cổ và làm rõ cằm chữ V. Giảm tông cam, giữ các lớp sáng tối trên tròng.
- `tools/blender/characters/face/winter_face.py:13` đặt tỉ lệ và đồng bộ đường mí với UV. Độ mở giữa mắt trên bề rộng: nữ từ 64% xuống 34,5%, nam từ 49% xuống 32%. Các dòng 86, 140, 189, 235 dựng hàm, môi, phản sáng và mi. `sources.py:21` gọi astra-local cho hai ảnh gốc mới. `bake.py:10` chiếu vân mắt, `:36` chỉnh biên SDF, `:66` vẽ atlas sRGB, AO và sắc da. `portraits.py:49` đọc atlas mới, xuất GLB trước khi ghép tóc.
- Cập nhật bốn GLB, hai SDF tuyến tính lossless 1024² và hai hướng dẫn trong `public/characters/{her,him}/face*`. Giữ pivot, eyeLine và inverse bind. Hai mesh: `Face` 15 key, `eye_over` 10 key, giữ `_glint`, thứ tự vẽ, normal viền, không sửa runtime, trang phục hoặc tóc.

## Evidence

**Ảnh thực sự đã xem.** Đã mở `lanes/review/ref-her.jpg`, `ref-him.jpg`, `r3-walk-front.jpg`, `r4-st-l-sheet.jpg`, `wip-k-faces.jpg`, `wip-k-expressions.jpg`, `r6-t-faces.jpg` và `r7-y-k.jpg`. Rà 38 ảnh khác trong thư mục qua contact sheet. Ở r6 và hàng chân dung r7, tròng đỏ/xanh và nụ cười thường trực khác hẳn ánh mắt trầm trong hai mẫu. Đã mở riêng `sumi.png` (vân mực mềm) và `slate.png` (nét chì tím xám) trước khi dùng. Hạ độ bão hòa nguồn thứ hai, dùng lại lớp phấn `rouge.png` cũ cho nữ. Không chiếu hình tham chiếu lên mesh.

**Soi và sửa.** Bản nháp đầu ghép thân trong nhánh T bị gãy đường hàm ở sát cổ, mắt nam ám tím, bóng mũi tách khỏi biên ở đèn 84°. Đã sửa chuyển tiếp các vòng hàm, giảm sắc tím, nối biên sáng ở sống mũi. Bản nháp ghép S6 vẫn có gờ tại cằm nam và một mảng mũi tròn; lượt cuối làm mượt ba vòng dưới và chuyển bóng thành nêm mềm. Đã xem lại bốn bảng đầu trang và crop 1:1 của [nữ 0°](renders/look/her-0.jpg), [nữ 30°](renders/look/her-30.jpg), [nam 0°](renders/look/him-0.jpg), [nam 30°](renders/look/him-30.jpg). Nốt ruồi và vệt phản sáng còn đọc được khi lắp mái. So thêm 60°/90° có và không tóc, LOD1, chớp nửa mí, cười, các nguyên âm và tổ hợp `mixed` (hai blink 1, smile 0,58, A 0,48).

**Cách dựng.** Chạy tại root Windows, Python với Pillow và NumPy, Blender 5.1.2. Nguồn Astra, atlas, .blend và khung gốc 1024 px trong `assets-src/T-char-face/look/` (gitignored). Nếu thiếu `assets-src/T-char-face/rouge.png` thì tạo lại bằng nguồn vòng 1. Sinh lại qua Astra có thể cho vân khác. Mẫu chỉ có một ảnh mỗi người, cắt để ngang tầm mắt; hai góc của mô hình dùng chung camera trực giao, không chỉnh ảnh mặt sau render.

~~~powershell
python -B tools/blender/characters/face/sources.py
saved assets-src\T-char-face\look\slate.png 1761795 bytes
saved assets-src\T-char-face\look\sumi.png 1933155 bytes
python -B tools/blender/characters/face/bake.py
her R at left/center/right [200 133  77]
him R at left/center/right [200 133  76]

$b='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$fit="import sys;sys.dont_write_bytecode=True;sys.path.insert(0,'../S-char-body/tools/blender/characters');import build"
foreach ($mode in 'final','low') {
    & $b -b --factory-startup --python-exit-code 1 --python-expr $fit -P tools/blender/characters/face/portraits.py -- $mode
}
GLB him face_lod1.glb 225316
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)

Blender quit
final exit=0, images=72
low exit=0, images=40
python -B lanes/T-char-face/proofs3.py
comparison (1862, 1336) 6 frames
light (1442, 2104) 12 frames
detail (1540, 1724) 16 frames
expressions (1598, 2192) 30 frames
~~~

Tóc và thân chỉ ghép thử từ worktree S6 đang sửa, không chép vào GLB mặt. Tiền tố SHA-256 trước và sau render giống nhau: `locks.py` 43D2BAD995D2D7D3, `studio.py` B64B27BC5AFB63BF, paint nữ 9A0F986CC2B03DDB, nam 15F073D615626AAA. Sau khi ghép S6 cùng checkout có thể bỏ phần --python-expr. Chỉ xuất lại GLB không cần S6: dùng -- export thay final. Bảng sáng tắt tóc để đọc SDF ở phương vị 36°, 84°, 132°. Bảng chi tiết giữ tóc đầy đủ để chỉ thay mức lưới mặt. Bước ghép ảnh dùng phông Segoe UI Windows, đã chạy từ PowerShell sau khi Pillow không tìm thấy phông trong môi trường Node.

**Kiểm dữ liệu.** Blender kiểm manifold, đỉnh trùng và topology. Three GLTFLoader giải nén GLB với Pillow thay ImageBitmap. `verify.mjs:56` kiểm chớp trái/phải tại 25%, 50%, 75%, 100%, góc đuôi mắt và tổ hợp chớp với cười. Kiểm góc mới ban đầu lệch ngưỡng 0,02° vì lưới tròng dừng ở 99,9% đường mí. Hai góc đo được là −2,575° và +2,056°, dùng sai số 0,07° tại mép này. Dòng 155 kiểm màu trong WebP, hai phản sáng, nốt ruồi một bên. Kiểm skin, xoay mắt, morph, khoảng cách mọi đỉnh tới đầu tại 43% mỗi clip. Chạy lại cùng bốn mặt với hai bộ thân.

~~~text
node lanes/T-char-face/verify.mjs
her sRGB iris [ 58, 57, 64 ] cheeks [ 254, 228, 221 ] [ 55, 34, 39 ]
her: 457424 B, 2 draws, 4702 + 25054 = 29756 tris, 71 joints, 15 keys, 17 clips
her sRGB iris [ 58, 57, 64 ] cheeks [ 254, 228, 221 ] [ 55, 34, 39 ]
her_lod1: 234900 B, 2 draws, 1970 + 9846 = 11816 tris, 71 joints, 15 keys, 17 clips
him sRGB iris [ 125, 123, 135 ] cheeks [ 245, 231, 222 ] [ 245, 231, 222 ]
him: 442704 B, 2 draws, 4628 + 24942 = 29570 tris, 66 joints, 15 keys, 17 clips
him sRGB iris [ 125, 123, 135 ] cheeks [ 245, 231, 222 ] [ 245, 231, 222 ]
him_lod1: 225316 B, 2 draws, 1948 + 9792 = 11740 tris, 66 joints, 15 keys, 17 clips
OK: 1432002 public bytes including 149666 texture bytes
verify exit=0

node lanes/T-char-face/verify.mjs ../S-char-body/public/characters
him: 442704 B, 2 draws, 4628 + 21176 = 25804 tris, 66 joints, 15 keys, 17 clips
him sRGB iris [ 125, 123, 135 ] cheeks [ 245, 231, 222 ] [ 245, 231, 222 ]
him_lod1: 225316 B, 2 draws, 1948 + 9896 = 11844 tris, 66 joints, 15 keys, 17 clips
OK: 1432002 public bytes including 149666 texture bytes
verify S6 exit=0
~~~

Đếm index geometry trước các pass bổ sung, 2 draw/mặt. Tier 0/1 (LOD1): 1.970/1.948 tam giác nữ/nam. Bản đầy đủ cho tier 2 nếu dùng: 4.702/4.628. Runtime hiện thử LOD1 trước. Cả hai bộ thân đều dưới 12k/30k khi cộng mặt. Với S6 số tổng tương ứng nữ 11.860/29.664, nam 11.844/25.804. S6 có thêm bốn xương tóc trên thân; gắn các xương mặt theo tên, không đòi thứ tự trùng.

**Test và build.** Lần chạy đầu, test VRM không nạp được sharp (100 đạt, 1 lỗi). Đã xác nhận node_modules là thư mục riêng không phải junction, khôi phục từ cache đúng lockfile, không thay package.json hay package-lock.json.

~~~text
npm install --offline --ignore-scripts --no-save --no-audit --no-fund
added 8 packages in 2s

node --test tools/vrm/vrm.test.mjs
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7236.0753
vrm exit=0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit=0

node --test
ℹ tests 109
ℹ suites 0
ℹ pass 109
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6769.5707
node --test exit=0

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-Dx48z-7r.js                   652.48 kB │ gzip: 251.48 kB

✓ built in 436ms
build exit=0
SHA256 dist matches 8/8. baseline 1518998 current 1436032 delta -82966
~~~

So SHA-256 từng tệp public với dist/characters. Mốc gốc d236add. Bốn GLB và hai SDF giảm 83.870 B, tính cả hai tài liệu giảm 82.966 B. Không thêm JS/CSS hay phụ thuộc.

## Not verified / risks

Ảnh là Eevee, không phải game. Theo coord.md không chạy browser/dev server; chưa đo FPS/GPU hoặc kiểm stencil, chuyển động liên tục và màu sau postprocessing. Hướng sáng, độ hồng của bóng và phản chiếu có thể khác shader K. Mái che mắt phải nữ trong ảnh có tóc nên không dùng riêng ảnh đó để kết luận blinkRight. Không khẳng định khớp pixel với tranh gốc hoặc các bản S6 sau thời điểm thử.

## Requests to coordinator

Sau khi ghép S6, kiểm LOD1 ở cự ly đi bộ và ảnh đôi khi chớp mắt/quay đầu. Trong `src/character/toon.ts:233` nhánh WINTER_FACE còn phủ mũi đỏ và pha mực đỏ/xanh khi thu nhỏ. K nên đối chiếu với bảng chân dung trước khi duyệt màu, tránh vẽ trùng mũi và tránh tô sáng mắt bị tóc che. Không chạy trình xuất mặt vòng 1.
