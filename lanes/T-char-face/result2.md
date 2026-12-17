# Lane T-char-face, vòng 2

## Done

[So trước và sau cùng tóc và trang phục S](renders/round2/portraits.jpg) | [So hai mức chi tiết](renders/round2/detail.jpg) | [Ảnh cận 1024 px](renders/round2/)

1. `tools/blender/characters/face/winter_face.py:13` lấy chiều cao sọ 241 mm, giữ nguyên khớp S. Chiều rộng mặt theo thứ tự nữ/nam là 0,77/0,75 chiều cao sọ. Tâm mắt ở 56,5%/53,5% từ đỉnh, rộng 24,5%/22,5% bề ngang mặt, cao 64%/49% bề rộng mắt. Khoảng cách hai mắt 0,95/1,02 bề rộng mắt. Chỉnh gò má, cằm, hàm và sống mũi; môi nghỉ ngắn, có khoang miệng, răng và lưỡi. Không kéo dãn xương hay đổi thân.
2. `winter_face.py:151` và `bake.py:10`: mặt cong theo mí, tròng trắng có bóng mi, đồng tử và vành sẫm, khúc xạ đỏ rượu chuyển vàng mật ong và xanh thông chuyển bạc hà. Mỗi mắt có hai miếng phản sáng, một gắn `_GLINT`, một cố định theo tròng. Mi trên, đuôi mi, nếp mí, đoạn mi dưới và mày nằm chung mesh/material `eye_over`, không thêm draw cho chi tiết. `sources.py:22` gọi astra-local bằng `tools/gen-image.mjs` cho hai ảnh gốc mới. Đã xem cả hai trước khi dùng, tái sử dụng lớp phấn Astra vòng 1 với cường độ thấp hơn.
3. `bake.py:35` nội suy khoảng cách tới chín biên bóng lồng nhau, cách nhau 22,5°. WebP lossless 1024² tuyến tính: R là ngưỡng cho đèn từ -X, đảo U nếu đèn từ +X, G là AO, B là ID. `portraits.py:20` trộn pháp tuyến từ ellipsoid giải tích, giữ hướng viền hình học riêng dưới dạng octahedral ở COLOR_0.rg, bề dày ở B và `_OUTLINE` cho K. Quy ước chi tiết: [nữ](../../public/characters/her/face_sdf.md), [nam](../../public/characters/him/face_sdf.md).
4. [Biểu cảm nữ](renders/round2/her-keys.jpg) và [nam](renders/round2/him-keys.jpg). `Face` có `blinkLeft`, `blinkRight`, `smile`, `A`, `I`, `U`, `E`, `O`, `surprised`, `shy`, `angry`, `sad`, `wink`, `laugh`, `pout`. `eye_over` có 10 key tương ứng, không chứa năm nguyên âm. Cười lớn cong mí lên, khác hẳn chớp mắt. Khung phối hợp dùng blink 1, smile 0,58 và A 0,48.
5. [Ánh sáng nữ](renders/round2/her-light.jpg) và [nam](renders/round2/him-light.jpg): mỗi góc 0°, 30°, 60°, 90° có hàng trước và sau với đèn 36°, 84°, 132°. Tắt tóc và trang phục ở hai bảng này để thấy rõ vùng bóng. Bảng chân dung giữ nguyên tóc S ở cả bốn góc. Ảnh trước dựng lại từ hình học vòng 1, atlas cũ và SDF mốc `be675ab`. Dùng cùng camera trực giao và render Eevee. Lần nháp đầu lộ mảng bóng rời ở mũi, mi nam quá dài và góc cằm phẳng khi nhìn nghiêng. Đã thu lại bóng thành nêm, giảm mi, nâng chuyển tiếp cằm xuống cổ, tắt viền trong mũi và xem lại ảnh với LOD1 lẫn bản đầy đủ.

## Evidence

Chạy ở gốc worktree Windows. Blender 5.1.2, Python có NumPy và Pillow. Nguồn chưa nén, `.blend` và log ở `assets-src/T-char-face/winter/` (gitignored). Cần `assets-src/T-char-face/rouge.png` và hai atlas vòng 1 cho ảnh so sánh, có thể dựng lại bằng `face_sources.py` và `face_paint.py` trước khi bake vòng 2. Nguồn vải `assets-src/characters/<who>/paint.png` của S lấy từ checkout hoặc `../S-char-body`. Tạo lại bằng mô hình ảnh có thể khác bản gốc. Kiểm tra GLB bên dưới không cần các nguồn này.

