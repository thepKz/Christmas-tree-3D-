# PF-perf vòng 5: CPU điện thoại, bản production

## Done

Đo trên nhánh `lane/pf-perf` từ `d797f2a`. Cả 4× và 6× tự chọn tier 0 trước module đầu tiên, không dùng tham số ép tier. Đỉnh sau sửa của 14 mẫu là **77 lượt vẽ, 297.928 tam giác**. Không xác nhận 60 fps. Chế độ tiết kiệm pin mặc định của tier 0 đặt trần 30 fps (`src/mobile/pacing.ts:24`), nên thời gian khung hình điển hình tăng, dù chi phí cập nhật giảm.

- Xếp theo trung vị của 14 giá trị trung bình 220 khung của từng module, tránh để một lần khựng quyết định thứ hạng. Ba vị trí đầu trước sửa là character 1,545 → 1,074 ms, ornaments 1,172 → 0,451 ms, santa 1,061 → 0,588 ms. Village đứng thứ tư trước sửa (1,016 ms). Tổng update theo cùng cách tính 8,869 → 5,446 ms. Đây là thay đổi chung gồm cả việc chuyển tier, không phải phép thử riêng từng tối ưu.
- `src/character/physics.ts:92` kiểm khoảng trống với đủ bán kính khi đứng yên rồi mới bỏ hai lượt giải va chạm. Vẫn đọc sàn, vật cản mới, chênh cao, nhảy và thoát kẹt. `src/character/animation.ts:108` chỉ khôi phục quaternion bị thay đổi, tránh gọi lại chuyển đổi Euler cho khớp chưa đổi. Kiểm ghép thử file animation bằng git merge-file --object-id -p với K10 13f2fb3: sau khi thu hẹp hunk còn exit 0. Không merge nhánh.
- `src/ornaments/index.ts:166` lưu ma trận neo cố định, chỉ xoay quanh Z rồi dùng cùng kết quả cho GPU và hitbox. Đã thử xung chạm trên cả 60 proxy tier 0. Không thay mô hình hay texture. Không dùng astra-local vì không có bề mặt cần tạo mới trong lỗi CPU này.
- `src/santa/visit.ts:281` áp dụng nhịp nghỉ 12/20/30 Hz cho xe xa cả camera và người đi bộ. Vẫn cập nhật ngay khi đến gần, phát quà, mời, bay và khi có vệt sáng. `src/santa/formation.ts:50` không dựng lại dây cương lúc đỗ, dựng lại khi bay và lúc vừa hạ cánh.
- `src/render/mobileTier.ts:10`, `src/render/post.ts:109`: chỉ thăm dò điện thoại đang tự chọn tier 1, trước composer, resize và tạo nội dung. Bỏ mẫu làm nóng. Ít nhất hai trong ba mẫu 24.000 cặp sin/cos mất từ 1,2 ms thì chọn tier 0; ngừng khi đủ hai phiếu. Không sửa main, core, điều chỉnh độ phân giải hay tùy chọn pin. Máy báo 20 luồng, 32 GB ngay cả khi giảm tốc. Đối chứng khởi động riêng trước khi gộp tàu: 1× auto hai lần đều tier 1, 4× và 6× auto đều 0, ép 0/1/2 vẫn đúng. Đây là heuristic, không nhận diện model máy.
- Chợ 4× ở bản trung gian vẫn có đỉnh 81 lượt. `src/props/railway.ts:194` dùng BatchedMesh khi có WEBGL_multi_draw cho ray, đầu tàu, hai toa, thanh truyền của tàu dựng bằng hình học; bánh xe vẫn instanced. Test đối chiếu ma trận, raycast, dispose và 6 → 2 lượt của tàu. Giữ nguyên GLB và đường không có extension. Đỉnh chợ cuối 76 và 77.

## Evidence

### Đo như thế nào

