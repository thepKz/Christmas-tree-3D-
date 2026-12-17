# T-char-face 9 | Mắt, nụ cười và sắc má

Mốc T8: `adf81120ff` trên `lane/t-char-face`. Cùng thân, tóc và vật liệu của checkout này. Không sửa camera, module K/S/AN hay bài kiểm tra của các lane khác.

[So từng điểm ảnh](renders/round9/details.webp) | [Chớp và liếc](renders/round9/blink.webp) | [Ôm và hôn má](renders/round9/duet.webp)

| 667 × 375 px, T8 trái, T9 phải | Theo chân 59,5° | Chân dung 43° |
| --- | --- | --- |
| Công Túa | [Bốn nguồn sáng](renders/round9/her-follow.webp) | [Bốn nguồn sáng](renders/round9/her-close.webp) |
| Anh | [Bốn nguồn sáng](renders/round9/him-follow.webp) | [Bốn nguồn sáng](renders/round9/him-close.webp) |

## Done

- `tools/blender/characters/face/winter_face.py:14` và `:318`: đuôi mắt Em 4,8° lên 5,8°, mí trên và mi ngoài có độ dày riêng. Mắt Anh cao 12,35 mm trên bề rộng 38,4 mm, hạ cung trên và thay đường cong mí dưới. Hai phản sáng di chuyển theo mắt. `acting.ts:97` nén vùng UV tròng tối đa 14% khi mắt nhỏ trên màn hình; không đẩy thêm độ sâu, không đưa tròng lên trên tóc. `:224` dùng khả năng vén mái có sẵn khi vào chân dung.
- `tools/blender/characters/face/sources.py` và `bake.py:27`: tạo một ảnh gốc mica xám đen với astra-local, đã mở xem trước khi trộn vân vào atlas. `bake.py:119` tách vùng sáng mí dưới và bóng hông mũi. `:165` chỉnh độ đậm tâm môi, hai điểm sáng và viền mềm. `:220` thêm đốm phản sáng ở đầu mũi vào kênh B dùng chung với môi, theo phản xạ shader K. Không có bản đồ tải ngoài mới. `verify.mjs:252` kiểm riêng biên môi và chóp mũi.
- `winter_face.py:47` và `:300`: khép miệng nghỉ, giảm khoảng hở khi cười, nâng má cùng mí dưới. `acting.ts:140` và `:236` thay hai nhịp chớp lặp bằng lịch riêng theo uTime: 2–6 giây, 130–175 ms, tắt phản sáng khi khép. `:255` chuyển điểm nhìn về ống kính hoặc bạn đồng hành, mắt đi trước nụ cười. Khi đứng yên và cả hai hiển thị, cường độ tăng dần từ 2,2 m tới 1,2 m. Giữ khẩu hình nguyên âm và hàm khi di chuyển.
- `acting.ts:269` nghe cả tín hiệu ôm `vfx:cue` lẫn trạng thái `social:pair`. Giữ khép mắt của cảnh đôi, tăng `shy` và `blush`, trả màu khi kết thúc. `acting.test.mjs:152` đo ở 240 Hz qua nhiều lần zoom; `:184` và `:196` kiểm thứ tự nhìn/cười, đổi trạng thái và không mở lại mí do cảnh đôi điều khiển.

## Evidence

Đã mở bảng tổng hợp thư mục `lanes/review`, xem kỹ `r37-k13-plaza.jpg`, `r38-t8-her-667.jpg`, `r41-s14-game.jpg`, `r42-an5-cheek.jpg` và `r42-an5-hug.jpg`. Ở mốc cũ ánh mắt Anh tròn, môi cả hai lộ các khe răng không đều. Đã mở cả bảy ảnh liên kết ở trên. Trong bảng chi tiết, mi trên và tròng ở tầm chơi tách rõ hơn, ở cận cảnh môi Em liền màu hơn và đỉnh mũi sáng hơn. Mái vẫn che một mắt Em ở chính diện theo thiết kế. Lượt thử đầu che cả phần lớn mắt còn lại lúc nghiêng; đã thử lại sau khi điều chỉnh độ vén mái chân dung.