```text
python -B tools/blender/characters/face/sources.py
saved assets-src\T-char-face\winter\cider.png 2070956 bytes
saved assets-src\T-char-face\winter\spruce.png 2121316 bytes

python -B tools/blender/characters/face/bake.py
her R at left/center/right [199 132  74]
him R at left/center/right [198 132  73]

& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup --python-exit-code 1 -P tools/blender/characters/face/portraits.py -- final
GLB him face_lod1.glb 249268
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)

Blender quit
```

Cùng lệnh Blender với `before`, `draft` và `low` thay `final` để dựng ảnh đối chiếu, nháp và mặt LOD1. `low` cũng dùng trang phục đầy đủ để chỉ so phần mặt. Blender kiểm tra cạnh và đỉnh manifold, đỉnh trùng và topology giữa các key trước khi xuất. `verify.mjs:35` đọc lại GLB bằng Three GLTFLoader, MeshoptDecoder và Pillow thay ImageBitmap. Kiểm tra vật liệu, ánh bắt mắt, hướng viền giải mã, độ mở và khoảng cách mắt, blink độc lập ở 25/50/75/100%, cười, trọng số, bind và inverse bind, xoay hai mắt, từng key và cả hai mesh tại 43% mỗi clip thân.

```text
python -B lanes/T-char-face/proofs.py
her-light (1540, 4474) 24 frames
her-keys (2085, 1862) 20 frames
him-light (1540, 4474) 24 frames
him-keys (2085, 1862) 20 frames
portraits (2250, 2442) 16 frames
detail (1730, 1922) 16 frames

node lanes/T-char-face/verify.mjs
her: 474964 B, 2 draws, 4728 + 25054 = 29782 tris, 71 joints, 15 keys, 17 clips
her_lod1: 252420 B, 2 draws, 1996 + 9846 = 11842 tris, 71 joints, 15 keys, 17 clips
him: 466636 B, 2 draws, 4648 + 24942 = 29590 tris, 66 joints, 15 keys, 17 clips
him_lod1: 249268 B, 2 draws, 1968 + 9792 = 11760 tris, 66 joints, 15 keys, 17 clips
OK: 1515872 public bytes including 225628 texture bytes

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit=0

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-1rvtYGgQ.js                   627.23 kB │ gzip: 243.37 kB

✓ built in 1.82s
build exit=0
dist matches 8 files, 1518998 B; baseline 1392158; delta 126840 B
```

Số đo từ index của từng mesh, trước pass bổ sung. Tier 0/1 dùng LOD1: 2 draw/mặt, 1.996 tam giác nữ và 1.968 nam. Tier 2 nếu dùng bản đầy đủ: 2 draw/mặt, 4.728 nữ và 4.648 nam. Thân thêm 1 draw. Cả bốn dưới ngân sách cũ. Không đổi JS/CSS hay dependency. So `git cat-file -s` tại `be675ab`, bốn GLB và hai SDF tăng 123.714 B, hai tài liệu tăng thêm 3.126 B. So SHA-256 bằng `Get-FileHash` từng tệp public với `dist/characters` sau build: 8/8 trùng.

## Not verified / risks

Không chạy browser/dev server theo `coord.md`. Đây là ảnh Blender và kiểm tra dữ liệu thực, chưa phải đo GPU, FPS, stencil, tốc độ chớp mắt hay kiểm clipping liên tục trong cảnh. Chuyển động phản sáng theo góc máy được mô phỏng trong Eevee sau khi xuất; GLB mang trọng số `_glint`, không tự chạy shader. Hợp đồng runtime cũ coi toàn bộ mesh ngoài `Face` là mày, cần ghép cùng K vòng 6 trước khi duyệt trong game.

## Requests to coordinator

Ghép K vòng 6 và kiểm lại `eye_over` ở góc chính diện, sau mái tóc, khi đang nhắm mắt và khi quay nghiêng. Dùng dictionary riêng từng mesh, bỏ phép bóp má/phóng mắt cũ, không dùng COLOR_0 làm màu da. Kiểm sự dịch chuyển của đốm lớn theo camera và đốm nhỏ bám tròng. Không đổi `skeleton.json`, không dùng lệnh xuất mặt vòng 1 ghi đè các GLB mới.
