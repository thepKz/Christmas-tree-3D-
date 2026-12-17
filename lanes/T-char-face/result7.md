# T-char-face 7 | Chân dung Anh và Công Túa

[So T6 với T7](renders/round7/compare.jpg) | [Studio Công Túa](renders/round7/her.jpg) | [Studio Anh](renders/round7/him.jpg) | [Công Túa trong làng](renders/round7/her-667.jpg) | [Anh trong làng](renders/round7/him-667.jpg) | [20 khung biểu cảm](renders/round7/acting.jpg)

## Done

Mốc trước: b26bffb, nhánh lane/t-char-face. Hai thiết kế nguyên bản. Chỉ thay bộ mặt, giữ thân, tóc, khung xương và shader chạy game của các lane khác.

- tools/blender/characters/face_form.py:106 tách thông số lưới khỏi khâu nối vòng. face/winter_face.py:65,91,119,209,316 phân lại mật độ quanh chân, sống, chóp, cánh và trụ mũi. Nâng cung mày, khoét hốc mắt, tạo gò má, rãnh nhân trung, môi nổi từng vòng, cằm, vành tai và hõm tai. Mỗi biểu cảm dùng cùng thứ tự đỉnh. Giữ 15 khóa mặt gồm A I U E O, 10 khóa mắt, hai catchlight, _fringe_ink, _glint, eye_over và _outline.
- Công Túa: mắt xám đen, đuôi nâng 4,8°, mi tách sợi, bọng sáng dưới mí, nốt ruồi, hồng phủ má và đầu mũi, môi chuyển màu có cung và ánh dưới. Anh: mắt xám hạnh nhân đuôi 2,8°, nếp mí thấp, mày dày hơn, sống cao hơn, môi mỏng và hàm rõ hơn.
- face/sources.py:14 và face/bake.py:37,113,139,158,184: tạo satin.png bằng astra-local, đã xem trước khi lấy biến thiên sắc độ cho son; dùng lại sumi, graphite, rouge và veil. Gộp nền da, phấn, khối, màu mắt và son vào atlas WebP sRGB nhúng. R của SDF có bóng hông mũi theo hướng đèn, G là AO. B 32..60 chứa độ bóng môi mà vẫn dưới ngưỡng da 0,24. face/portraits.py:20 trộn pháp tuyến thật với bề mặt trơn ở thái dương. Shader K đọc bóng R và nhận ánh son đã bake, không thêm texture fetch hoặc draw. Studio dùng mặt nạ B để hạ roughness.
- lanes/T-char-face/verify.mjs:56,181,202 đo độ mở/khép mí, khẩu hình, màu, vị trí mask và độ nổi ngay trên GLB. proof7.py:40 nhập lại bản đã xuất, dựng Eevee 1024². Hàng không tóc dùng chung máy và ánh sáng T6/T7. Hàng có tóc dùng trang phục từ bộ dựng S và khung rộng hơn.

## Evidence

Đã mở 104 ảnh trong lanes/review/ bằng hai bảng thu nhỏ. Xem lớn r34-t6-her.jpg, r34-t6-him.jpg, r27-k10-yaw.jpg, r30-k11-him-yaw.jpg và hai ảnh ref-her.jpg, ref-him.jpg. T6 mất sống và khối môi khi xoay, nhất là Anh ở 60°. So bản đầu T7 thấy chóp quá nhọn, đã làm tròn. So ô cười phóng lớn thấy tam giác đen ở khóe trái, đã nới lưới và nâng má cùng môi, kiểm lại hai ảnh cười. Test phát hiện vành tai LOD1 hụt chiều cao, đã đổi lấy mẫu qua cả hai cực rồi đo lại. Đã mở cả sáu bảng ảnh liên kết ở đầu báo cáo, gồm bốn góc 0°, 30°, 60°, 90° và tầm chơi.

| Đo từ mesh ở tư thế nghỉ | Công Túa | Anh |
| --- | ---: | ---: |
| Cao không mũ / số đầu | 1,700 m / 7,500 | 1,800 m / 7,500 |
| Chóp trước chân mũi, chi tiết cao | 17,02 mm | 18,69 mm |
| Môi trước rãnh nhân trung, chi tiết cao | 4,22 mm | 3,11 mm |
| Mặt + thân chi tiết cao / trần 30.000 tam giác | 4.824 + 24.414 | 4.624 + 21.176 |
| Mặt + thân LOD1 / trần 12.000 tam giác | 1.948 + 9.532 | 1.920 + 9.896 |

