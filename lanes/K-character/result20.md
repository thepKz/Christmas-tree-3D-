# K20 | Tóc của Công Túa và Anh

Đối chứng `f9abf24` trên `lane/k-character`, đã có K19 và T12. [So chi tiết mái, mắt và đuôi tóc](proof20/detail.webp). K20 giữ nguyên số lượt vẽ, đạt 30,13 FPS ở bài đi bộ EGL 6×. Đây không phải phép đo trên điện thoại.

## Done

1. `src/character/vrm/animeMaps.ts:20` và `src/character/vrm/anime.ts:104`: hai ngưỡng trên hàng tóc của ramp dùng chung, giữ riêng hàng vải và da. Phối pháp tuyến khối đầu với pháp tuyến từng lọn, cho vùng chân tóc, ngọn tóc và mặt khuất sắc độ riêng. Dải sáng cong dựa vào dáng đầu, tiếp tuyến, góc nhìn và nét vẽ có sẵn. Vệt nhỏ mờ đi khi thu nhỏ. Fresnel theo khối lớn, nhận trăng lạnh và ánh đèn ấm, không phát sáng từng sợi.
2. `src/character/vrm/anime.ts:65`: chiếu mặt nạ mái riêng của hai vai theo hướng đèn, giới hạn khoảng dịch 8–19 mm. Hạ xanh lục và xanh lam nhiều hơn đỏ ở vùng mái che; tắt trước V 0,264. Giữ nguyên SDF gò má, chân mày, mắt, hàm và son K19.
3. `src/character/vrm/ink.ts:15` và `src/character/vrm/anime.ts:143`: cả màu và viền dùng chung miền UV tóc. Hạ sáng mặt sau, đẩy độ sâu của viền tóc ra sau 24 cm trong phép chiếu phối cảnh, không đẩy chính lưới tóc. Lớp tóc đã vẽ che nét mực giữa các lọn. Không thêm pass hay đổi thứ tự trong suốt.
4. `src/character/vrm/studio.ts:91`: chỉ bốn chuỗi dài 07, 09, 10, 11 của Em đổi stiffness 0,40 → 0,61 và drag 0,40 → 0,48. `src/character/vrm/studioLight.ts:45`: thu nhẹ đuôi hai bên sau skinning và tăng khoảng hở vai khi đầu rướn. Màu và viền dùng cùng biến dạng. Thử đẩy cố định làm tóc gập khi đứng nghiêng nên không giữ cách đó.
5. `src/character/vrm/anime.test.mjs:25` và `:80`: kiểm ba mức ramp, độ đơn điệu, ma trận đầu, mặt sau và vị trí chỉnh tóc giữa skinning và projection của hai pass. Không sửa `body.ts`, animation, VRM, atlas T12 hoặc dependency.

## Evidence

### Ảnh đã mở và đối chiếu

Đã xem 178 ảnh trong `lanes/review/` theo bảng thu nhỏ và mở riêng [r56-k19-t12.jpg](../review/r56-k19-t12.jpg). Đã xem atlas Body và alpha nhúng của hai vai, ảnh PNG thử nghiệm, rồi kiểm lại mười bảng WebP trong `proof20/`. Ảnh màu lấy từ framebuffer có hậu kỳ, không vẽ đè ngoại trừ nhãn nằm ngoài ảnh.

