# PF3: đo trước sửa

`main` và `lane/pf-perf` cùng ở `5c7e06b` khi nhận brief. `npx vite build` (3,75 s), `PF_RUN=base3 node lanes/PF-perf/round3.mjs`. Chromium headless, RTX 3060, bản production ở cổng 5286, không dùng service worker. Mỗi ô là đỉnh lượt vẽ / tam giác trong 60 khung thật sau ảnh; không cộng các đỉnh khác thời điểm. Mỗi khung kiểm tổng chênh lệch `renderBufferDirect` khớp `renderer.info.render` kể cả hậu kỳ.

| Tier, rộng | Ngắm | Dạo | Santa | Gác mái |
|---|---:|---:|---:|---:|
| 0, 667 | 66/230575 | 77/283779 | 78/306162 | 21/47303 |
| 0, 1366 | 65/229371 | 77/283779 | 81/308502 | 21/47303 |
| 1, 667 | 64/358420 | 81/439282 | 84/498079 | 22/55249 |
| 1, 1366 | 64/358414 | 80/439282 | 84/498413 | 22/55249 |
| 2, 667 | 74/655075 | 90/753453 | 90/788232 | 29/65680 |
| 2, 1366 | 73/655073 | 90/753449 | 92/819981 | 29/65680 |

| Nhóm, tier 1, 667 | Ngắm | Dạo | Santa | Gác mái |
|---|---:|---:|---:|---:|
| Làng | 12/124911 | 12/137347 | 13/180894 | 0 |
| Cây | 7/68373 | 7/68373 | 7/68373 | 0 |
| Đồ treo | 7/60645 | 4/58323 | 4/58323 | 0 |
| Đạo cụ | 6/51536 | 6/51536 | 5/50118 | 0 |
| Nền | 9/24485 | 9/24485 | 12/39023 | 0 |
| Nhân vật kể cả trang phục | 0 | 14/36968 | 14/36968 | 3/15744 |
| Santa | 0 | 6/33780 | 5/33780 | 0 |
| Nội thất | 0 | 0 | 0 | 11/28840 |
| Kỷ niệm | 4/13429 | 4/13429 | 3/13427 | 3/10660 |
| Trời | 7/5492 | 7/5490 | 8/7610 | 0 |
| Đèn | 4/7818 | 4/7818 | 4/7818 | 0 |
| Hạt | 3/1728 | 3/1728 | 3/1728 | 0 |
| VFX | 0 | 0 | 1/12 | 0 |
| Hậu kỳ | 5/5 | 5/5 | 5/5 | 5/5 |

Ưu tiên Santa: tier 1 vượt tới 4 lượt và 48.413 tam giác. Làng tăng mạnh ở góc xiên, các lô lớn của cây và đồ treo vẫn gửi nguyên lưới. Phòng 06 nhẹ hơn ngoài trời. Tier 0 ở 667 có p95 ngắm/dạo/Santa/gác mái 69,1/69,1/43,3/50,5 ms từ overlay, GPU mẫu 1,84/1,80/4,24/0,13 ms; không quy toàn bộ thời gian khung cho GPU.