- GPU NVIDIA GeForce RTX 3060, tier 1, LOD1. Máy theo chân của game, đổi khoảng cách bằng sự kiện wheel; không ép FOV. Vị trí nhìn thấy mặt, nhân vật quay về camera. 16/16 cặp bằng chính xác `view`, `proj`, `now`, cả hai mí mở ở các cặp so. Bỏ lượt lấy khung 59 vì Anh T8 đang chớp; chọn khung 42 (0,70 s) và 184 (3,067 s). Bảng chi tiết chỉ phóng nearest-neighbour, không tô lại điểm ảnh.
- So trăng, cột đèn trong làng, nguồn lửa theo `src/village/roomLight.ts:117` và nguồn bình minh D8 theo `src/environment/sky.ts:189`. Ví dụ Em, camera cận: `glow.r` 0,303 / 0,839 / 0,386 / 0,303; `keyColor` bình minh (1,00; 0,56; 0,31) thay cho trăng (0,73; 0,57; 0,61). Lửa là đèn thử đặt gần nhân vật ngoài quảng trường, không phải phòng thật. Bình minh đổi đèn chính, không thay nền trời. Không dùng màu nền để kết luận về trang điểm.
- `blink.webp`: mỗi người sáu khung cắt đúng 1:1. Mí Em lần lượt 0, 51, 100, 55, 0, 0%; Anh 0, 57, 100, 41, 0, 0%. Góc ngang mắt trái Em đổi từ −0,139 rad trước chớp tới khoảng −0,092 sau đổi điểm nhìn. `duet.webp`: ở khung 80 rồi 165, `blush` Em 0,5205 → 0,9755 và Anh 0,3591 → 0,6731. `shy` Em lúc ôm 0,131 → 0,244. Đã dựng lại 18 ảnh chuyển động sau khi sửa V23, SHA-256 khớp 18/18 với lượt trước sửa tín hiệu riêng của V23.

### Ngân sách đo được

| Mức | Công Túa | Anh |
| --- | ---: | ---: |
| Mặt + thân cao / 30.000 | 4.852 + 24.414 = 29.266 | 4.652 + 21.176 = 25.828 |
| Mặt + thân LOD1 / 12.000 | 2.000 + 9.532 = 11.532 | 1.972 + 9.896 = 11.868 |
| Xa sau MO / 5.000 | 3.678 + 400 + 840 = 4.918 | 3.614 + 400 + 840 = 4.854 |
| Tier 0 gồm bóng | 4 draws, 11.534 | 4 draws, 11.870 |
| Tier 1 và 2 gồm bóng, viền | 6 draws, 22.578 | 6 draws, 23.278 |

Mặt riêng 2 draws, 15 key và 17 clip thân như trước. Bốn GLB và hai SDF: 1.718.404 → 1.736.810 B (+18.406), trong đó texture 295.050 B. SHA-256 cả 6 tệp khớp `dist`. Hai fit MO giảm tổng 4 B; audit CSV và atlas được tạo lại nhưng không khác Git. Vite index 964,95 → 965,96 kB (+1,01), gzip 368,45 → 368,87 kB (+0,42).

### Lệnh tại gốc repo và đuôi log