[Harness](round5.mjs) dùng Vite preview loopback trên dist đã build, Chromium 158.0.8127.18 headless, một phiên mỗi lần, touch 667×375 DPR thiết bị 2, ANGLE D3D11 RTX 3060. Profile mới, chặn service worker, CDP Emulation.setCPUThrottlingRate trước điều hướng, không giới hạn mạng. Không thay đồng hồ ứng dụng. Dùng ?debug=perf đã có sẵn, tắt overlay khi lấy mẫu và khi chụp, chỉ mở đồng bộ để đọc JSON console, không ghi clipboard. Dữ liệu đủ 19 module, toạ độ, GPU và đỉnh: [4×](shots/r5/4x.json), [6×](shots/r5/6x.json).

Tải là từ navigation tới rAF đầu khi phong bì đã bật và có kích thước sau scene-ready, không phải FCP. Mở là từ story:seal khi chạm phong bì tới rAF sau mode:change walk, có reveal, bỏ qua fullscreen rồi chạm Dạo làng; không tính độ trễ do chụp ảnh trước khi chạm. DPR dưới đây đọc ở cây sau thích ứng, không phải cap lúc boot.

| CPU | Tier | Tải (ms) | Mở tới đi bộ (ms) | DPR dựng ở cây |
|---|---|---:|---:|---:|
| 4× | 1 → 0 | 9462 → 10537 | 4974 → 5587 | 1.6 → 1 |
| 6× | 1 → 0 | 24845 → 15216 | 6390 → 5666 | 1.6 → 1 |

### Khung hình: trước → sau

Đặt chân tại cây (0,7), nhà thờ (0,-21), chợ (-16,3; 18,5), sân băng (30,-6), chạm cửa 06, nhận quà và lên xe theo hội thoại, xuống xe, Escape, mở thư rồi ước. Giữ Shift đứng yên để camera không tự xoay, kiểm độ trôi dưới 15 cm. Mỗi mẫu chờ 221 khung thực của renderer: đỉnh độc lập trên 221, thời gian và CPU từ cửa sổ 220 khung của overlay (overlay loại khoảng ẩn hoặc trên 1.000 ms, không phải trace mọi lần treo). Xe lấy khi camera vượt 8 m, kiểm đang bay; finale lấy từ giây 10 tới khoảng giây 18–25, không phải cả phim. Update và render là ms trung bình trên luồng JS, gồm thời gian bị ngắt, không phải thời gian GPU.

| CPU | Vị trí | p50 ms | p95 ms | Update ms | Render ms | Đỉnh lượt/tam giác |
|---|---|---:|---:|---:|---:|---:|
| 4× | Cây | 19.3 → 33.2 | 84.5 → 98.1 | 6.20 → 5.38 | 6.70 → 8.86 | 79/444598 → 68/278566 |
| 4× | Nhà thờ | 20.9 → 36 | 81.2 → 136.7 | 6.89 → 6.28 | 21.18 → 10.31 | 52/235625 → 43/133449 |
| 4× | Chợ | 23.6 → 32.8 | 462.1 → 119.6 | 19.97 → 4.26 | 43.97 → 7.43 | 85/470447 → 76/297762 |
| 4× | Sân băng | 19.4 → 36 | 240.3 → 165.6 | 35.50 → 3.37 | 41.37 → 3.97 | 53/233130 → 41/106929 |
| 4× | Gác mái 06 | 19.1 → 32.7 | 176.9 → 181.4 | 9.12 → 3.59 | 10.82 → 6.35 | 20/60910 → 19/51830 |
| 4× | Xe giữa trời | 19.6 → 36.4 | 118.7 → 83.2 | 3.75 → 5.78 | 30.07 → 21.29 | 76/433509 → 67/292429 |
| 4× | Kết cảnh | 19.5 → 34.7 | 98.2 → 173.3 | 3.26 → 6.09 | 45.59 → 17.64 | 76/407094 → 67/278862 |
| 6× | Cây | 21.7 → 36.6 | 381.9 → 55.6 | 30.56 → 6.88 | 52.01 → 24.41 | 76/448146 → 69/278572 |
| 6× | Nhà thờ | 20.3 → 30.2 | 238.8 → 40.3 | 16.32 → 5.51 | 12.89 → 15.52 | 48/229823 → 43/134295 |
| 6× | Chợ | 22.6 → 43 | 550.1 → 56.4 | 14.36 → 5.96 | 50.54 → 26.52 | 81/464623 → 77/297928 |
| 6× | Sân băng | 21 → 30.8 | 453.8 → 41.8 | 6.90 → 4.87 | 12.24 → 14.31 | 49/229304 → 40/113813 |
| 6× | Gác mái 06 | 19.7 → 30.3 | 107.3 → 54.5 | 11.84 → 4.93 | 6.15 → 8.24 | 21/61522 → 19/51830 |
| 6× | Xe giữa trời | 20.8 → 35.8 | 154.1 → 48.1 | 8.62 → 5.95 | 16.56 → 24.17 | 72/433853 → 67/294361 |
| 6× | Kết cảnh | 18.8 → 34.2 | 142.1 → 40.9 | 8.33 → 5.10 | 4.56 → 23.67 | 71/404578 → 63/266628 |

