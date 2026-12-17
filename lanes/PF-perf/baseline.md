# V02: d803328 trước thay đổi

Mỗi ô: calls / tam giác thực của nhóm trong một khung / GPU ms của **cả cảnh khi ẩn riêng nhóm**. Hàng Tổng dùng JSON toàn khung. Post là các pass còn lại. 667×375 tier 0/1, 1366×768 tier 2. Đo trong dev bằng `bench.mjs` với `PF_PROFILE=1`, `?debug=perf`, `PerfOverlay.report()` sau 9 khung đợi, trung vị GPU 15 khung mỗi lần ẩn. Đếm phần đóng góp qua chênh lệch `renderer.info.render` từng draw cùng khung trước khi ẩn, tránh gán nhầm chi phí nhà và mây khi camera tự xoay. Không cộng/trừ các thời gian GPU: nhiễu từ tải nền, thay đổi vùng che phủ và cảnh chuyển động.

## Tier 0

| Nhóm | Ngắm cây | Dạo làng |
| --- | ---: | ---: |
| environment | 20 / 53857 / 4.6 | 20 / 53857 / 5.77 |
| village | 20 / 112792 / 6.1 | 18 / 98772 / 5.01 |
| sky | 4 / 8286 / 2.85 | 4 / 8286 / 6.9 |
| tree | 7 / 44612 / 3.52 | 7 / 44612 / 3.59 |
| props | 12 / 23756 / 4.07 | 12 / 23760 / 3.92 |
| ornaments | 14 / 38536 / 3.18 | 11 / 36694 / 5.49 |
| lights | 6 / 36080 / 5.19 | 6 / 36080 / 5.86 |
| memories | 15 / 12597 / 3.68 | 15 / 12597 / 6.62 |
| particles | 3 / 768 / 4.28 | 3 / 768 / 5.74 |
| character | 0 / 0 / 2.97 | 8 / 23674 / 6.29 |
| vfx | 0 / 0 / 2.19 | 0 / 0 / 3.17 |
| post | 7 / 7 / - | 7 / 7 / - |
| Tổng | 108 / 331291 / 1.41 | 111 / 339107 / 1.48 |

## Tier 1

| Nhóm | Ngắm cây | Dạo làng |
| --- | ---: | ---: |
| environment | 20 / 81961 / 4.97 | 20 / 81961 / 6.14 |
| village | 23 / 138447 / 4.87 | 25 / 134240 / 6.32 |
| sky | 4 / 18224 / 4.3 | 6 / 20344 / 6.77 |
| tree | 7 / 89294 / 4.26 | 7 / 89294 / 6.99 |
| props | 14 / 51536 / 4.48 | 14 / 51578 / 6.31 |
| ornaments | 14 / 79821 / 6.68 | 11 / 77499 / 7.11 |
| lights | 6 / 121724 / 7.29 | 6 / 121724 / 6.44 |
| memories | 15 / 20205 / 4.25 | 15 / 20205 / 7.35 |
| particles | 3 / 1728 / 6.6 | 3 / 1728 / 6.36 |
| character | 0 / 0 / 7.66 | 8 / 42736 / 7.22 |
| vfx | 0 / 0 / 5.75 | 0 / 0 / 7.31 |
| post | 9 / 9 / - | 9 / 9 / - |
| Tổng | 115 / 602945 / 5.08 | 124 / 641318 / 1.82 |

## Tier 2

| Nhóm | Ngắm cây | Dạo làng |
| --- | ---: | ---: |
| environment | 20 / 158025 / 5.61 | 20 / 158025 / 5.27 |
| village | 25 / 180988 / 5.18 | 26 / 171453 / 6.29 |
| sky | 4 / 33536 / 5.14 | 6 / 41154 / 6.22 |
| tree | 7 / 216346 / 5.48 | 7 / 216346 / 10.17 |
| props | 16 / 65340 / 5.56 | 16 / 65408 / 5.34 |
| ornaments | 14 / 169852 / 5.62 | 11 / 165250 / 6.49 |
| lights | 6 / 192404 / 5.35 | 6 / 192404 / 7.32 |
| memories | 15 / 29093 / 7.81 | 15 / 29093 / 7.86 |
| particles | 3 / 3360 / 6.56 | 3 / 3360 / 7.65 |
| character | 0 / 0 / 5.52 | 12 / 47192 / 5.9 |
| vfx | 0 / 0 / 6.62 | 0 / 0 / 8.18 |
| post | 16 / 16 / - | 16 / 16 / - |
| Tổng | 126 / 1048956 / 7.44 | 138 / 1089697 / 7.1 |