~~~powershell
# astra-local: prompt mica trong sources.py, gọi node tools/gen-image.mjs với opaque 1024x1024
saved assets-src/T-char-face/look/mica.png 2029296 bytes
python -B tools/blender/characters/face/bake.py
her R at left/center/right [195 127  72]
him R at left/center/right [198 127  74]
$env:BLENDER_PATH='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
& $env:BLENDER_PATH -b --factory-startup --python-exit-code 1 --python-expr "import sys;sys.dont_write_bytecode=True;sys.path.insert(0,'tools/blender/characters');from build import Tailor,portrait;[portrait(Tailor(who,low),True) for who in ('her','him') for low in (False,True)]"
GLB him face_lod1.glb 270188
# Lần bake cuối chỉ chỉnh SDF rời, không đổi albedo hay hình học.
npm run models:refit
before 574 objects, 65 failed, 10182 contacts
after 574 objects, 0 failed, 0 contacts
him lod1:himBody pass 1 9896 -> 3614 tris, error 0.00647 broken fans 0
him lod1:eye_over pass 1 460 -> 400 tris, error 0.00092 broken fans 0
him lod1:Face pass 1 1512 -> 840 tris, error 0.00338 broken fans 0
him 66972 bytes
her 1024 1024 294944 bytes
him 1024 1024 287050 bytes
node lanes/T-char-face/verify.mjs
him_lod1: 270188 B, 2 draws, 1972 + 9896 = 11868 tris, 70 joints, 15 keys, 17 clips
OK: 1736810 public bytes including 295050 texture bytes
node --test lanes/T-char-face/acting.test.mjs lanes/MO-model/model.test.mjs lanes/S-char-body/silk14.test.mjs src/character/moments.test.mjs lanes/AN-anim/kinematics.test.mjs
ℹ tests 64
ℹ suites 0
ℹ pass 64
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5545.786
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
node --test
ℹ tests 449
ℹ suites 0
ℹ pass 449
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10553.6455
npx vite build
dist/assets/index-BlbgkbgR.js                   965.96 kB │ gzip: 368.87 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 770ms
~~~

Tất cả lệnh kiểm cuối trả 0. Khi lặp, đã sửa độ tương phản dưới mái và biên SDF sau lỗi verify, giữ phép kiểm chín hướng. Lượt toàn bộ đầu 445/449: bốn kiểm tra V23 dựng trực tiếp qua `social:pair` mà không có cue VFX nên mí mở ngoài ý muốn. Sau sửa, cả hai góc chủ thể và hai mức gió đều thấy đủ hai mí, mũi, môi 133/133 khung, mí 1,000 và cười tối thiểu 0,373. Không sửa test AN. Vẫn có cảnh báo chunk lớn và hai VRM tùy chọn vượt ngân sách khi thử dự phòng.

### Dựng ảnh cục bộ

~~~powershell
$d='assets-src/T-char-face/t9'
node $d/capture.mjs 1 old moon lamp fire dawn
python -B $d/render.py
node $d/capture.mjs 1 new moon lamp fire dawn
python -B $d/render.py
node $d/capture.mjs 1 life acting hug kiss
python -B $d/render.py
python -X utf8 -B lanes/T-char-face/proof9.py
~~~

## Not verified / risks

`coord.md` mục 9 dành browser cho điều phối. Đây là camera, nhân vật, morph và shader game lấy qua Node, dựng ngoại tuyến ModernGL bằng bộ chụp T8 đã cập nhật uniform. Không phải ảnh trình duyệt. Chưa kiểm WebGL, HUD, hậu kỳ đầy đủ, stencil hay FPS trên điện thoại. Có chấm tối quanh bóng đèn cây ở nền bản dựng ngoại tuyến. Ở tầm xa mỗi mắt chỉ vài điểm ảnh; không khẳng định thấy rõ cả hai chấm phản sáng ở mọi góc. Bộ chụp, JSON, WebP nguồn và ảnh Astra trong `assets-src` không vào Git; `proof9.py` cần các nguồn cục bộ đó.

## Requests to coordinator

Kiểm lại camera theo chân, selfie và má khi ôm trên WebGL 667 × 375, nhất là mái lúc Em quay. Nếu thay GLB của S hoặc trang phục khi ghép, chạy `npm run models:refit` lại trên tổ hợp cuối.