2 primitive mặt cho mỗi vai ở cả hai LOD, không tính pass viền của K. Bộ tải game ưu tiên LOD1, không phân LOD riêng theo tier 0/1/2. Ảnh làng 667×375 chạy tier 1 thật của bộ tải, 1280² ép face.glb để so bản chi tiết cao, cùng thân LOD1. Sáu tài sản công khai tăng 56.934 B, từ 1.557.030 lên 1.613.964 B. Texture tính cả bản lặp giữa hai LOD: 284.536 B. Không sửa JS/TS chạy web.

### Xuất và kiểm tra (tại gốc repo)

~~~powershell
python -B tools/blender/characters/face/bake.py
her R at left/center/right [196 128  72]
him R at left/center/right [197 127  74]
$b='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
& $b -b --factory-startup --python-exit-code 1 --python-expr "import sys;sys.dont_write_bytecode=True;sys.path.insert(0,'tools/blender/characters');from build import Tailor,portrait;[portrait(Tailor(who,low),True) for who in ('her','him') for low in (False,True)]"
GLB him face_lod1.glb 246452
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)
Blender quit
node lanes/T-char-face/verify.mjs
her height 1.700000 chin 1.473333 heads 7.500
her: 501352 B, 2 draws, 4824 + 24414 = 29238 tris, 75 joints, 15 keys, 17 clips
her_lod1 height 1.700000 chin 1.473333 heads 7.500
her_lod1: 254844 B, 2 draws, 1948 + 9532 = 11480 tris, 75 joints, 15 keys, 17 clips
him height 1.800000 chin 1.560000 heads 7.500
him: 471852 B, 2 draws, 4624 + 21176 = 25800 tris, 70 joints, 15 keys, 17 clips
him_lod1 height 1.800000 chin 1.560000 heads 7.500
him_lod1: 246452 B, 2 draws, 1920 + 9896 = 11816 tris, 70 joints, 15 keys, 17 clips
OK: 1613964 public bytes including 284536 texture bytes

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 375
ℹ suites 0
ℹ pass 375
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10664.7062

npx vite build
dist/assets/index-C4lwTbvz.js                   941.35 kB │ gzip: 359.66 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 801ms
~~~

Bốn lệnh kiểm tra đều trả về 0. Vite cảnh báo kích thước chunk chính. Hai VRM tùy chọn vượt ngân sách trong test dự phòng, không phải hai GLB này.

### Dựng ảnh

~~~powershell
$dir='assets-src/T-char-face/t7'
& $b -b --factory-startup --python-exit-code 1 -P lanes/T-char-face/proof7.py -- public/characters/ t7 final
& $b -b --factory-startup --python-exit-code 1 -P lanes/T-char-face/proof7.py -- public/characters/ look look
& $b -b --factory-startup --python-exit-code 1 -P lanes/T-char-face/proof7.py -- public/characters/ acting poses
& $b -b --factory-startup --python-exit-code 1 -P lanes/T-char-face/proof7.py -- $dir/before/ old final
node $dir/capture.mjs 1 v7 portrait him front front-him
python -B $dir/render.py portrait-0 portrait-30 portrait-60 portrait-90 portrait-live him-0 him-30 him-60 him-90 him-live front-60 front-him-60
rendered 667 375
node $dir/capture.mjs 1 T7HD portrait him
python -B $dir/render.py portrait-0 portrait-30 portrait-60 portrait-90 him-0 him-30 him-60 him-90
node $dir/capture.mjs 1 oldHD portrait him
python -B $dir/render.py portrait-0 portrait-30 portrait-60 portrait-90 him-0 him-30 him-60 him-90
rendered 1280 1280
python -B $dir/plates.py
compare.jpg (2040, 2273)
~~~

## Not verified / risks

Theo coord.md mục 9 không mở browser hay dev server. Khung làng dùng camera, rig, vật liệu và shader game xuất qua Node, dựng ModernGL trên NVIDIA GeForce RTX 3060, không phải ảnh trình duyệt. Bộ thử báo envMap undefined, dùng clip có sẵn thay chuyển động tùy chọn. Không có HUD, compositor đầy đủ, xác nhận stencil phần cứng hoặc FPS điện thoại. Tóc dài của Công Túa che môi ở 90°, nên lấy hàng tách tóc để xét profile, không xóa tóc khỏi ảnh game. Chưa kiểm chuyển động của tóc S12. Nguồn Astra, bộ chụp GPU cục bộ kế thừa T6, bản sao trước sửa và PNG nằm trong assets-src ngoài Git. Dựng lại ảnh có tóc cần paint.png của S; kiểm GLB đã commit không cần các nguồn này.

## Requests to coordinator

Khi ghép S12, kiểm lại hai mắt dưới mái, độ hở ở góc 90° và bóng sát mũi trên WebGL thật. Không cần đổi hợp đồng shader để nhận bản này.
