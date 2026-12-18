# K-character 15 | Tóc đen mực

Nhánh `lane/k-character`, nền `98b07f1` (đã có K14 `eeb26ae`). [So ba bản dưới trăng](../review/r46-k15-moon.jpg) và [tóc S15 với K15](../review/r46-k15-s15.jpg).

## Done

Chỉ sửa `inkSilk` trong `src/character/toon.ts:323`. Giữ bóng mái trên trán, nét viền hình học, fade ở ngọn, animation, GLB và cách mặc áo.

- **Nền, dòng 330:** ba mức mực theo hướng sáng, chân và hai cạnh lọn. Hệ số sáng từng lọn là `1 + 0.06 × lock`. S15 dùng R cho ID, G cho tóc ôm mặt, B vẫn điều khiển nét. Atlas cũ lấy ID gần đúng từ bốn cột UV thay vì dùng màu RGB như ID. Thiếu UV thì lấy tọa độ nghỉ.
- **Phản quang, dòng 354:** bỏ phép nhân texture sợi lên toàn bộ nền và bỏ dải phụ. Một dải đứt theo góc nhìn, hướng sáng và tiến độ trên lọn; đốm ở cạnh chỉ lên khi đón sáng. Giữ `silk.webp` để chia nhỏ vệt phản quang, không thêm ảnh astra-local vì cần bỏ vân xám chứ không thêm lớp vân. Tier 0 không lấy mẫu sợi.
- **Viền, dòng 378:** dùng góc lướt hẹp, khoảng cách tới trục nhìn qua đầu và hướng đèn để hạn chế viền ở đường bao đón sáng. Giữ sắc tím của Anh.

## Evidence

Đã mở ảnh thu nhỏ trong `lanes/review/` và xem riêng `ref-her.jpg`, `ref-him.jpg`, `r44-user-hair-complaint.webp`, `r44-hair-her-now.jpg`, `r44-hair-him-now.jpg`, bảng `r45-hairshade-moon.jpg` và vùng tóc của ba bảng r45 đèn, lửa, bình minh. Đã xem texture `silk.webp`, ảnh thử, năm bảng dưới đây và các vùng cận trên PNG. Bản thử đầu có đốm sáng cách đều như hàng chấm. Bản cuối thay đổi độ dài, nhịp ngắt và cường độ theo lọn.

| Ảnh đã xem | Nhận xét |
| --- | --- |
| [Trăng](../review/r46-k15-moon.jpg) | Nền dọc vai Em không còn sợi xám phủ kín. Các lớp trên đỉnh Anh tối hơn K14 nhưng vẫn đọc được, không bệt như NOW. |
| [Đèn](../review/r46-k15-lamp.jpg) | Vệt xanh lạnh ngắt ở mái Em, không phủ kẹp. Ánh tím trên lọn Anh vẫn tách khỏi màu nền. |
| [Lửa](../review/r46-k15-fire.jpg) | Viền ấm ở cạnh phải, không phủ sáng toàn đầu. |
| [Bình minh](../review/r46-k15-dawn.jpg) | Vệt phản quang lùi về phía sáng, phần khuất tối hơn. |
| [S15](../review/r46-k15-s15.jpg) | Hai cột trăng và đèn. Cả hai mắt Em hiện qua mái mới. Anh có dải tím ngắt ở từng lọn, phần gáy tối. |

### Phương pháp

- Như r45, dùng Chrome headless 159.0.8154.107 chạy lần lượt từng trang bằng Playwright, chặn mạng ngoài và service worker. Đọc file build trực tiếp qua route nội bộ, không mở dev server. Mở thư, vào làng và mặc đồ mùa đông. 755×889 tier 2 lăn hết vào, FOV 43°, 0,82 m; 667×375 tier 1 bám từ sau, FOV 59,5°, khoảng 3,54 m theo mặt phẳng ngang. DPR và scale 1. Không chỉnh pixel hay đổi cỡ từng ô khi ghép JPEG.
- Bốn bảng ba cột so NOW `524dd54`, K14 `eeb26ae`, K15 trên cùng GLB cũ. Xác nhận mã GLSL tương ứng trong hai bundle lưu của K14 (`index-BlbgkbgR.js` và `index-C3jepBNO.js`) khớp với `git show`. Lấy vertex, fragment và defines của fill và ink sau khi mặc từ từng bundle. Cố định thời gian rồi đổi các pass này trong cùng cảnh. Log mỗi vai và mỗi kích thước có đúng một ma trận đầu, một vị trí camera và một thời điểm. Giữ HUD và hậu kỳ.
- Đèn là cấu hình thử ở quảng trường, không đổi bầu trời: trăng #bdd6ff 1,28; đèn #ffce95 4,45 ở (0,89; 2,04; 6,28) và trăng 0,46; lửa #ff862d 8,8 ở (-0,53; 0,78; 6,30) và trăng 0,09; bình minh #ffbe97 6,1 hướng (0,89; 0,27; -0,22).
- S15: build kiểm riêng dùng K15 và nạp `src/wardrobe/rig.ts` từ `7b33fc1` qua Vite load trong bộ nhớ. Đọc hai GLB LOD1 trực tiếp từ cùng commit bằng `git show` vì worktree S đang đổi. Không merge hoặc sửa file của S. SHA-256 đầu tệp Em `78a85e92f6dd5ddb`, Anh `a8148cec1ca06e98`. Số đỉnh tóc Em/Anh 1.356/1.862 so với 1.320/1.888 của atlas cũ. Xác nhận `HAIR_LOCKS=1` trên fill cả ba tier, cả ink khi tier > 0.
- Kiểm 68 khung: 48 so sánh, 8 S15 và 12 tier 0 kể cả zoom hai GLB. Không có lỗi biên dịch shader hay program báo không chạy được; `gl.getError()` sau từng lần chụp đều bằng 0. Harness cục bộ và PNG ở `assets-src/K-character/qa15-hCZpgn/` (gitignored, có sử dụng bản build lưu của vòng 14). Lệnh: `node assets-src/K-character/qa15-hCZpgn/game.mjs <tier> <mode>` với `2 compare`, `2 locks`, `1 compare`, `1 locks`, `0 atlas`, `0 locks`.

