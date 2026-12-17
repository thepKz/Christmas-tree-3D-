# T-char-face 8 | Làm mềm đường hàm, giữ khối trong làng

[Studio Công Túa](renders/round8/her.jpg) | [Studio Anh](renders/round8/him.jpg) | [Công Túa 667×375](renders/round8/her-667.jpg) | [Anh 667×375](renders/round8/him-667.jpg) | [Tầm chơi](renders/round8/play.jpg) | [Biểu cảm](renders/round8/acting.jpg) | [Ánh sáng](renders/round8/light.jpg)

## Done

Mốc trước `80807c7` trên `lane/t-char-face`. Chỉ thay hai chân dung gốc, không đổi xương, tóc, thân, API hay shader chạy web. Hai ngoại lệ theo ROUND8: [ghi chú K13](../K-character/NOTE-T8.md) và đầu ra refit của MO.

1. `tools/blender/characters/face/winter_face.py:92,148,187`: lấy mẫu theo cung cằm có đoạn cuộn xuống dưới hàm, thêm vòng qua má, cánh mũi và môi, làm đều lưới góc hàm ba lượt trước khi gắn mắt và môi. Giảm mẫu sau sọ và ở phần khuất, thu đầu nét bằng `face_form.py:55`. `face/portraits.py:20` giữ pháp tuyến nổi ở giữa và làm mềm rìa. Trên GLB, lát giữa cằm có 9 mẫu ở mức cao, 6 ở LOD1, góc đổi hướng lớn nhất 24,5° và 29,8°. Mốc cằm và chiều cao toàn thân vẫn đúng 7,5 đầu.
2. Công Túa: rút khoảng đường môi đến cằm từ 44 xuống 40 mm, chân mũi xuống 3 mm theo mốc thiết kế. Thêm thể tích và hai vệt sáng lệch nhau ở môi dưới. `winter_face.py:225,295,313,365`: gờ dưới mí bám mí động, cách khoảng 3,6 mm ở giữa, nâng 0,65 mm khi cười. Có đường mi dưới, nếp mí và hai đốm sáng riêng.
3. Anh: `winter_face.py:66,129` đưa gốc tai từ Z 20 tới 36 mm, đặt sát sọ, tăng cung mày, giữ mắt hạnh nhân, môi mỏng hồng nâu. Theo gợi ý ở mục 4.2 và 5 của nghiên cứu lane 22: độ mở mắt 39,8 × 16,1 và 38,4 × 13,4 mm, cao/rộng 0,405 và 0,349, khe trong/rộng 0,965 và 1,052, tròng/rộng 0,50 và 0,458, đuôi mắt 4,8° và 2,8° (Công Túa / Anh). Không ép toàn bộ tỉ lệ mẫu lên sọ đã khớp tóc và rig.
4. `face/sources.py:14` tạo `pearl.png` bằng astra-local. Đã mở ảnh trước khi lấy vân sáng bạc phần dưới tròng, phối cùng sumi và graphite. `face/bake.py:10,87,115,141,160`: hạ nền da, giữ sắc má và bóng hông mũi, thêm màu môi phân lớp; ánh son dự phòng trong sRGB và mask B 32..60 trong SDF tuyến tính. Không thêm material hay texture fetch. Cập nhật `public/characters/{her,him}/face_sdf.md` và `lanes/T-char-face/verify.mjs:56,138,186,207` cho hình học mới, mốc tai, cung cằm và vị trí ánh son.
5. Nhánh T không có script `models:refit` trong package.json. Sau lần xuất cuối chạy **cả hai** bước audit và pack theo ROUND8. Chỉ thay 8 hàng mặt/mắt trong mỗi CSV, cùng hai binary fit, không sửa mã MO. `contacts.csv` không thay đổi.

## Evidence

Đã mở lớn `lanes/review/r36-t7-her.jpg`, `r36-t7-him.jpg`, `r36-t7-compare.jpg`, `r36-s12-game.jpg`; cũng xem 112 ảnh review qua ba bảng thu nhỏ. T7 có góc nhọn ở đáy cằm thấy rõ nhất tại 60° và 90°. Bản thử đầu T8 còn một bậc giữa má và cằm khi nhìn thẳng, đã thay cách nâng vòng và làm đều lưới. Phóng lớn A/O thấy vệt lõm dưới môi Công Túa, đã giảm độ dày lúc há miệng và giảm biên độ cung môi theo độ mở; dựng lại và soi vùng môi. Các lần kiểm đầu còn bắt được tọa độ son cũ, thiếu tương phản mái và khoảng cách môi/nhân trung; đã sửa trước khi xuất cuối.

Đã xem cả bảy bảng ở đầu báo cáo. Studio nhập lại GLB cao qua Blender Eevee, nguồn 1024², hàng tách tóc dùng cùng máy cho T7/T8. Ở hàng có tóc, tóc và áo dựng bằng bộ S. Kiểm thêm 45°, −45°, ánh ấm, lạnh và ngược sáng không bloom. Bảng diễn có 20 khung, kể cả chớp, cười và A/I/U/E/O.

Hai bảng trong làng có 8 cặp T7 trái / T8 phải, góc 0/30/60/90°, mỗi ô nguyên kích thước 667×375, FOV 26°. So JSON bằng phép bằng chính xác: `view`, `proj` và `now` khớp cả 8 cặp. Cùng shader, thân và tóc của checkout T. Hai má có màu hơn, mép mũi tách rõ khỏi sống, môi dưới Công Túa bắt sáng; ở Anh góc gãy dưới cằm trước đây chuyển thành cung. Đo trung bình ô 5×5 trên WebP gốc ở 0°, kênh G 8 bit, không đo trên JPEG ghép:

