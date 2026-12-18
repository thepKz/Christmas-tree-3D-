# K-character 14 | Ánh sáng trên tóc

Nhánh `lane/k-character`, mốc đối chứng `524dd54`. Phạm vi: shader của hai nhân vật gốc trên GLB đang có và đường đọc dữ liệu S15. Không đổi GLB, animation, điều khiển hay mã tủ đồ.

## Done

- Trong bản NOW, sau khi mặc áo, `src/wardrobe/rig.ts:158` thay lời gọi `blackSilk` bằng công thức riêng, bóp ánh viền, bỏ hẳn tóc trong pass ink. Vì vậy sửa riêng thân hàm cũ không có tác dụng trong game. `src/character/toon.ts:323` và `:385` đưa tóc về một đường `inkSilk`, với điểm vào GLSL `main(void)` không khớp các thay chuỗi cũ. Đã kiểm chuỗi shader của cả hai thân và hull sau khi mặc áo. Các móc vén tóc, mắt, khớp và quần áo vẫn hoạt động.
- `src/character/blender.ts:31` và `:181` chọn layout một lần trên các đỉnh có mã bề mặt 4. LOD1 hiện tại có 1.320 đỉnh tóc Em, 1.888 đỉnh tóc Anh, V khoảng 0,509 đến 0,990 và RGB là màu thật. Không dùng RGB đó làm mã lọn. S15 dùng U ngang, V từ chân tới ngọn, R lệch vị trí dải bóng, G nhấn lọn ôm mặt, B nhân bề rộng nét. Thiếu dữ liệu thì dùng tọa độ nghỉ. Mặt vẫn cần UV.
- `src/character/toon.ts:354` cân ba sắc mực qua AgX và FilmPrint, giới hạn đáy tối, giữ ánh tím cho Anh. Dải bóng đứt theo hướng sợi, V, hướng nhìn và nguồn sáng. Viền chỉ hiện sát cạnh đón sáng. Ngọn nhạt dần, dither từ V 0,951. Atlas cũ giữ riêng ngưỡng cắt alpha 0,44. Dùng lại `silk.webp` ở tier 1/2, tier 0 không cần texture sợi. Không gọi astra-local vì không cần thay vân hoặc tạo bản đồ mới.
- `src/character/toon.ts:116` và `:387` dùng hull sẵn có, nét nâu mảnh hơn áo. Loại mặt sau không sát đường biên của thẻ phẳng cũ: bản thử đầu xuất hiện ô đen ở tóc mai. `:281` đặt bóng mềm dưới mái trong vùng da của pass SDF, dùng AO và hướng sáng tương đối với đầu, không nhân tối mắt hay môi.
- `src/character/portrait.test.mjs:27` và `:93` kiểm ba layout, bỏ qua UV của quần áo, kiểm fill và ink của cùng GLB nhận đúng biến thể.

## Evidence

Đã mở và xem bảng ảnh trong `lanes/review/`, riêng `r44-hair-her-now.jpg`, `r44-hair-him-now.jpg`, `r44-user-hair-complaint.webp`, `ref-her.jpg`, `ref-him.jpg`, `r41-s14-game.jpg`, `r43-t9-her-close.jpg` và `public/textures/character/silk.webp`. Đã xem cả bốn bảng K14 sau khi ghép, các cặp gốc và crop 1:1. Cột trái NOW, phải NEW. Mỗi bảng gồm hai vai ở hai cỡ, mỗi ô giữ nguyên số pixel gốc.

| Bảng | Điều kiện thử trong quảng trường | Quan sát |
| --- | --- | --- |
| [Trăng](../review/r45-hairshade-moon.jpg) | Nguồn định hướng #bdd6ff 1,28 | Trên tóc Anh đọc được từng lớp ở đỉnh, Em có sọc tối sáng dọc hai bên thay cho hai dải đen. |
| [Đèn](../review/r45-hairshade-lamp.jpg) | Trăng 0,46 và điểm #ffce95 4,45 ở (0,89; 2,04; 6,28) | Vệt bóng trên mái Em ngắt theo cụm sợi, vẫn thấy kẹp tóc. |
| [Lửa](../review/r45-hairshade-fire.jpg) | Trăng 0,09 và điểm #ff862d 8,8 ở (-0,53; 0,78; 6,3) | Đã giảm viền cam dày ở cạnh tóc phải của Anh sau khi xem crop. |
| [Bình minh](../review/r45-hairshade-dawn.jpg) | Nguồn định hướng #ffbe97 6,1 theo (0,89; 0,27; -0,22) | Có ánh ấm bên đón sáng, mảng tối vẫn phân lớp. |