- [Trăng](proof20/moon.webp), [đèn](proof20/lamp.webp), [lửa](proof20/fire.webp): K19 trái, K20 phải. Tier 1, DPR 1, thân −0,18 rad sau 57 bước 1/30 s. Mỗi vai gồm cận 755 × 889 (FOV 33°, z +1,20 m) và chơi 667 × 375 (40°, z +4,55 m). Trăng #bdd6ff 1,28; đèn #ffce95 4,45 hoặc lửa #ff862d 1,2. [Chi tiết](proof20/detail.webp) phóng mái 2× nearest, đuôi 135° và 225° ở 1×.
- [Công Túa](proof20/her-turn.webp), [Anh](proof20/him-turn.webp): mỗi cặp hàng là K19 trên, K20 dưới. Camera quay đủ vòng theo thân, 0° đến 315° cách 45°, FOV 40°, bán kính 1,19 m và 0,885 m. Đứng sau Em, K19 có đường mực đen chạy từ gần mũ tới ngọn; K20 giữ một mảng xanh tím, viền sáng ở mép, vẫn có khoảng hở nhỏ giữa các chóp. Dải phản sáng trên Anh chia cụm theo mái thay vì chớp ở từng mặt.
- [Đi, chạy, nhảy](proof20/motion.webp) và [các bước chạy](proof20/stride.webp): tốc độ 1,6 rồi 4,3 m/s. Đã soi thêm 11 mẫu cách nhau ba bước. Ở bước 18 và 24 tay áo K19 cắt qua lọn ngoài; ở K20 lọn nằm về sau, đỡ đứt đoạn. Vẫn có độ mở khi đổi hướng vung tay.

### Phân lớp, giới hạn hình học

- [Mặt nạ](proof20/ink.webp), [số đo](proof20/ink.json): render riêng không hậu kỳ, tóc trước đỏ, mặt sau xanh lá, viền xanh lam, ẩn phụ kiện. Với góc 135°, 180°, 225°, đếm pixel xanh lam có cả cửa sổ 9 × 9 nằm trong hợp ba màu. Em giảm từ 21.615 xuống 126 (−99,4%), Anh 14.588 xuống 219 (−98,5%). Riêng góc 180° của Em còn 2.879 pixel viền, chỉ 21 nằm sâu theo tiêu chí này. Đây là phép đo gần đúng, không phải khẳng định không còn một pixel mực nào trong tóc.
- Atlas Em 1024², vùng U 0,5–0,75 và V 0–0,5 có alpha 228–255/255, đều trên ngưỡng cắt 0,5. Khe ở chóp góc 225° là khoảng trống giữa lọn thực, đổi alpha không thể lấp. Giữ các khoảng này và nét dệt T12 thay vì gọi astra-local, thêm lớp phủ hoặc sửa file nguồn.
- [Quét mặt](proof20/face.json): 30 mẫu mỗi vai ở góc nhìn −75°, −45°, 0°, 45°, 75°. Đếm da mặt còn hiện với max(shadow, noseShadow) ≥ 0,5 là bóng. Với đèn cách camera không quá 45°, tối thiểu 86,47% da Em và 89,96% da Anh sáng (yêu cầu K19 ≥80%). Dưới mắt V 0,29–0,322 và |U−0,25| 0,036–0,103: lần lượt 0/65.394 và 0/83.227 mẫu bị bóng trong cả đợt quét.

### Ngân sách và tốc độ

Đo trực tiếp bằng totals trên hai rig gồm WinterKnit, chưa cộng bóng chân rời. Không tăng số lượt hoặc tam giác so với K19.

| Tier và khoảng cách | Em: lượt / tam giác | Anh: lượt / tam giác |
| --- | ---: | ---: |
| 0 ở 8,01 m | 3 / 20.961 | 3 / 18.100 |
| 0 ở 2 m; 1 và 2 ở 2 m hoặc 8,01 m | 5 / 40.545 | 5 / 35.560 |

[Khung đi bộ](proof20/walk.webp), [log từng khung](proof20/walk.json). EGL/ANGLE D3D11 RTX 3060, tier 0, 667 × 375, làng, hai vai bước tại chỗ 1,6 m/s, skin palettes và hậu kỳ. Mỗi khung 27 lượt / 131.637 tam giác, riêng đôi 10 / 76.105. K19 nạp từ Git. Xen kẽ A/B rồi B/A, ba lượt, mỗi bản mỗi hệ số 30 khung làm nóng + 240 khung đo/lượt. Chờ bổ sung (hệ số − 1) × thời gian JS ngoài cầu. FPS gộp = 720.000 / tổng ms, tính cả glFinish và cầu Python, không bỏ mẫu. Đo trước lần đổi riêng tên biến GLSL moon thành moonRim cho hợp đồng test, không đổi phép tính. Không gộp lượt thăm dò khi shader còn đang chỉnh.

