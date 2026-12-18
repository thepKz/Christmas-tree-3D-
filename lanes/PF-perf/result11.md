# PF11: hiệu năng đi bộ với VRM, 18/12/2026

**Chưa đạt ngưỡng 6×.** Hai lượt đi của bản cuối đạt 26,30 và 26,27 FPS trung bình; p95 53,4 và 54,6 ms; 6,97% và 6,04% khung trên 50 ms. Yêu cầu đồng thời ≥28 FPS, ≤50 ms và <3%. Hai lần kiểm xen kẽ với bản nền cũng chưa đạt. Không dùng kết quả của bản thử để thay số bản cuối.

**4× vẫn đạt tiêu chí PF10** ở cả ba cảnh (FPS trung vị ≥30, p95 ≤50 ms). Đi bộ 29,93 và 29,80 FPS trung bình; p95 40,3 và 40,2 ms. So với lượt lặp nền 29,94 FPS và 3 khung dài, lượt lặp sau thấp hơn 0,14 FPS và có 14 khung dài. Không kết luận mọi lượt đều nhanh hơn. Gộp hai lượt 4×, khung dài giảm từ 27/2.069 xuống 20/2.091.

**Chi phí vẽ khi đi:** trung vị từ 67–68 lượt và khoảng 297 nghìn tam giác xuống 39 lượt và khoảng 146 nghìn tam giác. Đạt cả hai mục tiêu ở trung vị, **không đạt trần trên từng khung**. Ở 6× sau sửa, 608/947 và 592/944 khung ≤40 lượt; 809/947 và 801/944 khung ≤160.000 tam giác. Đỉnh 59 lượt và 258.504 tam giác ở 6×, 60 và 258.506 ở 4×. Cảnh ngắm cây chủ động dùng lại lưới đầy đủ.

## Done