### CPU theo module, ms/khung

| CPU | Vị trí | Nhân vật | Đồ treo | Noel | Làng |
|---|---|---:|---:|---:|---:|
| 4× | Cây | 1.574 → 0.974 | 0.976 → 0.265 | 1.661 → 0.626 | 0.413 → 1.209 |
| 4× | Nhà thờ | 1.517 → 1.185 | 1.322 → 0.969 | 1.247 → 0.816 | 0.621 → 1.518 |
| 4× | Chợ | 3.106 → 0.635 | 2.755 → 1.302 | 0.880 → 0.094 | 9.639 → 0.788 |
| 4× | Sân băng | 1.200 → 1.450 | 1.974 → 0.420 | 0.878 → 0.241 | 25.867 → 0.554 |
| 4× | Gác mái 06 | 0.293 → 0.654 | 0.310 → 0.358 | 0.308 → 0.505 | 0.024 → 0.169 |
| 4× | Xe giữa trời | 0.441 → 1.067 | 0.640 → 0.608 | 0.450 → 1.319 | 0.919 → 0.504 |
| 4× | Kết cảnh | 0.001 → 0.001 | 0.415 → 0.803 | 0.583 → 1.440 | 0.389 → 1.967 |
| 6× | Cây | 18.018 → 1.482 | 0.939 → 0.441 | 3.252 → 1.315 | 1.049 → 0.715 |
| 6× | Nhà thờ | 2.227 → 1.251 | 1.021 → 0.438 | 3.651 → 0.442 | 1.300 → 1.132 |
| 6× | Chợ | 6.383 → 1.268 | 1.814 → 0.448 | 1.686 → 0.550 | 1.278 → 1.255 |
| 6× | Sân băng | 1.718 → 1.081 | 2.569 → 0.472 | 0.549 → 0.384 | 0.984 → 1.021 |
| 6× | Gác mái 06 | 2.866 → 1.296 | 6.622 → 0.520 | 0.700 → 0.529 | 0.255 → 0.126 |
| 6× | Xe giữa trời | 0.650 → 1.056 | 0.562 → 0.409 | 1.389 → 1.579 | 4.334 → 0.695 |
| 6× | Kết cảnh | 0.000 → 0.010 | 2.394 → 0.453 | 1.241 → 1.655 | 4.020 → 0.576 |

### Ảnh đã mở và xem

Xem contact sheet 90 ảnh trong lanes/review, mở riêng [r19](../review/r19-perf-667.jpg) (60 fps, p95 20,5 ms, GPU 4,79 ms) và [r24](../review/r24-ingame-667.jpg) (34,6 fps, p95 40,1 ms, GPU 4,09 ms). Hai ảnh khác bối cảnh, không dùng làm baseline. Tham khảo thêm r15-f3-attic, r21-a6-tree, r22-y4-sleigh và r22-n7-finale trên sheet.

Ảnh ghép trái trước, phải sau, ảnh chụp ngoài cửa sổ đo. Xem cả bốn bảng:

- [4× phần 1](shots/r5/4x-1.webp) và [6× phần 1](shots/r5/6x-1.webp): phong bì, cây, nhà thờ, chợ. Có nhãn tiết kiệm pin, vẫn thấy vòng đèn và quầy, mặt tiền nhà thờ tier 0 ít chi tiết hơn tier 1.
- [4× phần 2](shots/r5/4x-2.webp) và [6× phần 2](shots/r5/6x-2.webp): sân băng, gác mái, xe, finale. Còn phản chiếu, dãy ảnh và piano, đủ bốn tuần lộc. **Khung cuối 6× bên phải: lọn tóc che mặt Em**. Đã mở riêng so với ba lượt khác; không lặp ở mọi ảnh. Không dùng ảnh khác thay cho ảnh lỗi. Các khung không đồng pha tuyệt đối.

### Lệnh và đuôi log

Node 24.18.0. Để tái hiện mốc trước, dùng harness vòng này trên dist build từ d797f2a; chạy từng lượt. Các tệp cục bộ ở assets-src/PF-perf/fixed5 và proof5. Lượt thử đầu gặp quyền clipboard và player=null khi sang story, đã sửa harness. Lần đầu chụp 6× gốc quá 20 s, tăng timeout ảnh lên 60 s, đo lại 6×. Test tàu ban đầu gặp ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX ở constructor của craft.ts, dùng transform riêng trong test, không sửa lớp gốc.

~~~powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
npx vite build
node lanes/PF-perf/round5.mjs fixed5 4 6
node lanes/PF-perf/round5.mjs fixed5 6

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 296
ℹ suites 0
ℹ pass 296
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13259.3475

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-C-ZBIAvV.js                   870.35 kB │ gzip: 331.86 kB
✓ built in 782ms
node lanes/PF-perf/round5.mjs proof5 4 6
6 sleigh 0 35.8 48.1 5.95 24.1655 { calls: 67, triangles: 294361 }
6 finale 0 34.2 40.9 5.0982 23.6691 { calls: 63, triangles: 266628 }
~~~

Typecheck, tests, build và lượt đo cuối đều exit 0. JS chính 869,40 → 870,35 kB (gzip 331,48 → 331,86), visit 40,97 → 41,07 kB (21,06 → 21,09). Không thêm dependency hay asset runtime.

## Not verified / risks

- Trung vị các p95 là 165,5 → 69,8 ms, không phải p95 gộp. Giảm 7/7 ở 6× nhưng chỉ 3/7 ở 4×; tại cây, nhà thờ, gác mái, finale 4× đều tăng. Tải và mở ở 4× cũng chậm hơn. Trung vị p50 tăng 20 → 34,45 ms. Không khẳng định mọi cảnh mượt hơn. Tải máy chung biến động lớn, một lượt hoàn chỉnh cho mỗi ô và hai tier khác nhau. Không suy kết quả ra Android vật lý, GPU yếu, nhiệt, mạng VPS hay bản không debug.
- Chưa xác định nguyên nhân tóc che mặt. Không đụng vào thiết kế, rig hoặc shader đang do K/S phụ trách. Chưa kiểm tier 1 ép sau sửa ở chợ; số đo chợ tier 1 trước sửa vượt cả hai trần. Bộ node --test có guard PF4 bằng fixture; bằng chứng live của vòng này là 14 mẫu trên dist, không phải chạy lại toàn ma trận PF4.

## Requests to coordinator

- Đề nghị K/N kiểm lại finale ở 17–19 s với tier 0, bao gồm trường hợp rig dự phòng và các thay đổi K10. R đo trên máy thật với và không bật tiết kiệm pin. Đo lại chợ sau ghép M9.
- [Patch tham chiếu](patches/render-round5.patch) cho các module khác đã áp dụng tại đây, không áp lại. Kiểm bằng `git apply --check --reverse --unidiff-zero lanes/PF-perf/patches/render-round5.patch`. Hai ghi chú NOTE-r20.md, NOTE-r24.md có sẵn không đưa vào commit.