| Mẫu (tọa độ từ trái trên) | T7 | T8 |
| --- | ---: | ---: |
| Công Túa, sống trừ hông mũi (333,224) và (346,224) | 12,1 | 19,6 |
| Anh, sống trừ hông mũi (333,251) và (346,251) | 16,2 | 17,9 |
| Má Công Túa (389,215) | 182,3 | 168,0 |
| Má Anh (389,230) | 192,5 | 177,0 |

| Ngân sách tam giác | Công Túa | Anh |
| --- | ---: | ---: |
| Cao, mặt + thân / 30.000 | 4.852 + 24.414 = 29.266 | 4.652 + 21.176 = 25.828 |
| LOD1, mặt + thân / 12.000 | 2.000 + 9.532 = 11.532 | 1.972 + 9.896 = 11.868 |
| Xa, sau pack MO / 5.000 | 4.906 | 4.788 |

Mỗi mức có 2 draw mặt, 3 khi tính thân, chưa tính viền. Bộ tải `src/character/blender.ts:100` ưu tiên LOD1, không chọn mặt theo tier. Ảnh làng dùng tier 1. Bốn GLB cùng hai SDF từ 1.613.964 lên 1.718.404 B (+104.440 B), trong đó texture 296.380 B kể cả bản lặp. Hai binary refit tăng tổng 88 B. Không đổi mã JS/TS sản phẩm.

### Lệnh và đuôi log thật tại gốc repo

~~~powershell
python -B tools/blender/characters/face/sources.py
saved assets-src\T-char-face\look\pearl.png 1932997 bytes
python -B tools/blender/characters/face/bake.py
her R at left/center/right [195 127  72]
him R at left/center/right [197 127  74]
$blender='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
& $blender -b --factory-startup --python-exit-code 1 --python-expr "import sys;sys.dont_write_bytecode=True;sys.path.insert(0,'tools/blender/characters');from build import Tailor,portrait;[portrait(Tailor(who,low),True) for who in ('her','him') for low in (False,True)]"
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/audit.py
before 577 objects, 65 failed, 9494 contacts
after 577 objects, 0 failed, 0 contacts
node lanes/MO-model/pack.mjs
him lod1:himBody 9896 -> 3548 tris, error 0.00486
him lod1:eye_over 460 -> 400 tris, error 0.00091
him lod1:Face 1512 -> 840 tris, error 0.00338
him 65664 bytes

node lanes/T-char-face/verify.mjs
him_lod1 height 1.800000 chin 1.560000 heads 7.500
him_lod1: 268532 B, 2 draws, 1972 + 9896 = 11868 tris, 70 joints, 15 keys, 17 clips
OK: 1718404 public bytes including 296380 texture bytes
node --test lanes/MO-model/model.test.mjs lanes/T-char-face/acting.test.mjs
ℹ tests 14
ℹ suites 0
ℹ pass 14
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 894.4944

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 387
ℹ suites 0
ℹ pass 387
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11531.7517

npx vite build
dist/assets/index-DDaWNBbn.js                   946.78 kB │ gzip: 361.69 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 657ms
~~~

Các lệnh kiểm tra trả về 0. Cảnh báo kích thước chunk vẫn còn. Hai VRM tùy chọn vượt ngân sách ở test dự phòng, không phải các mặt GLB.

### Dựng bằng chứng cục bộ

~~~powershell
$dest='assets-src/T-char-face/t8'
& ./$dest/render-run.ps1 -Label old -Mode final
& $blender -b --factory-startup --python-exit-code 1 -P $dest/lighting.py
& ./$dest/render-run.ps1 -Label look -Mode look
& ./$dest/render-run.ps1 -Label acting -Mode poses
& ./$dest/render-run.ps1 -Label oldNear -Mode off -Game
& ./$dest/render-run.ps1 -Label t8Near -Mode off -Game
& ./$dest/render-run.ps1 -Label refined -Bake -Export -Game
python -B lanes/T-char-face/proof8.py
light.jpg (1994, 970)
~~~

`refined` là lần xuất cuối, thực hiện trước refit; các khung 43° của lượt này được sao chép sang tiền tố `t81-` để ghép bảng tầm chơi. Bộ chụp GPU kế thừa T7, đã bổ sung `stage.mjs` và đọc số hàng palette theo dữ liệu thay vì cố định 8. Nguồn Astra, bản T7 trước sửa, bộ chụp, PNG và log ở `assets-src` ngoài Git. Dựng lại ảnh có tóc cần `paint.png` của S. Chạy kiểm thử GLB không cần các nguồn này.

## Not verified / risks

Theo `coord.md` mục 9 không chạy browser hay dev server. Dùng bộ tải, camera, rig, vật liệu và shader game qua Node và dựng ModernGL trên RTX 3060, không phải ảnh WebGL trình duyệt. Môi trường thử không có VRM tùy chọn (404), dùng đúng GLB; có cảnh báo envMap undefined. Không có HUD, hậu kỳ đầy đủ, xác nhận stencil, FPS hay thiết bị di động thật. Không coi phép đo pixel trên là kết quả cho K13 hoặc S12. Ở 90° tóc Công Túa che gần hết mặt trong làng; xem hàng tách tóc để kiểm đường nghiêng. Không chỉnh tóc để tránh làm sai đối chiếu.

## Requests to coordinator

Khi nhập cùng thân mới của S và MO3, chạy lại `npm run models:refit` trên **tổ hợp cuối** thay vì lấy binary từ một nhánh riêng. Đối chiếu lại 0/30/60° trên trình duyệt với shader K13, kiểm phần tóc che ở 90° và ánh son khi đổi hướng đèn. T8 không can thiệp trực tiếp shader K.