| Hệ số | Bản | FPS từng lượt | FPS gộp | p50 / p95 ms | >50 ms | Cập nhật đôi ms |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 4× | K19 | 24,61 / 32,51 / 33,06 | 29,52 | 26,08 / 41,15 | 22 | 1,82 |
| 4× | K20 | 28,89 / 34,48 / 31,75 | 31,54 | 25,96 / 44,08 | 23 | 1,87 |
| 6× | K19 | 26,43 / 21,45 / 31,75 | 25,87 | 30,11 / 43,10 | 17 | 1,72 |
| 6× | K20 | 30,15 / 30,47 / 29,78 | 30,13 | 30,70 / 43,50 | 23 | 1,77 |

Cả ba lượt K20 6× vượt 28 FPS. Không suy ra shader nhanh hơn từ FPS gộp: khung chậm nhất K19 6× chờ cầu 3.199,56 ms. Lần 4× này cả hai thấp hơn kết quả lịch sử K19 42,43 FPS; K20 có một khung 2.043,92 ms gồm 1.930,84 ms ở cầu. p95 tăng 2,93 ms ở 4× và 0,40 ms ở 6×. Thời gian cập nhật đôi kèm cưỡng bức updateMatrixWorld vẫn cao hơn mức 1 ms của brief cũ.

### Lệnh và cổng kiểm

Bản sao harness W/K19 được điều chỉnh trong `assets-src/K-character/r20` (tạm, gitignored). Các lượt perf lưu lần lượt pass1, pass2 và pass3. Lệnh chính từ thư mục gốc:

~~~text
node --experimental-transform-types assets-src/K-character/r20/inspect.mjs
node --experimental-transform-types assets-src/K-character/r20/joints.mjs
python assets-src/K-character/r20/capture.py flow after batch sil baseline
python assets-src/K-character/r20/capture.py flow after batch baseline turn stride
python assets-src/K-character/r20/capture.py flow after batch turn stride
python assets-src/K-character/r20/capture.py flow after batch perf low
python assets-src/K-character/r20/stats.py
python assets-src/K-character/r20/capture.py flow after batch sil
python assets-src/K-character/r20/capture.py flow after batch mask
python assets-src/K-character/r20/mask.py new
python assets-src/K-character/r20/proof.py
python assets-src/K-character/r20/detail.py
node --experimental-transform-types assets-src/K-character/r20/units.mjs
~~~

Node v24.18.0. Lần đầu hai test VRoid ở `tools/vrm/vrm.test.mjs:308` yêu cầu tên moonRim. Đã khôi phục tên, không sửa test của W. Đã chụp lại bản cuối và chạy lại toàn bộ, exit 0:

~~~text
node --test src/character/vrm/anime.test.mjs src/character/*.test.mjs tools/vrm/vrm.test.mjs src/wardrobe/wardrobe.test.mjs
ℹ tests 83
ℹ pass 83
ℹ fail 0
ℹ duration_ms 13753.633

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 491
ℹ suites 0
ℹ pass 491
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 15972.7961

npx vite build
(!) Some chunks are larger than 900 kB after minification. Consider:
dist/assets/vrm-D-Y1BYcn.js 35.00 kB │ gzip: 14.20 kB
dist/assets/index-C4N2oEAL.js 981.31 kB │ gzip: 374.00 kB
✓ built in 749ms

git diff --check
~~~

So log K19, chunk VRM chính 32,51 → 35,00 kB (+2,49 kB; gzip +0,86 kB). Index vẫn 981,31 kB, cảnh báo 900 kB có sẵn. Ảnh proof không đóng vào ứng dụng.

## Not verified / risks

Không mở trình duyệt hoặc dev server theo coord mục 9. Harness không thay thế CDP, không có toàn bộ cây/HUD, không nạp canvas nền Element 480 × 384 và không đo GPU riêng. Bóng mái là mặt nạ chiếu, không bám từng sợi khi lắc mạnh. Giới hạn vai không phải bộ giải va chạm mọi tư thế.

## Requests to coordinator

Khi tích hợp, kiểm lại đi bộ CDP 4×/6×, xoay nhanh và ôm khi đội phụ kiện trên điện thoại thật. Không yêu cầu thay đổi hợp đồng.