### Màu trên PNG gốc

Trung vị từng kênh sau hậu kỳ trước khi nén JPEG. Tọa độ từ trên trái trong ô 755×889: Em (520,465) 38×157, Anh (367,267) 77×83. P95 cũng theo từng kênh, không phải trần cứng hoặc mã màu uniform.

| Vai | Nguồn | NOW | K14 | K15 | K15 P95 |
| --- | --- | --- | --- | --- | --- |
| Em | Trăng | `#1a172f` | `#353644` | `#262330` | `#2c2b37` |
| Em | Đèn | `#1b182f` | `#313240` | `#211e2c` | `#292733` |
| Anh | Trăng | `#0a0c1f` | `#343644` | `#262431` | `#2b2a37` |
| Anh | Đèn | `#0b0c1f` | `#313240` | `#23202e` | `#292835` |

Ở ảnh K15 dưới trăng, trong vùng phản quang Em (346,328) 77×46, pixel có kênh B lớn nhất là `#979fc7` tại (400,346). Trên Anh (366,342) 103×60 là `#9384c2` tại (417,385). Đây là hai mẫu cụ thể, không phải màu mọi đốm sáng.

### Chi phí

Tính số chỉ mục chia 3 của các mesh sau khi mặc, gồm thân, mặt, mắt, hull nếu có và dự trù một quad hơi thở, không tính mesh áo riêng của X. Hai bộ tóc cùng số liệu:

| Tier | Em calls / tris | Anh calls / tris |
| --- | ---: | ---: |
| 0 | 4 / 7.090 | 4 / 7.822 |
| 1 | 6 / 13.690 | 6 / 15.182 |
| 2 | 6 / 13.690 | 6 / 15.182 |

Index K14 → K15: 967,66 → 967,83 kB (+0,17), gzip 369,34 → 369,42 kB (+0,08). Không thêm texture, dependency hay pass.

PerfOverlay với RTX 3060, ANGLE D3D11, cảnh bám mặc định chưa đổi đèn hay shader, không khóa thời gian. Dùng `?debug=perf&tier=2` và `?debug=perf&tier=1`. Ba lần đọc sau 310, thêm 153, thêm 153 khung rAF. Sau cột ba lần đọc là các trung vị. CPU K là thời gian cập nhật module nhân vật, không phải thời gian GPU.

| Khung | Bản | FPS từng lần | FPS | p50 ms | p95 ms | GPU ms | CPU K ms |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 755×889 | K14 | 97.5 / 100 / 99.2 | 99.2 | 10 | 11.2 | 2.03 | 0.1532 |
| 755×889 | K15 | 91.8 / 99.2 / 88.2 | 91.8 | 10 | 12.5 | 5.25 | 0.1532 |
| 667×375 | K14 | 93.3 / 93.8 / 93.8 | 93.8 | 10.1 | 17.4 | 0.78 | 0.1668 |
| 667×375 | K15 | 100 / 100 / 74.5 | 100 | 10 | 11.2 | 1.29 | 0.1382 |

Ở lần chụp lại 755×889 để tránh chớp mắt, FPS trung vị thấp hơn K14. Lần trước cùng build là 96,7 → 100,0. Ở 667×375 có một cửa sổ K15 chỉ đạt 74,5 FPS. Mẫu ngắn, cửa sổ có giao nhau và thời gian GPU biến động; chưa thể kết luận có hay không có suy giảm hiệu năng do shader.

### Lệnh và đuôi log cuối

~~~text
node --test src/character/portrait.test.mjs lanes/S-char-body/silk14.test.mjs
ℹ tests 15
ℹ suites 0
ℹ pass 15
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 405.8362

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 451
ℹ suites 0
ℹ pass 451
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11759.7275

npx vite build
dist/assets/index-C8YrXc-b.js                   967.83 kB │ gzip: 369.42 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 703ms
~~~

Bốn lệnh exit 0. `git diff --check` sạch. Lượt đầu ba test tích hợp S14 không thấy `float graphite`. Khôi phục tên biến trên ramp thật và giữ lại công thức pha sắc viền K14 trong mặt nạ hẹp mới. Không sửa test hoặc tủ đồ để vượt kiểm tra.

## Not verified / risks

- Trước khi chụp, lúc khởi động đã đọc được GL 1281 (`glGetProgramiv: Program object expected`) cả ở NOW, K14 và K15. Vẫn có cảnh báo THREE.Clock, X4000 của porcelain và chunk Vite trên 900 kB. Không sửa boot hoặc shader mặt trong lane này.
- Chưa đo trên điện thoại thật. Ở camera bám, tóc chỉ chiếm ít pixel, nhất là phía sau dưới mũ. Atlas cũ còn mái che một mắt và mép thẻ lộ ở cận. Bộ S15 cải thiện dáng tóc. Chưa kiểm S16 hay build tích hợp toàn bộ các lane.

## Requests to coordinator

Không cần đổi hợp đồng. Sau tích hợp, dùng bảng S15 để đối chiếu lại ở cùng hai góc máy và đo thời gian khung trên thiết bị mục tiêu.