- Nhánh lane/pf-perf từ b72965d55f8fd34e98599e4820d3b1fb0f022163. Không đổi main.ts, types.ts, core, profile cây, thư mục VRM, tệp nhân vật, cấu hình đóng gói, trần FPS, độ phân giải hay đồng hồ. Không cài gói. Không tạo texture astra-local: vật liệu gốc cần giống nhau giữa hai bản, ảnh xa được dựng ngay trong cảnh.
- **Lượt vẽ.** [Mặt nhà](../../src/render/facades.ts#L16) nhận diện các bản sao atlas alpine, alpine_normal và light trên tier 0 khi shader, cờ, cách lấy mẫu, hướng và ma trận tương thích. [Kiến trúc](../../src/village/architecture.ts#L202) dùng lại vật liệu cho LOD nhà, giảm tầm chi tiết khi đi góc rộng. [Tàu](../../src/props/railway.ts#L198) gộp 14 bánh và phần thân khi có WEBGL_multi_draw; giữ ma trận từng trục và đích tương tác. Không xóa lưới nguồn hoặc đường dự phòng.
- **Hình học.** [Post](../../src/render/post.ts#L158) chỉ gắn [ảnh độ sâu](../../src/render/distance.ts#L7) ở tier 0. Chụp lần lượt bốn hướng vào màu HalfFloat và depth, tối đa một hướng mỗi khung. Khi đủ mẫu, chiếu lại điểm từ hai hướng gần mắt nhìn, lấy thưa 2×2 khi khoảng cách mẫu dưới nửa pixel. Chụp cả quả châu và [phần kim loại của khung](../../src/memories/batches.ts#L64), không thay ảnh thật, tàu chạy hoặc ánh đèn chính. Trả lớp hiển thị sau khi vẽ, giải phóng tài nguyên khi gỡ, chụp lại khi WebGL phục hồi.
- **Cận.** [Quy tắc khoảng cách](../../src/render/distance.ts#L174) dùng lưới cây gốc trong 8,6 m khi di chuyển; trong 13 m khi yên hơn 0,42 s. Với xe đang đỗ là 9 và 12 m. Tầm lưới tăng khi thu hẹp FOV. Chạm cây giữ lưới 3 giây. Bỏ thay thế khi ngoài đi bộ, chưa hiện xong, camera cao ≥5 m hoặc nhóm cây ẩn; xe rời bến, chào và tặng quà dùng lưới động. [Ngưỡng góc rộng](../../src/render/mobileTier.ts#L4) 49°; ở FOV cận 43° chỉ cảnh nền đủ xa mới còn dùng ảnh độ sâu.
- **Render.** Shadow map vốn tắt, bloom và AgX đã gộp trên tier thấp, không thêm pass hậu kỳ. [Tuyết](../../src/particles/index.ts#L52) ở góc rộng giới hạn 900 hạt, 36 tinh thể và giảm bụi. Giảm lớp sương, lấp lánh khi xa, khói khi nhìn ngang và [tia sáng ảnh](../../src/memories/sparkle.ts#L48) ngoài 8 m nếu không trỏ vào ảnh. Không hạ kích thước buffer.
- **CPU.** [Người đi đường](../../src/village/people.ts#L154), [đồ treo](../../src/ornaments/index.ts#L160), [Santa và tuần lộc](../../src/santa/visit.ts#L280) lấy mẫu thưa hơn khi xa. [Hai nhân vật](../../src/character/index.ts#L206) dàn cập nhật rig lúc đủ xa, bám vị trí mỗi khung; không giữ dáng người điều khiển hai khung liền, không giữ khi gần, kết đôi, có người chơi mạng, emote hay director. Đã bỏ thử nghiệm giảm thêm nhịp đi vì không giúp ổn định. [Điều khiển](../../src/ui/prompts.ts#L28) xét danh sách DOM sống thay vì quét cả tài liệu với selector phức tạp mỗi khung.
- **Chặng chợ.** [Dấu chân chỉ đường](../../src/story/footprints.ts#L105) dùng visibility cho từng hình trang trí ngoài màn hình, tránh thay thuộc tính hidden khiến selector :has() của tổ tiên phải xét lại cả cây DOM. Vẫn giữ aria-hidden, bật/tắt lớp khi rời đi bộ. [Chỉ dẫn nhặt châu](../../src/village/baubles.ts#L124) chỉ ghi hidden khi thay đổi, không sửa luật nhặt/treo.

## Evidence

### Phương pháp

Dùng nguyên [round10.mjs](round10.mjs#L1), Node 24.18.0, Vite preview loopback, Playwright và Chromium 158.0.8127.18 headless từng trình duyệt một. CPU i5-13500, affinity 0xfff của tiến trình đo, ANGLE D3D11 RTX 3060, màn hình cảm ứng ngang 667×375, DPR thiết bị 2, tự chọn tier 0, scale 0,8, buffer 667×375. Chặn service worker, đặt mức CPU trước khi điều hướng, ?debug=perf, ẩn đồ thị. Không giới hạn mạng. Đợi đi bộ và Santa, ổn định 4,5 s, dùng pointer qua 17 mốc quanh cây, qua chợ và về quảng trường. Đo lúc đứng trước cây và cận Em 220 khoảng hình mỗi cảnh sau khi ổn định. Chuyển Anh chỉ để xem ảnh. Chụp chợ, Santa riêng sau đo.

Mỗi phiên đều complete=true, errors rỗng, Em 7.510 + 12.074 = 19.584 tam giác, Anh 7.012 + 10.448 = 17.460. Một palette/người. Tính lại từ [36 dãy thô](shots/r11/), không bỏ ngoại lệ. Ví dụ [vòng đi sau 6×](shots/r11/after-6x-walk.json). Cùng tên báo cáo thêm -walk, -tree, -close. Mốc renderer.info.reset đo khoảng thực; FPS TB = 1.000 × số khoảng / tổng ms; FPS p50 = 1.000 / p50. Không dùng số hitches cộng dồn từ boot. Draw và tam giác là trung vị/đỉnh, GPU là trung vị truy vấn, không coi đó là thời gian GPU thuần.

| CPU, cảnh | Bản | p50 ms | p95 ms | FPS p50 | FPS TB | >50 ms / tổng | Max ms | Draw | Tam giác | GPU ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 4× Đi | [Trước](shots/r11/before-4x.json) | 32,5 | 45,0 | 30,77 | 29,13 | 24/1.024 (2,34%) | 116,5 | 68/76 | 297.594/321.615 | 9,388 |
| 4× Đi | [Trước lặp](shots/r11/before-repeat-4x.json) | 30,1 | 40,2 | 33,22 | 29,94 | 3/1.045 (0,29%) | 82,8 | 67/76 | 297.313/325.426 | 8,487 |
| 4× Đi | [Sau](shots/r11/after-4x.json) | 30,1 | 40,3 | 33,22 | 29,93 | 6/1.047 (0,57%) | 91,3 | 39/60 | 145.680/258.506 | 5,103 |
| 4× Đi | [Sau lặp](shots/r11/repeat-4x.json) | 30,1 | 40,2 | 33,22 | 29,80 | 14/1.044 (1,34%) | 93,4 | 39/59 | 145.659/258.504 | 5,431 |
| 4× Cây | [Trước](shots/r11/before-4x.json) | 30,2 | 43,2 | 33,11 | 28,95 | 4/220 (1,82%) | 57,4 | 65/66 | 289.804/289.822 | 4,684 |
| 4× Cây | [Trước lặp](shots/r11/before-repeat-4x.json) | 30,1 | 40,1 | 33,22 | 29,97 | 0/220 (0,00%) | 45,4 | 65/66 | 289.804/289.822 | 6,184 |
| 4× Cây | [Sau](shots/r11/after-4x.json) | 30,1 | 40,2 | 33,22 | 29,69 | 0/220 (0,00%) | 50,0 | 59/60 | 258.504/258.522 | 3,184 |
| 4× Cây | [Sau lặp](shots/r11/repeat-4x.json) | 30,2 | 40,2 | 33,11 | 29,73 | 0/220 (0,00%) | 45,6 | 60/60 | 258.504/258.522 | 3,448 |
| 4× Cận | [Trước](shots/r11/before-4x.json) | 30,1 | 40,2 | 33,22 | 30,01 | 0/220 (0,00%) | 40,6 | 39/39 | 106.090/106.090 | 0,424 |
| 4× Cận | [Trước lặp](shots/r11/before-repeat-4x.json) | 30,1 | 40,2 | 33,22 | 30,01 | 0/220 (0,00%) | 42,2 | 39/39 | 106.162/106.162 | 2,198 |
| 4× Cận | [Sau](shots/r11/after-4x.json) | 30,1 | 40,1 | 33,22 | 30,02 | 0/220 (0,00%) | 40,6 | 38/38 | 106.162/106.162 | 0,242 |
| 4× Cận | [Sau lặp](shots/r11/repeat-4x.json) | 30,1 | 40,1 | 33,22 | 29,97 | 0/220 (0,00%) | 50,0 | 38/38 | 106.162/106.162 | 0,371 |
| 6× Đi | [Trước](shots/r11/before-6x.json) | 50,3 | 83,9 | 19,88 | 18,56 | 382/751 (50,87%) | 231,5 | 68/74 | 295.816/321.004 | 15,915 |
| 6× Đi | [Trước lặp](shots/r11/before-repeat-6x.json) | 38,1 | 58,9 | 26,25 | 24,99 | 102/900 (11,33%) | 107,1 | 67/76 | 297.624/323.152 | 15,909 |
| 6× Đi | [Sau](shots/r11/after-6x.json) | 36,3 | 53,4 | 27,55 | 26,30 | 66/947 (6,97%) | 144,8 | 39/59 | 145.702/258.504 | 4,746 |
| 6× Đi | [Sau lặp](shots/r11/repeat-6x.json) | 36,1 | 54,6 | 27,70 | 26,27 | 57/944 (6,04%) | 135,6 | 39/59 | 145.788/258.504 | 8,772 |
| 6× Cây | [Trước](shots/r11/before-6x.json) | 36,6 | 61,1 | 27,32 | 25,40 | 23/220 (10,45%) | 100,7 | 65/66 | 289.804/289.806 | 8,309 |
| 6× Cây | [Trước lặp](shots/r11/before-repeat-6x.json) | 30,5 | 51,3 | 32,79 | 28,51 | 13/220 (5,91%) | 58,6 | 65/67 | 289.804/289.822 | 8,889 |
| 6× Cây | [Sau](shots/r11/after-6x.json) | 30,8 | 56,1 | 32,47 | 28,21 | 18/220 (8,18%) | 74,1 | 59/61 | 258.504/258.522 | 5,228 |
| 6× Cây | [Sau lặp](shots/r11/repeat-6x.json) | 32,4 | 56,6 | 30,86 | 28,30 | 19/220 (8,64%) | 65,0 | 59/61 | 258.504/258.522 | 5,773 |
| 6× Cận | [Trước](shots/r11/before-6x.json) | 35,1 | 42,2 | 28,49 | 28,01 | 1/220 (0,45%) | 50,5 | 37/37 | 104.256/104.352 | 0,479 |
| 6× Cận | [Trước lặp](shots/r11/before-repeat-6x.json) | 30,2 | 40,2 | 33,11 | 29,97 | 0/220 (0,00%) | 43,6 | 38/39 | 104.266/106.074 | 2,287 |
| 6× Cận | [Sau](shots/r11/after-6x.json) | 31,4 | 40,2 | 31,85 | 29,87 | 0/220 (0,00%) | 49,8 | 36/38 | 104.280/106.090 | 0,216 |
| 6× Cận | [Sau lặp](shots/r11/repeat-6x.json) | 31,2 | 40,3 | 32,05 | 29,98 | 0/220 (0,00%) | 42,9 | 36/38 | 104.280/106.090 | 0,321 |

### CPU theo module

Trung bình ms của 220 khung cuối mỗi cảnh theo [measureUpdates](updates.ts#L6). Render gồm cập nhật ma trận, xương và lệnh vẽ, không gộp phần đó vào Character. Vòng đi 6×: Update 8,19 và 6,51 xuống 6,21 và 5,75; Render 28,32 và 22,78 xuống 19,87 và 19,46. Tại lượt sau và sau lặp, 19 và 17 khung dài rơi ngay chặng đầu, 26 và 22 ở các chặng 6–11 (đếm từ 0).

| CPU, cảnh | Bản | Update | Render | Character | Santa | Village | Ornaments | Social | Particles |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 4× Đi | [Trước](shots/r11/before-4x.json) | 5,22 | 18,08 | 1,36 | 0,81 | 0,70 | 0,33 | 0,73 | 0,02 |
| 4× Đi | [Trước lặp](shots/r11/before-repeat-4x.json) | 3,54 | 11,21 | 0,90 | 0,64 | 0,52 | 0,21 | 0,37 | 0,01 |
| 4× Đi | [Sau](shots/r11/after-4x.json) | 3,60 | 9,44 | 0,86 | 0,53 | 0,52 | 0,16 | 0,50 | 0,02 |
| 4× Đi | [Sau lặp](shots/r11/repeat-4x.json) | 4,03 | 10,85 | 1,03 | 0,56 | 0,59 | 0,16 | 0,48 | 0,02 |
| 4× Cây | [Trước](shots/r11/before-4x.json) | 4,34 | 14,78 | 1,15 | 0,34 | 0,41 | 0,53 | 0,69 | 0,02 |
| 4× Cây | [Trước lặp](shots/r11/before-repeat-4x.json) | 2,89 | 9,83 | 0,72 | 0,27 | 0,29 | 0,36 | 0,40 | 0,01 |
| 4× Cây | [Sau](shots/r11/after-4x.json) | 3,16 | 12,01 | 0,70 | 0,26 | 0,32 | 0,17 | 0,59 | 0,01 |
| 4× Cây | [Sau lặp](shots/r11/repeat-4x.json) | 3,25 | 11,76 | 0,73 | 0,31 | 0,33 | 0,18 | 0,54 | 0,01 |
| 4× Cận | [Trước](shots/r11/before-4x.json) | 4,70 | 13,60 | 1,26 | 0,77 | 0,39 | 0,56 | 0,52 | 0,02 |
| 4× Cận | [Trước lặp](shots/r11/before-repeat-4x.json) | 3,08 | 9,41 | 0,78 | 0,64 | 0,28 | 0,35 | 0,29 | 0,01 |
| 4× Cận | [Sau](shots/r11/after-4x.json) | 3,30 | 12,18 | 0,73 | 0,31 | 0,28 | 0,46 | 0,41 | 0,02 |
| 4× Cận | [Sau lặp](shots/r11/repeat-4x.json) | 3,47 | 12,14 | 0,80 | 0,35 | 0,28 | 0,47 | 0,36 | 0,02 |
| 6× Đi | [Trước](shots/r11/before-6x.json) | 8,19 | 28,32 | 2,31 | 1,13 | 1,07 | 0,50 | 1,25 | 0,02 |
| 6× Đi | [Trước lặp](shots/r11/before-repeat-6x.json) | 6,51 | 22,78 | 1,74 | 1,05 | 0,89 | 0,43 | 0,78 | 0,02 |
| 6× Đi | [Sau](shots/r11/after-6x.json) | 6,21 | 19,87 | 1,35 | 1,03 | 0,87 | 0,28 | 0,82 | 0,03 |
| 6× Đi | [Sau lặp](shots/r11/repeat-6x.json) | 5,75 | 19,46 | 1,29 | 0,85 | 0,83 | 0,23 | 0,75 | 0,02 |
| 6× Cây | [Trước](shots/r11/before-6x.json) | 6,49 | 25,63 | 1,67 | 0,63 | 0,62 | 0,77 | 1,10 | 0,02 |
| 6× Cây | [Trước lặp](shots/r11/before-repeat-6x.json) | 4,77 | 16,52 | 1,19 | 0,43 | 0,48 | 0,63 | 0,67 | 0,02 |
| 6× Cây | [Sau](shots/r11/after-6x.json) | 4,47 | 18,59 | 0,91 | 0,42 | 0,54 | 0,26 | 0,73 | 0,02 |
| 6× Cây | [Sau lặp](shots/r11/repeat-6x.json) | 4,56 | 21,03 | 0,89 | 0,45 | 0,55 | 0,23 | 0,79 | 0,03 |
| 6× Cận | [Trước](shots/r11/before-6x.json) | 6,71 | 23,46 | 1,68 | 1,29 | 0,43 | 0,79 | 0,92 | 0,03 |
| 6× Cận | [Trước lặp](shots/r11/before-repeat-6x.json) | 5,00 | 17,34 | 1,23 | 0,96 | 0,38 | 0,63 | 0,51 | 0,02 |
| 6× Cận | [Sau](shots/r11/after-6x.json) | 5,19 | 21,51 | 1,09 | 0,50 | 0,39 | 0,78 | 0,61 | 0,03 |
| 6× Cận | [Sau lặp](shots/r11/repeat-6x.json) | 5,02 | 21,51 | 1,04 | 0,48 | 0,45 | 0,70 | 0,57 | 0,03 |

### Từng bước thử 6×

[Chỉ số trung gian và hai trace](shots/r11/iterations.json). Đây là các bản phát triển, không phải phép tách chi phí tuyệt đối: máy có tải nền và số khung của cùng tuyến khác nhau. Draw, tam giác là trung vị. Hai hàng finish trước thay đổi DOM; kết quả cuối là Sau và Sau lặp ở bảng chính. Bản thử hero đạt 29,60 FPS, 46 ms và 21/1.038 (2,02%), nhưng lặp lại đã lên 50/1.015 (4,93%). Không chứng minh được ngưỡng bền vững.

| Nhãn | Bước | FPS TB | p95 ms | >50 ms | Draw | Tam giác | Render ms | Update ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| batch | Gộp nhà, tàu | 26,19 | 56,3 | 92/938 | 65 | 297.771 | 19,54 | 5,77 |
| lod | LOD cây, xe | 27,87 | 50,4 | 50/984 | 52 | 153.673 | 17,55 | 5,87 |
| sharp | Tăng mẫu LOD | 28,91 | 48,9 | 37/1.017 | 52 | 153.673 | 16,04 | 5,62 |
| lean | Giảm lớp phủ | 25,34 | 62,4 | 102/920 | 42 | 153.766 | 19,92 | 6,33 |
| stagger | Chia nhịp | 26,15 | 56,6 | 88/935 | 42 | 152.063 | 18,95 | 6,34 |
| trim | Giảm vẽ và tra DOM | 28,33 | 51,6 | 57/1.006 | 40 | 151.100 | 12,89 | 4,44 |
| reach | Chỉnh tầm chi tiết | 26,54 | 59,0 | 100/955 | 40 | 153.301 | 15,49 | 5,02 |
| hero | Trả cây thật khi đứng | 29,60 | 46,0 | 21/1.038 | 40 | 153.311 | 13,50 | 4,78 |
| repeat | Lặp trả cây | 28,76 | 49,7 | 50/1.015 | 40 | 153.299 | 15,96 | 5,33 |
| fine | Tỉa điểm xa, trả xe | 28,74 | 49,4 | 49/1.014 | 40 | 153.311 | 16,27 | 5,35 |
| stride | Thử giảm nhịp bước | 27,34 | 53,9 | 71/978 | 40 | 153.355 | 17,27 | 5,67 |
| strideRepeat | Lặp nhịp bước | 28,20 | 51,5 | 68/1.001 | 40 | 153.312 | 13,85 | 4,97 |
| finish | Khung ảnh kim loại | 27,97 | 54,0 | 76/1.003 | 39 | 145.682 | 15,35 | 5,44 |
| finishRepeat | Lặp khung ảnh | 27,36 | 57,7 | 84/978 | 39 | 145.712 | 18,35 | 5,72 |

Hai lần thăm dò riêng dùng CDP Tracing devtools.timeline và invalidationTracking, không dùng để nghiệm thu FPS. Trước sửa DOM, 60/126 sự kiện HTML Affected by :has() có stack tới phép gán hidden của dấu chân trong index-ChIcLU-5.js:1964:125180. Sau sửa còn 66 sự kiện HTML, không còn stack này. Riêng chặng 6–11 giảm từ 88 xuống 32. Ghi thuộc tính lặp trên market-guide từ 937 xuống 0. Trung bình một sự kiện UpdateLayoutTree từ 6,59 xuống 5,13 ms. Không suy chênh lệch FPS chỉ do CSS.

### Đối chứng bổ sung 6×

Thứ tự A1 (nền), B1, B2 (bản cuối), A2 (nền), không xen chạy test. CPU máy tại các mốc đầu/cuối trong [log tóm tắt](shots/r11/iterations.json) dao động 7–37%, không phải phép đo tải liên tục. B1/B2 vẫn vượt ngưỡng khung dài, 5,16% và 5,05%.

| CPU, cảnh | Bản | p50 ms | p95 ms | FPS p50 | FPS TB | >50 ms / tổng | Max ms | Draw | Tam giác | GPU ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 6× Đi | [A1](shots/r11/a1-6x.json) | 49,6 | 74,7 | 20,16 | 19,36 | 364/753 (48,34%) | 134,9 | 68/76 | 296.644/319.907 | 15,280 |
| 6× Đi | [B1](shots/r11/b1-6x.json) | 34,2 | 50,3 | 29,24 | 27,58 | 51/988 (5,16%) | 140,9 | 39/59 | 145.620/258.504 | 5,449 |
| 6× Đi | [B2](shots/r11/b2-6x.json) | 35,0 | 50,4 | 28,57 | 27,22 | 49/971 (5,05%) | 126,9 | 39/59 | 145.630/258.504 | 5,576 |
| 6× Đi | [A2](shots/r11/a2-6x.json) | 39,4 | 63,2 | 25,38 | 23,78 | 129/867 (14,88%) | 108,1 | 68/76 | 297.756/320.393 | 12,820 |
| 6× Cây | [A1](shots/r11/a1-6x.json) | 40,4 | 73,6 | 24,75 | 23,39 | 28/220 (12,73%) | 89,2 | 65/66 | 289.804/289.808 | 8,673 |
| 6× Cây | [B1](shots/r11/b1-6x.json) | 30,3 | 50,6 | 33,00 | 28,57 | 11/220 (5,00%) | 57,4 | 59/61 | 258.504/258.522 | 6,115 |
| 6× Cây | [B2](shots/r11/b2-6x.json) | 30,6 | 63,9 | 32,68 | 27,76 | 16/220 (7,27%) | 85,7 | 59/61 | 258.504/258.522 | 5,726 |
| 6× Cây | [A2](shots/r11/a2-6x.json) | 32,5 | 56,9 | 30,77 | 28,32 | 19/220 (8,64%) | 64,8 | 65/67 | 289.804/289.822 | 7,760 |
| 6× Cận | [A1](shots/r11/a1-6x.json) | 35,3 | 43,9 | 28,33 | 28,01 | 2/220 (0,91%) | 53,4 | 37/39 | 104.264/104.266 | 0,395 |
| 6× Cận | [B1](shots/r11/b1-6x.json) | 31,1 | 40,3 | 32,15 | 30,01 | 1/220 (0,45%) | 60,3 | 37/38 | 104.354/106.162 | 0,371 |
| 6× Cận | [B2](shots/r11/b2-6x.json) | 30,9 | 40,4 | 32,36 | 29,88 | 0/220 (0,00%) | 44,9 | 37/38 | 104.354/106.162 | 0,361 |
| 6× Cận | [A2](shots/r11/a2-6x.json) | 30,2 | 40,3 | 33,11 | 30,01 | 0/220 (0,00%) | 40,6 | 37/39 | 104.352/106.162 | 0,975 |

### Ảnh đã mở

Đã xem 169 ảnh trong lanes/review qua ba bảng và kiểm riêng [r19](../review/r19-perf-667.jpg), [r5](../review/r5-tier1-houses-667.jpg), [r24](../review/r24-ingame-667.jpg), [r50 VRoid](../review/r50-vroid-ingame.jpg). Đây là mốc đối chiếu hình, không phải nguồn FPS. Đã mở lại cả 10 ảnh ghép sau đây, trái bản nền, phải bản cuối, mỗi bên 1.334×750. Không đồng bộ pha tuyết, biểu cảm, lời thoại, tàu và đèn.

| CPU | Cây | Cận Em | Cận Anh | Chợ | Santa |
|---|---|---|---|---|---|
| 4× | [tree](shots/r11/4x-tree.webp) | [her](shots/r11/4x-her.webp) | [him](shots/r11/4x-him.webp) | [market](shots/r11/4x-market.webp) | [santa](shots/r11/4x-santa.webp) |
| 6× | [tree](shots/r11/6x-tree.webp) | [her](shots/r11/6x-her.webp) | [him](shots/r11/6x-him.webp) | [market](shots/r11/6x-market.webp) | [santa](shots/r11/6x-santa.webp) |

Ở cây còn hai nhân vật, gói quà, đường ray, ánh dây đèn, tuần lộc bên trái. Cận thấy dây áo, hàng cúc, lan can, đồ trang trí ngoài cửa và đèn. Ở chợ thấy mái sọc, cây nhỏ trong chậu và dấu chân; tại Santa có dây cương và nút gặp. Mặt thiên lạnh, viền sáng trên tóc và khung cận Anh cắt đỉnh tóc có ở nền, không sửa lane W. Ảnh từ Santa vẫn thấy cành và quà ở góc xiên hơi hạt hơn nền. Không coi ảnh tĩnh là bằng chứng chuyển động mượt.

### Tái lập và đuôi log

Dùng npx vite build --outDir assets-src/PF-perf/r11/base trên b72965d trước chỉnh sửa, sau đó npx vite build trên bản này. Các lệnh dưới tương ứng các lượt chính và ABBA, đổi nhãn nếu muốn giữ lần chạy cũ. Harness ghi vào assets-src/PF-perf/r10 theo tên nhãn; báo cáo này chép lại vào shots/r11 với nhãn before, before-repeat, after, repeat, a1, b1, b2 và a2.

~~~powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$me=Get-Process -Id $PID; $saved=$me.ProcessorAffinity
try {
  $me.ProcessorAffinity=0xfff
  node lanes/PF-perf/round10.mjs pf11base assets-src/PF-perf/r11/base 6 4
  node lanes/PF-perf/round10.mjs pf11baseRepeat assets-src/PF-perf/r11/base 6 4
  node lanes/PF-perf/round10.mjs pf11ready dist 6 4
  node lanes/PF-perf/round10.mjs pf11readyRepeat dist 6 4
  foreach ($label in 'pf11a1','pf11b1','pf11b2','pf11a2') {
    $build=if ($label -like 'pf11a*') { 'assets-src/PF-perf/r11/base' } else { 'dist' }
    node lanes/PF-perf/round10.mjs $label $build 6
  }
} finally { $me.ProcessorAffinity=$saved }
~~~

Lệnh hẹp: node --test lanes/PF-perf/train.test.mjs lanes/PF-perf/facades.test.mjs lanes/PF-perf/skinPalettes.test.mjs lanes/PF-perf/ranges.test.mjs lanes/CT-control/control.test.mjs src/village/doors.test.mjs src/santa/santa.test.mjs lanes/PF-perf/distance.test.mjs src/memories/attic.test.mjs lanes/PF-perf/footprints.test.mjs. Kết quả 62/62. Đã chỉnh kỳ vọng tàu từ hai lượt xuống một và kiểm ma trận đủ 14 bánh. Sửa fixture kiểm layer về so với mask đầu thay vì luôn đòi layer 0 bật; thêm kiểm tra null cho player ở ornaments sau lỗi TS18047. Chạy npm run typecheck, node --test và npx vite build đều exit 0, git diff --check sạch. Đuôi log:

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

ℹ tests 473
ℹ suites 0
ℹ pass 473
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13021.1287

dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CkFGw_6r.js                   976.11 kB │ gzip: 372.01 kB

✓ built in 1.16s
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
~~~

Entry nền index-DESGOrq2.js 969,72 kB / gzip 370,00 kB; tăng 6,39 kB / gzip 2,01 kB. Cảnh báo chunk >900 kB có sẵn. Cảnh báo VRM dự phòng trong test fleur và vulpek là fixture khác, không phải rig đo tốc độ.

## Not verified / risks

- Chưa đạt chuẩn 6× hay trần chi phí từng khung. Cảnh đứng gần cây và xe dùng lưới thật. Chưa đo GPU điện thoại, nhiệt khi chơi lâu, mạng hai người hoặc độ mượt của chuyển động giữa hai lần lấy mẫu rig trên thiết bị thật. Không khẳng định mọi cảnh 4× nhanh hơn nền.
- Tam giác không tính các đỉnh điểm. Hai hướng có tối đa 271.040 điểm cây và 86.400 điểm xe, khi đủ xa còn lần lượt 67.760 và 21.600. Cần thêm hai atlas màu và depth 1.232×440 và 1.440×120, có chi phí khởi tạo và vertex shader. GPU máy tính không mô phỏng giới hạn băng thông điện thoại. Mẫu xa có thể lộ nhiễu hoặc bước chuyển khi đổi hướng, không có chuyển động riêng của vật được chụp. Không thay tương tác bằng ảnh tĩnh.

## Requests to coordinator

Giữ trạng thái **chưa đạt 6×**. Đo lại bản ghép với W trên máy ít tải và điện thoại thật, ưu tiên lúc xuất phát, quay trước quầy ảnh, cành cây nhìn từ Santa và chuyển từ đi sang cận. Nếu bắt buộc ≤40 lượt, ≤160.000 tam giác ở cả cảnh ngắm cây, cần thêm LOD được duyệt cho chính cảnh cận; không nên tự hạ độ chi tiết của cảnh chính để lấy số.