- Theo yêu cầu chụp trình duyệt cụ thể của ROUND14, chạy một Chrome headless 159.0.8154.107 qua Playwright, không chạy dev server. Phục vụ file build từ đĩa qua route nội bộ, chặn mạng ngoài và service worker. Vào làng bằng giao diện thật. Cận 755×889, tier 2, lăn chuột hết vào, FOV 43°, 0,82 m. Bám 667×375, tier 1, FOV 59,5°, 3,55 m. DPR và scale 1. Đèn là preset thử trong bộ nhớ trên scene thật, không phải bốn địa điểm hay đổi bầu trời.
- A/B ảnh: lấy mã vertex, fragment và defines sau khi trang bị từ hai bundle, cố định đồng hồ trong trang thử rồi chuyển bộ shader trên cùng pose, camera và ánh sáng, giữ hậu kỳ và HUD. Không sửa pixel bên trong khung. Trung vị từng kênh RGB trên PNG trăng trước khi ghép JPEG, gốc góc trên trái: tóc bên Em (520,465; 38×157) #1b182d → #282634; đỉnh Anh (367,267; 77×83) #0b0c1f → #343644. Đây là mẫu trên hình cuối, không phải ba giá trị ramp.

### PerfOverlay

Đo riêng trên hai bundle gốc và mới, không khóa đồng hồ, không hoán đổi shader hay đặt đèn thử khi đo. RTX 3060, ANGLE D3D11. `?debug=perf&tier=2` và `?debug=perf&tier=1`, ba lần đọc JSON sau 310, thêm 153, thêm 153 khung rAF. Lấy trung vị ba báo cáo, cửa sổ trượt có giao nhau.

| Cảnh | FPS trước → sau | p50 ms | p95 ms | CPU nhân vật ms |
| --- | ---: | ---: | ---: | ---: |
| 755×889 | 100,1 → 100,0 | 9,9 → 10,0 | 13,3 → 10,2 | 0,1359 → 0,1259 |
| 667×375 | 100,0 → 100,0 | 10,0 → 10,0 | 10,2 → 10,2 | 0,1009 → 0,1032 |

Không thấy giảm FPS đáng kể ở nhịp khoảng 100 Hz. Không suy ra tốc độ trên điện thoại thật hoặc GPU không giới hạn. Tier 0 cũng đã xem trực tiếp ở 667×375 cả góc bám và cận.

Đếm theo số chỉ mục chia 3 trên mesh GLB đã mặc áo, gồm thân, mặt, mắt, hull nếu có và dự trù thêm một quad hơi thở. Không tính mesh áo riêng của X. K14 không thêm pass, tam giác hay texture:

| Tier | Em (calls / tris) | Anh (calls / tris) |
| --- | ---: | ---: |
| 0 | 4 / 7.090 | 4 / 7.822 |
| 1 | 6 / 13.690 | 6 / 15.182 |
| 2 | 6 / 13.690 | 6 / 15.182 |

Chunk index của Vite: 965,96 → 967,66 kB (+1,70), gzip 368,87 → 369,34 kB (+0,47). Không thêm dependency.

### Lệnh và đuôi kết quả

~~~text
node --test src/character/portrait.test.mjs lanes/S-char-body/silk14.test.mjs
ℹ tests 15
ℹ suites 0
ℹ pass 15
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 393.3572

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0

node --test
ℹ tests 451
ℹ suites 0
ℹ pass 451
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13349.1975

npx vite build
dist/assets/index-C3jepBNO.js                   967.66 kB │ gzip: 369.34 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 814ms
~~~

Cả bốn lệnh exit 0. `git diff --check` không có lỗi.

## Not verified / risks

- Khi kiểm, nhánh S còn ở `524dd54`. Ảnh so sánh dùng **GLB hiện tại**, không phải tóc dựng lại. Đã thử shader trên GPU với UV/RGB giả lập trong bộ nhớ và với cả hai thuộc tính bị gỡ, sau đó khôi phục atlas: WebGL trả 0, không có program không chạy được. Thiếu cả UV và màu của toàn thân làm mũ mất họa tiết; nhánh dự phòng chỉ bảo đảm tóc. Chưa xác minh điểm nối và độ thu ngọn trên GLB S15 thật.
- Mái Em vẫn che một mắt và vài lọn Anh còn góc cạnh do hình học. Không dùng shader để khoét mắt hay đổi dáng. Ở camera bám, màu khối và mép tóc rõ hơn nhưng không thể phân biệt từng sợi như ở cận.
- Cảnh báo sẵn có: Vite chunk >900 kB, THREE.Clock, ANGLE X4000 ở porcelain. Một số lượt khởi động của cả NOW và NEW ghi `GL_INVALID_VALUE: glGetProgramiv: Program object expected`, các lượt khác không có. Không gặp lỗi biên dịch/link shader; kiểm lại khi đang chơi trả 0. Chưa xác định nguyên nhân cảnh báo lúc khởi động. Không sửa boot hay tủ đồ của lane khác.

## Requests to coordinator

Sau khi tích hợp S15, kiểm cả hai LOD1 sau khi mặc áo có `HAIR_LOCKS=1` trên fill và ink, thử lại bốn góc sáng và camera bám. Nếu sửa tủ đồ, không áp lại thay chuỗi shader tóc cũ cho K14.
